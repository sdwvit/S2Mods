import { Struct } from "s2cfgtojson";
import type { MetaContext, StructTransformer } from "../../src/meta-type.mts";
import { isHumanNpc, type NpcPrototype } from "../../src/human-npc-prototypes.mts";
import { enemyClones, enemyClonesByArchetype } from "../LairWars/lairTiers.mts";

/**
 * LairWars/LairTiers tier humans (`<Archetype>_LT<n>`, `_LT<Rank>T<n>`) refkey their vanilla archetype, and
 * the game ignores inherited patches, so NPCsDontLootCorpses's bpatch on the archetype does not reach them. This
 * bpatches CanProcessCorpses on every tier clone of a human archetype NPCsDontLootCorpses patches. The patch file sorts
 * after `_patch_LairWars` / `_patch_LairTiers`.
 */
export const transformGeneralNPCObjPrototypes: StructTransformer<NpcPrototype> = (
  struct,
  context: MetaContext<NpcPrototype>,
) => {
  if (!isHumanNpc(struct, context)) return null;
  const clones = (enemyClonesByArchetype[struct.__internal__.rawName] ?? []).filter(
    (key) => !enemyClones[key].mutant,
  );
  if (!clones.length) return null;
  return clones.map((key) => {
    const patch = new Struct() as NpcPrototype;
    Object.assign(patch.__internal__, { rawName: key, isRoot: true, bpatch: true });
    patch.CanProcessCorpses = false;
    return patch;
  });
};

transformGeneralNPCObjPrototypes.files = ["ObjPrototypes/GeneralNPCObjPrototypes.cfg"];
transformGeneralNPCObjPrototypes.inheritDuplicates = true;
// Load after LairWars/LairTiers, which create the structs this patches.
transformGeneralNPCObjPrototypes.zIndex = 5;
