import { Struct } from "s2cfgtojson";
import type { NPCPrototype, ObjPrototype } from "s2cfgtojson";
import type { StructTransformer } from "../../src/meta-type.mts";
import { contextualActionActor, npcActor, rootStruct, writeSpawnActorsInto } from "../../src/spawn-actors.mts";
import { oneUnitLairs } from "../../src/one-unit-lairs.mts";
import {
  HUB_GUIDE_TOPICS,
  HUB_TRAVEL_TOPICS,
  hubTopic,
  atStart,
  lairsOff,
  placedNpc,
  questNode,
  technical,
  travelTopic,
  type NodeFactory,
} from "../../src/quest-node-builders.mts";
import { DEPOT_GUIDE, FLEA_MARKET_GUIDE } from "./fastTravel.mts";
import { ON_WORLD_LOAD as CREW_ON_WORLD_LOAD } from "./crew.mts";
import { CREW_NAMES, crewNameKey, writeCrewLocalization } from "./writeLocalization.mts";

/**
 * The Depot guide (Sura Valenyj, smoking beside the camp's technician) and the Flea Market guide (Kolya Khrustal), as
 * fixed NPCs (2026-11-21): a guide's travel topic comes only from a quest SetDialog aimed at an NPC's GUID, which lair
 * units lack, so each guide is a spawn actor of his lair unit's ObjPrototype (services, face, quest protection), wired
 * as vanilla Skadovsk_Hub wires Chervonets: an OnNPCCreateEvent (OnModelCreate) launches his stay goal and his
 * travel-topic SetDialog. On existing saves the hub quest is long running, so the world-load node starts the event
 * node and spawns the guide when he is missing (Invulnerable, as vanilla hub guides); the settle delay also launches
 * the goal and topic once per load, for a guide whose model already exists. Their first lairs are switched off.
 *
 * The guides trade with Guide_TradePrototype, which SpecialistMerchants defines.
 *
 * SIDs and GUIDs keep the "SpecialistMerchants" names they were first built under (inside SpecialistMerchants,
 * 2026-11-21): saves from that build hold them.
 */
const FIRST_MOD = "SpecialistMerchants";
const HOST_QUEST = "Garbage_L_Depo_Camp";
/** Kept from when the guides were their own mod (MoreGuidesDestinations, merged 2026-11-29): saves hold the name. */
export const GUIDES_ON_WORLD_LOAD = "MoreGuidesDestinations_OnWorldLoad";
/** Prefix of the guide nodes as first built, in the Depot world-load group. */
const L = `${FIRST_MOD}_Depot_Load`;

/** Floor height arrival points and spawns are measured from, plus the lift that lands the NPC on it. */
const ARRIVAL_LIFT = 100;

/** Sura smokes here: measured standing at 356516 475400 657 (eye height 92), facing 356347 475648. */
const DEPOT_GUIDE_SPOT = { guid: "4E8D2B6A1C3F4A7B9D0E5C2A8B1F3D6E", pos: { x: 356516, y: 475400, z: 565 }, yaw: 124.3 };
/** At the spot of one of Lex's listeners (EQ35_LogicLevel_WP, which may unload). */
const FLEA_GUIDE_SPOT = { guid: "1F3B5D7A9C2E4B6D8F0A1C3E5B7D9F2A", pos: { x: 382611, y: 455924, z: 895 }, yaw: 150 };

/** Bump when a SpawnOnStart actor here changes: saves respawn it from the new prototype. 3: reserved for the guides. */
const SPOT_VERSION = 3;

/** Bump when a lair spawner changes. 2: units on their own NPC prototypes. 3: units killable by A-Life. */
const LAIRS = oneUnitLairs(FIRST_MOD, 3, [
  {
    lair: `${FIRST_MOD}_DepotGuideLair`,
    unit: `${FIRST_MOD}_DepotGuide`,
    source: "BanditSuraValenyj",
    npc: `${FIRST_MOD}_DepotGuideNPC`,
    npcSource: "sura_valenyj",
    faction: "DepoBandits",
    placed: true,
    pos: DEPOT_GUIDE_SPOT.pos,
  },
  {
    lair: `${FIRST_MOD}_FleaGuideLair`,
    unit: `${FIRST_MOD}_FleaGuide`,
    source: "NeutralKolaHrustal",
    npc: `${FIRST_MOD}_FleaGuideNPC`,
    npcSource: "kola_hrustal_0",
    faction: "Neutrals",
    placed: true,
    pos: FLEA_GUIDE_SPOT.pos,
  },
]);

const unitOf = (source: string) => LAIRS.lairs.find((l) => l.source === source)!.unit;
const PLACED_GUIDES = [
  {
    key: "DepotGuide",
    guid: "B54D5E2B14674C96AA2D6DB5599BA12C",
    unit: unitOf("BanditSuraValenyj"),
    spot: DEPOT_GUIDE_SPOT,
    topic: HUB_TRAVEL_TOPICS.chervonets,
    topics: HUB_GUIDE_TOPICS.chervonets,
  },
  {
    key: "FleaGuide",
    guid: "B6136A84BE9E4A37981E27F52CF07445",
    unit: unitOf("NeutralKolaHrustal"),
    spot: FLEA_GUIDE_SPOT,
    topic: HUB_TRAVEL_TOPICS.volk,
    topics: HUB_GUIDE_TOPICS.volk,
  },
];
type PlacedGuide = (typeof PLACED_GUIDES)[number];
/** For e2e/guides.e2e.mts: each placed guide's ObjPrototype and spot. */
export const E2E_GUIDES = PLACED_GUIDES.map(({ key, unit, spot }) => ({ key, unit, pos: spot.pos }));

/** NPC prototype service fields, as vanilla `dada_lena`; NPCMarker is the map label. */
const guideFields = (table: string) => ({ NPCType: "ENPCType::Guide", NPCMarker: "Guider", FastTravelPrototypeSID: table });
const NPC_TABLES: Record<string, string> = { sura_valenyj: DEPOT_GUIDE, kola_hrustal_0: FLEA_MARKET_GUIDE };

/** The guides' units: copies of the vanilla quest NPCs with guide trade. */
export const transformQuestObjPrototypes: StructTransformer<ObjPrototype> = async (struct) =>
  LAIRS.unitFor(struct, {
    TradePrototypeSID: "Guide_TradePrototype",
    ...(struct.ItemGeneratorPrototypeSID ? {} : { ItemGeneratorPrototypeSID: "MainTraderItemGeneratorV1" }),
  }) ?? null;
transformQuestObjPrototypes.files = ["/QuestObjPrototypes.cfg"];

/** The units' own NPC prototypes (`{refkey=<vanilla>}`, only the guide fields restated). */
export const transformNPCPrototypes: StructTransformer<NPCPrototype> = async (struct) => {
  const lair = LAIRS.lairs.find((l) => l.npcSource === struct.SID);
  if (!lair) return null;
  writeCrewLocalization();
  // Each guide's own name (user, 2026-11-29), not the vanilla look-alike's.
  const name = CREW_NAMES[lair.npc] ? { NameTextKey: crewNameKey(lair.npc) } : {};
  return rootStruct(lair.npc, { ...guideFields(NPC_TABLES[struct.SID]), ...name }, struct.SID) as any;
};
transformNPCPrototypes.files = ["/NPCPrototypes.cfg"];

let lairPrototypesAdded = false;
export const transformGenericLairPrototypes = async () => {
  if (lairPrototypesAdded) return null;
  lairPrototypesAdded = true;
  return LAIRS.prototypes();
};
transformGenericLairPrototypes.files = ["/GenericLairPrototypes.cfg"];

/** A guide's NPC at his spot; spawned by the quest. */
const guideActor = (g: PlacedGuide) =>
  npcActor(g.guid, g.unit, { ...g.spot.pos, z: g.spot.pos.z + ARRIVAL_LIFT }, g.spot.yaw);

/**
 * A vanilla always-loaded spawn file by the Depot camp (a contextual-action spot); the guides' actors are appended to
 * it. writeSpawnActorsInto writes the whole file, so it must be one no other mod writes (MoreTraders uses D8111A75...).
 */
const SPAWN_FILE = "SpawnActorPrototypes/WorldMap_WP/5075079243582C1BC9A18ABA0A64DE6A.cfg";

/** Called from meta's onFinish (prepare-configs wipes raw cfgs before every run). */
export const writeGuideSpawns = () =>
  writeSpawnActorsInto(SPAWN_FILE, [
    // Reserved for the guide, as vanilla reserves each hub NPC's quest spot (kola_hrustal_0's C92678F5...).
    atStart(contextualActionActor(DEPOT_GUIDE_SPOT.guid, DEPOT_GUIDE_SPOT.pos, "CA_Quest_Smoke_Stand", DEPOT_GUIDE_SPOT.yaw, true, `${FIRST_MOD}_DepotGuideNPC`), FIRST_MOD, SPOT_VERSION),
    atStart(contextualActionActor(FLEA_GUIDE_SPOT.guid, FLEA_GUIDE_SPOT.pos, "CA_Quest_KPK_Stand", FLEA_GUIDE_SPOT.yaw, true, `${FIRST_MOD}_FleaGuideNPC`), FIRST_MOD, SPOT_VERSION),
    ...LAIRS.actors(),
    ...PLACED_GUIDES.map(guideActor),
  ]);

function placedGuideNodes(node: NodeFactory, start: string, g: PlacedGuide) {
  const P = `${L}_${g.key}`;
  // Retired nodes hang off a node that never runs (as MoreTraders' `_Load_Unused`).
  const { nodes, goalLaunchers } = placedNpc(node, HOST_QUEST, P, "Guide", start, g.guid, g.spot.guid, `${L}_Unused`, g.spot);
  // As a hub guide (user, 2026-11-28): his hub counterpart's Hello, Bye and Busy topics besides the travel one.
  return [
    ...nodes,
    travelTopic(node, `${P}_SetDialog_Travel`, goalLaunchers, g.topic, g.guid),
    ...g.topics.map((t) => hubTopic(node, `${P}_SetDialog_${t.topic}`, goalLaunchers, t, g.guid)),
  ];
}

let questNodesAdded = false;
/** World-load nodes in HOST_QUEST, all Repeatable but the OnCreate events; meta's gameStartCommand starts them. */
export const transformQuestNodePrototypes: StructTransformer<Struct> = async () => {
  if (questNodesAdded) return null;
  questNodesAdded = true;
  const node = questNode(HOST_QUEST, true);
  // Started on every load by the crew's world-load node (the mod's one gameStartCommand starts that one), and on quest
  // start as vanilla Garbage_L_Depo_Camp_Start: in a brand-new game the console command ran before the host quest
  // existed, so the crew never spawned (e2e 2026-11-29).
  const start = Object.assign(technical(node, GUIDES_ON_WORLD_LOAD, [CREW_ON_WORLD_LOAD]), { LaunchOnQuestStart: true });
  // Suffixes as first built (the lairs' index among the crew lairs switched off).
  const [depot, flea] = LAIRS.offSpawners;
  return [
    start,
    ...lairsOff(node, L, start.SID, { 0: depot, 2: flea }),
    ...PLACED_GUIDES.flatMap((g) => placedGuideNodes(node, start.SID, g)),
  ];
};
transformQuestNodePrototypes.files = ["/QuestNodePrototypes/Garbage_L_Depo_Camp.cfg"];
