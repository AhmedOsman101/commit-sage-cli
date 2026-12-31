import { execSync } from "node:child_process";

export function discoverCommitlintCli(): string | null {
  try {
    const out = execSync("npm root", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out.trim();
  } catch {
    return null;
  }
}

export function validateWithProject(_message: string): {
  ok: boolean;
  errors: string[];
} {
  return { ok: true, errors: [] };
}

export default { discoverCommitlintCli, validateWithProject };
