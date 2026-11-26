import fs from "node:fs/promises";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { randomUUID } from "node:crypto";
import { logger } from "./logger.mts";

// S2_SDK_LOCK_DIR: only for exercising the lock without touching the real one (tests).
const SDK_MUTATION_LOCK_DIR =
  process.env.S2_SDK_LOCK_DIR ?? path.join(os.tmpdir(), "s2mods-sdk-mutation.lock");
const SDK_MUTATION_LOCK_INFO = path.join(SDK_MUTATION_LOCK_DIR, "owner.json");
const SDK_MUTATION_WAIT_MS = 1000;
/**
 * Has to exceed the longest operation the lock guards, which is a cook (~22 min, ~43 for a split
 * mod). At the old 5 min a second publisher stole the lock out from under a running cook and
 * started its own concurrently - the exact double-cook the lock exists to prevent. Press Y to
 * force-release earlier when the holder really is dead.
 */
const SDK_MUTATION_FORCE_RELEASE_MS = 60 * 60 * 1000;

let localDepth = 0;

/**
 * Marks every process this run starts. Wine/Proton children of a cook are reparented to init, so the
 * holder's process tree does not find them; they do inherit the environment, so a token in it does.
 * Set once per run (child node scripts of the same run inherit it and share the token).
 */
const TOKEN_ENV = "S2_SDK_LOCK_TOKEN";
const runToken = (process.env[TOKEN_ENV] ??= randomUUID());

type LockOwner = {
  pid: number;
  label: string;
  startedAt: string;
  /** S2_MOD of the holder; a new run for the same mod takes the lock over. */
  mod?: string;
  cwd?: string;
  token?: string;
  /** /proc/<pid>/stat start time, so a reused pid is never mistaken for the holder. */
  pidStart?: string;
};

/** Processes that must survive a takeover even if they somehow carry the token. */
const NEVER_KILL =
  /(^|[\\/])wineserver$|(^|[\\/])steam(\.sh)?( |$)|steamwebhelper|Stalker2-Win64-Shipping|Stalker2ModEditor-Win64-Shipping\.exe(?!.*-run=)/;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function tryAcquireLock(label: string) {
  try {
    await fs.mkdir(SDK_MUTATION_LOCK_DIR);
    const owner: LockOwner = {
      pid: process.pid,
      label,
      startedAt: new Date().toISOString(),
      mod: process.env.S2_MOD,
      cwd: process.cwd(),
      token: runToken,
      pidStart: procStartTime(process.pid) ?? undefined,
    };
    await fs.writeFile(SDK_MUTATION_LOCK_INFO, JSON.stringify(owner, null, 2), "utf8");
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      return false;
    }
    throw error;
  }
}

function procStartTime(pid: number): string | null {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
    return stat.slice(stat.lastIndexOf(")") + 2).split(" ")[19] ?? null; // field 22, starttime
  } catch {
    return null;
  }
}

function procText(pid: number, file: "cmdline" | "environ"): string | null {
  try {
    return readFileSync(`/proc/${pid}/${file}`, "utf8");
  } catch {
    return null;
  }
}

function holderAlive(owner: LockOwner) {
  const start = procStartTime(owner.pid);
  return start !== null && (!owner.pidStart || start === owner.pidStart);
}

/** Live processes started by the holder's run: its own pid plus everything carrying its token. */
function holderProcesses(owner: LockOwner): number[] {
  const pids = new Set<number>();
  if (holderAlive(owner)) pids.add(owner.pid);
  if (owner.token) {
    const needle = `${TOKEN_ENV}=${owner.token}\0`;
    for (const name of readdirSync("/proc")) {
      const pid = Number(name);
      if (!Number.isInteger(pid) || pid === process.pid) continue;
      if (procText(pid, "environ")?.includes(needle)) pids.add(pid);
    }
  }
  for (const pid of pids) {
    const cmd = (procText(pid, "cmdline") ?? "").replaceAll("\0", " ").trim();
    if (pid === process.pid || pid === process.ppid || NEVER_KILL.test(cmd)) pids.delete(pid);
  }
  return [...pids];
}

/**
 * SIGTERM everything, then SIGKILL stragglers. The holder (a node script) gets up to 60 s: its
 * SIGTERM handler may still be restoring the SDK GameData tree that trim-gamedata moved aside, and a
 * SIGKILL there would leave the kit half-trimmed. Wine cook processes get 10 s.
 */
async function stopProcesses(pids: number[], holderPid: number) {
  const signal = (pid: number, sig: NodeJS.Signals) => {
    try {
      process.kill(pid, sig);
    } catch {
      /* already gone */
    }
  };
  const alive = (list: number[]) => list.filter((pid) => procStartTime(pid) !== null);
  const others = pids.filter((pid) => pid !== holderPid);
  pids.forEach((pid) => signal(pid, "SIGTERM"));
  for (let i = 0; i < 20 && alive(others).length; i++) await sleep(500);
  alive(others).forEach((pid) => signal(pid, "SIGKILL"));
  if (pids.includes(holderPid)) {
    for (let i = 0; i < 120 && alive([holderPid]).length; i++) await sleep(500);
    alive([holderPid]).forEach((pid) => signal(pid, "SIGKILL"));
  }
}

async function readOwner(): Promise<LockOwner | null> {
  try {
    return JSON.parse(await fs.readFile(SDK_MUTATION_LOCK_INFO, "utf8")) as LockOwner;
  } catch {
    return null;
  }
}

/**
 * Clears the lock without asking when that is safe:
 * - the holder is a run for the same S2_MOD (a restarted cook): stop that run's processes, take over;
 * - the holder is dead: stop whatever its run left behind (orphaned Wine cook processes), take over.
 * Locks written before the token existed, and live holders for another mod, keep the old wait/Y flow.
 */
async function takeOverIfSafe(label: string): Promise<boolean> {
  if (process.platform !== "linux") return false;
  const owner = await readOwner();
  if (!owner?.token) return false;
  const alive = holderAlive(owner);
  const sameMod = !!owner.mod && owner.mod === process.env.S2_MOD;
  if (alive && !sameMod) return false;
  const pids = holderProcesses(owner);
  logger.log(
    `[sdk-lock] ${alive ? `restarting: stopping ${owner.label} for ${owner.mod}` : `holder ${owner.pid} (${owner.label}) is gone`}` +
      `; stopping ${pids.length} process(es) of its run before ${label}`,
  );
  await stopProcesses(pids, owner.pid);
  await releaseLock();
  return true;
}

async function waitForLock(label: string) {
  let cycle = 0;
  let yPressed = false;

  const onData = (chunk: Buffer) => {
    if (chunk.toString().trim().toLowerCase() === "y") {
      yPressed = true;
    }
  };

  const tty = process.stdin.isTTY;
  if (tty) {
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  }

  try {
    while (!(await tryAcquireLock(label))) {
      if (await takeOverIfSafe(label)) continue;
      logger.log(
        `[sdk-lock] waiting for SDK/game mutation lock before ${label}` +
          (tty ? " (press Y to force-release)" : ` (rm -rf ${SDK_MUTATION_LOCK_DIR} to release)`),
      );
      await sleep(SDK_MUTATION_WAIT_MS);
      cycle++;
      if (yPressed || cycle * SDK_MUTATION_WAIT_MS > SDK_MUTATION_FORCE_RELEASE_MS) {
        logger.log(`[sdk-lock] force-releasing lock before ${label}`);
        await releaseLock();
        yPressed = false;
        cycle = 0;
      }
    }
  } finally {
    if (tty) {
      process.stdin.removeListener("data", onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
    }
  }
}

async function releaseLock() {
  await fs.rm(SDK_MUTATION_LOCK_DIR, { recursive: true, force: true });
}

export async function withSdkMutationLock<T>(label: string, fn: () => Promise<T> | T) {
  if (localDepth > 0) {
    localDepth += 1;
    try {
      return await fn();
    } finally {
      localDepth -= 1;
    }
  }

  await waitForLock(label);
  localDepth = 1;
  logger.log(`[sdk-lock] acquired for ${label}`);
  try {
    return await fn();
  } finally {
    localDepth = 0;
    await releaseLock();
    logger.log(`[sdk-lock] released for ${label}`);
  }
}
