/**
 * In-game e2e runner. Usage:
 *   pnpm e2e [specs | mod names | dirs ...] [--grep <regex>] [--no-restart] [--no-godmode] [--keep-save] [--reuse-game] [--no-retry] [--list] [--bail] [--timeout <s>]
 * No targets = every Mods/<Mod>/e2e/*.e2e.mts. A mod name (MutantLootReputation) = that mod's specs.
 * Env still works: E2E_GREP=<regex>, E2E_NO_RESTART=1, E2E_NO_GODMODE=1 (by default the runner turns on
 * `XSetFactionGodMode Player 1` once in play), E2E_KEEP_SAVE=1 (specs that start a fresh game in slot 3 load the
 * last save instead), E2E_REUSE_GAME=1 (--reuse-game: already in play, keep the loaded world, no restart or new game), E2E_NO_RETRY=1
 * (--no-retry: a failed test or setup is reported as is, with no fresh game or game restart to retry it).
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { brokenReason, suites, fixtures, SkipError, setLoadingFile, snapshot, closeDialog, probe, gameRunning, BRIDGE, TRACKER, type Suite } from "./runner.mts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const MODS = path.join(ROOT, "Mods");

// ---------- args ----------

const targets: string[] = [];
let grepSrc = process.env.E2E_GREP ?? "";
let list = false,
  bail = false,
  testTimeoutS = 600;
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const val = () => {
    const v = argv[++i];
    if (v === undefined) usage(`${a} needs a value`);
    return v;
  };
  if (a === "--grep" || a === "-g") grepSrc = val();
  else if (a === "--no-restart") process.env.E2E_NO_RESTART = "1";
  else if (a === "--no-godmode") process.env.E2E_NO_GODMODE = "1";
  else if (a === "--keep-save") process.env.E2E_KEEP_SAVE = "1";
  else if (a === "--reuse-game") process.env.E2E_REUSE_GAME = "1";
  else if (a === "--no-retry") process.env.E2E_NO_RETRY = "1";
  else if (a === "--list") list = true;
  else if (a === "--bail") bail = true;
  else if (a === "--timeout") testTimeoutS = Number(val());
  else if (a === "-h" || a === "--help") usage();
  else if (a.startsWith("-")) usage(`unknown flag ${a}`);
  else targets.push(a);
}

function usage(err?: string): never {
  if (err) console.error(err);
  console.error("usage: pnpm e2e [specs | mod names | dirs ...] [--grep <regex>] [--no-restart] [--no-godmode] [--keep-save] [--reuse-game] [--no-retry] [--list] [--bail] [--timeout <s>]");
  process.exit(2);
}

const specsIn = (dir: string) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".e2e.mts")).map((f) => path.join(dir, f))
    : [];

function resolveTarget(t: string): string[] {
  if (fs.existsSync(t)) return fs.statSync(t).isDirectory() ? specsIn(t) : [path.resolve(t)];
  const mod = path.join(MODS, t);
  if (fs.existsSync(mod)) return specsIn(path.join(mod, "e2e"));
  usage(`no spec file, directory or mod named ${t}`);
}

const files = targets.length
  ? targets.flatMap(resolveTarget)
  : fs.readdirSync(MODS).flatMap((m) => specsIn(path.join(MODS, m, "e2e")));
if (!files.length) usage("no *.e2e.mts specs found");

for (const f of files) {
  setLoadingFile(path.relative(ROOT, f));
  await import(pathToFileURL(f).href);
}

// ---------- filter ----------

const grep = grepSrc ? new RegExp(grepSrc) : null;
const anyOnly = suites.some((s) => s.tests.some((t) => t.only));
for (const s of suites) s.tests = s.tests.filter((tc) => (!anyOnly || tc.only) && (!grep || grep.test(`${s.name} > ${tc.name}`)));
const active = suites.filter((s) => s.tests.length);
const total = active.reduce((n, s) => n + s.tests.length, 0);

if (list) {
  for (const s of active) {
    console.log(`${s.file}${s.name ? `  ${s.name}` : ""}`);
    for (const t of s.tests) console.log(`  - ${t.name}`);
  }
  console.log(`\n${total} test(s)`);
  process.exit(0);
}
if (!total) usage(`no tests match${grep ? ` --grep ${grep}` : ""}`);

// ---------- preflight ----------

const [bridgeUp, trackerUp] = await Promise.all([probe("bridge"), probe("tracker")]);
const running = gameRunning();
console.log(`game ${running ? "running" : "not running"} · NodeBridge ${bridgeUp ? "up" : "down"} · tracker ${trackerUp ? "up" : "down"}${process.env.E2E_NO_RESTART ? " · no restart" : ""}`);
if (process.env.E2E_NO_RESTART && !bridgeUp) {
  console.error(`--no-restart needs the game running with NodeBridge on ${BRIDGE}`);
  process.exit(2);
}
if (!trackerUp) console.log(`  warning: Living Zone Tracker not on ${TRACKER}; relation checks will fail`);

// ---------- run ----------

type Result = "pass" | "fail" | "skip";
const results: { suite: string; test: string; result: Result; error?: string }[] = [];
const secs = (t: number) => `${((Date.now() - t) / 1000).toFixed(1)}s`;
const started = Date.now();

/** Spec file:line of the failing call, from the stack. */
function where(e: unknown): string {
  const line = String((e as Error)?.stack ?? "")
    .split("\n")
    .find((l) => l.includes(".e2e.mts"));
  const m = line && /([^/\s(]+\.e2e\.mts:\d+)/.exec(line);
  return m ? ` at ${m[1]}` : "";
}

async function withTimeout(p: Promise<void> | void, label: string) {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      p,
      new Promise<never>((_, rej) => (timer = setTimeout(() => rej(new Error(`${label} exceeded ${testTimeoutS}s`)), testTimeoutS * 1000))),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function reportFailure(label: string, t: number, e: unknown) {
  console.log(`  FAIL ${label} (${secs(t)})${where(e)}\n       ${(e as Error)?.message ?? e}`);
  console.log(`       state: ${await snapshot()}`);
  const cleaned = await closeDialog();
  if (cleaned) console.log(`       cleanup: ${cleaned}`);
}

async function runHooks(hooks: Suite["beforeAll"], label: string): Promise<Error | null> {
  for (const h of hooks) {
    const t = Date.now();
    try {
      await withTimeout(h(fixtures), label);
    } catch (e) {
      await reportFailure(label, t, e);
      return e as Error;
    }
  }
  return null;
}

function summary() {
  const n = (r: Result) => results.filter((x) => x.result === r).length;
  const failed = results.filter((x) => x.result === "fail");
  if (failed.length) {
    console.log("\nFailed:");
    for (const f of failed) console.log(`  ${f.suite ? `${f.suite} > ` : ""}${f.test}\n    ${f.error}`);
  }
  const notRun = total - results.length;
  console.log(`\n${n("pass")} passed, ${n("fail")} failed, ${n("skip")} skipped${notRun ? `, ${notRun} not run` : ""} (${secs(started)})`);
  return n("fail");
}

process.on("SIGINT", () => {
  console.log("\ninterrupted");
  summary();
  process.exit(130);
});

let stop = false;
for (const s of active) {
  if (stop) break;
  console.log(`\n${s.name || "(top level)"}  ${s.file}`);
  let hookErr = await runHooks(s.beforeAll, "beforeAll");
  // Setup failed: retry, escalating. First a fresh game from the main menu (newGame finds its way there from any
  // menu state), then a full graceful game restart (a game frozen on a white frame still answers the bridge but
  // takes no input, e2e 2026-11-29). A broken game or bridge goes straight to the restart.
  // Steam waiting on its launch dialog needs a person; retries only queue more launches behind it.
  const needsPerson = (e: unknown) => /Steam is waiting for a click/.test(String((e as Error)?.message ?? e));
  if (hookErr && needsPerson(hookErr)) stop = true;
  const noRetry = !!process.env.E2E_NO_RETRY;
  for (let tries = 1; hookErr && !list && !stop && !noRetry && tries <= 2; tries++) {
    const why = await brokenReason();
    const restart = !!why || tries === 2;
    console.log(`  retrying beforeAll (${tries}/2)${restart ? ` after a game restart${why ? ` (${why})` : ""}` : ""}`);
    try {
      await closeDialog();
      if (restart) await fixtures.game.recover(); // restart + fresh game; the hooks then reuse it
      hookErr = await runHooks(s.beforeAll, `beforeAll (retry ${tries})`);
    } catch (e) {
      console.log(`  retry failed: ${(e as Error).message}`);
      if (needsPerson(e)) stop = true;
    }
  }
  for (const tc of s.tests) {
    if (stop) break;
    if (hookErr) {
      results.push({ suite: s.name, test: tc.name, result: "fail", error: `beforeAll failed: ${hookErr.message}` });
      console.log(`  FAIL ${tc.name} (beforeAll failed)`);
      continue;
    }
    const t = Date.now();
    const attempt = async () => {
      for (const h of s.beforeEach) await withTimeout(h(fixtures), "beforeEach");
      await withTimeout(tc.fn(fixtures), "test");
    };
    try {
      try {
        await attempt();
      } catch (e) {
        // Critical failure (a step failed after its retries): run the whole test again from a fresh game, from the
        // main menu first, then after a full graceful game restart. A broken game or bridge goes straight to that.
        if (e instanceof SkipError || noRetry) throw e;
        let last: unknown = e;
        for (let tries = 1; tries <= 2; tries++) {
          const why = await brokenReason();
          const restart = !!why || tries === 2;
          console.log(`  restarting "${tc.name}" (${tries}/2) from ${restart ? `a restarted game${why ? ` (${why})` : ""}` : "the main menu"}: ${(last as Error)?.message ?? last}${where(last)}`);
          try {
            await closeDialog();
            if (restart) await fixtures.game.recover();
            else await fixtures.game.freshStart();
            await attempt();
            last = null;
            break;
          } catch (e2) {
            if (e2 instanceof SkipError) throw e2;
            last = e2;
            if (needsPerson(e2)) {
              stop = true;
              break;
            }
          }
        }
        if (last) throw last;
      }
      results.push({ suite: s.name, test: tc.name, result: "pass" });
      console.log(`  PASS ${tc.name} (${secs(t)})`);
    } catch (e) {
      if (e instanceof SkipError) {
        results.push({ suite: s.name, test: tc.name, result: "skip" });
        console.log(`  SKIP ${tc.name} (${secs(t)})${e.message ? `: ${e.message}` : ""}`);
      } else {
        results.push({ suite: s.name, test: tc.name, result: "fail", error: `${(e as Error)?.message ?? e}${where(e)}` });
        await reportFailure(tc.name, t, e);
        if (bail) stop = true;
      }
    }
    await runHooks(s.afterEach, "afterEach");
  }
  await runHooks(s.afterAll, "afterAll");
}

process.exit(summary() ? 1 : 0);
