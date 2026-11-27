import type { MetaType } from "../../src/meta-type.mts";
import { Struct } from "s2cfgtojson";
import type { DialogPrototype, QuestNodePrototype } from "s2cfgtojson";
import { getLaunchers } from "../../src/struct-utils.mts";
import { writeTokenLocalization } from "./writeLocalization.mts";

/**
 * Mutant loot orders: Viktoria Doroznuk at Malachite (Scientists) and Gonta (Neutrals).
 *
 * Dialog lines can't change reputation and, since the 2026-09-11 game update, vanilla nodes never start
 * a mod-added node. Each hand-in reply gives the player one hidden token item (dialog GetItem), and a mod
 * loop inside the vendor quest checks every 1 s: If the player has a token -> remove one -> +10 reputation.
 * Items stack, so the tokens are a queue that quick hand-ins can't overwrite (a global-variable counter
 * lost them, 2026-11-27) and that survives saves. The loop is started on every world load by
 * meta.gameStartCommand.
 */
const VENDORS = [
  {
    key: "Malahit",
    questSID: "BodyParts_Malahit",
    faction: "Scientists",
    dialogChain: "EQ197_QD_Orders",
  },
  {
    key: "Gonta",
    questSID: "SQ94_P",
    faction: "Neutrals",
    dialogChain: "SQ94_QD_Gonta_Orders",
  },
].map((v) => ({ ...v, token: `MutantLootReputation${v.key}Token` }));

const PLAYER_SID = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const RELATIONSHIP_DELTA = 10;
/** Hand-in replies pay through these vanilla actions: GetMoney (Viktoria), Reward (Gonta). */
const PAYOUT_ACTIONS = ["EDialogAction::GetMoney", "EDialogAction::Reward"];

const nodeSID = (v: (typeof VENDORS)[number], part: string) => `${v.questSID}_MutantLootReputation_${part}`;
const KICK_SID = nodeSID(VENDORS[0], "Kick");

function root<T>(sid: string, fields: Record<string, unknown>, refkey?: string) {
  const node = new Struct({ SID: sid, ...fields }) as T & Struct;
  node.__internal__.isRoot = true;
  node.__internal__.rawName = sid;
  if (refkey) node.__internal__.refkey = refkey;
  return node;
}

const typed = (type: string, value: string | number) =>
  new Struct({ VariableType: `EGlobalVariableType::${type}`, VariableValue: value });

/** The tokens: a quest item (can't be dropped, used or sold), weightless and worthless, on a vanilla note's look. */
let tokensAdded = false;
function transformQuestItemPrototypes() {
  if (tokensAdded) return;
  tokensAdded = true;
  writeTokenLocalization(
    VENDORS.map((v) => ({ token: v.token, faction: v.faction as "Scientists" | "Neutrals", delta: RELATIONSHIP_DELTA })),
  );
  return VENDORS.map((v) => root<Struct>(v.token, { IsQuestItem: true, Weight: 0, Cost: 0 }, "QuestItem_Note_A4"));
}
transformQuestItemPrototypes.files = ["/QuestItemPrototypes.cfg"];

/** Every reply that pays out also gives one token, in slot [2] next to vanilla [0]/[1] (both lists, as vanilla). */
function transformDialogPrototypes(struct: DialogPrototype) {
  const v = VENDORS.find((v) => struct.DialogChainPrototypeSID === v.dialogChain);
  if (!v) return;
  const lists = (["DialogActions", "DialogAnswerActions"] as const).filter((key) =>
    struct[key]?.entries?.().some(([, e]) => PAYOUT_ACTIONS.includes(e?.DialogAction)),
  );
  if (!lists.length) return;
  const fork = struct.fork();
  for (const key of lists) {
    // Forked (bpatch) so the vanilla actions stay; a plain new Struct replaced them (2026-11-19).
    const patched = (struct[key] as any).fork();
    patched.__internal__.isArray = true;
    patched.__internal__.useAsterisk = false;
    patched.addNode(
      new Struct({
        DialogAction: "EDialogAction::GetItem",
        DialogActionParam: typed("String", v.token),
        ItemsCount: typed("Int", 1),
      }),
      2,
    );
    (fork as any)[key] = patched;
  }
  return fork;
}
transformDialogPrototypes.files = VENDORS.map((v) => `/DialogPrototypes/${v.dialogChain}.cfg`);

function vendorNodes(v: (typeof VENDORS)[number]) {
  const Q = v.questSID;
  const node = (part: string, fields: Record<string, unknown>, launchers: { SID: string; Name?: string }[]) => {
    const n = root<QuestNodePrototype>(nodeSID(v, part), { QuestSID: Q, Repeatable: true, ...fields });
    n.Launchers = getLaunchers(launchers);
    return n;
  };
  const tick = { NodeType: "EQuestNodeType::Technical", StartDelay: 1 };
  const tickA = node("TickA", tick, [{ SID: nodeSID(v, "TickB") }, ...(v === VENDORS[0] ? [{ SID: KICK_SID }] : [])]);
  const tickB = node("TickB", tick, [{ SID: tickA.SID }]);
  const ifToken = node(
    "IfToken",
    {
      NodeType: "EQuestNodeType::If",
      Conditions: new Struct({
        0: new Struct({
          0: new Struct({
            ConditionType: "EQuestConditionType::ItemInInventory",
            ConditionComparance: "EConditionComparance::GreaterOrEqual",
            TargetCharacter: PLAYER_SID,
            ItemPrototypeSID: typed("String", v.token),
            ItemsCount: typed("Int", 1),
            WithEquipped: true,
            WithInventory: true,
          }),
        }),
        ConditionCheckType: "EConditionCheckType::And",
      }),
    },
    [{ SID: tickA.SID }],
  );
  // One token per tick: take it first, then pay.
  const take = node(
    "TakeToken",
    { NodePrototypeVersion: 4, NodeType: "EQuestNodeType::ItemRemove", TargetQuestGuid: PLAYER_SID, ItemSID: v.token, ItemsCount: 1 },
    [{ SID: ifToken.SID, Name: "True" }],
  );
  const reputation = node(
    "Reputation",
    {
      NodePrototypeVersion: 1,
      NodeType: "EQuestNodeType::ChangeRelationships",
      FirstTargetSID: PLAYER_SID,
      SecondTargetSID: v.faction,
      UseDeltaValue: true,
      UsePreset: false,
      RelationshipValue: RELATIONSHIP_DELTA,
      SetFactionRelationshipAsPersonal: false,
      ShouldLockPersonalRelationship: false,
    },
    [{ SID: take.SID }],
  );
  return [tickA, tickB, ifToken, take, reputation];
}

/** The load kick (StartDelay 5: chains started right at world load get dropped) starts every vendor's loop. */
function kickNodes() {
  const first = VENDORS[0];
  const kick = root<QuestNodePrototype>(KICK_SID, {
    QuestSID: first.questSID,
    NodeType: "EQuestNodeType::Technical",
    Repeatable: true,
    StartDelay: 5,
  });
  const others = VENDORS.slice(1).map((v) => {
    const c = root<QuestNodePrototype>(nodeSID(first, `Kick${v.key}`), {
      QuestSID: first.questSID,
      NodeType: "EQuestNodeType::ConsoleCommand",
      Repeatable: true,
      ConsoleCommand: `XStartQuestNodeBySID ${nodeSID(v, "TickA")}`,
    });
    c.Launchers = getLaunchers([{ SID: KICK_SID }]);
    return c;
  });
  return [kick, ...others];
}

const emitted = new Set<string>();
function transformQuestNodePrototypes(_struct: QuestNodePrototype, context: { filePath: string }) {
  const v = VENDORS.find((v) => context.filePath.endsWith(`/QuestNodePrototypes/${v.questSID}.cfg`));
  if (!v || emitted.has(v.key)) return;
  emitted.add(v.key);
  return [...vendorNodes(v), ...(v === VENDORS[0] ? kickNodes() : [])];
}
transformQuestNodePrototypes.files = VENDORS.map((v) => `/QuestNodePrototypes/${v.questSID}.cfg`);

export const meta: MetaType = {
  description: `
Mutant loot turn-in orders now also grant faction reputation on top of the coupons: +${RELATIONSHIP_DELTA} with the [b]Scientists[/b] for Viktoria Doroznuk's orders at Malachite, +${RELATIONSHIP_DELTA} with the [b]Neutrals[/b] for Gonta's. Roughly 21 orders takes a faction from neutral to friendly; money rewards and the orders themselves are untouched.
`,
  changenote: "Fixed quick turn-ins not all granting reputation.",
  gameStartCommand: `XStartQuestNodeBySID ${KICK_SID}`,
  structTransformers: [transformQuestItemPrototypes, transformDialogPrototypes, transformQuestNodePrototypes],
};
