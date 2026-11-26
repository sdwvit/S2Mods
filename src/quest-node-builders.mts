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
export const stayAt = (node: NodeFactory, SID: string, launchers: Launch, guid: string, spot: string) =>
  node(SID, {
    NodePrototypeVersion: 2,
    NodeType: "EQuestNodeType::SetAIBehavior",
    Launchers: getLaunchers(launchers),
    TargetQuestGuid: guid,
    GoalPriority: "EGoalPriority::HigherThanALife",
    IgnoreRadiationFeilds: false,
    IgnoreAnomalyFields: false,
    IgnoreEmission: false,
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

/** Shaped like vanilla Skadovsk_Hub's SetDialog of Chervonets' travel topic: hub topic `t`, spoken by `guid`. */
export function travelTopic(node: NodeFactory, SID: string, launchers: Launch, t: TravelTopic, guid: string) {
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
    OverrideDialogTopic: "EOverrideDialogTopic::Travel",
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
