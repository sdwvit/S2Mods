import type { Struct } from "s2cfgtojson";
import type { MetaType } from "../../src/meta-type.mts";
import { KICK, transformQuestNodePrototypes } from "./transformQuestNodePrototypes.mts";

export const meta: MetaType<Struct> = {
  description: `
Quality-of-life map edits at the Cement Factory hub.[h1][/h1]
[hr][/hr]
[list]
[*] A personal stash next to the trader.
[*] Chairs next to the trader that you can sleep in.
[*] A ladder up to the sleeping quarters roof.
[/list]
`,
  changenote: "Initial release.",
  // Starts the arena chair's signal loop on every world load (transformQuestNodePrototypes.mts). Fixed on purpose:
  // the loop itself is cfg, so changing it needs only the cfg repack, not a full cook.
  gameStartCommand: `XStartQuestNodeBySID ${KICK}`,
  structTransformers: [transformQuestNodePrototypes] as MetaType<Struct>["structTransformers"],
};
