import type { CoreVariable } from "s2cfgtojson";

/**
 * Dead bodies stay about 4x longer before the game removes them, so lair battles leave their dead behind.
 * Vanilla removes a body near the player after CorpseOnlineTime (seen: CorpseSeenOnlineTime, A-Life fights:
 * CorpseALifeOnlineTime) plus CorpseDespawnToOfflineTimeCoef of that, and caps all A-Life bodies at
 * AlifeCorpsesHardcap. Looted bodies (CorpseLootedOnlineTime) and the always-kept count
 * (CorpseConditionOnlineCount) stay vanilla.
 */
export function transformCoreVariables(struct: CoreVariable) {
  if (struct.__internal__.rawName !== "DefaultConfig") return null;
  const fork = struct.fork();
  fork.CorpseOnlineTime = 7200;
  fork.CorpseSeenOnlineTime = 3600;
  fork.CorpseALifeOnlineTime = 7200;
  fork.CorpseTimeout = 24000;
  fork.CorpseDespawnToOfflineTimeCoef = 1.0;
  fork.AlifeCorpsesHardcap = 3000;
  return fork;
}

transformCoreVariables.files = ["/CoreVariables.cfg"];
