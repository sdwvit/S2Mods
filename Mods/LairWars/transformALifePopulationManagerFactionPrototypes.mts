import type { Struct } from "s2cfgtojson";
import { ADDED_FACTIONS } from "./openLairs.mts";

/**
 * Every expansion into an occupied lair turns into a fight (vanilla 50% per faction), and the
 * population manager checks for expansions ten times as often (ALifeLairExpansionTime, vanilla 50).
 */
export const EXPANSION_BATTLE_CHANCE = 100;
export const LAIR_EXPANSION_TIME = 5;
/**
 * Vanilla turns a faction Defensive once it holds 8-32 lairs (per faction), which stops a winning faction from expanding.
 * Normal now runs up to 899 lairs and Defensive starts at 900 (vanilla MaxLairs; the Zone has ~450 lairs), so it never kicks in.
 */
export const DEFENSIVE_MIN_LAIRS = 900;

function removeDefensiveBrake(goals: Struct | undefined) {
  if (!goals) return undefined;
  const goalsFork = patched(goals);
  let changed = false;
  for (const [key, goal] of goals.entries()) {
    const tactic = String(goal.TacticType);
    if (tactic.endsWith("::Normal")) {
      const goalFork = patched(goal);
      goalFork.MaxLairs = DEFENSIVE_MIN_LAIRS - 1;
      goalsFork[key] = goalFork;
      changed = true;
    } else if (tactic.endsWith("::Defensive")) {
      const goalFork = patched(goal);
      goalFork.MinLairs = DEFENSIVE_MIN_LAIRS;
      goalsFork[key] = goalFork;
      changed = true;
    }
  }
  return changed ? goalsFork : undefined;
}

const patched = (s: Struct) => {
  const fork = s.fork();
  fork.__internal__.bpatch = true;
  return fork;
};

export function transformALifePopulationManagerFactionPrototypes(struct: Struct) {
  if (struct.SID !== "Default") {
    return null;
  }
  const fork = struct.fork();
  fork.ALifeLairExpansionTime = `${LAIR_EXPANSION_TIME}.f`;
  fork.Factions = patched(struct.Factions);
  for (const [key, faction] of struct.Factions.entries()) {
    const factionFork = patched(faction);
    factionFork.ALifeLairExpansionBattleChance = EXPANSION_BATTLE_CHANCE;
    const goals = removeDefensiveBrake(faction.ALifeFactionGoals);
    if (goals) factionFork.ALifeFactionGoals = goals;
    fork.Factions[key] = factionFork;
  }
  // Added subfactions expand like the faction they copy (openLairs.mts ADDED_FACTIONS). A full copy: a nested
  // refkey isn't resolved (openLairs.mts, "Full copies").
  for (const [faction, parent] of Object.entries(ADDED_FACTIONS)) {
    const source = struct.Factions.entries().find(([, f]) => String(f.Faction) === parent)?.[1];
    if (!source) continue;
    const added = source.clone();
    added.Faction = faction;
    added.ALifeLairExpansionBattleChance = EXPANSION_BATTLE_CHANCE;
    for (const [, goal] of added.ALifeFactionGoals?.entries() ?? []) {
      const tactic = String(goal.TacticType);
      if (tactic.endsWith("::Normal")) goal.MaxLairs = DEFENSIVE_MIN_LAIRS - 1;
      else if (tactic.endsWith("::Defensive")) goal.MinLairs = DEFENSIVE_MIN_LAIRS;
    }
    fork.Factions.addNode(added, faction);
  }
  return fork;
}

transformALifePopulationManagerFactionPrototypes.files = ["/ALifePopulationManagerFactionPrototypes.cfg"];
// No inheritDuplicates: it writes dotted sub-struct refkeys, which the game doesn't resolve (transformEnemyObjPrototypes.mts).
