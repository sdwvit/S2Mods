import { Struct } from "s2cfgtojson";
import { getLaunchers } from "./struct-utils.mts";
import { rootStruct } from "./spawn-actors.mts";

/**
 * Quest-node builders shaped like vanilla nodes, for mods that add world-load nodes to a vanilla quest
 * (MoreTraders, MoreGuidesDestinations).
 */
export type Launch = Parameters<typeof getLaunchers>[0];
export type NodeFactory = (SID: string, fields: Record<string, unknown>) => Struct & { SID: string };

/** A node factory for `quest`; world-load nodes are Repeatable so they run on every load. */
export const questNode =
  (quest: string, repeatable: boolean): NodeFactory =>
  (SID, fields) =>
    rootStruct(SID, { QuestSID: quest, ...(repeatable ? { Repeatable: true } : {}), ...fields });

export const isCreated = (guid: string) =>
  new Struct({
    0: new Struct({
      0: new Struct({ ConditionType: "EQuestConditionType::IsCreated", ConditionComparance: "EConditionComparance::Equal", TargetPlaceholder: guid }),
    }),
  });

export const technical = (node: NodeFactory, SID: string, launchers: Launch | null, StartDelay = 0) =>
  node(SID, { NodePrototypeVersion: 1, NodeType: "EQuestNodeType::Technical", ...(launchers ? { Launchers: getLaunchers(launchers) } : {}), StartDelay });

export const ifCreated = (node: NodeFactory, SID: string, launchers: Launch, guid: string) =>
  node(SID, { NodePrototypeVersion: 1, NodeType: "EQuestNodeType::If", Launchers: getLaunchers(launchers), Conditions: isCreated(guid) });

export const spawn = (node: NodeFactory, SID: string, launchers: Launch, guid: string, invulnerable = false) =>
  node(SID, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::Spawn",
    Launchers: getLaunchers(launchers),
    TargetQuestGuid: guid,
    IgnoreDamageType: invulnerable ? "EIgnoreDamageType::Invulnerable" : "EIgnoreDamageType::None",
    SpawnHidden: false,
    SpawnNodeExcludeType: "ESpawnNodeExcludeType::SeamlessDespawn",
  });

/** As vanilla EQ35_Despawn_BP_NPC_Bandit_EQ35_AdTroop. */
export const despawn = (node: NodeFactory, SID: string, launchers: Launch, guid: string) =>
  node(SID, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::Despawn",
    Launchers: getLaunchers(launchers),
    TargetQuestGuid: guid,
    SpawnNodeExcludeType: "ESpawnNodeExcludeType::ForceDespawn",
    SpecificItemDespawn: false,
  });

/** Stay at a contextual-action spot, shaped like vanilla E03_MQ01_SetAIBehavior_BP_NPC_DepoBandit_Stealth_BogdanMehanik. */
export const stayAt = (node: NodeFactory, SID: string, launchers: Launch, guid: string, spot: string, ignoreEmission = false) =>
  node(SID, {
    NodePrototypeVersion: ignoreEmission ? 3 : 2,
    NodeType: "EQuestNodeType::SetAIBehavior",
    Launchers: getLaunchers(launchers),
    TargetQuestGuid: guid,
    GoalPriority: "EGoalPriority::HigherThanALife",
    IgnoreRadiationFeilds: false,
    IgnoreAnomalyFields: false,
    IgnoreEmission: ignoreEmission,
    IgnoreCombat: false,
    IgnoreThreat: false,
    ReactOnApproachWithWeapon: false,
    ReactOnNonEnemySounds: false,
    FailureByEmission: false,
    FailureByCombat: false,
    FailureByThreat: false,
    FailureByTargetLost: false,
    FailureByPlayerKill: false,
    FailureByHumanKil: false,
    FailureByMutantKill: false,
    ThreatsReactRange: 5000,
    CanBeInterrupted: true,
    WeaponState: "EWeaponState::NoWeapon",
    UseSecondaryWeapon: false,
    BehaviorType: "EBehaviorType::Stay",
    MovementType: "EMovementBehaviour::Walk",
    StayContextualAction: spot,
    CanBeTeleported: true,
  });

/** "Spawn `guid` unless it exists": an If on IsCreated whose False pin spawns it. */
export const ensure = (node: NodeFactory, prefix: string, key: string, start: string, guid: string, invulnerable = false) => {
  const check = ifCreated(node, `${prefix}_If_${key}Created`, [start], guid);
  return [check, spawn(node, `${prefix}_Spawn_${key}`, [{ SID: check.SID, Name: "False" }], guid, invulnerable)];
};

/**
 * A fixed NPC (spawn actor `guid`, spawns.mts npcActor) kept at contextual-action spot `spot`, wired as vanilla
 * Skadovsk_Hub wires Chervonets: an OnModelCreate event and a settle delay after `start` both launch his stay goal.
 * The event node is not Repeatable (it stays active and fires on every model creation, as vanilla's); the settle
 * delay launches the goal once per load, for a model that already exists. The goal ignores emissions (2026-11-29: the
 * Depot guide sheltered in a tunnel and stayed there).
 *
 * He is spawned once per save (non-Repeatable If on IsCreated, then Spawn), invulnerable. The first build's
 * Repeatable If/Spawn re-ran on every quest update and spawned a new copy whenever he read as not created (offline),
 * leaving goal-less copies wandering (three Flea Market traders, 2026-11-29); it stays defined, launched from `unused`.
 * Node names: `<prefix>_OnCreate`, `_If_<key>CreatedOnce`, `_SpawnOnce_<key>`, `_Settle`, `_Stay`; retired
 * `_If_<key>Created`, `_Spawn_<key>`. `goalLaunchers` launch further per-model nodes (a guide's travel topic).
 */
/** How far a fixed NPC may stray before the load check teleports him home (cm). */
const STRAY_LIMIT = 1500;

export function placedNpc(
  node: NodeFactory,
  hostQuest: string,
  prefix: string,
  key: string,
  start: string,
  guid: string,
  spot: string,
  unused: string,
  home: { pos: { x: number; y: number; z: number }; yaw: number },
) {
  const once = questNode(hostQuest, false);
  const created = once(`${prefix}_OnCreate`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::OnNPCCreateEvent",
    Launchers: getLaunchers([start]),
    EventType: "EQuestEventType::OnModelCreate",
    TrackBeforeActive: false,
    TargetQuestGuid: guid,
  });
  const check = once(`${prefix}_If_${key}CreatedOnce`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::If",
    Launchers: getLaunchers([start]),
    Conditions: isCreated(guid),
  });
  const spawnOnce = once(`${prefix}_SpawnOnce_${key}`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::Spawn",
    Launchers: getLaunchers([{ SID: check.SID, Name: "False" }]),
    TargetQuestGuid: guid,
    IgnoreDamageType: "EIgnoreDamageType::Invulnerable",
    SpawnHidden: false,
    SpawnNodeExcludeType: "ESpawnNodeExcludeType::SeamlessDespawn",
  });
  const settle = technical(node, `${prefix}_Settle`, [start], 5);
  // Home check on every load: more than STRAY_LIMIT from his spot (the Depot guide stayed in a tunnel after an
  // emission and his stay goal never walked him back, e2e 2026-11-29) teleports him there, as vanilla
  // TeleportCharacter nodes do; the stay goal then seats him.
  const far = node(`${prefix}_If_FarFromSpot`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::If",
    Launchers: getLaunchers([settle.SID]),
    Conditions: new Struct({
      0: new Struct({
        0: new Struct({
          ConditionType: "EQuestConditionType::DistanceToPoint",
          ConditionComparance: "EConditionComparance::Greater",
          TargetCharacter: guid,
          NumericValue: STRAY_LIMIT,
          TargetPoint: new Struct({ X: home.pos.x, Y: home.pos.y, Z: home.pos.z }),
          RequiredSquadMembers: "ERequiredSquadMembers::AllMembers",
        }),
      }),
    }),
  });
  const goHome = node(`${prefix}_ReturnToSpot`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::TeleportCharacter",
    Launchers: getLaunchers([{ SID: far.SID, Name: "True" }]),
    TargetQuestGuid: guid,
    TeleportLocationAndRotation: new Struct({ X: home.pos.x, Y: home.pos.y, Z: home.pos.z + 100, Pitch: 0, Yaw: home.yaw, Roll: 0 }),
    TeleportType: "EGSCTeleportType::None",
  });
  const goalLaunchers = [created.SID, settle.SID];
  return {
    goalLaunchers,
    nodes: [
      created,
      check,
      spawnOnce,
      ...ensure(node, prefix, key, unused, guid, true),
      settle,
      far,
      goHome,
      stayAt(node, `${prefix}_Stay`, [...goalLaunchers, goHome.SID], guid, spot, true),
    ],
  };
}

/**
 * Switch lairs off with their units despawned, as vanilla EQ35_P does to the Flea Market. `spawners` maps a node
 * suffix to a lair spawner GUID (`<prefix>_LairOff_<suffix>`; keep suffixes once played, saves hold node names).
 */
export const lairsOff = (node: NodeFactory, prefix: string, start: string, spawners: Record<string, string>) =>
  Object.entries(spawners).map(([suffix, spawner]) =>
    node(`${prefix}_LairOff_${suffix}`, {
      NodePrototypeVersion: 1,
      NodeType: "EQuestNodeType::ToggleLairActivity",
      Launchers: getLaunchers([start]),
      TargetQuestGuid: spawner,
      Activate: false,
      ForceDespawn: true,
    }),
  );

/**
 * Vanilla hub guides' travel topic chains. A mod guide gets one through a quest SetDialog (DialogMembers = his
 * GUID), so the lines keep their text in every language. Renamed copies (refkey per dialog, 2026-11-21) showed
 * untranslated keys and hung on the first line with no way out.
 */
export const HUB_TRAVEL_TOPICS = {
  // Skadovsk guide Chervonets'; its reputation check reads SultanBandits.
  chervonets: { chain: "Sultansk_Hub_cervonec_0_TravelTopic", phrases: ["_TravelTopic_63061", "_TravelTopicGoodRep_63062", "_TravelTopicBadRep_63063"] },
  // Rookie Village guide Volk's; its check reads Neutrals.
  volk: { chain: "RookieVillage_Hub_volk_1_TravelTopic", phrases: ["_TravelTopic_62342", "_TravelTopicGoodRep_62343", "_TravelTopicBadRep_62344"] },
};
export type TravelTopic = (typeof HUB_TRAVEL_TOPICS)[keyof typeof HUB_TRAVEL_TOPICS];

/** The same hub guides' other standing topics, as their hub quests set them on every model creation. */
export const HUB_GUIDE_TOPICS = {
  chervonets: [
    { topic: "Hello", chain: "Sultansk_Hub_cervonec_0_HelloTopic", phrases: ["_HelloTopicGoodRep_32530", "_HelloTopic_32529", "_HelloTopicBadRep_32531"] },
    { topic: "Bye", chain: "Sultansk_Hub_cervonec_0_ByeTopic", phrases: ["_bye_32532", "_ByeTopicGoodRep_63057", "_ByeTopicBadRep_63058"] },
    { topic: "Busy", chain: "Sultansk_Hub_cervonec_0_BusyTopic", phrases: ["_1_63064"] },
  ],
  // Volk has no hello topic.
  volk: [
    { topic: "Bye", chain: "RookieVillage_Hub_volk_1_ByeTopic", phrases: ["_ByeTopicGoodRep_62340", "_ByeTopic_62339", "_ByeTopicBadRep_62341"] },
    { topic: "Busy", chain: "RookieVillage_Hub_volk_1_BusyTopic", phrases: ["_BusyTopic_62345"] },
  ],
};
export type HubTopic = { topic: string; chain: string; phrases: string[] };

/** Shaped like vanilla Skadovsk_Hub's SetDialog of Chervonets' travel topic: hub topic `t`, spoken by `guid`. */
export const travelTopic = (node: NodeFactory, SID: string, launchers: Launch, t: TravelTopic, guid: string) =>
  hubTopic(node, SID, launchers, { topic: "Travel", ...t }, guid);

/** A hub guide's standing topic (Hello, Bye, Busy, Travel), shaped like vanilla Skadovsk_Hub's SetDialog nodes. */
export function hubTopic(node: NodeFactory, SID: string, launchers: Launch, t: HubTopic, guid: string) {
  const LastPhrases = new Struct();
  t.phrases.forEach((p, i) => LastPhrases.addNode(new Struct({ FinishNode: false, LastPhraseSID: t.chain + p }), String(i)));
  return node(SID, {
    NodePrototypeVersion: 4,
    NodeType: "EQuestNodeType::SetDialog",
    OutputPinNames: new Struct({ 0: "End", 1: "Interrupt" }),
    Launchers: getLaunchers(launchers),
    LastPhrases,
    DialogChainPrototypeSID: t.chain,
    DialogMembers: new Struct({ 0: guid }),
    TalkThroughRadio: new Struct({ 0: false }),
    DialogObjectLocation: new Struct({ 0: new Struct({ X: 0, Y: 0, Z: 0 }) }),
    NPCToStartDialog: -1,
    StartForcedDialog: false,
    WaitAllDialogEndingsToFinish: false,
    IsComment: false,
    OverrideDialogTopic: `EOverrideDialogTopic::${t.topic}`,
    CanExitAnytime: false,
    ContinueThroughRadio: false,
    CallPlayer: false,
    SeekPlayer: false,
    CallPlayerRadius: 1000,
  });
}

/** Marks a SpawnOnStart actor with a mod version, so a save that predates it (or an older version) spawns it. */
export const atStart = (actor: Struct, mod: string, version: number) =>
  Object.assign(actor, {
    NodePrototypeAppliedMods: new Struct({
      __internal__: { bpatch: true },
      [mod]: new Struct({ NodePrototypeModVersion: version }),
    }),
  });
