/**
 * In-game end-to-end test for the Depot and Flea Market guides. Needs the game running with NodeBridge
 * (127.0.0.1:47811). Run: node src/e2e/run.mts Mods/MoreGuidesDestinations/e2e/guides.e2e.mts
 * E2E_NO_RESTART=1 keeps the running game; E2E_EMISSION=1 adds the emission test; E2E_TRAVEL=1 adds the trip
 * (moves the player to Rostok).
 *
 * Each check reads the unit list once: a duplicate fails at once, only a missing guide (still spawning) is waited
 * for (20 s), and the position is polled (30 s) only while he stands off his spot. About 1 min without the opt-ins.
 *
 * Not covered here (no NodeBridge money endpoint), check by hand: the trip takes money (fixed 2026-11-29 by writing
 * DiscountCoefficients on the mod tables; confirmed in game the same day).
 */
import { test, expect, dist2d, type Fixtures, type Pos } from "../../../src/e2e/runner.mts";
import { E2E_GUIDES } from "../guides.mts";

/** A guide's unit position sits within this of his contextual-action spot (cm). */
const ON_SPOT = 250;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const every = (npc: Fixtures["npc"]) => (npc.fast() ? 2_000 : 500);
const guide = (key: string) => E2E_GUIDES.find((g) => g.key === key)!;

/** Stand next to the spot (NPCs far from the player are offline), then read `unit`'s copies, waiting up to 20 s for one. */
/** Radius for XSetRelationsInRadius after each teleport (cm). */
const NEUTRAL_RADIUS = 10_000;

async function goTo({ game, npc }: Fixtures, unit: string, pos: Pos) {
  await game.cmd(`XTeleportTo ${pos.x + 300} ${pos.y} ${pos.z + 150}`);
  await sleep(2_000);
  // Vanilla makes the Depot bandits (the crew's faction) enemies until E03 (Garbage_L_Depo_Camp_DepoBandits_Hostile),
  // and a hostile crew leaves its spots to fight. Everyone within 100 m turns neutral to the player for the test.
  await game.cmd(`XSetRelationsInRadius ${NEUTRAL_RADIUS} 0`);
  const end = Date.now() + 20_000;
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

test.describe("MoreGuidesDestinations: placed guides", () => {
  test.beforeAll(async ({ game }) => {
    if (!process.env.E2E_NO_RESTART) await game.restart();
    // A fresh prologue game in campaign slot 3 each run (nothing to clean up); --keep-save loads the last save.
    if (process.env.E2E_KEEP_SAVE) await game.loadLastSave();
    else await game.newGame(3);
  });

  for (const { key } of E2E_GUIDES) {
    test(`${key}: exactly one, on his spot`, async (f) => {
      const { unit, pos } = guide(key);
      // The Depot guide sheltered in a tunnel during an emission and stayed (2026-11-29); the stay goal now
      // ignores emissions and is re-sent on every load.
      await expectOneOnSpot(f.npc, unit, pos, await goTo(f, unit, pos));
    });
  }

  test("guides hold their spots through an emission", async (f) => {
    test.skip(!process.env.E2E_EMISSION, "set E2E_EMISSION=1 (takes several minutes)");
    await f.game.cmd("XStartEmission");
    await sleep(5 * 60_000);
    for (const { unit, pos } of E2E_GUIDES) await expectOneOnSpot(f.npc, unit, pos, await goTo(f, unit, pos));
  });

  test("the Depot guide takes you to the Flea Market", async ({ game, npc, dialog, player }) => {
    test.skip(!process.env.E2E_TRAVEL, "set E2E_TRAVEL=1 (moves the player)");
    const { unit, pos } = guide("DepotGuide");
    await game.cmd(`XTeleportTo ${pos.x + 150} ${pos.y} ${pos.z + 100}`);
    await game.cmd(`XSetRelationsInRadius ${NEUTRAL_RADIUS} 0`); // a hostile guide won't talk
    // The guide charges a fare (rank x reputation): a new game's Skif can't afford any destination, and the
    // replies can't be selected then (user, 2026-11-29).
    await game.cmd("XAddMoneyToPlayer 100000");
    const [g] = await npc.allBySid(unit);
    const before = await player.pos();
    await dialog.talkTo(g);
    await dialog.chooseMatching(/TravelTopic/);
    // A new game offers only nearby destinations (no Rostok, e2e 2026-11-29); the Flea Market is ~330 m away (positions in cm).
    await dialog.chooseMatching(/^sid_locations_loc_02_flea_market_name_41$/);
    await expect.poll(async () => dist2d(await player.pos(), before), { timeout: 60_000 }).toBeGreaterThan(20_000);
  });
});
