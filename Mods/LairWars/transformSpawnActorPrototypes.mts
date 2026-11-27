import { Struct, type SpawnActorPrototype } from "s2cfgtojson";
import { hubLairs, isGuardLairPrototype, lairActorFiles } from "./hubLairs.mts";
import { BASE_LAIRS } from "./baseLairs.mts";
import { lairsBySID } from "./lairTiers.mts";
import { mutantLairActors } from "./mutantLairs.mts";
import { mutantLairPrototypes, regionLairPrototype } from "./regionTiers.mts";

/**
 * Every lair on the map:
 * - can be captured (vanilla: 124 of 393, the IPSF posts and resting camps are false), except hub lairs
 *   (`hubLairs.mts`: the guards and the residents' camps inside a hub), which keep vanilla's flag, and
 *   rooftop lairs (ROOFTOP_LAIRS) and faction bases (baseLairs.mts), which can't be captured;
 * - for lairs with tiers (`lairs` in lairTiers.mts): spawns at every player rank (vanilla bands such as
 *   Master-only are opened up; the rank blocks of the lair prototype do the scaling), is switched on when
 *   vanilla leaves it off and no quest switches it on, and uses its spawn-pool variant prototype when it has one;
 * - outside the hubs and outside R1: uses its region variant prototype (regionTiers.mts).
 *
 * `NodePrototypeAppliedMods` makes the change reach existing saves: the game deletes an already spawned actor
 * whose prototype a mod changed (a new mod entry or version) and spawns it again from the patched prototype
 * (DesignDocs/patchingExistignSpawnActorPrototypes.md). Bump APPLIED_MOD_VERSION whenever this patch changes.
 * Version 3 points lairs back at their vanilla prototypes (versions 1-2 used `<Proto>_LT0` tier prototypes).
 * Version 4 points lairs outside R1 at their region variants.
 * Version 5 drops the spawners' own PossibleInhabitantFactions (withoutOwnFactions).
 * Version 6 locks the rooftop lairs (ROOFTOP_LAIRS).
 * Version 7 switches on the Depot bandit lair (DEPOT_BANDITS).
 * Version 8 locks the Flea Market lair to loners (FLEA_MARKET).
 * Version 9 gives the Flea Market back its own vanilla PossibleInhabitantFactions (vanilla size).
 * Version 10 locks the faction bases (baseLairs.mts).
 *
 * The first call also adds the new mutant lairs (mutantLairs.mts) to the file it patches.
 */
const APPLIED_MOD_VERSION = 10;

/**
 * Lairs on a roof or a tall structure outside Pripyat, which mutants can't reach: they can't be captured.
 * Picked 2026-11-21: 8+ m above the objects 15-40 m around them, a building under them on the Living Zone Tracker
 * map (Joric), and never held by a mutant in 46 tracker recordings. Pripyat's raised Monolith lairs stay open.
 */
const ROOFTOP_LAIRS = new Set([
  "0A7B05034BC1226444B22EAB7868FA8A", // Chemical Plant, industrial block with tanks
  "142664564FDF9A49B44AECAFDEEFDACF", // Kazkovy, round structure
  "7CF1F6A04669BD668E2287979AE25A66", // walled compound, main building
  "89FC2F6A4D22162CE404B1A7730A5CA2", // building at a crossroads
  "16120C2F48FEBE78BAC1FD8E8B63AE11", // Sultansk, hangar
  "B5D4C3B74242E8219335EE9CC7C58B92", // Slag Heap, red-roofed building
  "C54457084618CC6E6C5C15AC2FE495EE", // square building by the river
  "309207E2413069B6284084983C86D7E7", // Yaniv station building (Corpus)
  "23B66DCB4AD0BBB36EDE019D5F189EA2", // Yaniv station building (Neutrals)
  "964F813C44785B2D2C97A0837558EF30", // building on a lake island
  "913172664E4AE654DB0EF8B4A72A185B", // walled compound, main building (Bandits)
  "282BB7C645D4597BBD2351A1FF528B82", // military compound building
  "D47543EA446926ADDECF219F511756DD", // building
  "9ED4DF7942E397934D69D796EFCB2B0D", // bunker-like building
  "C6CCCC7048E6BA3199554BB09101A1DF", // bunker-like building
  "771E5D5B411D4B50A02B788EE7568C51", // building in a fenced yard
  "22B35B8444EABFDA4AFFF88B200D90DD", // walled compound, main building
]);

/**
 * The Depot bandit lair (Garbage): vanilla leaves it off and no quest switches it on (E03_MQ01 and
 * Garbage_L_Depo_Camp only switch it off), so its bandits never expanded. Switched on here, and it can't be
 * captured, and the Depot's own subfaction DepoBandits (a Bandits subfaction in RelationPrototypes) holds it and
 * expands from it (openLairs.mts ADDED_FACTIONS). The quests still switch it off at their usual points.
 */
const DEPOT_BANDITS = "F4B0122C474BAA578B22CF89EB800E0B";

/**
 * The Flea Market lair (Garbage, SmallLivingSpace): a trader camp, kept in loner hands the way hub lairs are.
 * Vanilla already starts it with Neutrals; here it can't be captured. It keeps the spawner's own vanilla faction
 * list, so it holds vanilla's 6-7 loners: the scaled SmallLivingSpace sizes crowded the market with about 20.
 */
const FLEA_MARKET = "2DAE0ACD44D046024B955083AE5945E0";

/** Lairs that can't be captured, and the faction holding each. */
const LOCKED_LAIRS: Record<string, string> = { [DEPOT_BANDITS]: "DepoBandits", [FLEA_MARKET]: "Neutrals" };

let lairsAdded = false;

export function transformSpawnActorPrototypes(struct: SpawnActorPrototype) {
  const added = lairsAdded ? [] : mutantLairActors(mutantLairPrototypes);
  lairsAdded = true;
  const patch = patchLair(struct);
  return added.length ? (patch ? [patch, ...added] : added) : patch;
}

function patchLair(struct: SpawnActorPrototype) {
  if (struct.SpawnType !== "ESpawnType::LairSpawner" || isGuardLairPrototype(struct.LairPrototypeSID)) return null;
  const lair = lairsBySID[struct.__internal__.rawName];
  const keepsOwnFactions = hubLairs.has(struct.__internal__.rawName) || struct.__internal__.rawName === FLEA_MARKET;
  const fork = lair && !keepsOwnFactions && struct.PossibleInhabitantFactions ? withoutOwnFactions(struct) : struct.fork();
  if (lair) {
    fork.MinSpawnRank = "ERank::Newbie";
    fork.MaxSpawnRank = "ERank::Master";
    if (lair.enabledByMod || lair.sid === DEPOT_BANDITS) fork.ActiveLair = true;
    const prototype = regionLairPrototype[lair.sid] ?? lair.lairPrototypeSID;
    if (prototype !== struct.LairPrototypeSID) {
      fork.LairPrototypeSID = prototype;
      fork.SpawnedPrototypeSID = prototype;
    }
  }
  const sid = struct.__internal__.rawName;
  if (LOCKED_LAIRS[sid]) fork.InitialInhabitantFaction = LOCKED_LAIRS[sid];
  if (ROOFTOP_LAIRS.has(sid) || LOCKED_LAIRS[sid] || BASE_LAIRS.has(sid)) fork.CanBeCaptured = false;
  // a base must be on: 69F0639D (Militaries, Cordon) is off in vanilla with no quest to switch it on
  if (BASE_LAIRS.has(sid)) fork.ActiveLair = true;
  else if (!hubLairs.has(sid)) fork.CanBeCaptured = true;
  fork.NodePrototypeAppliedMods = new Struct({
    __internal__: { bpatch: true },
    LairWars: new Struct({ NodePrototypeModVersion: APPLIED_MOD_VERSION }),
  }) as any;
  return fork;
}

/**
 * 148 vanilla spawners carry their own `PossibleInhabitantFactions` (e.g. Pripyat's Monolith camps: Monolith only,
 * 2 per rank), which keeps out every other faction and ignores the lair prototype's sizes. A bpatch can't drop a
 * nested struct, so such a spawner is replaced whole (a top-level key without bpatch) by a copy without the list,
 * and it falls back to its lair prototype like the other 235 spawners.
 */
function withoutOwnFactions(struct: SpawnActorPrototype) {
  const copy = struct.clone();
  delete (copy as any).PossibleInhabitantFactions;
  copy.__internal__.bpatch = false;
  return copy;
}

transformSpawnActorPrototypes.files = lairActorFiles.map((f) => f.slice(f.indexOf("/SpawnActorPrototypes/")));
// No inheritDuplicates: it writes dotted sub-struct refkeys, which the game doesn't resolve (transformEnemyObjPrototypes.mts).
