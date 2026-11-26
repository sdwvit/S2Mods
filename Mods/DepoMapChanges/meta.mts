import type { Struct } from "s2cfgtojson";
import type { MetaType } from "../../src/meta-type.mts";

/**
 * Map edits at the Depot bandit camp, placed in the Zone Kit (WorldMap_WP, this mod's content bundle): a personal
 * stash and a bed. A cfg-spawned PlayerStash either can't be opened or, as the self-registering variant, drops the
 * room to 12 fps, so both are kit-placed world actors. First placed inside SpecialistMerchants (2026-11-21).
 */
export const meta: MetaType<Struct> = {
  description: `
Depot map changes: a personal stash and a bed at the Depot bandit camp.
[hr][/hr]
[list]
 [*] A personal stash and a bed by the Depot bandit camp.
 [*] Works on existing saves.
[/list]
`,
  changenote: "Initial release.",
  structTransformers: [] as MetaType<Struct>["structTransformers"],
};
