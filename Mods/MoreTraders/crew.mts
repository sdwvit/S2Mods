import { Struct } from "s2cfgtojson";
import { CREW_NAMES, crewNameKey, writeCrewLocalization } from "./writeLocalization.mts";
import type { NPCPrototype, ObjPrototype } from "s2cfgtojson";
import type { StructTransformer } from "../../src/meta-type.mts";
import { getLaunchers } from "../../src/struct-utils.mts";
import { contextualActionActor, npcActor, rootStruct, writeSpawnActorsInto } from "../../src/spawn-actors.mts";
import { oneUnitLairs } from "../../src/one-unit-lairs.mts";
import { lairGuid } from "../../src/lair-actors.mts";
import {
  HUB_TRAVEL_TOPICS,
  atStart,
  despawn,
  ensure,
  ifCreated,
  isCreated,
  lairsOff,
  placedNpc,
  questNode,
  stayAt,
  technical,
  travelTopic,
  type NodeFactory,
} from "../../src/quest-node-builders.mts";
import { DEPOT_TRADER_TRADE_PROTOTYPE, RANDOM_TRADER_TRADE_PROTOTYPE } from "./randomTrader.mts";

/**
 * The Depot crew (Garbage): the bandit boss Chernozem trades, and Bogdan Mehanik's copy sits on a chair as the camp
 * technician. The Flea Market gets a loner trader (Romka Sobachik's copy) with random stock. Positions were measured
 * in game on 2026-11-21. The personal stash and the bed are kit-placed world actors in DepoMapChanges; the Depot and
 * Flea Market guides are in guides.mts.
 *
 * The technician, the Flea Market trader and Chernozem's successor are fixed NPCs as the guides (guides.mts)
 * (user, 2026-11-28): a spawn actor of a unit copy (services, face, quest protection), invulnerable, held at his own
 * CA_Quest_ spot (reserved for his NPC prototype) by a Stay goal on every model creation and every load. As lair units
 * they stood off their spots, a lair spawned one 70 m away at a flesh lair, and lost units were respawned as
 * duplicates; their lairs are switched off with a force-despawn on every load. The spots and the lairs are spawn actors with SpawnOnStart = true and a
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
/** The Depot guide's smoking spot (guides.mts); referenced by an unlaunched first-build node only. */
const GUIDE_SPOT_GUID = "4E8D2B6A1C3F4A7B9D0E5C2A8B1F3D6E";
/** The cfg stash (a spawned PlayerStash, replaced by DepoMapChanges' kit stash); referenced by an unlaunched node only. */
const STASH_GUID = "B2D4F6A8C1E34B5D9F7A0C2E4B6D8F1A";
/** The first build's stash: a backpack (vanilla PlayerStash has no blueprint). Despawned. */
const OLD_STASH_GUID = "9A4B2C7D1E3F4A5B8C6D0E2F1A3B5C7D";
/**
 * The Flea Market trader's spot, standing on the market floor at the free CA_stand 3F7DFD14... (WorldMap_WP, no
 * precondition, no quest uses it). Every quest chair up there is reserved for an EQ35 NPC (kola_hrustal_0, Silok,
 * leha_legenda_0): the first spot (Lex's listener C92678F5...) put the trader on top of one, and the free chair
 * 559BB6A3... tried next is in the cellar at z 69, where vanilla Romka sits (2026-11-29).
 */
const FLEA_TRADER_SPOT = { guid: "6A1C3E5B7D9F4A2C8E0B1D3F5A7C9E2B", action: "CA_Quest_KPK_Stand", pos: { x: 383133, y: 456233, z: 905 }, yaw: -150 };
/** The Depot's spare trader's spot: Chernozem's own (Garbage_L_Depo_Camp's CA_Quest_KPK_Stand 3FACD9FF..., the camp office). */
const DEPOT_TRADER_SPOT = { guid: "E9DD72ADC8E247F29218C6BB9BD77F74", action: "CA_Quest_KPK_Stand", pos: { x: 354578.81, y: 474650.92, z: 1114.83 }, yaw: -85.79 };
/** Chernozem's spawn actors: the camp quest's and the main quest's (E03_MQ01). */
const CHERNOZEM = ["25730FC14C83AA2166610788E5B381E2", "FBE652DA4898907EDB2FD0A63A6B44F1"];
/**
 * Vanilla nodes that finish when Chernozem dies: the camp quest's (it switches the Depot lairs off) and the main
 * quest's. Any of them finished means he is dead, also in a save where he died before this mod.
 */
const CHERNOZEM_DEATH_NODES = [
  "Garbage_L_Depo_Camp_OnNPCDeathEvent_Chernozem",
  "E03_MQ01_OnNPCDeathEvent_Chernozem",
  "E03_MQ01_Death_Chernozem",
  "E03_MQ01_OnNPCDeathEvent_BP_NPC_BanditChernozem",
  "E03_MQ01_OnNPCDeathEvent_BP_NPC_BanditChernozem_1",
];
/** The fixed NPCs' spawn actors. */
const FLEA_TRADER = "5FA4A82326AA4830A9B299D1AEE254A0";
const DEPOT_TECHNICIAN = "DE894E3AE71D44C2BA18E4FC022A43DE";
const DEPOT_TRADER = "5275D3D8EA354F6A9903585D336371A2";
/** Lift above the floor where a spawned NPC lands, as the guides (guides.mts). */
const ARRIVAL_LIFT = 100;

/**
 * Bump when a SpawnOnStart actor here changes: saves respawn it from the new prototype.
 * 2: the stash's blueprint changed to the self-registering variant. 3: the trader's spot is a plain chair.
 * 4: the spots are reserved for their NPCs. 5: CA_Quest_ spots for the fixed NPCs' Stay goals.
 */
const SPOT_VERSION = 7;

/**
 * Bump when a lair spawner changes. 2: units on their own NPC prototypes. 3: units killable by A-Life.
 * 4: a 30 m restriction radius.
 */
const LAIRS = oneUnitLairs(FIRST_MOD, 4, [
  {
    lair: `${FIRST_MOD}_DepotTechnicianLair`,
    unit: `${FIRST_MOD}_DepotTechnician`,
    source: "BanditBogdanMehanik",
    npc: `${FIRST_MOD}_DepotTechnicianNPC`,
    // semenyc_0, the base technician one tier above mid-game Konder (Rostok's Surup, Ivajlov, Hmaruk refkey him):
    // 962 upgrades. Konder could do the Drahunka but not the user's AK (2026-11-29). The exe allows only upgrades in
    // the technician's NPC prototype Upgrades list; nikolaj's is empty, so a copy of him refused all; garpia_0 is the
    // end-game base. Skadovsk's hello/bye dialogs and Bogdan's name and voice on top (NPC_IDENTITY).
    npcSource: "semenyc_0",
    faction: "DepoBandits",
    placed: true,
    pos: CHAIR.pos,
  },
  {
    lair: `${FIRST_MOD}_FleaTraderLair`,
    unit: `${FIRST_MOD}_FleaTrader`,
    source: "NeutralRomkaSobacik",
    npc: `${FIRST_MOD}_FleaTraderNPC`,
    npcSource: "romka_sobacik_0",
    faction: "Neutrals",
    placed: true,
    pos: FLEA_TRADER_SPOT.pos,
  },
  {
    // Chernozem's successor (user, 2026-11-28); his lair never switches on.
    lair: "MoreTraders_DepotTraderLair",
    unit: "MoreTraders_DepotTrader",
    source: "BanditVitkaSvistun",
    npc: "MoreTraders_DepotTraderNPC",
    npcSource: "vitka_svistun",
    faction: "DepoBandits",
    inactive: true,
    placed: true,
    pos: DEPOT_TRADER_SPOT.pos,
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
const UNIT_NPC_ROLES: Record<string, keyof typeof ROLE_FIELDS> = {
  romka_sobacik_0: "trader",
  vitka_svistun: "trader",
};

/** A unit NPC copied from another NPC's services keeps the look-alike's voice and greetings (vanilla bogdan_mehanik); names come from CREW_NAMES. */
const NPC_IDENTITY: Record<string, Record<string, string>> = {
  semenyc_0: {
    VoiceUA: "P",
    VoiceEN: "N",
    HelloDialogChain: "E03_MQ01_bogdan_mehanik_0_HelloTopic", // has text; nikolaj's lines showed raw sid_phrase_ keys (2026-11-29)
    ByeDialogChain: "E03_MQ01_bogdan_mehanik_0_ByeTopic",
  },
};

/** ObjPrototype fields per quest NPC: the boss trades in place (a bpatch); the others go on their lair units. */
const SERVICES: Record<string, Record<string, unknown>> = {
  BanditChernozem: { TradePrototypeSID: DEPOT_TRADER_TRADE_PROTOTYPE },
  BanditBogdanMehanik: { TradePrototypeSID: "Technician_Sultansk_TradePrototype", NPCType: "ENPCType::Technician" },
  NeutralRomkaSobacik: { TradePrototypeSID: RANDOM_TRADER_TRADE_PROTOTYPE },
  BanditVitkaSvistun: { TradePrototypeSID: DEPOT_TRADER_TRADE_PROTOTYPE },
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
  writeCrewLocalization();
  const unitRole = UNIT_NPC_ROLES[struct.SID];
  // Each crew member's own name (user, 2026-11-29), not the vanilla look-alike's.
  const name = CREW_NAMES[lair.npc] ? { NameTextKey: crewNameKey(lair.npc) } : {};
  return rootStruct(lair.npc, { ...(unitRole ? ROLE_FIELDS[unitRole] : {}), ...NPC_IDENTITY[struct.SID], ...name }, struct.SID) as any;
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
/** The fixed NPCs: spawn actor, unit, spot, and node key (the Flea Market trader's nodes as first built). */
const FIXED = [
  { key: "FleaTrader", nodeKey: "Trader", guid: FLEA_TRADER, unit: `${FIRST_MOD}_FleaTrader`, spot: FLEA_TRADER_SPOT },
  { key: "DepotTechnician", nodeKey: "Technician", guid: DEPOT_TECHNICIAN, unit: `${FIRST_MOD}_DepotTechnician`, spot: CHAIR },
  { key: "DepotTrader", nodeKey: "Trader", guid: DEPOT_TRADER, unit: "MoreTraders_DepotTrader", spot: DEPOT_TRADER_SPOT },
];

const npcOf = (unit: string) => LAIRS.lairs.find((l) => l.unit === unit)!.npc;

/** For e2e/crew.e2e.mts: each fixed NPC's ObjPrototype and spot, and Chernozem's ObjPrototype. */
export const E2E_CREW = FIXED.map(({ key, unit, spot }) => ({ key, unit, pos: spot.pos }));
export const E2E_CHERNOZEM_UNIT = "BanditChernozem";
/** A lair unit's spot, reserved for his NPC prototype. */
const unitSpot = (spot: { guid: string; action: string; pos: { x: number; y: number; z: number }; yaw: number }, unit: string) =>
  atStart(contextualActionActor(spot.guid, spot.pos, spot.action, spot.yaw, true, npcOf(unit)), FIRST_MOD, SPOT_VERSION);

export const writeCrewSpawns = () =>
  writeSpawnActorsInto(SPAWN_FILE, [
    unitSpot({ ...CHAIR, action: "CA_Quest_Sit_Chair" }, `${FIRST_MOD}_DepotTechnician`),
    contextualActionActor(OLD_GUIDE_SPOT.guid, OLD_GUIDE_SPOT.pos, "CA_Quest_Stand", OLD_GUIDE_SPOT.yaw, false),
    unitSpot(FLEA_TRADER_SPOT, `${FIRST_MOD}_FleaTrader`),
    unitSpot(DEPOT_TRADER_SPOT, "MoreTraders_DepotTrader"),
    ...LAIRS.actors(),
    ...FIXED.map((f) => npcActor(f.guid, f.unit, { ...f.spot.pos, z: f.spot.pos.z + ARRIVAL_LIFT }, f.spot.yaw)),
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
  // Started by meta's gameStartCommand on every load, and on quest start as vanilla Garbage_L_Depo_Camp_Start: in a
  // brand-new game the console command ran before the host quest existed, so the crew never spawned (e2e 2026-11-29).
  const start = Object.assign(technical(node, ON_WORLD_LOAD, null), { LaunchOnQuestStart: true });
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
  // Unlaunched: a build that despawned the fixed Flea Market trader (2026-11-28).
  const fixedTrader = ifCreated(node, `${L}_If_FixedFleaTraderCreated`, [idle], FLEA_TRADER);
  const successor = depotTraderStart(node, start.SID, idle);
  return [
    // Suffixes: 1 and 3 as first built; 0 and 2 are the guide lairs in the same group (guides.mts).
    ...lairsOff(node, L, start.SID, {
      1: lairGuid(FIRST_MOD, `${FIRST_MOD}_FleaTechnicianLair`),
      3: lairGuid(FIRST_MOD, `${FIRST_MOD}_FleaTraderLair`),
      4: lairGuid(FIRST_MOD, `${FIRST_MOD}_DepotTechnicianLair`),
      5: lairGuid(FIRST_MOD, "MoreTraders_DepotTraderLair"),
    }),
    ...FIXED.flatMap((f) =>
      placedNpc(node, HOST_QUEST, `${L}_${f.key}`, f.nodeKey, f.key === "DepotTrader" ? successor.ready : start.SID, f.guid, f.spot.guid, idle, f.spot).nodes,
    ),
    ...successor.nodes,
    fixedTrader,
    despawn(node, `${L}_Despawn_FixedFleaTrader`, [{ SID: fixedTrader.SID, Name: "True" }], FLEA_TRADER),
    // Unlaunched: earlier builds' lair switches (2026-11-28).
    ...depotTraderLairOn(node, idle),
    ...crewLairsReset(idle),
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

/**
 * Chernozem's successor comes some time after Chernozem's death (user, 2026-11-28): checked on every load, he spawns
 * once the main quest around Chernozem, E03_MQ01, is not running (finished or not started) and Chernozem is not alive
 * (vanilla IsAlive Equal on either spawn actor, False pin). `ready` launches the successor's placed-NPC nodes.
 *
 * The first gate (2026-11-28: vanilla death nodes Finished, then E03_MQ01 not Active) never let him in on a save
 * long past E03 (2026-11-29); its nodes stay defined (saves hold their names), launched only from `unused`.
 */
/** How far the player must be from the office spot for Chernozem's successor to appear (cm). */
const SUCCESSOR_AWAY = 5_000;

function depotTraderStart(node: NodeFactory, start: string, unused: string) {
  const P = "MoreTraders_DepotTrader";
  const ifNode = (SID: string, launchers: Parameters<typeof getLaunchers>[0], conditions: Struct[], or = false) =>
    node(SID, {
      NodePrototypeVersion: 1,
      NodeType: "EQuestNodeType::If",
      Launchers: getLaunchers(launchers),
      Conditions: new Struct({
        ...Object.fromEntries(conditions.map((c, i) => [i, new Struct({ 0: c })])),
        ...(or ? { ConditionCheckType: "EConditionCheckType::Or" } : {}),
      }),
    });
  // E03_MQ01 not running: finished, or not started yet (a new game spawns Chernozem at the camp; the user kills him
  // there in the prologue). The first try asked for Finished/Failed/Cancelled, which a prologue game never has.
  // Asked as "Active?" with the False pin leading on: a journal check on a quest that isn't in the journal yet (a new
  // game) fails whichever way it's asked, so "NotEqual Active" never passed there (e2e 2026-11-29: starting the chain
  // one node later spawned the successor). The NotEqual node stays defined, launched from `unused`.
  const questActive = ifNode(
    `${P}_If_MainQuestActive`,
    [start],
    [
      new Struct({
        ConditionType: "EQuestConditionType::JournalState",
        ConditionComparance: "EConditionComparance::Equal",
        JournalEntity: "EJournalEntity::Quest",
        JournalState: "EJournalState::Active",
        JournalQuestSID: "E03_MQ01",
      }),
    ],
  );
  const questIdle = ifNode(
    `${P}_If_MainQuestNotActive`,
    [unused],
    [
      new Struct({
        ConditionType: "EQuestConditionType::JournalState",
        ConditionComparance: "EConditionComparance::NotEqual",
        JournalEntity: "EJournalEntity::Quest",
        JournalState: "EJournalState::Active",
        JournalQuestSID: "E03_MQ01",
      }),
    ],
  );
  // Retired: "E03_MQ01 ended", launched from `unused`.
  const questEnded = ifNode(
    `${P}_If_MainQuestEnded`,
    [unused],
    ["Finished", "Failed", "Cancelled"].map(
      (state) =>
        new Struct({
          ConditionType: "EQuestConditionType::JournalState",
          ConditionComparance: "EConditionComparance::Equal",
          JournalEntity: "EJournalEntity::Quest",
          JournalState: `EJournalState::${state}`,
          JournalQuestSID: "E03_MQ01",
        }),
    ),
    true,
  );
  // "Is Chernozem alive?" on either of his spawn actors (the camp's 25730FC1..., E03_MQ01's FBE652DA...); its False
  // pin leads on. A missing or never-spawned NPC fails IsAlive whichever way it is asked, so the first try, "not
  // alive" (NotEqual), never passed on a save past E03 (live bisect 2026-11-29: starting Ready spawned him at once).
  // Death listeners on his two spawn actors (ChernozemDied) and the "died" gate over them (If_ChernozemGone) stay
  // defined, unlaunched as a gate: a new game here has Chernozem already dead when play starts, his listener ends
  // Excluded without firing, and the gate never passed (e2e 2026-11-29). The earlier worry, "a new game, where
  // Chernozem is not spawned yet, reads as not alive", was this dead Chernozem.
  const once = questNode(HOST_QUEST, false);
  const deathEvents = CHERNOZEM.map((guid, i) =>
    once(`${P}_OnChernozemDied_${i}`, {
      NodePrototypeVersion: 1,
      NodeType: "EQuestNodeType::OnNPCDeathEvent",
      Launchers: getLaunchers([start]),
      EventType: "EQuestEventType::OnObjDeath",
      TrackBeforeActive: false,
      TargetQuestGuid: guid,
    }),
  );
  const died = once(`${P}_ChernozemDied`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::Technical",
    Launchers: getLaunchers(deathEvents.map((e) => ({ SID: e.SID, Name: "" }))),
    StartDelay: 0,
  });
  const gone = ifNode(
    `${P}_If_ChernozemGone`,
    // Retired (2026-11-29): a Chernozem already dead when play starts (every new game here) never satisfies it (his
    // listener ends Excluded without firing, and NodeState Excluded doesn't match either). Launched from `unused`.
    [unused],
    [
      new Struct({
        ConditionType: "EQuestConditionType::NodeState",
        ConditionComparance: "EConditionComparance::Equal",
        TargetNode: died.SID,
        NodeState: "EQuestNodeState::Finished",
      }),
      // A Chernozem already dead when the listener starts (a new game: dead before play starts, e2e 2026-11-29)
      // leaves it Excluded without firing, as vanilla's own Garbage_L_Depo_Camp_OnNPCDeathEvent_Chernozem; the
      // listener on the never-spawned E03 copy stays Activated. Excluded counts as died.
      ...deathEvents.map(
        (e) =>
          new Struct({
            ConditionType: "EQuestConditionType::NodeState",
            ConditionComparance: "EConditionComparance::Equal",
            TargetNode: e.SID,
            NodeState: "EQuestNodeState::Excluded",
          }),
      ),
      new Struct({
        ConditionType: "EQuestConditionType::JournalState",
        ConditionComparance: "EConditionComparance::Equal",
        JournalEntity: "EJournalEntity::Quest",
        JournalState: "EJournalState::Finished",
        JournalQuestSID: "E03_MQ01",
      }),
    ],
    true,
  );
  const alive = ifNode(
    `${P}_If_ChernozemAlive`,
    // Straight after "E03_MQ01 not active": a new game has Chernozem spawned (dead or alive) at the camp, so
    // "alive?" answers there; while he lives (either copy), True keeps the successor away.
    [{ SID: questActive.SID, Name: "False" }],
    CHERNOZEM.map(
      (guid) =>
        new Struct({
          ConditionType: "EQuestConditionType::IsAlive",
          ConditionComparance: "EConditionComparance::Equal",
          TargetCharacter: guid,
          RequiredSquadMembers: "ERequiredSquadMembers::AllMembers",
        }),
    ),
    true,
  );
  // Retired: the NotEqual version, launched from `unused` (saves hold its name).
  const notAlive = ifNode(
    `${P}_If_ChernozemNotAlive`,
    [unused],
    CHERNOZEM.map(
      (guid) =>
        new Struct({
          ConditionType: "EQuestConditionType::IsAlive",
          ConditionComparance: "EConditionComparance::NotEqual",
          TargetCharacter: guid,
          RequiredSquadMembers: "ERequiredSquadMembers::AllMembers",
        }),
    ),
    true,
  );
  // Not while the player can watch him pop in: more than 50 m from the office spot (user, 2026-11-29). The chain
  // re-runs (Repeatable), so he comes once the player has walked away.
  const away = ifNode(`${P}_If_PlayerAway`, [{ SID: alive.SID, Name: "False" }], [
    new Struct({
      ConditionType: "EQuestConditionType::DistanceToPoint",
      ConditionComparance: "EConditionComparance::Greater",
      TargetCharacter: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      NumericValue: SUCCESSOR_AWAY,
      TargetPoint: new Struct({ X: DEPOT_TRADER_SPOT.pos.x, Y: DEPOT_TRADER_SPOT.pos.y, Z: DEPOT_TRADER_SPOT.pos.z }),
      RequiredSquadMembers: "ERequiredSquadMembers::AllMembers",
    }),
  ]);
  const ready = technical(node, `${P}_Ready`, [{ SID: away.SID, Name: "True" }]);
  // The first gate, retired.
  const dead = chernozemDead(node, `${P}_If_ChernozemDead`, unused);
  const questOver = ifNode(`${P}_If_MainQuestNotRunning`, [{ SID: dead.SID, Name: "True" }], [
    new Struct({
      ConditionType: "EQuestConditionType::JournalState",
      ConditionComparance: "EConditionComparance::NotEqual",
      JournalEntity: "EJournalEntity::Quest",
      JournalState: "EJournalState::Active",
      JournalQuestSID: "E03_MQ01",
    }),
  ]);
  return { ready: ready.SID, nodes: [questActive, questIdle, ...deathEvents, died, gone, questEnded, alive, notAlive, away, ready, dead, questOver] };
}

/** An If over the vanilla nodes that finish at Chernozem's death; True once he is dead. */
const chernozemDead = (node: NodeFactory, SID: string, start: string) =>
  node(SID, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::If",
    Launchers: getLaunchers([start]),
    Conditions: new Struct({
      ...Object.fromEntries(
        CHERNOZEM_DEATH_NODES.map((n, i) => [
          i,
          new Struct({
            0: new Struct({
              ConditionType: "EQuestConditionType::NodeState",
              ConditionComparance: "EConditionComparance::Equal",
              TargetNode: n,
              NodeState: "EQuestNodeState::Finished",
            }),
          }),
        ]),
      ),
      ConditionCheckType: "EConditionCheckType::Or",
    }),
  });

/** An earlier build's successor lair switch (2026-11-28); kept defined, `start` is the unused node. */
function depotTraderLairOn(node: NodeFactory, start: string) {
  const P = "MoreTraders_DepotTrader";
  const lair = lairGuid(FIRST_MOD, "MoreTraders_DepotTraderLair");
  const deaths = CHERNOZEM.map((guid, i) =>
    questNode(HOST_QUEST, false)(`${P}_OnChernozemDeath_${i}`, {
      NodePrototypeVersion: 1,
      NodeType: "EQuestNodeType::OnNPCDeathEvent",
      Launchers: getLaunchers([start]),
      EventType: "EQuestEventType::OnObjDeath",
      TrackBeforeActive: false,
      TargetQuestGuid: guid,
    }),
  );
  return [
    ...deaths,
    node(`${P}_LairOn`, {
      NodePrototypeVersion: 1,
      NodeType: "EQuestNodeType::ToggleLairActivity",
      // Only the unused node: the earlier build's death events may still be active in a save.
      Launchers: getLaunchers([start]),
      TargetQuestGuid: lair,
      Activate: true,
      ForceDespawn: false,
    }),
  ];
}

/**
 * Once per save (not Repeatable): the technician's and the trader's lairs off with their units despawned, then on,
 * so the duplicates mortal builds left (two technicians, two traders) go before the units turn immortal.
 */
function crewLairsReset(start: string) {
  const once = questNode(HOST_QUEST, false);
  const R = `${N}_ImmortalCrewReset`;
  const spawners = { Technician: lairGuid(FIRST_MOD, `${FIRST_MOD}_DepotTechnicianLair`), Trader: lairGuid(FIRST_MOD, `${FIRST_MOD}_FleaTraderLair`) };
  const toggle = (SID: string, launcher: string, spawner: string, on: boolean) =>
    once(SID, {
      NodePrototypeVersion: 1,
      NodeType: "EQuestNodeType::ToggleLairActivity",
      Launchers: getLaunchers([launcher]),
      TargetQuestGuid: spawner,
      Activate: on,
      ForceDespawn: !on,
    });
  return Object.entries(spawners).flatMap(([key, spawner]) => {
    const off = toggle(`${R}_Off_${key}`, start, spawner, false);
    const wait = technical(once, `${R}_Wait_${key}`, [off.SID], 2);
    return [off, wait, toggle(`${R}_On_${key}`, wait.SID, spawner, true)];
  });
}

let questNodesAdded = false;
/** QUEST's and the world-load nodes, in a vanilla quest file no other mod adds nodes to (the guides' nodes, guides.mts, share it). */
export const transformQuestNodePrototypes: StructTransformer<Struct> = async () => {
  if (questNodesAdded) return null;
  questNodesAdded = true;
  return [...legacyQuestNodes(), ...worldLoadNodes()];
};
transformQuestNodePrototypes.files = ["/QuestNodePrototypes/Garbage_L_Depo_Camp.cfg"];
