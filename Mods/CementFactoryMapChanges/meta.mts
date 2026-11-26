import type { Struct } from "s2cfgtojson";
import type { MetaType } from "../../src/meta-type.mts";

export const meta: MetaType<Struct> = {
  description: `
Map changes at the Cement Factory.[h1][/h1]
[hr][/hr]
[list]
[*] TODO
[/list]
`,
  changenote: "Initial release.",
  structTransformers: [] as MetaType<Struct>["structTransformers"],
};
