import { Struct } from "s2cfgtojson";
import type { QuestNodePrototype } from "s2cfgtojson";
import { getLaunchers } from "../../src/struct-utils.mts";

/**
 * Vendor mutant-loot hand-ins: Viktoria at Malachite (BodyParts_Malahit) and Gonta (SQ94_P).
 *
 * Since the 2026-09-11 game update a node a mod adds is never launched by a SetDialog phrase
 * output (`Name = <phrase SID>`); plain launchers (`Name =` empty) still work. Nothing vanilla in
 * this quest runs only on a hand-in (SetGlobalVariable_MutantLootQuest* also run on a refusal), so
 * the "Done" phrases raise a flag through a dialog action, and a Condition node after
 * SetGlobalVariable_MutantLootQuest* checks it. Same wiring as MutantLootReputation, with its own
 * flag and DialogActions slot [1] (MutantLootReputation uses [0]); named keys are ignored there.
 */
interface Vendor {
  quest: string;
  flag: string;
  dialogFile: string;
  replyLines: string[];
}

export const MALAHIT_DONE_PHRASES = [
  "EQ197_QD_Orders_Done_73061",
  "EQ197_QD_Orders_Done2_73167",
  "EQ197_QD_Orders_Done3_73169",
  "EQ197_QD_Orders_Done_73061_1",
  "EQ197_QD_Orders_Done2_73167_1",
  "EQ197_QD_Orders_Done3_73169_1",
  "EQ197_QD_Orders_Done_73061_2",
  "EQ197_QD_Orders_Done2_73167_2",
  "EQ197_QD_Orders_Done3_73169_2",
  "EQ197_QD_Orders_Done_73061_3",
  "EQ197_QD_Orders_Done2_73167_3",
  "EQ197_QD_Orders_Done3_73169_3",
  "EQ197_QD_Orders_Done_73061_4",
  "EQ197_QD_Orders_Done2_73167_4",
];

/**
 * The player's hand-in replies: they carry vanilla GiveItem (parts) and GetMoney (coupons), and the
 * dialog closes right after them, so Viktoria's closing "Done" line never runs its actions.
 */
const MALAHIT_REPLY_LINES = [
  "EQ197_QD_Orders_Done_73060",
  "EQ197_QD_Orders_Done2_73166",
  "EQ197_QD_Orders_Done3_73168",
  "EQ197_QD_Orders_Done_73060_1",
  "EQ197_QD_Orders_Done2_73166_1",
  "EQ197_QD_Orders_Done3_73168_1",
  "EQ197_QD_Orders_Done_73060_2",
  "EQ197_QD_Orders_Done2_73166_2",
  "EQ197_QD_Orders_Done3_73168_2",
  "EQ197_QD_Orders_Done_73060_3",
  "EQ197_QD_Orders_Done2_73166_3",
  "EQ197_QD_Orders_Done3_73168_3",
  "EQ197_QD_Orders_Done_73060_4",
  "EQ197_QD_Orders_Done2_73166_4",
];

/** Gonta's hand-in replies (SQ94_QD_Gonta_Orders). Vanilla GiveItem [0] / Reward [1], MutantLootReputation [2]. */
const GONTA_REPLY_LINES = [
  "SQ94_QD_Gonta_Orders_Done_80815",
  "SQ94_QD_Gonta_Orders_Done_80815_1",
  "SQ94_QD_Gonta_Orders_Done_80815_2",
  "SQ94_QD_Gonta_Orders_Done_80815_3",
  "SQ94_QD_Gonta_Orders_Done_80815_4",
  "SQ94_QD_Gonta_Orders_DoneSecond_80817",
  "SQ94_QD_Gonta_Orders_DoneSecond_80817_1",
  "SQ94_QD_Gonta_Orders_DoneSecond_80817_2",
  "SQ94_QD_Gonta_Orders_DoneSecond_80817_3",
  "SQ94_QD_Gonta_Orders_DoneSecond_80817_4",
  "SQ94_QD_Gonta_Orders_DoneThird_80819",
  "SQ94_QD_Gonta_Orders_DoneThird_80819_1",
  "SQ94_QD_Gonta_Orders_DoneThird_80819_2",
  "SQ94_QD_Gonta_Orders_DoneThird_80819_3",
];

export const VENDORS: Vendor[] = [
  {
    quest: "BodyParts_Malahit",
    flag: "StashClueReworkMalahitDone",
    dialogFile: "/DialogPrototypes/EQ197_QD_Orders.cfg",
    replyLines: MALAHIT_REPLY_LINES,
  },
  {
    quest: "SQ94_P",
    flag: "StashClueReworkGontaDone",
    dialogFile: "/DialogPrototypes/SQ94_QD_Gonta_Orders.cfg",
    replyLines: GONTA_REPLY_LINES,
  },
];

/** SID of a vendor's load-kick node; the mod quest's _Start starts it by console command. */
export const kickSID = (quest: string) => `${quest}_StashClueRework_Kick`;

function root<T>(sid: string, fields: Record<string, unknown>) {
  const node = new Struct({ SID: sid, ...fields }) as T & Struct;
  node.__internal__.isRoot = true;
  node.__internal__.rawName = sid;
  return node;
}

let flagAdded = false;
export function transformGlobalVariablePrototypes(struct: Struct) {
  if (flagAdded || struct.__internal__.rawName !== "[0]") return;
  flagAdded = true;
  return VENDORS.map((v) => root<Struct>(v.flag, { Type: "EGlobalVariableType::Int", DefaultValue: 0 }));
}
transformGlobalVariablePrototypes.files = ["/GlobalVariablePrototypes.cfg"];

export function transformMalahitDialog(struct: Struct & { SID?: string }) {
  const vendor = VENDORS.find((v) => v.replyLines.includes(struct.SID));
  if (!vendor) return;
  const fork = struct.fork();
  const action = () =>
    new Struct({
      DialogAction: "EDialogAction::SetGlobalVariable",
      GlobalVariablePrototypeSID: vendor.flag,
      ChangeValueMode: "EChangeValueMode::Set",
      VariableValue: 1,
    });
  // Slot [3] next to vanilla GiveItem [0] / GetMoney [1], in both lists (MutantLootReputation uses [2]). The lists are
  // forked (bpatch) so the vanilla entries stay: a plain new Struct replaced them and the hand-in stopped
  // taking the parts and paying (2026-11-19).
  for (const key of ["DialogActions", "DialogAnswerActions"] as const) {
    const list = (struct as any)[key];
    if (!list?.fork) continue;
    const patched = list.fork();
    patched.__internal__.isArray = true;
    patched.__internal__.useAsterisk = false;
    patched.addNode(action(), 3);
    (fork as any)[key] = patched;
  }
  return fork;
}
transformMalahitDialog.files = VENDORS.map((v) => v.dialogFile);

/** Condition -> console hook that starts the clue roll -> clear the flag. */
export function getMalahitHandInNodes(questStartSID: string) {
  return VENDORS.flatMap((v) => getHandInNodes(v, questStartSID));
}

function getHandInNodes({ quest: Q, flag: FLAG }: Vendor, questStartSID: string) {
  const ifDone = root<QuestNodePrototype>(`${Q}_StashClueRework_IfDone`, {
    QuestSID: Q,
    NodeType: "EQuestNodeType::Condition",
    Repeatable: true,
    Conditions: new Struct({
      0: new Struct({
        0: new Struct({
          ConditionType: "EQuestConditionType::GlobalVariable",
          ConditionComparance: "EConditionComparance::Equal",
          GlobalVariablePrototypeSID: FLAG,
          ChangeValueMode: "EChangeValueMode::Set",
          VariableValue: 1,
        }),
      }),
      ConditionCheckType: "EConditionCheckType::And",
    }),
  });

  // Poll loop (2026-11-19): vanilla nodes never launch a mod node in this quest, but mod -> mod launches
  // and launches by SID work. TickA/TickB re-check the flag every 3 s; meta.gameStartCommand (or the
  // quest start) kicks TickA by SID on each world load, after a delay (chains started at load get dropped).
  const tickA = root<QuestNodePrototype>(`${Q}_StashClueRework_TickA`, {
    QuestSID: Q,
    NodeType: "EQuestNodeType::Technical",
    Repeatable: true,
    StartDelay: 3,
  });
  const tickB = root<QuestNodePrototype>(`${Q}_StashClueRework_TickB`, {
    QuestSID: Q,
    NodeType: "EQuestNodeType::Technical",
    Repeatable: true,
    StartDelay: 3,
  });
  // Started by the mod quest's _Start node (via meta.gameStartCommand -> XStartQuestBySID) on every world load.
  const kick = root<QuestNodePrototype>(kickSID(Q), {
    QuestSID: Q,
    NodeType: "EQuestNodeType::Technical",
    Repeatable: true,
    StartDelay: 5, // chains started right at world load get dropped
  });
  tickA.Launchers = getLaunchers([{ SID: tickB.SID }, { SID: kick.SID }]);
  tickB.Launchers = getLaunchers([{ SID: tickA.SID }]);
  ifDone.Launchers = getLaunchers([{ SID: tickA.SID }]);
  const hook = root<QuestNodePrototype>(`${Q}_StashClueRework_Hook`, {
    QuestSID: Q,
    NodeType: "EQuestNodeType::ConsoleCommand",
    Repeatable: true,
    ConsoleCommand: `XStartQuestNodeBySID ${questStartSID}`,
  });
  hook.Launchers = getLaunchers([{ SID: ifDone.SID }]);
  const clear = root<QuestNodePrototype>(`${Q}_StashClueRework_ClearFlag`, {
    QuestSID: Q,
    NodeType: "EQuestNodeType::SetGlobalVariable",
    Repeatable: true,
    GlobalVariablePrototypeSID: FLAG,
    ChangeValueMode: "EChangeValueMode::Set",
    VariableValue: 0,
  });
  clear.Launchers = getLaunchers([{ SID: hook.SID }]);
  return [kick, tickA, tickB, ifDone, hook, clear];
}
