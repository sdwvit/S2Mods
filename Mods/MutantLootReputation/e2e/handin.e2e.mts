/**
 * In-game end-to-end test for MutantLootReputation (and StashClueRework, which hooks the same hand-in).
 * Needs the game running with NodeBridge (127.0.0.1:47811) and the Living Zone Tracker (127.0.0.1:8765).
 * Run: node src/e2e/run.mts Mods/MutantLootReputation/e2e/handin.e2e.mts
 *
 * Verified by hand on 2026-11-19 before this file was written: one Viktoria hand-in after a fresh launch
 * gave +10 Scientists and a new Gen_Stash clue; three in a row gave +30.
 */
import { test, expect } from "../../../src/e2e/runner.mts";

const VIKTORIA = "ScientistViktoriaDoroznuk";
const ORDERS_TOPIC = "EQ197_QD_Orders_New_73037";
const FLESH_ORDER = "EQ197_QD_Orders_Flesh_73041";
const HAND_IN = "EQ197_QD_Orders_Done_73060";
const LATER = "EQ197_QD_Orders_Later_73054";
const PARTS = ["FleshLoot", "BlinddogLoot"];

test.describe("MutantLootReputation: Viktoria's mutant loot orders", () => {
  test.beforeAll(async ({ game }) => {
    // Fresh launch + last save: proves the gameStartCommand load kick, nothing started by hand.
    // E2E_NO_RESTART=1 keeps the running game: the loop test then only proves the loops run in this session.
    if (!process.env.E2E_NO_RESTART) await game.restart();
    await game.loadLastSave();
  });

  test("poll loops start on world load without help", async ({ quest }) => {
    await expect.poll(() => quest.activeNodes("BodyParts_Malahit"), { timeout: 30_000 }).toContainMatch(
      /^BodyParts_Malahit_MutantLootReputation_(TickA|TickB)$/,
    );
    await expect.poll(() => quest.activeNodes("BodyParts_Malahit"), { timeout: 30_000 }).toContainMatch(
      /^BodyParts_Malahit_StashClueRework_(TickA|TickB)$/,
    );
    expect(await quest.isRunning("StashClueRework")).toBe(true);
  });

  test("one hand-in pays +10 Scientists, keeps the vanilla payout and rolls a stash clue", async ({
    player,
    npc,
    dialog,
    globals,
    relation,
  }) => {
    for (const part of PARTS) await player.giveItem(part, 30);
    const viktoria = await npc.bySid(VIKTORIA);
    const repBefore = await relation.toPlayer(viktoria);
    const cluesBefore = await globals.trueSids(/^Gen_Stash\d+$/);

    await dialog.talkTo(viktoria);
    await dialog.choose(ORDERS_TOPIC);
    await dialog.choose(FLESH_ORDER);
    await dialog.choose(HAND_IN);
    await expect.poll(() => dialog.currentNode()).toBe("EQ197_QD_Orders_Done_73061");

    await expect.poll(() => relation.toPlayer(viktoria), { timeout: 15_000 }).toBe(repBefore + 10);
    await expect.poll(() => globals.get("MutantLootReputationMalahitDone")).toBe(0);
    await expect.poll(() => globals.get("StashClueReworkMalahitDone")).toBe(0);
    await expect.poll(() => globals.trueSids(/^Gen_Stash\d+$/), { timeout: 15_000 }).toHaveLength(cluesBefore.length + 1);
    // Vanilla GiveItem/GetMoney (parts taken, coupons paid) is not asserted: NodeBridge has no inventory
    // endpoint yet. Verified by hand on 2026-11-19.

    await dialog.choose(LATER);
  });

  test("several hand-ins in a row each pay", async ({ player, npc, dialog, relation }) => {
    await player.giveItem("FleshLoot", 30);
    const viktoria = await npc.bySid(VIKTORIA);
    const before = await relation.toPlayer(viktoria);

    await dialog.talkTo(viktoria);
    await dialog.choose(ORDERS_TOPIC);
    for (let i = 0; i < 3; i++) {
      await dialog.choose(FLESH_ORDER);
      await dialog.choose(HAND_IN);
    }
    await dialog.choose(LATER);

    await expect.poll(() => relation.toPlayer(viktoria), { timeout: 20_000 }).toBe(before + 30);
  });
});

test.describe("MutantLootReputation: Gonta's orders", () => {
  // Gonta's repeatable orders (SQ94_P) only unlock after his story quest SQ94 ends, and only with
  // SQ94_ZuzaSurvived = 666 (SQ94_P_If_GontaChimeraHunt). Until then he opens SQ94's FirstMeet / *HuntBack
  // dialogs, which take precedence over the orders chain. Vanilla path: SQ94_End -> SQ94_P_Technical_PostQuest
  // -> If_GontaChimeraHunt -> Technical_Gonta_RSQ -> SetDialog_SQ94_QD_Gonta_Orders. Forced below so a fresh
  // or early save works. Worked on a slot-3 save on 2026-11-19.
  const GONTA_SPAWN = "663098 564714 1200"; // SQ94 spawn actor 5D3B3203402D88C59FF8ADB98752A28F, inside his house
  const ORDERS_TOPIC = /^SQ94_QD_Gonta_Orders_AnyJob/;
  const JOB = /^SQ94_QD_Gonta_Orders_Tushkan/;
  const HAND_IN = /^SQ94_QD_Gonta_Orders_Done(Second|Third)?_808(15|17|19)/;

  test.beforeAll(async ({ game, quest }) => {
    await game.cmd(`XTeleportTo ${GONTA_SPAWN}`);
    if (await quest.isRunning("SQ94")) {
      await game.cmd("XStartQuestNodeBySID SQ94_SetGlobalVariable_SQ94_ZuzaSurvived_1"); // sets 666
      await game.cmd("XEndQuestBySID SQ94");
      await game.cmd("XStartQuestNodeBySID SQ94_P_Technical_PostQuest");
    }
  });

  test("one hand-in pays +10 Neutrals and rolls a stash clue", async ({ quest, npc, dialog, player, relation, globals }) => {
    test.skip(!(await quest.isRunning("SQ94_P")), "SQ94_P not running in this save");
    expect(await globals.get("SQ94_ZuzaSurvived")).toBe(666);
    const gonta = await npc.bySid("Gonta");
    await expect.poll(() => quest.activeNodes("SQ94_P"), { timeout: 30_000 }).toContainMatch(
      /^SQ94_P_MutantLootReputation_(TickA|TickB)$/,
    );

    for (const part of ["FleshLoot", "BoarLoot", "BlinddogLoot", "TushkanLoot"]) await player.giveItem(part, 30);
    const before = await relation.factionToPlayer(gonta); // pays Neutrals, Gonta's own relation stays
    const cluesBefore = await globals.trueSids(/^Gen_Stash\d+$/);
    await dialog.talkTo(gonta);
    await dialog.chooseMatching(ORDERS_TOPIC);
    await dialog.chooseMatching(JOB); // no job is active on a fresh unlock; the hand-in line needs one
    await dialog.chooseMatching(HAND_IN);
    await expect.poll(() => relation.factionToPlayer(gonta), { timeout: 15_000 }).toBe(before + 10);
    await expect.poll(() => globals.get("MutantLootReputationGontaDone")).toBe(0);
    await expect.poll(() => globals.get("StashClueReworkGontaDone")).toBe(0);
    await expect.poll(() => globals.trueSids(/^Gen_Stash\d+$/), { timeout: 15_000 }).toHaveLength(cluesBefore.length + 1);
  });
});
