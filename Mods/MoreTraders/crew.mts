import { Struct } from "s2cfgtojson";
import type { NPCPrototype, ObjPrototype } from "s2cfgtojson";
import type { StructTransformer } from "../../src/meta-type.mts";
import { getLaunchers } from "../../src/struct-utils.mts";
import { contextualActionActor, rootStruct, writeSpawnActorsInto } from "../../src/spawn-actors.mts";
import { oneUnitLairs } from "../../src/one-unit-lairs.mts";
import {
  HUB_TRAVEL_TOPICS,
  atStart,
  despawn,
  ensure,
  ifCreated,
  isCreated,
  lairsOff,
  questNode,
  stayAt,
  technical,
  travelTopic,
} from "../../src/quest-node-builders.mts";
import { RANDOM_TRADER_TRADE_PROTOTYPE } from "./randomTrader.mts";

/**
 * The Depot crew (Garbage): the bandit boss Chernozem trades, and Bogdan Mehanik's copy sits on a chair as the camp
 * technician. The Flea Market gets a loner trader (Romka Sobachik's copy) with random stock. Positions were measured
 * in game on 2026-11-21. The personal stash and the bed are kit-placed world actors in DepoMapChanges; the Depot and
 * Flea Market guides are MoreGuidesDestinations'.
 *
 * The technician and the Flea Market trader are units of one-unit lairs at their spots: they persist, respawn and go
 * back to their spots with no quest logic. The spots and the lairs are spawn actors with SpawnOnStart = true and a
 * NodePrototypeAppliedMods version, which makes a save that predates them spawn them
 * (DesignDocs/patchingExistignSpawnActorPrototypes.md).
 *
 * The first builds (2026-11-21, inside SpecialistMerchants) set the crew up with quest nodes: QUEST's start node, then
 * Repeatable world-load nodes in HOST_QUEST. Saves that ran them may hold those nodes active, so every one of them
 * stays defined, and SIDs and GUIDs keep the "SpecialistMerchants" names. `gameStartCommand` starts ON_WORLD_LOAD,
 * which cleans up after them (despawns the first build's backpack stash, and the real Bogdan when QUEST spawned him)
 * and switches the Flea Market lair back on after Lex's quest.
 */
const FIRST_MOD = "SpecialistMerchants";
const QUEST = FIRST_MOD;
const N = `${QUEST}_Depot`;
const HOST_QUEST = "Garbage_L_Depo_Camp";
export const ON_WORLD_LOAD = `${N}_OnWorldLoad`;

const BOGDAN = "8D1AB4304FED79AB9EF10DB8ACE48400";
const SURA = "DFC368EE44EC18796E18DBA2456FF925";

/** Floor height on this stretch of the camp: the vanilla push-ups spot (D8111A75...) and the chair stand on it. */
const FLOOR = 551.9;

const CHAIR = { guid: "CDF4349C36874C5089638DD54B22B5E3", pos: { x: 355923.53, y: 475826.79, z: FLOOR }, yaw: -49.07 };
/** The first build's guide spot beside the chair; spawned in saves that ran QUEST, unused since. */
const OLD_GUIDE_SPOT = { guid: "7C3E1A9B5D2F4E6A8B0C1D2E3F4A5B6C", pos: { x: 355990, y: 475700, z: FLOOR }, yaw: -38 };
/** The Depot guide's smoking spot (MoreGuidesDestinations); referenced by an unlaunched first-build node only. */
const GUIDE_SPOT_GUID = "4E8D2B6A1C3F4A7B9D0E5C2A8B1F3D6E";
/** The cfg stash (a spawned PlayerStash, replaced by DepoMapChanges' kit stash); referenced by an unlaunched node only. */
const STASH_GUID = "B2D4F6A8C1E34B5D9F7A0C2E4B6D8F1A";
/** The first build's stash: a backpack (vanilla PlayerStash has no blueprint). Despawned. */
const OLD_STASH_GUID = "9A4B2C7D1E3F4A5B8C6D0E2F1A3B5C7D";
/** The Flea Market trader's spot, at the position of one of Lex's listeners (EQ35_LogicLevel_WP, which may unload). */
const FLEA_TRADER_SPOT = { guid: "6A1C3E5B7D9F4A2C8E0B1D3F5A7C9E2B", action: "CA_Quest_Sit_Chair", pos: { x: 382746, y: 455514, z: 904 }, yaw: 10 };

/**
 * Bump when a SpawnOnStart actor here changes: saves respawn it from the new prototype.
 * 2: the stash's blueprint changed to the self-registering variant.
 */
const SPOT_VERSION = 2;

/** Bump when a lair spawner changes. 2: units on their own NPC prototypes. 3: units killable by A-Life. */
const LAIRS = oneUnitLairs(FIRST_MOD, 3, [
  {
    lair: `${FIRST_MOD}_DepotTechnicianLair`,
    unit: `${FIRST_MOD}_DepotTechnician`,
    source: "BanditBogdanMehanik",
    npc: `${FIRST_MOD}_DepotTechnicianNPC`,
    npcSource: "bogdan_mehanik",
    faction: "DepoBandits",
    pos: CHAIR.pos,
  },
  {
    lair: `${FIRST_MOD}_FleaTraderLair`,
    unit: `${FIRST_MOD}_FleaTrader`,
    source: "NeutralRomkaSobacik",
    npc: `${FIRST_MOD}_FleaTraderNPC`,
    npcSource: "romka_sobacik_0",
    faction: "Neutrals",
    pos: FLEA_TRADER_SPOT.pos,
  },
  {
    lair: `${FIRST_MOD}_FleaTechnicianLair`,
    unit: `${FIRST_MOD}_FleaTechnician`,
    source: "NeutralSilok",
    npc: `${FIRST_MOD}_FleaTechnicianNPC`,
    npcSource: "Silok",
    faction: "Neutrals",
    // The Flea Market gets no technician (user, 2026-11-21); built once, so kept retired.
    retired: true,
    pos: { x: 382841, y: 455762, z: 904 },
  },
]);

// ---------------------------------------------------------------------------------------------- records

/** NPC prototype service fields, as vanilla `nikolaj` (technician) and `Syc` (trader); NPCMarker is the map label. */
const ROLE_FIELDS = {
  technician: { NPCType: "ENPCType::Technician", ThreshHoldItemCondition: 0.8, NPCMarker: "Technician" },
  trader: { NPCType: "ENPCType::Trader", NPCMarker: "Trader" },
};
/** Vanilla NPC prototypes given a role (the boss Chernozem's). */
const NPC_ROLES: Record<string, keyof typeof ROLE_FIELDS> = { Cernozem: "trader" };
/** The lair units' NPC prototypes (copies of these vanilla ones) and their role; none for a retired lair. */
const UNIT_NPC_ROLES: Record<string, keyof typeof ROLE_FIELDS> = { bogdan_mehanik: "technician", romka_sobacik_0: "trader" };

/** ObjPrototype fields per quest NPC: the boss trades in place (a bpatch); the others go on their lair units. */
const SERVICES: Record<string, Record<string, unknown>> = {
  BanditChernozem: { TradePrototypeSID: "Trader_Sultansk_TradePrototype" },
  BanditBogdanMehanik: { TradePrototypeSID: "Technician_Sultansk_TradePrototype", NPCType: "ENPCType::Technician" },
  NeutralRomkaSobacik: { TradePrototypeSID: RANDOM_TRADER_TRADE_PROTOTYPE },
  NeutralSilok: {},
};

export const transformQuestObjPrototypes: StructTransformer<ObjPrototype> = async (struct) => {
  const services = SERVICES[struct.SID];
  if (!services) return null;
  const fields = { ...services, ...(struct.ItemGeneratorPrototypeSID ? {} : { ItemGeneratorPrototypeSID: "MainTraderItemGeneratorV1" }) };
  // Lair sources stay vanilla; their units get the services.
  return LAIRS.unitFor(struct, fields) ?? Object.assign(struct.fork(), fields);
};
transformQuestObjPrototypes.files = ["/QuestObjPrototypes.cfg"];

export const transformNPCPrototypes: StructTransformer<NPCPrototype> = async (struct) => {
  const role = NPC_ROLES[struct.SID];
  if (role) return Object.assign(struct.fork(), ROLE_FIELDS[role]);
  const lair = LAIRS.lairs.find((l) => l.npcSource === struct.SID);
  if (!lair) return null;
  const unitRole = UNIT_NPC_ROLES[struct.SID];
  return rootStruct(lair.npc, unitRole ? { ...ROLE_FIELDS[unitRole] } : {}, struct.SID) as any;
};
transformNPCPrototypes.files = ["/NPCPrototypes.cfg"];

let lairPrototypesAdded = false;
export const transformGenericLairPrototypes = async () => {
  if (lairPrototypesAdded) return null;
  lairPrototypesAdded = true;
  return LAIRS.prototypes();
};
transformGenericLairPrototypes.files = ["/GenericLairPrototypes.cfg"];

/** The vanilla file of the push-ups spot next to the chair; the crew's actors are appended to it. */
const SPAWN_FILE = "SpawnActorPrototypes/WorldMap_WP/D8111A754E5498844EF2D2970BF21C26.cfg";

/** Called from meta's onFinish (prepare-configs wipes raw cfgs before every run). */
export const writeCrewSpawns = () =>
  writeSpawnActorsInto(SPAWN_FILE, [
    atStart(contextualActionActor(CHAIR.guid, CHAIR.pos, "CA_sit_chair", CHAIR.yaw), FIRST_MOD, SPOT_VERSION),
    contextualActionActor(OLD_GUIDE_SPOT.guid, OLD_GUIDE_SPOT.pos, "CA_Quest_Stand", OLD_GUIDE_SPOT.yaw, false),
    atStart(
      contextualActionActor(FLEA_TRADER_SPOT.guid, FLEA_TRADER_SPOT.pos, FLEA_TRADER_SPOT.action, FLEA_TRADER_SPOT.yaw),
      FIRST_MOD,
      SPOT_VERSION,
    ),
    ...LAIRS.actors(),
  ]);

// ---------------------------------------------------------------------------------------------- the quest

let questRegistered = false;
/** Registers QUEST (QuestPrototypes), kept for saves that have it running. */
export const transformQuestPrototypes: StructTransformer<Struct> = async () => {
  if (questRegistered) return null;
  questRegistered = true;
  return rootStruct(QUEST, { DLC: "None" });
};
transformQuestPrototypes.files = ["/QuestPrototypes/Garbage_L_Depo_Camp.cfg"];

/** The Flea Market lair (Garbage, SmallLivingSpace); LairWars keeps it in loner hands. */
const FLEA_MARKET_LAIR = "2DAE0ACD44D046024B955083AE5945E0";
/** The real Bogdan's vanilla spot (E03_MQ01's CA_Quest_Smoke_Stand); the lair's technician holds the chair. */
const BOGDAN_VANILLA_SPOT = "BE765010457504429CC144AA3AB6538F";
/** The real Sura's vanilla camp spot (Garbage_L_Depo_Camp_SetAIBehavior_ContextualAction_BanditDepo_1). */
const SURA_CAMP_SPOT = "54B3B0E44DE3FFAF2C09369738CC6825";

/** The first build's QUEST nodes, unchanged but for Sura's spot: saves that ran it keep them active. */
function legacyQuestNodes() {
  const node = questNode(QUEST, false);
  const start = node(`${N}_Start`, { NodePrototypeVersion: 1, NodeType: "EQuestNodeType::Technical", LaunchOnQuestStart: true, StartDelay: 0 });
  const settle = technical(node, `${N}_Settle`, [start.SID], 5);
  return [
    start,
    ...ensure(node, N, "Chair", start.SID, CHAIR.guid),
    ...ensure(node, N, "GuideSpot", start.SID, OLD_GUIDE_SPOT.guid),
    ...ensure(node, N, "Stash", start.SID, OLD_STASH_GUID),
    ...ensure(node, N, "Bogdan", start.SID, BOGDAN),
    ...ensure(node, N, "Sura", start.SID, SURA),
    settle,
    stayAt(node, `${N}_Bogdan_SitOnChair`, [settle.SID], BOGDAN, BOGDAN_VANILLA_SPOT),
    stayAt(node, `${N}_Sura_StandAtGuideSpot`, [settle.SID], SURA, SURA_CAMP_SPOT),
  ];
}

/**
 * The world-load nodes, in HOST_QUEST, all Repeatable. ON_WORLD_LOAD launches only the clean-up and the Flea Market
 * lair switch; the earlier builds' spawn and goal nodes stay defined and unlaunched (a save may hold them active).
 */
function worldLoadNodes() {
  const node = questNode(HOST_QUEST, true);
  const L = `${N}_Load`;
  const start = technical(node, ON_WORLD_LOAD, null);
  const idle = `${L}_Unused`;
  const oldStash = ifCreated(node, `${L}_If_OldStashCreated`, [start.SID], OLD_STASH_GUID);
  // The real Bogdan outside the main quest: only E03_MQ01 spawns and needs him, so outside it he exists only
  // because the first build's quest spawned him. (A Bridge on that spawn node never held: a Spawn node stays active
  // while its NPC lives.) During E03_MQ01 its own Bogdan stays.
  const questBogdan = node(`${L}_If_QuestSpawnedBogdan`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::If",
    Launchers: getLaunchers([start.SID]),
    Conditions: new Struct({
      0: new Struct({ 0: (isCreated(BOGDAN) as any)[0][0] }),
      1: new Struct({
        0: new Struct({
          ConditionType: "EQuestConditionType::JournalState",
          ConditionComparance: "EConditionComparance::NotEqual",
          JournalEntity: "EJournalEntity::Quest",
          JournalState: "EJournalState::Active",
          JournalQuestSID: "E03_MQ01",
        }),
      }),
      ConditionCheckType: "EConditionCheckType::And",
    }),
  });
  // Lex's quest (EQ35_P) switches the Flea Market lair off with a force-despawn when it starts, and on only in some
  // endings, so after it the market can stay empty for good. Once the quest is over (EQ35_TP finished, vanilla's own
  // condition for sending Lex's crew away), each load switches it back on, as EQ35_P_ToggleLairActivity_1 does.
  const lexDone = node(`${L}_If_LexQuestOver`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::If",
    Launchers: getLaunchers([start.SID]),
    Conditions: new Struct({
      0: new Struct({
        0: new Struct({
          ConditionType: "EQuestConditionType::NodeState",
          ConditionComparance: "EConditionComparance::Equal",
          TargetNode: "EQ35_TP",
          NodeState: "EQuestNodeState::Finished",
        }),
      }),
    }),
  });
  const settle = technical(node, `${L}_Settle`, [idle], 5);
  return [
    // Suffix as first built (the retired lair's index among the crew lairs switched off).
    ...lairsOff(node, L, start.SID, { 1: LAIRS.offSpawners[0] }),
    lexDone,
    node(`${L}_FleaMarketLairOn`, {
      NodePrototypeVersion: 1,
      NodeType: "EQuestNodeType::ToggleLairActivity",
      Launchers: getLaunchers([{ SID: lexDone.SID, Name: "True" }]),
      TargetQuestGuid: FLEA_MARKET_LAIR,
      Activate: true,
      ForceDespawn: false,
    }),
    start,
    technical(node, idle, null),
    ...ensure(node, L, "Chair", idle, CHAIR.guid),
    ...ensure(node, L, "GuideSpot", idle, GUIDE_SPOT_GUID),
    ...ensure(node, L, "Stash", idle, STASH_GUID),
    ...ensure(node, L, "Bogdan", idle, BOGDAN),
    ...ensure(node, L, "Sura", idle, SURA),
    oldStash,
    despawn(node, `${L}_Despawn_OldStash`, [{ SID: oldStash.SID, Name: "True" }], OLD_STASH_GUID),
    questBogdan,
    despawn(node, `${L}_Despawn_QuestBogdan`, [{ SID: questBogdan.SID, Name: "True" }], BOGDAN),
    settle,
    stayAt(node, `${L}_Bogdan_SitOnChair`, [settle.SID], BOGDAN, BOGDAN_VANILLA_SPOT),
    stayAt(node, `${L}_Sura_SmokeAtGuideSpot`, [settle.SID], SURA, SURA_CAMP_SPOT),
    travelTopic(node, `${L}_SetDialog_SuraTravel`, [settle.SID], HUB_TRAVEL_TOPICS.chervonets, SURA),
  ];
}

let questNodesAdded = false;
/** QUEST's and the world-load nodes, in a vanilla quest file no other mod adds nodes to but MoreGuidesDestinations. */
export const transformQuestNodePrototypes: StructTransformer<Struct> = async () => {
  if (questNodesAdded) return null;
  questNodesAdded = true;
  return [...legacyQuestNodes(), ...worldLoadNodes()];
};
transformQuestNodePrototypes.files = ["/QuestNodePrototypes/Garbage_L_Depo_Camp.cfg"];
