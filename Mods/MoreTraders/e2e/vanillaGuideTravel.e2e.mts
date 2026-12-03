/**
 * In-game end-to-end test for STA-133: every vanilla hub guide's Depot and Flea Market routes (added by
 * fastTravel.mts) take the player there. Needs the game running with NodeBridge (127.0.0.1:47811).
 * Run: node src/e2e/run.mts Mods/MoreTraders/e2e/vanillaGuideTravel.e2e.mts
 * --reuse-game keeps the loaded world (no restart, no new game); --no-retry reports a failure without restarting.
 * --grep Volk runs one guide.
 *
 * Late-game guides get their hub quest and spawn node started; a guide that still isn't there is skipped.
 * The Bunker and CNPP tables have no guide NPC (no NPCPrototype names them), so they aren't covered.
 */
import { test, expect, dist2d, type Fixtures, type Pos } from "../../../src/e2e/runner.mts";
import { E2E_ARRIVALS } from "../fastTravel.mts";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const every = (npc: Fixtures["npc"]) => (npc.fast() ? 2_000 : 500);

/**
 * Each vanilla guide: his quest objects (QuestObjPrototypes, by NPCPrototype), his table's home arrival point
 * (FastTravelLocationPrototypes) and the answer suffix his dialog uses (sid_locations_<name>_name_<n>).
 */
const GUIDES: { name: string; units: string[]; home: Pos; suffix: number; quest?: string; spawnNode?: string; topicNode?: string }[] = [
  { name: "Kukuha (Terricon)", units: ["TerriconGuider"], home: { x: 421180, y: 412370, z: 2120 }, suffix: 1 },
  // He has no topics until NoonBase_Hub's Phase2, which is normal (user, 2026-12-03): the test starts only his travel
  // topic's SetDialog node, not the whole phase.
  {
    name: "Mashyna (Asylum)",
    units: ["NoonBaseGuider"],
    home: { x: 478540, y: 526470, z: 340 },
    suffix: 2,
    topicNode: "NoonBase_Hub_SetDialog_NoonBase_Hub_masina_0_TravelTopic",
  },
  { name: "Chervonets (Skadovsk)", units: ["SkadovskGuider"], home: { x: 665202, y: 617990, z: 252 }, suffix: 3 },
  // Volk's unit is NeutralVolk; RookieVillageGuider has no unit in play (e2e 2026-12-03).
  { name: "Volk (Rookie Village)", units: ["NeutralVolk"], home: { x: 445964, y: 657845, z: -2349 }, suffix: 4 },
  { name: "Mukhomor (Chemical Plant)", units: ["NeutralMuhomor"], home: { x: 318986, y: 526376, z: 613 }, suffix: 5 },
  { name: "Marshal (Concrete Plant)", units: ["DutyMarsal"], home: { x: 498260, y: 379420, z: 849 }, suffix: 6 },
  { name: "Lagukha (Rostok)", units: ["FreedomLaguha"], home: { x: 321267, y: 412054, z: 360 }, suffix: 7 },
  { name: "Viktor Koska (Malachite)", units: ["ScientistViktorKoska"], home: { x: 107594, y: 471669, z: 424 }, suffix: 8 },
  { name: "Garik (Yaniv)", units: ["NeutralGarik"], home: { x: 215900, y: 270210, z: 946 }, suffix: 9 },
  // Like Mashyna, he has no travel topic in an early game (user, 2026-12-03): the test starts his SetDialog node.
  {
    name: "Dada Lena (Zalissya)",
    units: ["NeutralDadaLena", "MonolithDadaLena"],
    home: { x: 398700, y: 545500, z: 990 },
    suffix: 10,
    topicNode: "Zalesie_Hub_SetDialog_Zalesie_Hub_dada_lena_0_TravelTopic",
  },
  // Their live units are PripyatGuide and supack_guide_vozatyj_0 (e2e 2026-12-03).
  // Telegraf and Vozatyj aren't in an early game at all (user, 2026-12-03): the test starts their hub quest, its
  // spawn node, then the travel topic's SetDialog node. A spawn node does nothing while its quest isn't running.
  {
    name: "Telegraf (Pripyat)",
    units: ["PripyatGuide", "CorpusTelegraf"],
    home: { x: 232150, y: 159790, z: 1114 },
    suffix: 11,
    quest: "DKEnergetic_Hub",
    spawnNode: "DKEnergetic_Hub_Spawn_HubNPC_DK_Guide",
    topicNode: "DKEnergetic_Hub_SetDialog_Pripyat_Hub_valera_telegraf_0_TravelTopic",
  },
  {
    name: "Vozatyj (Kazkovy)",
    units: ["supack_guide_vozatyj_0"],
    home: { x: 259517, y: 599445, z: 568 },
    suffix: 12,
    quest: "Kazkovy_Hub",
    spawnNode: "Kazkovy_Hub_SpawnObjectNPCMonster_BP_NPC_Vozatiy",
    topicNode: "Kazkovy_Hub_SetDialog_supack_Kazkovy_Hub_supack_vozatyj_0_TravelTopic",
  },
];

/** Radius for XSetRelationsInRadius after each teleport (cm). */
const NEUTRAL_RADIUS = 10_000;
/** The player counts as arrived within this of the route's arrival point (cm). */
const ARRIVED = 3_000;
/** Time to stay at the destination after arriving, so a person watching can see it (ms; E2E_ARRIVAL_PAUSE overrides). */
const ARRIVAL_PAUSE = Number(process.env.E2E_ARRIVAL_PAUSE ?? 5_000);

type Guide = (typeof GUIDES)[number];

/** Teleport to the guide's hub, then find him (up to 30 s while he comes online); null if he isn't in the world. */
async function findGuide({ game, npc }: Fixtures, g: Guide) {
  await game.cmd(`XTeleportTo ${g.home.x} ${g.home.y} ${g.home.z + 150}`);
  await sleep(3_000);
  await game.cmd(`XSetRelationsInRadius ${NEUTRAL_RADIUS} 0`); // a hostile guide won't talk
  if (g.quest) await game.cmd(`XStartQuestBySID ${g.quest}`);
  if (g.spawnNode) await game.cmd(`XStartQuestNodeBySID ${g.spawnNode}`);
  const end = Date.now() + 30_000;
  for (;;) {
    for (const sid of g.units) {
      const [u] = await npc.allBySid(sid);
      if (u) return u;
    }
    if (Date.now() > end) return null;
    await sleep(every(npc));
  }
}

async function travel(f: Fixtures, g: Guide, location: string, arrival: Pos) {
  const guide = await findGuide(f, g);
  test.skip(!guide, `${g.units.join("/")} not in the world (his hub quest hasn't spawned him)`);
  await f.game.cmd(`XTeleportTo ${guide!.pos.x + 150} ${guide!.pos.y} ${guide!.pos.z + 100}`); // the talk needs the player in range
  await f.game.cmd(`XSetRelationsInRadius ${NEUTRAL_RADIUS} 0`);
  await f.game.cmd("XAddMoneyToPlayer 100000"); // enough for any fare
  if (g.topicNode) await f.game.cmd(`XStartQuestNodeBySID ${g.topicNode}`);
  await f.dialog.talkTo(guide!);
  // A guide can stand there with no topics yet: the Noon base guide has none early on, which is normal (user, 2026-12-03).
  const topic = await f.dialog.chooseMatching(/Travel/i).then(() => true, () => false);
  test.skip(!topic, `${g.name} offers no travel topic yet`);
  await f.dialog.choose(`sid_locations_${location}_name_${g.suffix}`);
  await expect.poll(async () => dist2d(await f.player.pos(), arrival), { timeout: 60_000 }).toBeLessThan(ARRIVED);
  // The trip moves the player while its loading screen still shows: wait for the HUD, give a watcher time to see the
  // place, then check he's still there.
  await f.game.waitForHud("the HUD after the trip", 2 * 60_000);
  await sleep(ARRIVAL_PAUSE);
  expect(dist2d(await f.player.pos(), arrival)).toBeLessThan(ARRIVED);
}

test.describe("MoreTraders: vanilla guide routes (STA-133)", () => {
  test.beforeAll(async ({ game }) => {
    if (!process.env.E2E_NO_RESTART) await game.restart();
    if (process.env.E2E_KEEP_SAVE) await game.loadLastSave();
    else await game.newGame(3);
  });

  for (const g of GUIDES) {
    test(`${g.name} takes you to the Depot`, (f) => travel(f, g, "loc_02_depot", E2E_ARRIVALS.depot));
    test(`${g.name} takes you to the Flea Market`, (f) => travel(f, g, "loc_02_flea_market", E2E_ARRIVALS.fleaMarket));
  }
});
