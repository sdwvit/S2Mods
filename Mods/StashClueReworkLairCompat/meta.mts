import type { Struct } from "s2cfgtojson";
import type { MetaType } from "../../src/meta-type.mts";
import { transformGeneralNPCObjPrototypes } from "./transformGeneralNPCObjPrototypes.mts";

export const meta: MetaType<Struct> = {
  description: `
Compatibility patch for [b]StashClueRework[/b] with [b]LairWars[/b] or [b]LairTiers[/b].[h1][/h1]
[hr][/hr]
The tougher humans that tier lairs spawn get StashClueRework's change too: they don't carry vanilla stash clues. Without this patch they keep the vanilla behaviour of the NPC they're based on.[h1][/h1]
Requires StashClueRework and one of LairWars or LairTiers.
`,
  changenote: "Now always loads after LairWars and LairTiers, so its changes to tier NPCs are not lost.",
  structTransformers: [transformGeneralNPCObjPrototypes] as MetaType<Struct>["structTransformers"],
};
