import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

/**
 * Fits the unknown expansion rate and combat rule against Living Zone Tracker recordings: replays each recorded
 * session's start (lairs, owners, capacities, populations) for its real length under the rules of the build that was
 * played, and compares captures per hour, the squad size that holds a captured lair and, for jsonl recordings, the
 * lairs each faction group takes and loses (Militaries shown).
 *
 *   node Mods/LairWars/sim/calibrate.mts [--dir "<install>/session_logs"] [--min-hours 0.4] [--seeds 3]
 *   node Mods/LairWars/sim/calibrate.mts --since 2026-11-23 --min-hours 0.1
 *
 * Without --since: the old session_<t>.zip recordings of the 447-lair builds (before the wild lairs: well under the
 * unit cap, so no culling), with those builds' rule values (cap 4000/3900, refill cooldowns 40 s / 120 s).
 * With --since: session_<t>.jsonl.gz recordings written on or after that date, cut at save loads, under the current
 * build's rules and without the attacks back on Militaries (they were played before 2026-11-27).
 */
const { values } = parseArgs({
  options: {
    dir: {
      type: "string",
      default: "/home/sdwvit/MX500-900/SteamLibrary/steamapps/common/Living Zone Tracker/session_logs",
    },
    "min-hours": { type: "string", default: "0.4" },
    seeds: { type: "string", default: "3" },
    since: { type: "string" },
    "fitted-only": { type: "boolean" },
    help: { type: "boolean", short: "h" },
  },
});
if (values.help) {
  console.log(`Usage: node Mods/LairWars/sim/calibrate.mts [options]

  --dir PATH       Living Zone Tracker session_logs folder (default: the local install)
  --min-hours N    skip recordings (segments) shorter than this (default 0.4)
  --seeds N        simulation seeds per recording (default 3)
  --fitted-only    skip the grid, run only the fitted rules
  --since DATE     use the jsonl.gz recordings written on or after DATE (current build) instead of the old zips
  -h, --help       show this help`);
  process.exit(0);
}
// loaded after --help: these imports scan the game cfgs
const { loadSegments } = await import("./recording.mts");
const { simulate } = await import("./simulate.mts");
const { assumed } = await import("./rules.mts");
const { relationRules } = await import("./world.mts");
const SESSION_LOGS = values.dir!;
const MIN_HOURS = Number(values["min-hours"]);
const SEEDS = Number(values.seeds);
const SINCE = values.since ? new Date(values.since).getTime() : undefined;
const OLD_BUILD = {
  triggerExtinction: 4000,
  stopExtinction: 3900,
  partialWipeRefillCooldown: 40,
  fullWipeRefillCooldown: 120,
};
const WATCH = "Militaries";

const sessions = [];
for (const f of fs.readdirSync(SESSION_LOGS).sort()) {
  const file = path.join(SESSION_LOGS, f);
  if (SINCE === undefined ? !f.endsWith(".zip") : !f.endsWith(".jsonl.gz") || fs.statSync(file).mtimeMs < SINCE)
    continue;
  let segs;
  try {
    segs = await loadSegments(file, SINCE === undefined ? OLD_BUILD : {});
  } catch {
    continue; // incomplete recording
  }
  for (const rec of segs) {
    if (rec.observed.hours < MIN_HOURS) continue;
    if (SINCE === undefined && (rec.world.lairs.length < 400 || rec.world.lairs.length > 500)) continue;
    sessions.push({ f, ...rec });
  }
}
if (SINCE !== undefined) relationRules.reverseAttacks = false;
const obsHours = sessions.reduce((s, x) => s + x.observed.hours, 0);
const obsCaps = sessions.reduce((s, x) => s + x.observed.captures, 0);
const obsPop = sessions.flatMap((x) => x.observed.popAfterCapture);
const sum = (k: "took" | "lost", g: string) => sessions.reduce((s, x) => s + (x.observed[k]?.[g] ?? 0), 0);
const median = (a: number[]) => (a.length ? [...a].sort((p, q) => p - q)[a.length >> 1] : NaN);
console.log(
  `Recorded: ${sessions.length} sessions, ${obsHours.toFixed(2)} h, ${obsCaps} captures = ${(obsCaps / obsHours).toFixed(1)}/h, median holders after capture ${median(obsPop)}` +
    (SINCE === undefined
      ? ""
      : `, ${WATCH} took ${(sum("took", WATCH) / obsHours).toFixed(1)}/h lost ${(sum("lost", WATCH) / obsHours).toFixed(1)}/h`),
);
for (const s of sessions)
  console.log(
    `  ${s.f}: ${s.observed.hours.toFixed(2)} h, ${s.observed.captures} captures` +
      (s.observed.start ? `, ${WATCH} ${s.observed.start[WATCH] ?? 0} -> ${s.observed.end?.[WATCH] ?? 0}` : ""),
  );

const grid: Array<Partial<typeof assumed> & { combat?: "vanilla" | "ttk" }> =
  SINCE === undefined
    ? [
        ...[1, 0.3, 0.1].map((p) => ({
          checkUnit: "gameMinutes" as const,
          expansionMode: "perLair" as const,
          expansionChance: p,
        })),
        ...[1, 2].map((n) => ({
          checkUnit: "gameMinutes" as const,
          expansionMode: "global" as const,
          expansionsPerCheck: n,
        })),
        ...[0.0005, 0.0003].map((p) => ({ expansionMode: "perLair" as const, expansionChance: p })),
        ...[0.01, 0.001].map((p) => ({ expansionMode: "perLair" as const, expansionChance: p })),
        ...[1].map((n) => ({ expansionMode: "global" as const, expansionsPerCheck: n })),
        ...[0.01, 0.005, 0.003, 0.002].map((p) => ({ expansionMode: "perFaction" as const, factionChance: p })),
      ]
    : (["ttk", "vanilla"] as const).flatMap((combat) => [
        ...[0.0035, 0.1, 0.15, 0.2, 0.35].map((p) => ({ combat, expansionMode: "perFaction" as const, factionChance: p })),
        ...[0.0003, 0.001, 0.003].map((p) => ({ combat, expansionMode: "perLair" as const, expansionChance: p })),
        ...[1, 3].map((p) => ({ combat, expansionMode: "perFaction" as const, factionChance: 0.15, targetDistancePower: p })),
        ...[4, 30].map((n) => ({ combat, expansionMode: "perFaction" as const, factionChance: 0.15, targetPool: n })),
      ]);
const base = { ...assumed };
function evaluate(g: Partial<typeof assumed>, combat?: "vanilla" | "ttk") {
  Object.assign(assumed, base, g);
  let caps = 0;
  let battles = 0;
  let took = 0;
  let lost = 0;
  const pops: number[] = [];
  for (const s of sessions) {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const r = simulate(s.world as any, {
        days: (s.observed.hours * 3600 * assumed.gameTimeScale) / 86400,
        rankTier: 1,
        seed,
        combat,
      });
      caps += r.counters.captures;
      battles += r.counters.battles;
      for (const e of r.events) {
        if (e.kind === "battle") continue;
        pops.push(r.end.find((l) => l.id === e.lair)!.pop);
        const [from, to] = [r.world.group(e.from), r.world.group(e.to)];
        if (to === WATCH && from !== WATCH) took++;
        if (from === WATCH && to !== WATCH) lost++;
      }
    }
  }
  const n = SEEDS;
  console.log(
    `  ${JSON.stringify({ combat, ...g }).padEnd(80)} captures ${(caps / n / obsHours).toFixed(1).padStart(7)}/h   battles ${(battles / n / obsHours).toFixed(0).padStart(5)}/h   median holders ${median(pops)}` +
      (SINCE === undefined ? "" : `   ${WATCH} took ${(took / n / obsHours).toFixed(1)}/h lost ${(lost / n / obsHours).toFixed(1)}/h`),
  );
  Object.assign(assumed, base);
}
if (!values["fitted-only"]) {
  console.log("\nSimulated (same sessions, same lengths):");
  for (const { combat, ...g } of grid) evaluate(g, combat);
}
if (SINCE !== undefined) {
  console.log("\nFitted rules (rules.mts), vanilla offline combat, without / with the attacks back on Militaries:");
  relationRules.reverseAttacks = false;
  evaluate({}, "vanilla");
  relationRules.reverseAttacks = true;
  evaluate({}, "vanilla");
}
