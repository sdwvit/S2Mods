import type { MetaType } from "../../src/meta-type.mts";
import {
  ON_WORLD_LOAD,
  transformGenericLairPrototypes,
  transformNPCPrototypes,
  transformQuestNodePrototypes,
  transformQuestObjPrototypes,
  transformQuestPrototypes,
  writeCrewSpawns,
} from "./crew.mts";
import { transformRandomTraderGenerators, transformTradePrototypes } from "./randomTrader.mts";
import { transformRelationPrototypes } from "./transformRelationPrototypes.mts";

export const meta: MetaType = {
  description: `
More traders: the Depot bandit camp and the Flea Market open for business.
[hr][/hr]
[list]
 [*] The Depot bandit boss trades, and a mechanic sits by the camp edge fixing and upgrading gear.
 [*] The Depot bandits are friends with loners.
 [*] The Flea Market gets a loner trader of its own, who stays whatever happens around him. He sells 2 to 5 random items, anything in the Zone with a price, and restocks every 8 hours.
 [*] Works on existing saves.
[/list]
`,
  changenote: "Initial release.",
  structTransformers: [
    transformQuestObjPrototypes,
    transformNPCPrototypes,
    transformGenericLairPrototypes,
    transformQuestPrototypes,
    transformQuestNodePrototypes,
    transformRelationPrototypes,
    transformRandomTraderGenerators,
    transformTradePrototypes,
  ] as any,
  onFinish: writeCrewSpawns,
  gameStartCommand: `XStartQuestNodeBySID ${ON_WORLD_LOAD}`,
};
