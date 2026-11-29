import type { Struct } from "s2cfgtojson";
import type { MetaType, StructTransformer } from "../../src/meta-type.mts";
import * as crew from "./crew.mts";
import * as guides from "./guides.mts";
import {
  transformFastTravelDestinationPrototypes,
  transformFastTravelLocationPrototypes,
  transformFastTravelPrototypes,
  transformGuideDialogChains,
  transformGuideDialogs,
} from "./fastTravel.mts";
import { transformRandomTraderGenerators, transformTradePrototypes } from "./randomTrader.mts";
import { transformRelationPrototypes } from "./transformRelationPrototypes.mts";

/**
 * One transformer running several on the same files: each transformer writes its own `<file>_patch_<Mod>.cfg`, so two
 * on one file would overwrite each other. The guides (MoreGuidesDestinations until 2026-11-29) and the traders share
 * the quest-object, NPC, lair and Depot quest-node files.
 */
const together = (...ts: StructTransformer<any>[]): StructTransformer<any> =>
  Object.assign(
    async (struct: Struct, context: any) => {
      const out: Struct[] = [];
      for (const t of ts) {
        const r = await t(struct, context);
        if (Array.isArray(r)) out.push(...r);
        else if (r) out.push(r);
      }
      return out.length ? out : null;
    },
    { files: ts[0].files },
  );

export const meta: MetaType = {
  description: `
More traders: the Depot bandit camp and the Flea Market open for business, with their own guides.
[hr][/hr]
[list]
 [*] The Depot bandit boss trades, and a mechanic sits by the camp edge fixing and upgrading gear.
 [*] The Depot boss fences stolen goods: 15 random items every 8 hours, and he buys guns, armor, ammo, grenades and artifacts. Some time after he dies, another bandit takes over his trade in the camp office.
 [*] The Depot bandits are friends with loners.
 [*] The Flea Market gets a loner trader of its own, who stays whatever happens around him. He sells 15 random items from anywhere in the Zone and restocks every 8 hours. He buys food, meds, attachments, gadgets and junk.
 [*] A guide at the Depot and one at the Flea Market, who stay at their spots. Each travels to 11 places, including new stops: the Depot, the Flea Market, the POL Depot, the radiation storage, the Chemical Plant's central elevator, the Quiet's camp, the Agroprom factory and Lokomotyv. The Flea Market guide always goes to Rostok.
 [*] Every vanilla hub guide can take you to the Depot and the Flea Market.
 [*] Every crew member has a name of their own. The mechanic, the guides and the Flea Market trader cannot be killed.
 [*] Works on existing saves.
 [*] Requires Specialist Merchants (the guides trade with its guide stock).
[/list]
`,
  changenote: "Initial release.",
  structTransformers: [
    together(crew.transformQuestObjPrototypes, guides.transformQuestObjPrototypes),
    together(crew.transformNPCPrototypes, guides.transformNPCPrototypes),
    together(crew.transformGenericLairPrototypes, guides.transformGenericLairPrototypes),
    crew.transformQuestPrototypes,
    together(crew.transformQuestNodePrototypes, guides.transformQuestNodePrototypes),
    transformRelationPrototypes,
    transformRandomTraderGenerators,
    transformTradePrototypes,
    transformFastTravelLocationPrototypes,
    transformFastTravelPrototypes,
    transformFastTravelDestinationPrototypes,
    transformGuideDialogChains,
    transformGuideDialogs,
  ] as any,
  onFinish: async () => {
    await crew.writeCrewSpawns();
    await guides.writeGuideSpawns();
  },
  gameStartCommand: `XStartQuestNodeBySID ${crew.ON_WORLD_LOAD}`,
};
