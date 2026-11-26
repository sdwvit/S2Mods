import { Struct } from "s2cfgtojson";
import type { StructTransformer } from "../../src/meta-type.mts";
import { readFileAndGetStructs } from "../../src/read-file-and-get-structs.mts";
/** SIDs keep the name they were first built under (inside SpecialistMerchants, 2026-11-21). */
const FIRST_MOD = "SpecialistMerchants";
import { rootStruct } from "../../src/spawn-actors.mts";

/**
 * The Flea Market trader's stock (crew.mts FleaTrader): at every refresh 2 to 5 items, each picked uniformly
 * from every item in the game with a price (resolved Cost > 0), quest items included.
 *
 * Count: two slots always give one item; a third slot picks one of EXTRAS[0..3] with equal weight, which add 0-3
 * more, so 2, 3, 4 and 5 items each come up 1 time in 4. Item: each slot runs ONE, which picks an item file weighted
 * by its item count, then that file's generator picks one of its items with equal weight: uniform per item, and each
 * list stays near vanilla size. Shapes as vanilla: SubItemGenerator Weight picks (DutyNewbieItemGenerator), Weight
 * item picks (ArtifactMasterGenerator), an `empty` item at a weight for "nothing" (DutyNewbieItemGenerator's Head).
 *
 * Unproven, in-game test: Weight picks in a TRADE generator (vanilla traders mostly use Chance), a sub-generator
 * referenced from several entries running each time, and the stock size varying 2-5 between refreshes.
 */
const P = `${FIRST_MOD}_RandomTrader`;
export const RANDOM_TRADER_TRADE_PROTOTYPE = `${P}_TradePrototype`;
const TRADE = `${P}_Trade`;
const ONE = `${P}_One`;
const EXTRAS = [0, 1, 2, 3].map((k) => `${P}_Extra${k}`);
/** Stack size per pick: a pack of rounds for ammo, one of anything else. */
const AMMO_STACK = 30;

const ITEM_FILES = [
  "Ammo", "Armor", "Artifact", "Attach", "Binoculars", "Blueprint", "Consumable", "Detector", "GDItem", "Grenade",
  "KeyItem", "Money", "MutantLoot", "NightVisionGoggles", "QuestItem", "Weapon",
];

/** Templates, NPC-only gear, guard variants, dummies, the tutorial PDA and stash cash: priced but not real stock. */
const EXCLUDED = [
  /^Templ?ate/i,
  /^Tamplate/i,
  /GDItemTemplate/,
  /^BasePDA/,
  /^NPC_/,
  /^GuardGun/,
  /^EArtifactDummy/,
  /^NVG_NPC/,
  /^GunPM_PDA_Tutorial_HG$/,
  /^Money(Common|Rare|Epic|Legendary)$/,
];

type Pool = { file: string; items: string[] };

/** Priced items per item file; Cost resolved through refkey chains across all item files (refurl). */
async function pricedItems(): Promise<Pool[]> {
  const byFile = await Promise.all(
    ITEM_FILES.map(async (f) => ({ file: f, structs: await readFileAndGetStructs<Struct>(`ItemPrototypes/${f}Prototypes.cfg`) })),
  );
  const byKey = new Map<string, Struct>();
  for (const { structs } of byFile) for (const s of structs) byKey.set(String(s.__internal__.rawName), s);
  const cost = (s: Struct | undefined, depth = 0): number => {
    if (!s || depth > 20) return 0;
    const own = (s as any).Cost;
    if (own !== undefined && own !== "") return Number(String(own).replace(/f$/, ""));
    return cost(byKey.get(String(s.__internal__.refkey ?? "")), depth + 1);
  };
  return byFile
    .map(({ file, structs }) => ({
      file,
      items: structs
        .filter((s) => {
          const sid = String((s as any).SID ?? "");
          return sid && sid !== "empty" && !EXCLUDED.some((r) => r.test(sid)) && cost(s) > 0;
        })
        .map((s) => String((s as any).SID)),
    }))
    .filter((p) => p.items.length);
}

const list = (entries: Struct[]) => {
  const s = new Struct();
  entries.forEach((e, i) => s.addNode(e, String(i)));
  return s;
};
const generator = (SID: string, entries: Struct[]) => rootStruct(SID, { ItemGenerator: list(entries) });
const subPick = (picks: { sid: string; weight?: number; chance?: number }[]) =>
  new Struct({
    Category: "EItemGenerationCategory::SubItemGenerator",
    bAllowSameCategoryGeneration: true,
    PossibleItems: list(
      picks.map(({ sid, weight, chance }) =>
        new Struct({ ItemGeneratorPrototypeSID: sid, ...(weight !== undefined ? { Weight: weight } : { Chance: chance ?? 1 }) }),
      ),
    ),
  });
const itemPick = (items: string[], stack: number) =>
  new Struct({
    Category: "EItemGenerationCategory::Junk",
    bAllowSameCategoryGeneration: true,
    PossibleItems: list(
      items.map((sid) =>
        new Struct({ ItemPrototypeSID: sid, Weight: 1, MinCount: stack, MaxCount: stack, MinDurability: 1, MaxDurability: 1 }),
      ),
    ),
  });

let generatorsAdded = false;
export const transformRandomTraderGenerators: StructTransformer<Struct> = async () => {
  if (generatorsAdded) return;
  generatorsAdded = true;
  const pools = await pricedItems();
  const fileGen = (file: string) => `${P}_${file}`;
  return [
    ...pools.map(({ file, items }) => generator(fileGen(file), [itemPick(items, file === "Ammo" ? AMMO_STACK : 1)])),
    generator(ONE, [subPick(pools.map(({ file, items }) => ({ sid: fileGen(file), weight: items.length })))]),
    // Extra0 gives nothing: an `empty` item at a weight, as vanilla makes an item optional.
    generator(EXTRAS[0], [
      new Struct({
        Category: "EItemGenerationCategory::Junk",
        PossibleItems: list([new Struct({ ItemPrototypeSID: "empty", Weight: 1, MinCount: 1, MaxCount: 1 })]),
      }),
    ]),
    ...EXTRAS.slice(1).map((sid, i) => generator(sid, Array.from({ length: i + 1 }, () => subPick([{ sid: ONE, chance: 1 }])))),
    generator(TRADE, [
      subPick([{ sid: ONE, chance: 1 }]),
      subPick([{ sid: ONE, chance: 1 }]),
      subPick(EXTRAS.map((sid) => ({ sid, weight: 1 }))),
    ]),
  ];
};
transformRandomTraderGenerators.files = ["/ItemGeneratorPrototypes.cfg"];

let tradeAdded = false;
/** The trade prototype: random stock, refreshed every 8 hours, infinite money, buys anything at vanilla's 0.3. */
export const randomTraderTradePrototype = () => {
  if (tradeAdded) return [];
  tradeAdded = true;
  return [
    rootStruct(
      RANDOM_TRADER_TRADE_PROTOTYPE,
      {
        TradeTimeLength: 24,
        TradeGenerators: new Struct({
          0: new Struct({ ConditionSID: "ConstTrue", ItemGeneratorPrototypeSID: TRADE, BuyModifier: 0.3, SellModifier: 1 }),
        }),
        bInfiniteMoney: true,
        RefreshConditionSID: "TradeRegenHoursPassed8",
      },
      "[0]",
    ),
  ];
};

/** Adds the random trader's trade prototype once to this mod's TradePrototypes patch. */
export const transformTradePrototypes: StructTransformer<Struct> = async () => {
  const added = randomTraderTradePrototype();
  return added.length ? added : null;
};
transformTradePrototypes.files = ["/TradePrototypes.cfg"];
