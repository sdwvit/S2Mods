/**
 * In-game end-to-end test for MoreTraders' fixed crew: the Depot technician, the Flea Market trader and Chernozem's
 * successor. Needs the game running with NodeBridge (127.0.0.1:47811).
 * Run: node src/e2e/run.mts Mods/MoreTraders/e2e/crew.e2e.mts
 * E2E_NO_RESTART=1 keeps the running game; E2E_SOAK=1 adds the 60 s no-respawn watch; E2E_EMISSION=1 adds the
 * emission test (several minutes).
 *
 * Each check reads the unit list once: a duplicate fails at once, only a missing NPC (still spawning) is waited
 * for (20 s), and the position is polled (30 s) only while he stands off his spot. About 1 min without the opt-ins.
 *
 * Not covered here (no NodeBridge endpoint for money, trade stock, upgrades or props), check by hand:
 * the traders' buy rules and 15-item stock, Bohdan upgrading an AK (semenyc_0's list), the chair not moving.
 */
import { test, expect, dist2d, retry, type Fixtures, type Pos } from "../../../src/e2e/runner.mts";
import { E2E_CREW, E2E_CHERNOZEM_UNIT } from "../crew.mts";

/** A seated or standing NPC's unit position sits within this of his contextual-action spot (cm). */
const ON_SPOT = 250;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const every = (npc: Fixtures["npc"]) => (npc.fast() ? 2_000 : 500);
const crew = (key: string) => E2E_CREW.find((c) => c.key === key)!;

/** Stand next to the spot (NPCs far from the player are offline), then read `unit`'s copies, waiting up to 20 s for one. */
/** Radius for XSetRelationsInRadius after each teleport (cm). */
const NEUTRAL_RADIUS = 10_000;

async function goTo({ game, npc }: Fixtures, unit: string, pos: Pos, wait = 20_000) {
  await game.cmd(`XTeleportTo ${pos.x + 300} ${pos.y} ${pos.z + 150}`);
  await sleep(2_000);
  // Vanilla makes the Depot bandits (the crew's faction) enemies until E03 (Garbage_L_Depo_Camp_DepoBandits_Hostile),
  // and a hostile crew leaves its spots to fight. Everyone within 100 m turns neutral to the player for the test.
  await game.cmd(`XSetRelationsInRadius ${NEUTRAL_RADIUS} 0`);
  const end = Date.now() + wait;
  let units = await npc.allBySid(unit);
  while (!units.length && Date.now() < end) {
    await sleep(every(npc));
    units = await npc.allBySid(unit);
  }
  return units;
}

/** Exactly one `unit`, and he reaches his spot within 30 s (polled only while he is off it). */
async function expectOneOnSpot(npc: Fixtures["npc"], unit: string, pos: Pos, units: { pos: Pos }[]) {
  expect(units.length).toBe(1);
  if (dist2d(units[0].pos, pos) < ON_SPOT) return;
  await expect
    .poll(async () => dist2d((await npc.allBySid(unit))[0]?.pos ?? { x: Infinity, y: 0, z: 0 }, pos), { timeout: 30_000, interval: every(npc) })
    .toBeLessThan(ON_SPOT);
}

test.describe("MoreTraders: fixed crew", () => {
  test.beforeAll(async ({ game }) => {
    if (!process.env.E2E_NO_RESTART) await game.restart();
    // A fresh prologue game in campaign slot 3 each run (nothing to clean up); --keep-save loads the last save.
    if (process.env.E2E_KEEP_SAVE) await game.loadLastSave();
    else await game.newGame(3);
  });

  for (const key of ["DepotTechnician", "FleaTrader"]) {
    test(`${key}: exactly one, on his spot`, async (f) => {
      const { unit, pos } = crew(key);
      // Duplicates came from a Repeatable IsCreated/Spawn pair re-spawning him while offline (2026-11-29).
      await expectOneOnSpot(f.npc, unit, pos, await goTo(f, unit, pos));
    });
  }

  // The successor's gate runs on world load: E03_MQ01 not active, Chernozem not alive (either spawn actor), the
  // player more than 50 m from the office. A new game here often has Chernozem dead before play starts (no mod
  // targets him, 2026-11-29), so the gate can pass on the first load; a living one is killed, and a load away from
  // the camp lets the successor in.
  test("Chernozem's successor: comes after Chernozem dies, once the player is away", async (f) => {
    const { unit, pos } = crew("DepotTrader");
    // Never re-run his spawn node (Garbage_L_Depo_Camp_Chernozem): its KillSpawnedObj kills him (e2e 2026-11-29).
    await goTo(f, unit, pos, 0);
    const chernozem = await retry("find Chernozem", async () => {
      const [c] = await f.npc.allBySidWithDead(E2E_CHERNOZEM_UNIT);
      if (!c) throw new Error("no BanditChernozem unit, dead or alive");
      return c;
    }, 5, () => sleep(3_000));
    if (chernozem.alive) {
      expect((await f.npc.allBySid(unit)).length).toBe(0); // not while Chernozem lives
      await f.game.cmd(`XKillNpcByUID ${chernozem.uid}`);
      await sleep(3_000);
      expect((await f.npc.allBySid(unit)).length).toBe(0); // not with the player within 50 m, nor before a load
    }
    if (!(await f.npc.allBySid(unit)).length) {
      const flea = crew("FleaTrader").pos; // ~330 m away (positions in cm)
      await f.game.cmd(`XTeleportTo ${flea.x + 300} ${flea.y} ${flea.z + 150}`);
      await sleep(3_000);
      await f.game.quickReload();
    }
    await expectOneOnSpot(f.npc, unit, pos, await goTo(f, unit, pos));
  });

  test("nobody is spawned twice while the session runs", async ({ npc }) => {
    test.skip(!process.env.E2E_SOAK, "set E2E_SOAK=1 (watches for 60 s)");
    await sleep(60_000);
    for (const { unit } of E2E_CREW) expect((await npc.allBySid(unit)).length).toBeLessThan(2);
  });

  test("the crew holds its spots through an emission", async (f) => {
    test.skip(!process.env.E2E_EMISSION, "set E2E_EMISSION=1 (takes several minutes)");
    await f.game.cmd("XStartEmission");
    await sleep(5 * 60_000);
    for (const { unit, pos } of E2E_CREW) {
      const units = await goTo(f, unit, pos);
      if (!units.length) continue; // the successor before his time
      await expectOneOnSpot(f.npc, unit, pos, units);
    }
  });
});
