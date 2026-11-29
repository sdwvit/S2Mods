import { Struct } from "s2cfgtojson";
import type { StructTransformer } from "../../src/meta-type.mts";
import { readFileAndGetStructs } from "../../src/read-file-and-get-structs.mts";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
/** SIDs keep the name they were first built under (inside SpecialistMerchants, 2026-11-21). */
const FIRST_MOD = "SpecialistMerchants";
import { rootStruct } from "../../src/spawn-actors.mts";
import { depotTraderTradePrototypes, fleaMarketTradePrototypes } from "../../src/consts.mts";
import { buildTradeGeneratorLimitations } from "../SpecialistMerchants/transformTradePrototypes.mts";

/**
 * The Flea Market trader's stock (crew.mts FleaTrader): at every refresh STOCK_SIZE items, each picked uniformly
 * from every finished item in the game except key items, quest items, PDAs and notes. Finished means (user, 2026-11-28) a price (resolved
 * Cost > 0), a real icon (resolved Icon, not the Placeholder or a template's Frames sprite) and an English name
 * (NAME_PREFIXES + LocalizationSID or SID + `_name` in locale/en.json, the retail text dump).
 *
 * Each of the STOCK_SIZE slots runs ONE, which picks an item file weighted by its item count, then that file's
 * generator picks one of its items with equal weight: uniform per item, and each list stays near vanilla size.
 * Shapes as vanilla: SubItemGenerator Weight picks (DutyNewbieItemGenerator), Weight item picks
 * (ArtifactMasterGenerator).
 *
 * Unproven, in-game test: Weight picks in a TRADE generator (vanilla traders mostly use Chance) and a sub-generator
 * referenced from several entries running each time.
 */
const P = `${FIRST_MOD}_RandomTrader`;
export const RANDOM_TRADER_TRADE_PROTOTYPE = [...fleaMarketTradePrototypes][0];
/** Chernozem's and his replacement's trade: the same random stock, SpecialistMerchants' fence buy rules. */
export const DEPOT_TRADER_TRADE_PROTOTYPE = [...depotTraderTradePrototypes][0];
const TRADE = `${P}_Trade`;
const ONE = `${P}_One`;
/** Items per refresh (user, 2026-11-28; first 2-5). */
const STOCK_SIZE = 15;
/**
 * What the random traders charge for their stock, times the item's price (user, 2026-11-29: was 1). Rare finds from
 * anywhere in the Zone cost more here; what they pay the player (BuyModifier) is unchanged.
 */
const STOCK_PRICE = 2;
/** Stack size per pick: a pack of rounds for ammo, one of anything else. */
const AMMO_STACK = 30;

/** Item files the stock draws from; no KeyItem or QuestItem (key and story items, user 2026-11-29). */
const ITEM_FILES = [
  "Ammo", "Armor", "Artifact", "Attach", "Binoculars", "Blueprint", "Consumable", "Detector", "GDItem", "Grenade",
  "Money", "MutantLoot", "NightVisionGoggles", "Weapon",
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
  // No PDAs or notes anywhere (user, 2026-11-29).
  /PDA/i,
  /Note/i,
];

type Pool = { file: string; items: string[] };

/**
 * New items from the user's own mods, added to the stock as they are (user, 2026-11-29): every new struct (not a
 * `{bpatch}`) in that mod's generated item cfg, into the pool of the item file it extends. The items exist in game
 * only with that mod installed.
 */
const MOD_ITEMS: { mod: string; cfg: string; pool: string }[] = [
  { mod: "HeadlessArmors", cfg: "ItemPrototypes/ArmorPrototypes/ArmorPrototypes_patch_HeadlessArmors.cfg", pool: "Armor" },
  { mod: "X16Scopes", cfg: "ItemPrototypes/AttachPrototypes/AttachPrototypes_patch_X16Scopes.cfg", pool: "Attach" },
];

const modItems = (): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const { mod, cfg, pool } of MOD_ITEMS) {
    const file = path.join(import.meta.dirname, "..", mod, "raw/Stalker2/Content/GameLite/GameData", cfg);
    if (!existsSync(file)) throw new Error(`${file} missing: prepare ${mod} first`);
    const sids = [...readFileSync(file, "utf8").matchAll(/^(\w+) : struct\.begin(?! \{bpatch\})/gm)].map((m) => m[1]);
    (out[pool] ??= []).push(...sids);
  }
  return out;
};

/** Icons that mark an unfinished item: the base Placeholder sprite and the templates' generic frame sprites. */
const PLACEHOLDER_ICON = /\/ItemIcons\/Placeholder\.|\/Inventory\/Frames\//;

/** Item name keys: `sid_items_<id>_name` for gear, `sid_questItemprototypes_<id>_name` for quest items. */
const NAME_PREFIXES = ["sid_items_", "sid_questItemprototypes_"];

/** Retail English text (repo-root locale/en.json, git-ignored; see the eng-localization skill). */
const englishText = (): Record<string, string> => {
  const file = path.join(import.meta.dirname, "../../locale/en.json");
  if (!existsSync(file)) throw new Error(`${file} missing: the Flea trader's stock needs it to skip unnamed items`);
  return JSON.parse(readFileSync(file, "utf8"));
};

/** Finished items per item file; fields resolved through refkey chains across all item files (refurl). */
export async function pricedItems(): Promise<Pool[]> {
  const byFile = await Promise.all(
    ITEM_FILES.map(async (f) => ({ file: f, structs: await readFileAndGetStructs<Struct>(`ItemPrototypes/${f}Prototypes.cfg`) })),
  );
  const byKey = new Map<string, Struct>();
  for (const { structs } of byFile) for (const s of structs) byKey.set(String(s.__internal__.rawName), s);
  const field = (s: Struct | undefined, name: string, depth = 0): string => {
    if (!s || depth > 20) return "";
    const own = (s as any)[name];
    if (own !== undefined && own !== "") return String(own);
    return field(byKey.get(String(s.__internal__.refkey ?? "")), name, depth + 1);
  };
  const text = englishText();
  const cost = (s: Struct) => Number(field(s, "Cost").replace(/f$/, "")) || 0;
  const hasIcon = (s: Struct) => {
    const icon = field(s, "Icon");
    return icon.includes("'") && !PLACEHOLDER_ICON.test(icon);
  };
  const hasName = (s: Struct) => {
    const id = field(s, "LocalizationSID") || (s as any).SID;
    return NAME_PREFIXES.some((p) => text[`${p}${id}_name`]?.trim());
  };
  const extra = modItems();
  return byFile
    .map(({ file, structs }) => ({
      file,
      items: structs
        .filter((s) => {
          const sid = String((s as any).SID ?? "");
          return sid && sid !== "empty" && !EXCLUDED.some((r) => r.test(sid)) && cost(s) > 0 && hasIcon(s) && hasName(s);
        })
        .map((s) => String((s as any).SID))
        .concat(extra[file] ?? []),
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
    generator(TRADE, Array.from({ length: STOCK_SIZE }, () => subPick([{ sid: ONE, chance: 1 }]))),
  ];
};
transformRandomTraderGenerators.files = ["/ItemGeneratorPrototypes.cfg"];

let tradeAdded = false;
/**
 * The trade prototypes: random stock at STOCK_PRICE times its price, refreshed every 8 hours, infinite money, buying
 * at vanilla's 0.3 only what
 * SpecialistMerchants' rules for that SID allow (buildTradeGeneratorLimitations: Flea junk dealer, Depot fence).
 */
export const randomTraderTradePrototype = () => {
  if (tradeAdded) return [];
  tradeAdded = true;
  return [RANDOM_TRADER_TRADE_PROTOTYPE, DEPOT_TRADER_TRADE_PROTOTYPE].map((SID) =>
    rootStruct(
      SID,
      {
        TradeTimeLength: 24,
        TradeGenerators: new Struct({
          0: new Struct({
            ConditionSID: "ConstTrue",
            ItemGeneratorPrototypeSID: TRADE,
            BuyModifier: 0.3,
            SellModifier: STOCK_PRICE,
            BuyLimitations: new Struct({ __internal__: { isArray: true }, ...buildTradeGeneratorLimitations(SID) }),
          }),
        }),
        bInfiniteMoney: true,
        RefreshConditionSID: "TradeRegenHoursPassed8",
      },
      "[0]",
    ),
  );
};

/** Adds the random trader's trade prototype once to this mod's TradePrototypes patch. */
export const transformTradePrototypes: StructTransformer<Struct> = async () => {
  const added = randomTraderTradePrototype();
  return added.length ? added : null;
};
transformTradePrototypes.files = ["/TradePrototypes.cfg"];
