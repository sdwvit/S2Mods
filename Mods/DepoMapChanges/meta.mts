import type { Struct } from "s2cfgtojson";
import type { MetaType } from "../../src/meta-type.mts";
import { writeShelter } from "./shelter.mts";
import { bumpKitPatchVersions } from "./kitPatches.mts";
import { writeChair } from "./chair.mts";

/**
 * Map edits at the Depot bandit camp, placed in the Zone Kit (WorldMap_WP, this mod's content bundle): a personal
 * stash and a bed. A cfg-spawned PlayerStash either can't be opened or, as the self-registering variant, drops the
 * room to 12 fps, so both are kit-placed world actors. First placed inside SpecialistMerchants (2026-11-21).
 * The Depot building is also an emission shelter (shelter.mts, cfg-spawned). Edits to GSC's placed actors are
 * made in the kit (kitPatches.mts bumps their save version); the technician's chair is this mod's own frozen copy
 * of GSC's deleted movable one (chair.mts).
 */
export const meta: MetaType<Struct> = {
  description: `
Depot map changes: a personal stash, a bed and an emission shelter at the Depot bandit camp.
[hr][/hr]
[list]
 [*] A personal stash and a bed by the Depot bandit camp.
 [*] The Depot building shelters you from emissions.
 [*] The mechanic's chair can't be knocked over or pushed away.
 [*] A workbench corner for the mechanic: a toolbox and a stripped submachine gun.
 [*] Works on existing saves.
[/list]
`,
  changenote: "The Depot building now shelters you from emissions, and the mechanic gets a chair that stays put and a workbench corner.",
  structTransformers: [] as MetaType<Struct>["structTransformers"],
  onFinish: async () => {
    await writeShelter();
    await writeChair();
    await bumpKitPatchVersions();
  },
};
