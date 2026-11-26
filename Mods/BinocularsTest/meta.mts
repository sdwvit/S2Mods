import type { Struct } from "s2cfgtojson";
import type { MetaType } from "../../src/meta-type.mts";
import { transformBinocularsPrototypes } from "./transformBinocularsPrototypes.mts";
import { transformCoreVariables } from "./transformCoreVariables.mts";

export const meta: MetaType<Struct> = {
  description: `
Test only: binoculars get 10x detection range and 10x zoom.[h1][/h1]
[hr][/hr]
[list]
[*] TODO
[/list]
`,
  changenote: "Fixed highlights on binoculars that switch to step zoom.",
  structTransformers: [transformBinocularsPrototypes, transformCoreVariables] as MetaType<Struct>["structTransformers"],
};
