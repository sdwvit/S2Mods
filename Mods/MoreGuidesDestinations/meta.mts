import type { MetaType } from "../../src/meta-type.mts";
import {
  transformFastTravelDestinationPrototypes,
  transformFastTravelLocationPrototypes,
  transformFastTravelPrototypes,
  transformGuideDialogChains,
  transformGuideDialogs,
} from "./fastTravel.mts";
import {
  ON_WORLD_LOAD,
  transformGenericLairPrototypes,
  transformNPCPrototypes,
  transformQuestNodePrototypes,
  transformQuestObjPrototypes,
  writeGuideSpawns,
} from "./guides.mts";

export const meta: MetaType = {
  description: `
More guides and destinations: two new guides and new places to travel to.
[hr][/hr]
[list]
 [*] A guide at the Depot bandit camp and one at the Flea Market, who stay at their spots.
 [*] Each travels to 11 places, from the Flea Market to Rostok, including new stops: the Depot, the Flea Market, the POL Depot, the radiation storage, the Chemical Plant's central elevator, the Quiet's camp, the Agroprom factory and Lokomotyv.
 [*] Every vanilla hub guide can take you to the Depot and the Flea Market.
 [*] Works on existing saves.
 [*] Requires Specialist Merchants (the new guides trade with its guide stock).
[/list]
`,
  changenote: "Initial release.",
  structTransformers: [
    transformFastTravelLocationPrototypes,
    transformFastTravelPrototypes,
    transformFastTravelDestinationPrototypes,
    transformGuideDialogChains,
    transformGuideDialogs,
    transformQuestObjPrototypes,
    transformNPCPrototypes,
    transformGenericLairPrototypes,
    transformQuestNodePrototypes,
  ] as any,
  onFinish: writeGuideSpawns,
  gameStartCommand: `XStartQuestNodeBySID ${ON_WORLD_LOAD}`,
};
