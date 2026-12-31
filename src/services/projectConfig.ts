import { dirname, join } from "node:path";
import { existsSync } from "node:fs";
import { JsonParse } from "@/lib/utils.ts";
import { Log } from "@/lib/logger.ts";

const SENSITIVE_KEYS = [
  "baseUrl",
  "useApiKey",
  "models",
  "autoCommit",
  "autoPush",
  "engine",
  "rulesPath",
] as const;

function findGitRoot(start: string): string | null {
  let dir = start;
  while (true) {
    if (existsSync(join(dir, ".git"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function findProjectConfig(): string | null {
  const start = process.cwd();
  const root = findGitRoot(start) ?? start;
  // walk from cwd up to root
  let dir = start;
  while (true) {
    const candidate = join(dir, ".commitsage", "config.json");
    if (existsSync(candidate)) return candidate;
    if (dir === root) break;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function stripCommentsAndTrailingCommas(text: string): string {
  // strip // comments
  let out = text.replace(/\/\/[^\n]*/g, "");
  // strip trailing commas before } or ]
  out = out.replace(/,\s*([}\]])/g, "$1");
  return out;
}

function safeParse(text: string): Record<string, unknown> | null {
  const cleaned = stripCommentsAndTrailingCommas(text);
  const res = JsonParse(cleaned);
  if (res.isError()) return null;
  const val = res.ok;
  if (typeof val !== "object" || val === null || Array.isArray(val)) return null;
  // __proto__ guard
  const obj = val as Record<string, unknown>;
  if (Object.prototype.hasOwnProperty.call(obj, "__proto__")) {
    delete (obj as any).__proto__;
  }
  return obj;
}

function parseProjectConfig(text: string): Record<string, unknown> {
  const parsed = safeParse(text);
  if (!parsed) {
    Log.warning("Project config parse failed; skipping.");
    return {};
  }
  return parsed;
}

export { findProjectConfig, parseProjectConfig, SENSITIVE_KEYS };
export default { findProjectConfig, parseProjectConfig, SENSITIVE_KEYS };