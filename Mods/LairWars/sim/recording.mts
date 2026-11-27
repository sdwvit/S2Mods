import { execFileSync } from "node:child_process";
import fs from "node:fs";
import zlib from "node:zlib";
import { regionTier } from "../regionTiers.mts";
import { loadRelations, type WorldLair } from "./world.mts";
import { EXPANDING_FACTIONS } from "../openLairs.mts";

/**
 * A world taken from a Living Zone Tracker session recording (session_logs/session_<t>.zip): the lairs, owners,
 * capacities and populations at the session start, and what happened during it (for calibration).
 *
 * Capacities are the recorded ones and stay with the lair when its owner changes (the recording can't say what the
 * new owner's block holds). Rule values of the build that was played go in `overrides`.
 */
export type Observed = {
  hours: number;
  captures: number;
  refills: number;
  capturesPerHour: number;
  popAfterCapture: number[];
  /** jsonl recordings: lairs held per faction group at the start and the end, and captures won / lost per group. */
  start?: Record<string, number>;
  end?: Record<string, number>;
  took?: Record<string, number>;
  lost?: Record<string, number>;
};

const read = (zip: string, name: string) =>
  execFileSync("unzip", ["-p", zip, name], { maxBuffer: 1 << 30 }).toString("utf8");

export async function loadRecording(zip: string, overrides: Record<string, number> = {}) {
  const relations = await loadRelations();
  const initial = JSON.parse(read(zip, "initial.json"));
  const lairs: WorldLair[] = [];
  const caps: Record<string, number> = {};
  for (const [id, l] of Object.entries<any>(initial.lairs)) {
    if (!l.owner) continue;
    caps[id] = l.capacity;
    lairs.push({
      id,
      x: l.x,
      y: l.y,
      region: 1,
      prototype: id,
      owner: relations.canon(l.owner),
      capturable: true,
      active: l.active !== false && l.capacity > 0,
      wild: false,
      pop: l.population,
    });
  }

  // What the session recorded: captures and refills, over its length.
  let t0 = 0;
  let t1 = 0;
  let captures = 0;
  let refills = 0;
  const popAfterCapture: number[] = [];
  const pop: Record<string, number> = Object.fromEntries(
    Object.entries<any>(initial.lairs).map(([k, l]) => [k, l.population]),
  );
  for (const line of read(zip, "actions.jsonl").split("\n")) {
    if (!line) continue;
    const a = JSON.parse(line);
    t0 ||= a.t;
    t1 = a.t;
    if (a.type !== "lair/changed") continue;
    const ch = a.payload.changes;
    if ("owner" in ch) {
      captures++;
      popAfterCapture.push(ch.population ?? pop[a.payload.uid]);
    }
    if ("population" in ch) {
      if (ch.population > (pop[a.payload.uid] ?? 0)) refills++;
      pop[a.payload.uid] = ch.population;
    }
  }
  const hours = (t1 - t0) / 3600;
  const observed: Observed = {
    hours,
    captures,
    refills,
    capturesPerHour: captures / hours,
    popAfterCapture,
  };

  const world = {
    lairs,
    capacity: (sid: string) => caps[sid] ?? 0,
    missingSizes: new Set<string>(),
    ...relations,
    expanding: new Set(EXPANDING_FACTIONS),
    overrides,
  };
  return { world, observed };
}

/**
 * A Living Zone Tracker recording in the current layout (session_<id>.jsonl.gz, see the tracker's
 * session_recorder.py), cut into segments at save loads (every lair removed and added again).
 *
 * World: every recorded lair with a capacity. A lair without an owner (emptied) starts empty under its vanilla owner.
 * A capture is an owner change to a faction group other than the lair's last holder (into an empty lair or a battle
 * win); an emptied lair that the same group fills again is a refill. Region tiers come from the position.
 */
export async function loadSegments(file: string, overrides: Record<string, number> = {}) {
  if (!file.endsWith(".jsonl.gz")) return [await loadRecording(file, overrides)];
  const relations = await loadRelations();
  const lines = zlib.gunzipSync(fs.readFileSync(file)).toString("utf8").split("\n");
  type L = { owner: string | null; owner_group: string | null; population: number; capacity: number; x: number; y: number; active?: boolean; vanilla_owner?: string; prototype?: string; added_by?: string | null };
  const lairs: Record<string, L> = {};
  const segments: Array<Awaited<ReturnType<typeof loadRecording>>> = [];
  let seg: null | { t0: number; t1: number; world: any; observed: Observed; last: Record<string, string | null> } = null;
  const groupOf = (l: L) => (l.owner ? relations.group(relations.canon(l.owner)) : null);
  const count = () => {
    const c: Record<string, number> = {};
    for (const l of Object.values(lairs)) {
      const g = groupOf(l);
      if (g) c[g] = (c[g] ?? 0) + 1;
    }
    return c;
  };
  const open = (t: number) => {
    const caps: Record<string, number> = {};
    const world: WorldLair[] = [];
    const last: Record<string, string | null> = {};
    for (const [id, l] of Object.entries(lairs)) {
      last[id] = groupOf(l);
      const owner = l.owner ?? l.vanilla_owner;
      if (!owner || !(l.capacity > 0)) continue;
      caps[id] = l.capacity;
      world.push({
        id,
        x: l.x,
        y: l.y,
        region: regionTier(l.x * 100, l.y * 100),
        prototype: id,
        owner: relations.canon(owner),
        capturable: true,
        active: l.active !== false,
        wild: l.added_by === "LairWars",
        pop: l.owner ? l.population : 0,
      });
    }
    seg = {
      t0: t,
      t1: t,
      last,
      observed: { hours: 0, captures: 0, refills: 0, capturesPerHour: 0, popAfterCapture: [], start: count(), took: {}, lost: {} },
      world: {
        lairs: world,
        capacity: (sid: string) => caps[sid] ?? 0,
        missingSizes: new Set<string>(),
        ...relations,
        expanding: new Set(EXPANDING_FACTIONS),
        overrides,
      },
    };
  };
  const close = () => {
    if (!seg) return;
    const o = seg.observed;
    o.hours = (seg.t1 - seg.t0) / 3600;
    o.capturesPerHour = o.captures / Math.max(o.hours, 1e-9);
    o.end = count();
    if (o.hours > 0) segments.push({ world: seg.world, observed: o });
    seg = null;
  };
  for (const line of lines) {
    if (!line) continue;
    let a: any;
    try {
      a = JSON.parse(line);
    } catch {
      continue; // a cut-off last line
    }
    if (seg && a.t) seg.t1 = a.t;
    if (a.type === "init" && Object.keys(a.lairs).length) {
      Object.assign(lairs, a.lairs);
      open(a.t);
    } else if (a.type === "lair/removed") {
      close();
      delete lairs[a.payload.uid];
    } else if (a.type === "lair/added") {
      lairs[a.payload.uid] = a.payload.lair; // a save loading: the segment opens on the first change after it
    } else if (a.type === "lair/changed") {
      const l = lairs[a.payload.uid];
      if (!l) continue;
      const ch = a.payload.changes;
      if (!seg && Object.keys(lairs).length >= 1000) open(a.t);
      if (seg && "owner" in ch) {
        const g = ch.owner ? relations.group(relations.canon(ch.owner)) : null;
        const before = seg.last[a.payload.uid];
        if (g && g !== before) {
          const o = seg.observed;
          o.captures++;
          o.took![g] = (o.took![g] ?? 0) + 1;
          if (before) o.lost![before] = (o.lost![before] ?? 0) + 1;
          o.popAfterCapture.push(ch.population ?? l.population);
        } else if (g && g === before && !l.owner) seg.observed.refills++;
        if (g) seg.last[a.payload.uid] = g;
      }
      Object.assign(l, ch);
    }
  }
  close();
  return segments;
}
