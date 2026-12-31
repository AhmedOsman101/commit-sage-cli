// Copyright (C) 2025 Ahmad Othman
// Licensed under the GNU General Public License v3.0. See LICENSE for details.

import { Command } from "@cliffy/command";
import { bold } from "picocolors";
import { resolveOptions, validateOptions } from "@/cli/flags.ts";
import { handleGenerationResult } from "@/cli/handlers/generationResult.ts";
import { runOffline } from "@/cli/handlers/offline.ts";
import { applyRefs } from "@/cli/handlers/refs.ts";
import { confirmPrompt, selectFilesToStage } from "@/cli/prompts.ts";
import { Log } from "@/lib/logger.ts";
import { Spinner } from "@/lib/spinner.ts";
import { COMMIT_FORMATS, SUPPORTED_LANGUAGES } from "@/lib/types/commit.ts";
import AiService from "@/services/ai.ts";
import ConfigService from "@/services/config.ts";
import GitService from "@/services/git.ts";

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Split a commit message into subject + body. The subject is the first line;
 * the body is everything after the first blank line, trimmed. If the message
 * is single-line, the body is empty.
 */
function splitMessage(message: string): { subject: string; body: string } {
  const normalized = message.replace(/\r\n/g, "\n").trim();
  const newlineIndex = normalized.indexOf("\n");
  if (newlineIndex === -1) return { subject: normalized, body: "" };

  const subject = normalized.substring(0, newlineIndex).trim();
  let body = normalized.substring(newlineIndex + 1).trim();

  // Skip a single leading blank line (the conventional separator)
  if (body.startsWith("\n")) body = body.replace(/^\n+/, "").trim();

  return { subject, body };
}

/**
 * Render a commit message for terminal preview. Subject is bolded; body is
 * rendered to ANSI via the native markdown renderer. Kept separate because
 * the renderer mangles pre-styled ANSI input, so only clean markdown goes
 * through it. When the message is single-line (no body) just the bold
 * subject is returned.
 */
function renderPreview(message: string): string {
  const { subject, body } = splitMessage(message);

  if (!body) return bold(subject);
  return `${bold(subject)}\n\n${Bun.markdown.ansi(body)}`;
}

// ─── The commit subcommand ──────────────────────────────────────────────────

class CommitCommand extends Command {
  constructor() {
    super();
    this.description(
      "Interactive commit flow: stage files, generate message, preview, commit, optional push."
    )
      // Generate-style flags (parity with `generate`).
      .option(
        "--offline",
        "Use static-analysis generator (no API). Always conventional-shape output. Ignores --format."
      )
      .option(
        "--context <text:string>",
        "Additional context to inject into the prompt (AI only)."
      )
      .option(
        "--model <name:string>",
        'Model for this run in provider/model format (e.g. "openai/gpt-5.6-luna"). First slash splits provider from model id; multi-segment ids preserved ("9router/kc/stealth/ox-alpha"). Overrides config model.'
      )
      .option(
        "--format <name:string>",
        `Commit format. One of: ${COMMIT_FORMATS.join(
          ", "
        )}. Ignored when --offline is set.`
      )
      .option(
        "--lang <name:string>",
        `Commit language (BCP-47, stored as-given, e.g. en, en-US, jp). Canonical: ${SUPPORTED_LANGUAGES.join(
          ", "
        )}.`
      )
      .option(
        "--max-length <n:number>",
        "Override maxLength. Applies to --offline too."
      )
      .option(
        "--edit",
        "Open the generated message in $EDITOR/$VISUAL before saving."
      )
      .option(
        "--ref <token:string>",
        "Override the configured refs source for this run with explicit tokens. Repeatable: --ref PROJ-1 --ref PROJ-2 renders both.",
        { collect: true }
      )
      .option(
        "--refs",
        "Force a single interactive refs prompt for this run, even when commit.refs.source is branch or input."
      )
      .option(
        "--config <path:string>",
        "Use this file as the entire config (no overlay, no trust gate). Missing path exits 2; invalid file exits 1."
      )
      // Commit-specific flags.
      .option(
        "--push [branch:string]",
        "Push after commit. Bare --push pushes the current branch; --push <name> pushes the named branch."
      )
      .option(
        "--no-push",
        "Don't push, even if a remote exists (overrides --push and autoPush)."
      )
      .option(
        "-y, --yes",
        "Skip the confirm dialog (and the push confirm) regardless of commit.autoCommit / commit.autoPush."
      )
      .action(async (opts: Record<string, unknown>) => {
        const runOptions = resolveOptions(opts);

        const configPath = opts.config as string | undefined;
        if (configPath) {
          const { existsSync } = await import("node:fs");
          if (!existsSync(configPath)) {
            throw Log.error(`Config file not found: ${configPath}`).exit(2);
          }
          ConfigService.setOverridePath(configPath);
        }

        // Validate flag values (same rules as `generate`)
        const validation = validateOptions(runOptions);
        if (validation.isError()) {
          throw Log.error(validation.error.message).exit();
        }
        const autoCommitResult = await ConfigService.get(
          "commit",
          "autoCommit"
        );
        if (autoCommitResult.isError()) {
          throw Log.error(autoCommitResult.error.message).exit();
        }
        const autoCommit = autoCommitResult.ok as unknown as boolean;

        const autoPushResult = await ConfigService.get("commit", "autoPush");
        if (autoPushResult.isError()) {
          throw Log.error(autoPushResult.error.message).exit();
        }
        const autoPush = autoPushResult.ok as unknown as boolean;

        const yes = Boolean(opts.yes);
        const pushValue = opts.push as string | boolean | undefined;

        // ── Git repository check ──────────────────────────────────────────
        if (!GitService.isGitRepo()) {
          throw Log.error("Not in a git repository").exit();
        }
        await GitService.initialize();

        // Does the user already have changes staged? If not, the picker runs.
        const hasStaged = await GitService.hasChanges("staged");

        // ── Stage: pick from unstaged if nothing staged yet ──────────────
        if (!hasStaged) {
          const picked = await selectFilesToStage();
          for (const file of picked) {
            const add = await GitService.execGit(["add", "--", file]);
            if (add.isError()) {
              throw Log.error(
                `Failed to stage ${file}: ${add.error.message}`
              ).exit();
            }
          }
        }

        // Re-check after picker — the user may have selected nothing
        const stillNoStaged = !(await GitService.hasChanges("staged"));
        if (stillNoStaged) {
          const resolvedMode = await AiService.resolveDiffMode();
          if (resolvedMode.isOk() && resolvedMode.ok === "staged") {
            throw Log.info(
              "No staged changes (nothing to commit)."
            ).exit(0);
          }
          // Fall through — generateMessage will use the diffMode fallback
        }

        // ── Generate the message ─────────────────────────────────────────
        let message: string;
        if (opts.offline) {
          const offlineResult = await runOffline({
            maxLength: opts.maxLength as number | undefined,
            edit: false,
          });
          if (offlineResult.isError()) {
            throw Log.error(offlineResult.error.message).exit();
          }
          message = offlineResult.ok;
        } else {
          // Prevents the generate handler from triggering the runEditor function
          runOptions.edit = false;
          const spinner = new Spinner({
            message: "Generating commit message...",
          });
          spinner.start();
          const result = await AiService.generateMessage(runOptions);
          spinner.stop();
          handleGenerationResult(result);
          message = (result.ok?.message ?? "").trim();
          if (!message) throw Log.error("Generated message is empty.").exit();

          // Refs attach post-generation, before preview and the --edit
          // handoff, so the editor sees the final text. Skipped on the
          // --offline path above: formats and refs are AI-only.
          const refsResult = await applyRefs(message, runOptions);
          if (refsResult.isError()) {
            throw Log.error(refsResult.error.message).exit();
          }
          message = refsResult.ok;
        }

        // ── git commit ───────────────────────────────────────────────────
        let isPrinted = false;
        const { subject, body } = splitMessage(message);
        const commitArgs: string[] = ["commit"];
        if (body) {
          commitArgs.push("-m", subject, "-m", body);
        } else {
          commitArgs.push("-m", subject);
        }

        // --edit: open in $EDITOR
        if (opts.edit) commitArgs.push("--edit");
        else {
          // ── Markdown preview ─────────────────────────────────────────────
          console.log(`\n${renderPreview(message)}\n`);
          isPrinted = true;

          // ── Confirm dialog ───────────────────────────────────────────────
          if (!autoCommit && !yes) {
            const confirmed = await confirmPrompt("Commit changes?", true);
            if (!confirmed) throw Log.info("Commit Aborted.").exit(0);
          }
        }

        // Streams live: commit summary + pre-commit hook output go straight
        // to the terminal instead of being captured.
        const commitResult = await GitService.runStreaming(commitArgs);
        if (commitResult.isError()) {
          throw Log.error(commitResult.error.message).exit();
        }

        if (!isPrinted) {
          const commitMsg = await GitService.execGit([
            "show",
            "-s",
            "--format=%B",
            "HEAD",
          ]);
          if (commitMsg.isOk()) {
            console.log(`\n${renderPreview(commitMsg.ok.stdout)}\n`);
            isPrinted = true;
          }
        }

        // ── git push ───────────────────────────────────────────────────────
        if (pushValue === false) {
          // --no-push: explicitly keep local, even if remote exists
        } else if (pushValue !== undefined) {
          await push(pushValue, yes || autoPush);
        } else if (await GitService.hasOriginRemote()) {
          await push(true, yes || autoPush);
        }
      });
  }
}

/**
 * Push the current or named branch to `origin`. Warn-and-skip (not fail) if
 * no remote is configured or no `origin` remote exists. Auto-sets upstream
 * (`-u`) on first push to a branch.
 */
async function push(
  pushValue: string | true,
  skipConfirm: boolean
): Promise<void> {
  // Resolve target branch
  let branch: string;
  if (pushValue === true) {
    const current = await GitService.currentBranch();
    if (!current) {
      Log.warning("No current branch (unborn HEAD) — skipping push.");
      return;
    }
    branch = current;
  } else {
    branch = pushValue;
  }

  // Remote checks (origin URL treated as opaque: SSH or HTTPS both resolve)
  if (!(await GitService.hasAnyRemote())) {
    Log.warning("No remote configured — skipping push.");
    return;
  }
  if (!(await GitService.hasOriginRemote())) {
    Log.warning(`No 'origin' remote configured — skipping push to ${branch}.`);
    return;
  }

  // Confirm dialog (skipped when --yes or commit.autoPush is set)
  if (!skipConfirm) {
    const confirmed = await confirmPrompt(`Push to ${branch}?`, true);
    if (!confirmed) throw Log.info("Push aborted.").exit(0);
  }

  // Decide -u vs plain push
  const setUpstream = !(await GitService.hasUpstream(branch));

  const pushResult = await GitService.push(branch, { setUpstream });
  if (pushResult.isError()) throw Log.error(pushResult.error.message).exit();

  Log.success(`Pushed to origin/${branch}.`);
}

export { CommitCommand };
