import { Struct } from "s2cfgtojson";
import type { StructTransformer } from "../../src/meta-type.mts";
import { readdirSync } from "node:fs";
import path from "node:path";
import { baseCfgDir } from "../../src/base-paths.mts";
import { readFileAndGetStructs } from "../../src/read-file-and-get-structs.mts";
import { rootStruct, type Pos } from "../../src/spawn-actors.mts";

/**
 * Fast travel: new guide destinations, the Depot and Flea Market guides' tables and travel dialogs, and a route to
 * both from every vanilla hub guide.
 *
 * SIDs keep the "SpecialistMerchants" prefix they were first built under (2026-11-21), so saves from that build
 * still resolve them.
 */
const FIRST_MOD = "SpecialistMerchants";

/** Floor height of the Depot camp (the vanilla push-ups spot D8111A75... and the technician's chair stand on it). */
const FLOOR = 551.9;
/** Arrival points stand this far above the floor they're measured from, so the player lands on it, not under it. */
const ARRIVAL_LIFT = 100;

// ---------------------------------------------------------------------------------------------- fast travel

/** The mod guides' fast-travel tables (FastTravelPrototypes.cfg), set on their NPC prototypes (transformNPCPrototypes). */
export const DEPOT_GUIDE = `${FIRST_MOD}_DepotGuider`;
export const FLEA_MARKET_GUIDE = `${FIRST_MOD}_FleaMarketGuider`;

type Location = { sid: string; name: string; pos: Pos; yaw: number };
const loc = (sid: string, name: string, x: number, y: number, floor: number, yaw = 0): Location => ({
  sid,
  name,
  pos: { x, y, z: floor + ARRIVAL_LIFT },
  yaw,
});

/** The Depot: where the guide looks (measured standing there, eye height 92), facing him. */
const DEPOT = loc(`${FIRST_MOD}_depot`, "loc_02_depot", 356347, 475648, FLOOR, -55.7);

/**
 * New guide locations; `name` picks the location title (`sid_locations_<name>_name`, as vanilla's `hub_*`).
 * Arrival points: the location's vanilla fast-travel point (`dest_*` actor) where it has one, else the vanilla
 * standing spot nearest its map marker. Z is that point's floor.
 */
const FLEA_MARKET = loc(`${FIRST_MOD}_flea_market`, "loc_02_flea_market", 382898, 455975, 905); // CA_stand by the market guide (market floor, not the ground below)
/** For e2e/vanillaGuideTravel.e2e.mts: where the vanilla guides' new routes land the player. */
export const E2E_ARRIVALS = { depot: DEPOT.pos, fleaMarket: FLEA_MARKET.pos };
const NEW_LOCATIONS: Location[] = [
  DEPOT,
  FLEA_MARKET,
  loc(`${FIRST_MOD}_pol_depot`, "loc_01_pol_depot", 358050, 522590, 400), // dest_Lesser_Zone_POL_Depot
  loc(`${FIRST_MOD}_radiation_storage`, "loc_01_radiation_hazard_signs_storage", 416918, 526887, 1206), // CA_stand 15 m from the marker
  loc(`${FIRST_MOD}_central_elevator`, "loc_03_central_elevator", 312775, 482210, 335, 180), // dest_Chemical_Plant_central_elevator
  loc(`${FIRST_MOD}_quiets_camp`, "loc_04_quiets_camp", 491311, 549037, 158), // CA_stand 5 m from the marker
  loc(`${FIRST_MOD}_agroprom_factory`, "loc_11_agroprom_factory", 255480, 463368, 110), // CA_stand 2 m from the marker
  loc(`${FIRST_MOD}_lokomotyv`, "loc_18_lokomotyv_vehicle_station", 478864, 642586, -1756), // CA_stand 8 m from the marker
];

/** Arrival points of the 14 vanilla guide locations (FastTravelLocationPrototypes.cfg). */
const VANILLA_GUIDE_HOMES: Record<string, Pos> = {
  terricon: { x: 421180, y: 412370, z: 0 },
  asylum: { x: 478540, y: 526470, z: 0 },
  sultansk: { x: 665202, y: 617990, z: 0 },
  rookievillage: { x: 445964, y: 657845, z: 0 },
  concreteplant: { x: 498260, y: 379420, z: 0 },
  rostok: { x: 321267, y: 412054, z: 0 },
  yanov: { x: 215900, y: 270210, z: 0 },
  malahit: { x: 107594, y: 471669, z: 0 },
  himzavod: { x: 318986, y: 526376, z: 0 },
  zalesie: { x: 398700, y: 545500, z: 0 },
  pripyat: { x: 232150, y: 159790, z: 0 },
  kazkovy: { x: 259517, y: 599445, z: 0 },
  purification_facility: { x: 409220, y: 258260, z: 0 },
  bunker: { x: 384673, y: 341937, z: 0 },
};

const newLoc = (key: string) => NEW_LOCATIONS.find((l) => l.sid === `${FIRST_MOD}_${key}`)!.pos;

/** Every mod guide's destinations, in the order he lists them; each guide leaves his own home out. */
const DESTINATIONS: { sid: string; label: string; pos: Pos }[] = [
  { sid: DEPOT.sid, label: "Depot", pos: DEPOT.pos },
  { sid: "rostok", label: "Rostok", pos: VANILLA_GUIDE_HOMES.rostok },
  { sid: `${FIRST_MOD}_pol_depot`, label: "PolDepot", pos: newLoc("pol_depot") },
  { sid: `${FIRST_MOD}_radiation_storage`, label: "RadiationStorage", pos: newLoc("radiation_storage") },
  { sid: "sultansk", label: "Skadovsk", pos: VANILLA_GUIDE_HOMES.sultansk },
  { sid: FLEA_MARKET.sid, label: "FleaMarket", pos: FLEA_MARKET.pos },
  { sid: "terricon", label: "Terricon", pos: VANILLA_GUIDE_HOMES.terricon },
  { sid: `${FIRST_MOD}_central_elevator`, label: "CentralElevator", pos: newLoc("central_elevator") },
  { sid: "concreteplant", label: "ConcretePlant", pos: VANILLA_GUIDE_HOMES.concreteplant },
  { sid: `${FIRST_MOD}_quiets_camp`, label: "QuietsCamp", pos: newLoc("quiets_camp") },
  { sid: `${FIRST_MOD}_agroprom_factory`, label: "AgropromFactory", pos: newLoc("agroprom_factory") },
  { sid: `${FIRST_MOD}_lokomotyv`, label: "Lokomotyv", pos: newLoc("lokomotyv") },
];

/** The mod's guides: their table, home location, and the label vanilla guides list the home under. */
const MOD_GUIDES = [
  { table: DEPOT_GUIDE, home: DEPOT, label: "Depot" },
  { table: FLEA_MARKET_GUIDE, home: FLEA_MARKET, label: "FleaMarket" },
];

/** Vanilla prices follow distance: a least-squares fit over its 182 routes gives 765 + 0.511 per metre, in 500 steps. */
const price = (a: Pos, b: Pos) => Math.max(500, Math.round((765 + 0.511 * (Math.hypot(a.x - b.x, a.y - b.y) / 100)) / 500) * 500);

const route = (label: string, from: string, to: string, money: number) =>
  new Struct({
    Name: label,
    CurrentFastTravelLocationPrototypeSID: from,
    DestinationFastTravelLocationPrototypeSID: to,
    RequiredMoney: money,
    RequiredItems: "",
  });

let locationsAdded = false;
/** The Depot and the new destinations, as vanilla locations without unlock variables (always open). */
export const transformFastTravelLocationPrototypes: StructTransformer<Struct> = async () => {
  if (locationsAdded) return;
  locationsAdded = true;
  return NEW_LOCATIONS.map(({ sid, name, pos, yaw }) =>
    rootStruct(sid, { Name: name, PlayerLocation: new Struct({ X: pos.x, Y: pos.y, Z: pos.z, Yaw: yaw }) }, "[0]"),
  );
};
transformFastTravelLocationPrototypes.files = ["/FastTravelLocationPrototypes.cfg"];

let destinationsAdded = false;
/**
 * A destination record per new location (FastTravelDestinationPrototypes.cfg, as vanilla's dest_*), for the A-Life
 * guides' runtime destination list. All are minor: a wandering guide offers one only within MINOR_RADIUS of himself
 * (vanilla's MinorLocationRadius, 400 m, barely covers the place itself). The mod guides and the hub guides list from
 * their tables and ignore this. These records did not fix the mod guides' hung travel dialog: that needed the travel
 * chains below (transformGuideDialogs).
 */
export const transformFastTravelDestinationPrototypes: StructTransformer<Struct> = async () => {
  if (destinationsAdded) return;
  destinationsAdded = true;
  const MINOR_RADIUS = 100000; // 1 km
  return NEW_LOCATIONS.map(({ sid, name }) =>
    rootStruct(
      `dest_${sid}`,
      { TitleSID: `sid_locations_${name}_name`, FastTravelLocationPrototypeSID: sid, bIsMajorLocation: false, AvailabilityRadius: MINOR_RADIUS },
      "[0]",
    ),
  );
};
transformFastTravelDestinationPrototypes.files = ["/FastTravelDestinationPrototypes.cfg"];

/**
 * Vanilla [0]'s fare multipliers, written out: the mod tables' refkey=[0] alone left their fares at 0 (the mod guides
 * took no money while vanilla guides charged for the same routes, user 2026-11-28).
 */
const discountCoefficients = () =>
  new Struct({
    RankDiscountCoefficient: new Struct({ Newbie: 1.5, Experienced: 1.0, Veteran: 0.75, Master: 0.5 }),
    ReputationDiscountCoefficient: new Struct({ Enemy: 5.0, Disaffection: 2.0, Neutral: 1.0, Friend: 0.5 }),
  });

let guidesAdded = false;
/**
 * The mod guides' tables, and a route to each mod guide's home in every vanilla guide's table (VANILLA_GUIDE_HOMES),
 * so those places can be reached as well as left.
 */
export const transformFastTravelPrototypes: StructTransformer<Struct> = async (struct) => {
  const out: Struct[] = [];
  if (!guidesAdded) {
    guidesAdded = true;
    for (const { table, home } of MOD_GUIDES) {
      const Locations = new Struct();
      DESTINATIONS.filter((d) => d.sid !== home.sid).forEach((d, i) =>
        Locations.addNode(route(d.label, home.sid, d.sid, price(home.pos, d.pos)), String(i)),
      );
      out.push(
        rootStruct(
          table,
          {
            Locations,
            DiscountCoefficients: discountCoefficients(),
            OverweightLock: "EOverweightLock::Full",
            GuideDelay: 120.0,
            MaxAccumulatedPointsForVitals: new Struct({ Hunger: 1, Radiation: 1, Bleeding: 1 }),
          },
          "[0]",
        ),
      );
    }
  }
  const from = (struct as any).Locations?.entries?.()?.[0]?.[1]?.CurrentFastTravelLocationPrototypeSID as string | undefined;
  if (from && VANILLA_GUIDE_HOMES[from]) {
    const fork = struct.fork();
    (fork as any).Locations = (struct as any).Locations.fork();
    for (const { home, label } of MOD_GUIDES)
      (fork as any).Locations.addNode(route(label, from, home.sid, price(VANILLA_GUIDE_HOMES[from], home.pos)), `${FIRST_MOD}_${label}`);
    out.push(fork);
  }
  return out.length ? out : null;
};
transformFastTravelPrototypes.files = ["/FastTravelPrototypes.cfg"];

/**
 * A guide's travel list is a dialog chain named after his FastTravelPrototypeSID: the hub topic's GuideSelection
 * action starts it (vanilla DialogChainPrototypes/FastTravel/<table>.cfg and DialogPrototypes/FastTravel/<table>.cfg).
 * Its root dialog lists one answer per table row, gated on FastTravelMoney (and the destination's vanilla
 * `<hub>_Guideway` variable), and each answer runs `FastTravel <row index>`. With no chain for a table, the topic's
 * reply line waited for answers that never came and the dialog hung (2026-11-21).
 *
 * Answer SIDs follow vanilla: `sid_locations_<location Name>_name_<n>`, where n is unique per guide (vanilla 1-14);
 * the answer text is the location title `sid_locations_<Name>_name`.
 */
const MOD_GUIDE_ANSWER_SUFFIX: Record<string, number> = { [DEPOT_GUIDE]: 41, [FLEA_MARKET_GUIDE]: 42 };

/** Destinations a mod guide offers without the vanilla guideway unlock: the Flea Market guide always goes to Rostok (user, 2026-11-29). */
const ALWAYS_OPEN: Record<string, Set<string>> = { [FLEA_MARKET_GUIDE]: new Set(["rostok"]) };

const FAST_TRAVEL_DIALOG_DIR = "DialogPrototypes/FastTravel";

type VanillaTravelData = {
  /** FastTravelLocationPrototypes: SID -> Name. */
  locationNames: Record<string, string>;
  /** FastTravelPrototypes: table SID -> its destinations in row order. */
  tables: Record<string, string[]>;
  /** FastTravelPrototypes: table SID -> the location its routes start from. */
  homes: Record<string, string>;
  /** Destination location SID -> the global variable vanilla guides gate it on. */
  guideways: Record<string, string>;
};
let vanillaTravel: Promise<VanillaTravelData> | undefined;
const getVanillaTravel = () =>
  (vanillaTravel ??= (async () => {
    const locationNames: Record<string, string> = {};
    for (const s of await readFileAndGetStructs<any>("FastTravelLocationPrototypes.cfg")) locationNames[s.SID] = s.Name;
    for (const l of NEW_LOCATIONS) locationNames[l.sid] = l.name;
    const tables: Record<string, string[]> = {};
    const homes: Record<string, string> = {};
    for (const s of await readFileAndGetStructs<any>("FastTravelPrototypes.cfg")) {
      const rows = s.Locations?.entries?.().map(([, r]: [string, any]) => r) ?? [];
      if (!rows.length) continue;
      tables[s.SID] = rows.map((r: any) => r.DestinationFastTravelLocationPrototypeSID);
      homes[s.SID] = rows[0].CurrentFastTravelLocationPrototypeSID;
    }
    const guideways: Record<string, string> = {};
    for (const file of readdirSync(path.join(baseCfgDir, "GameData", FAST_TRAVEL_DIALOG_DIR)))
      for (const d of await readFileAndGetStructs<any>(`${FAST_TRAVEL_DIALOG_DIR}/${file}`))
        d.NextDialogOptions?.forEach?.(([, option]: [string, any]) => {
          const conditions = (option.Conditions?.entries?.() ?? []).flatMap(([, group]: [string, any]) => group.entries().map(([, c]: [string, any]) => c));
          const money = conditions.find((c: any) => c.ConditionType === "EQuestConditionType::FastTravelMoney");
          const variable = conditions.find((c: any) => c.ConditionType === "EQuestConditionType::GlobalVariable");
          const dest = money && tables[money.FastTravelPrototypeSID]?.[money.LocationIndex];
          if (dest && variable) guideways[dest] ??= variable.GlobalVariablePrototypeSID;
        });
    return { locationNames, tables, homes, guideways };
  })());

const condition = (fields: Record<string, unknown>) => {
  const group = new Struct();
  group.addNode(new Struct(fields));
  return group;
};

/** The root dialog's answer for table row `index`. */
const travelOption = (table: string, index: number, answerSID: string, guideway?: string) => {
  const Conditions = new Struct();
  if (guideway)
    Conditions.addNode(
      condition({
        ConditionType: "EQuestConditionType::GlobalVariable",
        ConditionComparance: "EConditionComparance::Equal",
        GlobalVariablePrototypeSID: guideway,
        VariableValue: 1,
      }),
    );
  Conditions.addNode(
    condition({
      ConditionType: "EQuestConditionType::FastTravelMoney",
      ConditionComparance: "EConditionComparance::GreaterOrEqual",
      FastTravelPrototypeSID: table,
      LocationIndex: index,
    }),
  );
  return new Struct({ NextDialogSID: answerSID, AvailableFromStart: true, VisibleOnFailedCondition: true, Conditions, AnswerTo: -1 });
};

/** The player's answer: says the vanilla "let's go" line and travels along table row `index`. */
const travelAnswer = (table: string, index: number, answerSID: string) => {
  const NextDialogOptions = new Struct();
  NextDialogOptions.addNode(new Struct({ NextDialogSID: "", Terminate: true, VisibleOnFailedCondition: true }));
  const DialogActions = new Struct();
  DialogActions.addNode(new Struct({ DialogAction: "EDialogAction::FastTravel", DialogActionParam: index }));
  return rootStruct(answerSID, {
    DialogChainPrototypeSID: table,
    ShowNextDialogOptionsAsAnswers: false,
    AKEventName: "VO_PC_SQ47_Dialog_BabajAfterDeal_LetsGoForward_53443",
    AKEventSubPath: "SideQuests/VO_SQ47/PC/",
    NextDialogOptions,
    DialogActions,
  });
};

const DECLINE = "General_PC_DeclineFastTravel_Random";
const declineOption = () => new Struct({ NextDialogSID: DECLINE, AvailableFromStart: true, VisibleOnFailedCondition: true, AnswerTo: -1 });
const answerSID = (data: VanillaTravelData, dest: string, suffix: number) => `sid_locations_${data.locationNames[dest]}_name_${suffix}`;

let guideChainsAdded = false;
/** The mod guides' travel chains, as vanilla RookieVillageGuide. */
export const transformGuideDialogChains: StructTransformer<Struct> = async () => {
  if (guideChainsAdded) return;
  guideChainsAdded = true;
  return MOD_GUIDES.map(({ table }) => {
    const DialogMembers = new Struct();
    DialogMembers.addNode(new Struct({ DialogMemberName: "", OptionalMember: false }));
    return rootStruct(table, {
      StartingDialogPrototypeSID: table,
      DialogOnTheGo: false,
      CanInterruptByCombat: true,
      CanInterruptByEmission: true,
      IsInteractive: true,
      IsPCDialogMember: true,
      DialogMembers,
    });
  });
};
transformGuideDialogChains.files = ["/DialogChainPrototypes/FastTravel/RookieVillageGuide.cfg"];

/**
 * The mod guides' travel dialogs (added to RookieVillageGuide.cfg's patch), and in every vanilla guide's dialog an
 * answer per route transformFastTravelPrototypes appends to his table (rows after his vanilla ones, MOD_GUIDES order).
 */
export const transformGuideDialogs: StructTransformer<Struct> = async (struct, context) => {
  const data = await getVanillaTravel();
  const out: Struct[] = [];
  if (context.fileName === "RookieVillageGuide.cfg" && struct.SID === "RookieVillageGuide") {
    for (const { table, home } of MOD_GUIDES) {
      const suffix = MOD_GUIDE_ANSWER_SUFFIX[table];
      const NextDialogOptions = new Struct();
      DESTINATIONS.filter((d) => d.sid !== home.sid).forEach((d, i) => {
        const sid = answerSID(data, d.sid, suffix);
        const guideway = ALWAYS_OPEN[table]?.has(d.sid) ? undefined : data.guideways[d.sid];
        NextDialogOptions.addNode(travelOption(table, i, sid, guideway), String(i));
        out.push(travelAnswer(table, i, sid));
      });
      NextDialogOptions.addNode(declineOption(), DECLINE);
      out.unshift(rootStruct(table, { DialogChainPrototypeSID: table, ShowNextDialogOptionsAsAnswers: true, NextDialogOptions }));
    }
  }
  const rows = data.tables[struct.SID];
  // Only tables transformFastTravelPrototypes appends to: a vanilla guide's, leaving one of VANILLA_GUIDE_HOMES.
  if (rows && VANILLA_GUIDE_HOMES[data.homes[struct.SID]] && (struct as any).ShowNextDialogOptionsAsAnswers) {
    const suffix = Number(
      (struct as any).NextDialogOptions.entries()
        .map(([, o]: [string, any]) => /_name_(\d+)$/.exec(o.NextDialogSID ?? "")?.[1])
        .find(Boolean),
    );
    if (suffix) {
      const fork = struct.fork();
      (fork as any).NextDialogOptions = (struct as any).NextDialogOptions.fork();
      MOD_GUIDES.forEach(({ home, label }, k) => {
        const index = rows.length + k;
        const sid = answerSID(data, home.sid, suffix);
        (fork as any).NextDialogOptions.addNode(travelOption(struct.SID, index, sid), `${FIRST_MOD}_${label}`);
        out.push(travelAnswer(struct.SID, index, sid));
      });
      // Keep the decline answer last: remove vanilla's (it closes the list) and add it again after the new routes.
      const options = (fork as any).NextDialogOptions;
      const declineKey = Object.keys(struct.NextDialogOptions as any).find((k) => (struct as any).NextDialogOptions[k]?.NextDialogSID === DECLINE);
      if (declineKey) {
        const removed = new Struct();
        removed.__internal__.removenode = true;
        options.addNode(removed, declineKey);
        options.addNode(declineOption(), `${FIRST_MOD}_Decline`);
      }
      out.unshift(fork);
    }
  }
  return out.length ? out : null;
};
transformGuideDialogs.files = [`/${FAST_TRAVEL_DIALOG_DIR}/`];
transformGuideDialogs.contains = true;
