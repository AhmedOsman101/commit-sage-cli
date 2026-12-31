import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import os from "node:os";
import { execSync } from "node:child_process";

function getMachineId(): string {
  try {
    if (process.platform === "linux") {
      try {
        return readFileSync("/etc/machine-id", "utf8").trim();
      } catch {
        return readFileSync("/var/lib/dbus/machine-id", "utf8").trim();
      }
    }
    if (process.platform === "darwin") {
      const out = execSync(
        "ioreg -rd1 -c IOPlatformExpertDevice | grep IOPlatformUUID",
        { encoding: "utf8" }
      );
      const m = out.match(/"IOPlatformUUID"\s*=\s*"([^"]+)"/);
      return m ? m[1] : os.hostname();
    }
    if (process.platform === "win32") {
      const out = execSync(
        "reg query HKEY_LOCAL_MACHINE\\\\SOFTWARE\\\\Microsoft\\\\Cryptography /v MachineGuid",
        { encoding: "utf8" }
      );
      const m = out.match(/MachineGuid\s+REG_SZ\s+(\S+)/);
      return m ? m[1] : os.hostname();
    }
  } catch {
    // fall through
  }
  return os.hostname();
}

function getRemote(): string {
  try {
    const out = execSync("git remote get-url origin", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out.trim() || "<no-remote>";
  } catch {
    return "<no-remote>";
  }
}

function computeFingerprint(): string {
  const machineId = getMachineId();
  const remote = getRemote();
  const payload = `${machineId}|${process.platform}|${remote}`;
  return createHash("sha256").update(payload).digest("hex");
}

function cacheDir(): string {
  const base = process.env.XDG_CACHE_HOME ?? join(os.homedir(), ".cache");
  return join(base, "commitSage");
}

function trustedPath(): string {
  return join(cacheDir(), "trusted");
}

function isTrusted(hash: string): boolean {
  const p = trustedPath();
  if (!existsSync(p)) return false;
  try {
    const content = readFileSync(p, "utf8");
    return content.split(/\r?\n/).some((line) => line.trim() === hash);
  } catch {
    return false;
  }
}

function approve(hash: string): void {
  const dir = cacheDir();
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const p = trustedPath();
  appendFileSync(p, `${hash}\n`);
}

const ProjectTrustService = {
  computeFingerprint,
  isTrusted,
  approve,
};

export default ProjectTrustService;
export { computeFingerprint, isTrusted, approve };