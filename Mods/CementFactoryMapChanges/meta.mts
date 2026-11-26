import type { Struct } from "s2cfgtojson";
import type { MetaType } from "../../src/meta-type.mts";
import { KICK, transformQuestNodePrototypes } from "./transformQuestNodePrototypes.mts";

export const meta: MetaType<Struct> = {
  description: `
Map changes at the Cement Factory.[h1][/h1]
[hr][/hr]
[list]
[*] A personal stash
[*] A chair you can sleep in.
[*] Easier access to the sleeping quarters roof via ladder
[/list]
`,
  changenote: "Initial release.",
  // Starts the arena chair's signal loop on every world load (transformQuestNodePrototypes.mts). Fixed on purpose:
  // the loop itself is cfg, so changing it needs only the cfg repack, not a full cook.
  gameStartCommand: `XStartQuestNodeBySID ${KICK}`,
  structTransformers: [transformQuestNodePrototypes] as MetaType<Struct>["structTransformers"],
};
