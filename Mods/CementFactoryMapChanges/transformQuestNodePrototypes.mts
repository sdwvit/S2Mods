import { Struct } from "s2cfgtojson";
import { getLaunchers } from "../../src/struct-utils.mts";
import { questNode, technical } from "../../src/quest-node-builders.mts";

/**
 * Sleep in the placed arena chair (BP_Bed_Arena, editor-placed in this mod's content bundle).
 *
 * In game the chair comes up with its interaction inactive even with Is Interaction Active ticked on the
 * instance; the arena quest SQ20 never signals its chairs. BP_Bed has ReceiverInteractOn / ReceiverInteractOff
 * signal receivers, so a SendSignal node to the instance's ReceiverInteractOn GUID (set in the editor) switches
 * it on, as E07_MQ05_SendSignal_Bed_On does for its bed.
 *
 * A signal sent while the actor is not loaded is dropped (stalker2-blueprints game-facts, quest doors), so it is
 * sent when the player comes near, and re-armed once the player is far enough for the chair to unload.
 *
 * KICK is started by meta.gameStartCommand on every world load; everything after it is cfg, so changes here need
 * only the cfg repack.
 */
const HOST_QUEST = "CementFactory_L";
const N = `${HOST_QUEST}_CementFactoryMapChanges_ArenaChair`;
export const KICK = `${N}_Kick`;

/** The placed chair's ReceiverInteractOn (instance GUID). ReceiverInteractOff is FE42E04F466C903283A601BCDE57B777. */
const CHAIR_INTERACT_ON = "D82F0BB44CE97653AB31A4B26229153B";
/** The placed chair's location (its actor file in __ExternalActors__, RelativeLocation). */
const CHAIR = { X: 495439.672, Y: 377069.336, Z: 1089.835 };
const PLAYER = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const NEAR_CM = 5000;
const FAR_CM = 15000;

const distance = (comparance: "LessOrEqual" | "Greater", cm: number) =>
  new Struct({
    0: new Struct({
      0: new Struct({
        ConditionType: "EQuestConditionType::DistanceToPoint",
        ConditionComparance: `EConditionComparance::${comparance}`,
        TargetCharacter: PLAYER,
        NumericValue: cm,
        TargetPoint: new Struct(CHAIR),
        RequiredSquadMembers: "ERequiredSquadMembers::AllMembers",
      }),
    }),
  });

function chairNodes() {
  const node = questNode(HOST_QUEST, true);
  const kick = technical(node, KICK, null, 5); // chains started right at world load get dropped
  const near = node(`${N}_Near`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::Condition",
    Launchers: getLaunchers([kick.SID, `${N}_Far`]),
    Conditions: distance("LessOrEqual", NEAR_CM),
  });
  const signal = node(`${N}_InteractOn`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::SendSignal",
    Launchers: getLaunchers([near.SID]),
    SignalReceiverGuid: CHAIR_INTERACT_ON,
  });
  const far = node(`${N}_Far`, {
    NodePrototypeVersion: 1,
    NodeType: "EQuestNodeType::Condition",
    Launchers: getLaunchers([signal.SID]),
    Conditions: distance("Greater", FAR_CM),
  });
  return [kick, near, signal, far];
}

let emitted = false;
export function transformQuestNodePrototypes() {
  if (emitted) return;
  emitted = true;
  return chairNodes();
}
transformQuestNodePrototypes.files = [`/QuestNodePrototypes/${HOST_QUEST}.cfg`];
