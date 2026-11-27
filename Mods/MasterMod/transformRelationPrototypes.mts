import type { RelationPrototype } from "s2cfgtojson";
import type { StructTransformer } from "../../src/meta-type.mts";

/**
 * Faction relations from GAMMA / Anomaly (`game_relations.ltx`), mapped stalker = Neutrals, bandit = Bandits,
 * dolg = Duty, freedom = Freedom, killer = Mercenaries, ecolog = Scientists, army = Militaries. GAMMA has only
 * hostile / neutral / friendly, so pairs vanilla leaves just short of Enemy become Enemy. Keys are spelled as in
 * vanilla.
 * -800 is the top of vanilla's Enemy band (`RelationLevelRanges[0].end`).
 */
const RELATIONS: Record<string, number> = {
  // Militaries: hostile to all but Duty and Ecologists.
  "Militaries<->Freedom": -800, // vanilla -799
  "Corpus<->Militaries": -800, // vanilla 0
  "Scientists<->Militaries": 0, // vanilla 201 (Friend)
  "Mercenaries<->Duty": -800, // vanilla -799
  "Mercenaries<->Neutrals": -800, // vanilla -799
  "Freedom<->Bandits": 0, // vanilla -800
  "Mercenaries<->Bandits": 0, // vanilla -599
  "Mercenaries<->Freedom": 0, // vanilla -599
  "Scientists<->Duty": 0, // vanilla 201 (Friend)
};

export const transformRelationPrototypes: StructTransformer<RelationPrototype> = async (struct) => {
  if (struct.SID !== "Default") return null;
  const fork = struct.fork();
  fork.Relations = struct.Relations.fork();
  fork.Relations.__internal__.bpatch = true;
  for (const [key, value] of Object.entries(RELATIONS)) (fork.Relations as any)[key] = value;
  return fork;
};

transformRelationPrototypes.files = ["/RelationPrototypes.cfg"];
