import fs from "fs";
import os from "os";
import path from "path";
import { spawnSync, type SpawnSyncReturns } from "child_process";
import { fileURLToPath } from "url";

import { APP_DATA_ROOT } from "./run-identity.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

// A copy of the app's own sidecar, so the CLI and the app share one daemon version.
const TOOLS_DIR = path.resolve(__dirname, "../../tools");
const MUTAGEN_BIN = path.join(TOOLS_DIR, "mutagen.exe");
const STAGED_DIR = path.resolve(__dirname, "../../src-tauri/binaries");

/** Windows-only: the suite targets a Windows laptop driving Podman machines. */
export function ensureMutagen(): string {
  if (process.platform !== "win32") {
    if (fs.existsSync(MUTAGEN_BIN)) return MUTAGEN_BIN;
    throw new Error("ensureMutagen only stages the Windows build; install mutagen manually on this platform");
  }
  const arch = process.arch === "arm64" ? "aarch64" : "x86_64";
  const sidecar = path.join(STAGED_DIR, `mutagen-${arch}-pc-windows-msvc.exe`);
  if (!fs.existsSync(sidecar)) {
    throw new Error(`${sidecar} is not staged; run \`cargo xtask dev --setup-worktree\``);
  }
  // A different size is a copy from before a version bump; its client cannot talk to the app's daemon.
  if (fs.existsSync(MUTAGEN_BIN) && fs.statSync(MUTAGEN_BIN).size === fs.statSync(sidecar).size) {
    return MUTAGEN_BIN;
  }
  fs.mkdirSync(TOOLS_DIR, { recursive: true });
  // A daemon started from here looks for the agent bundle beside its own executable.
  fs.copyFileSync(path.join(STAGED_DIR, "mutagen-agents.tar.gz"), path.join(TOOLS_DIR, "mutagen-agents.tar.gz"));
  fs.copyFileSync(sidecar, MUTAGEN_BIN);
  return MUTAGEN_BIN;
}

function mutagen(args: string[]): SpawnSyncReturns<string> {
  const out = spawnSync(MUTAGEN_BIN, args, { encoding: "utf8", shell: false });
  return out;
}

export interface MutagenDaemonInfo {
  pid: number;
  /** ISO 8601 process start time, or "unknown" when CIM did not report one. */
  started: string;
}

// Windows-only: enumerate every running `mutagen daemon run` process. Best-effort — returns [] on
// any failure or off-Windows. The daemon is keyed by MUTAGEN_DATA_DIRECTORY and "outlives the app"
// (src-tauri/src/sync/mod.rs `sweep_stale_forwards`), so it is not torn down when the app exits;
// counting the survivors at end-of-run surfaces daemon leakage across runs — which is what silently
// re-spawned the pre-fix, un-`MSYS_NO_PATHCONV`'d daemon behind the mangled-`mio-sshd` failure
// (docs/features/podman-exec-transport/02_dev.md, Resolved Decision 5).
export function listMutagenDaemons(): MutagenDaemonInfo[] {
  if (process.platform !== "win32") return [];
  const out = spawnSync(
    "powershell",
    [
      "-NoProfile",
      "-Command",
      "Get-CimInstance Win32_Process -Filter \"name like '%mutagen%'\" | " +
        "Where-Object { $_.CommandLine -like '*daemon run*' } | " +
        "ForEach-Object { \"$($_.ProcessId)`t$($_.CreationDate.ToString('o'))\" }",
    ],
    { encoding: "utf8", shell: false },
  );
  if (out.status !== 0 || !out.stdout) return [];
  return out.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [pid, started] = line.split("\t");
      return { pid: Number(pid), started: started || "unknown" };
    });
}

/** Two-way-resolved between a local directory (alpha) and an `alias:path` remote (beta). */
export function syncCreate(name: string, alpha: string, beta: string): void {
  mutagen(["sync", "terminate", name]); // idempotent across runs; ignore "no such session"
  const out = mutagen(["sync", "create", `--name=${name}`, "--sync-mode=two-way-resolved", alpha, beta]);
  if (out.status !== 0) {
    throw new Error(`mutagen sync create failed: ${out.stderr || out.stdout}`);
  }
}

/** Blocks until reconcile finishes, so assertions do not race the watcher's debounce. */
export function syncFlush(name: string): void {
  const out = mutagen(["sync", "flush", name]);
  if (out.status !== 0) {
    throw new Error(`mutagen sync flush failed: ${out.stderr || out.stdout}`);
  }
}

export function syncTerminate(name: string): void {
  mutagen(["sync", "terminate", name]);
}

// Mirrors the MUTAGEN_DATA_DIRECTORY the app sets. Helpers that touch the app's sessions must pass
// it, or the CLI talks to a different daemon than the app. Derived from the slug-keyed app-data
// root the launcher hands the app via MIO_APP_DATA_DIR (src-tauri/src/paths.rs), not from
// %APPDATA%/<bundle identifier> — that is where the app writes only when the override is unset.
const APP_MUTAGEN_DIR = path.join(APP_DATA_ROOT, "mutagen");

/** Combined stdout+stderr of `mutagen forward list`, or empty when the session does not exist. */
export function forwardList(name: string): string {
  const out = spawnSync(ensureMutagen(), ["forward", "list", name], {
    encoding: "utf8",
    shell: false,
    env: { ...process.env, MUTAGEN_DATA_DIRECTORY: APP_MUTAGEN_DIR },
  });
  return ((out.stdout ?? "") + (out.stderr ?? "")).trim();
}

// Names are load-bearing: the startup sweep must terminate the orphan's prefix and every legacy
// `terminal-` session, and leave the other alone (docs/features/agent-web-ui/03_e2e.md,
// docs/features/native-terminal/02_dev.md, Resolved Decision 13).
export const SWEEP_ORPHAN_SESSION = "agentweb-e2e-orphan-sweep";
export const SWEEP_LEGACY_TERMINAL_SESSION = "terminal-e2e-legacy-sweep";
export const SWEEP_KEEP_SESSION = "mio-e2e-keep-sweep";

/** Seam for planting sessions in the app's private daemon before the app process spawns. */
export function forwardCreate(name: string, source: string, dest: string): void {
  const env = { ...process.env, MUTAGEN_DATA_DIRECTORY: APP_MUTAGEN_DIR };
  spawnSync(MUTAGEN_BIN, ["forward", "terminate", name], { encoding: "utf8", shell: false, env });
  const out = spawnSync(MUTAGEN_BIN, ["forward", "create", `--name=${name}`, source, dest], {
    encoding: "utf8",
    shell: false,
    env,
  });
  if (out.status !== 0) {
    throw new Error(`mutagen forward create ${name} failed: ${out.stderr || out.stdout}`);
  }
}

/** Best-effort, like syncTerminate. */
export function forwardTerminate(name: string): void {
  spawnSync(MUTAGEN_BIN, ["forward", "terminate", name], {
    encoding: "utf8",
    shell: false,
    env: { ...process.env, MUTAGEN_DATA_DIRECTORY: APP_MUTAGEN_DIR },
  });
}

// Aliases exist because Mutagen's scp-style URLs cannot carry a port and the Podman machine's SSH
// port is dynamic. Marker-delimited so a rewrite never disturbs the user's own config.
const SSH_CONFIG = path.join(os.homedir(), ".ssh", "config");

export interface SshEndpoint {
  host: string;
  port: string | number;
  user: string;
  identity: string;
}

function markers(alias: string): [string, string] {
  return [`# >>> mio-e2e ${alias} >>>`, `# <<< mio-e2e ${alias} <<<`];
}

function stripBlock(text: string, alias: string): string {
  const [begin, end] = markers(alias);
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  let inside = false;
  for (const line of lines) {
    if (line.trim() === begin) { inside = true; continue; }
    if (line.trim() === end) { inside = false; continue; }
    if (!inside) out.push(line);
  }
  return out.join("\n");
}

export function writeSshAlias(alias: string, { host, port, user, identity }: SshEndpoint): void {
  fs.mkdirSync(path.dirname(SSH_CONFIG), { recursive: true });
  const existing = fs.existsSync(SSH_CONFIG) ? fs.readFileSync(SSH_CONFIG, "utf8") : "";
  const [begin, end] = markers(alias);
  const block = [
    begin,
    `Host ${alias}`,
    `    HostName ${host}`,
    `    Port ${port}`,
    `    User ${user}`,
    `    IdentityFile ${identity}`,
    "    IdentitiesOnly yes",
    "    StrictHostKeyChecking accept-new",
    end,
  ].join("\n");
  const base = stripBlock(existing, alias).replace(/\s+$/, "");
  fs.writeFileSync(SSH_CONFIG, `${base}\n${block}\n`, "ascii");
}

export function removeSshAlias(alias: string): void {
  if (!fs.existsSync(SSH_CONFIG)) return;
  const stripped = stripBlock(fs.readFileSync(SSH_CONFIG, "utf8"), alias).replace(/\s+$/, "");
  fs.writeFileSync(SSH_CONFIG, stripped ? `${stripped}\n` : "", "ascii");
}
