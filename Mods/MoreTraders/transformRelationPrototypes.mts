import type { Struct } from "s2cfgtojson";

import type { StructTransformer } from "../../src/meta-type.mts";

/**
 * Relations this mod sets (`Default.Relations`, "A<->B"; Friend is 201 and up, vanilla's own-faction value is 600).
 * The Depot bandits (DepoBandits, a Bandits subfaction that inherits Bandits<->Neutrals = -800) are friends with
 * loners, so loners can use the Depot crew: the trader and technician (crew.mts) and MoreGuidesDestinations' guide.
 */
const RELATIONS: Record<string, number> = { "DepoBandits<->Neutrals": 600 };

export const transformRelationPrototypes: StructTransformer<Struct> = async (struct) => {
  if (!(struct as any).Relations) return null;
  const fork = struct.fork() as any;
  const relations = (struct as any).Relations.fork();
  relations.__internal__.bpatch = true;
  for (const [pair, value] of Object.entries(RELATIONS)) relations[pair] = value;
  fork.Relations = relations;
  return fork;
};
transformRelationPrototypes.files = ["/RelationPrototypes.cfg"];
