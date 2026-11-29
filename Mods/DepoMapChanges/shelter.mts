import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { rootStruct, type Pos } from "../../src/spawn-actors.mts";
import { baseCfgDir, modFolderRaw, rawCfgEnclosingFolder } from "../../src/base-paths.mts";

/**
 * The Depot building as an emission shelter: two box triggers measured in the Zone Kit (cube brushes, full sizes
 * after actor scale), the ground floor and the floor above, added as Volumes [1] and [2] of the vanilla shelter
 * already there (EEC59DEE..., whose own 32 m box 1739A2AD... sits inside the ground floor). One shelter, one marker.
 * Both reuse that shelter's restrictor volume. Trigger Scale* is taken as the half-size (UE box extent): vanilla's
 * 1600 x 175 x 150 fits a 32 x 3.5 x 3 m room.
 */
const SHELTER_FILE = "SpawnActorPrototypes/WorldMap_WP/EEC59DEE4CFB96E872AB3C8AC50B6294.cfg";
const RESTRICTOR = "FCFAC0A34A6A4D7BF12AB7ADAC62DD30";
const VOLUMES = [
  // ground floor: 5535.7 x 3370.5 x 1033.5 cm
  { sid: "668E00DDAF6386655DFA80694EE59159", pos: { x: 357190, y: 474410, z: 890 }, size: { x: 5535.748, y: 3370.454, z: 1033.504 } },
  // floor above: brush 5527.7 x 3370.5 x 616.8 at scale 1.01 x 0.62 x 1.09
  { sid: "CFEFD3D799C5346111E5E9C6D15BDEAC", pos: { x: 357190, y: 474410, z: 1746.706 }, size: { x: 5527.748 * 1.01, y: 3370.454 * 0.619998, z: 616.778 * 1.09 } },
];

/**
 * Bump when the shelter changes: saves respawn an actor whose NodePrototypeAppliedMods version changed (as the lair
 * spawners, lair-actors.mts). Without it a save kept the shelter it spawned at game start, with its one vanilla volume
 * (the Depot building did not shelter, 2026-11-29).
 */
const SHELTER_VERSION = 1;

const round = (n: number) => Math.round(n * 1000) / 1000;

/** No PlaceholderActorGuid: the kit brushes it named aren't shipped, and the working lair volumes have none. */
const boxTrigger = (SID: string, pos: Pos, size: Pos) =>
  rootStruct(SID, {
    SpawnOnStart: false,
    PositionX: pos.x,
    PositionY: pos.y,
    PositionZ: pos.z,
    RotatorAngleYaw: 0,
    RotatorAnglePitch: 0,
    RotatorAngleRoll: 0,
    ScaleX: round(size.x / 2),
    ScaleY: round(size.y / 2),
    ScaleZ: round(size.z / 2),
    TextAboveActor: "",
    DLC: "None",
    LevelName: "WorldMap_WP",
    PlaceholderMapPath: "/Game/_Stalker_2/maps/_Stalker2_WorldMap/WorldMap_WP",
    SpawnType: "ESpawnType::Trigger",
    TriggerShape: "ETriggerShape::Box",
  });

const volumeEntry = (i: number, sid: string) =>
  [
    `      [${i}] : struct.begin`,
    `         Volume = ${sid}`,
    `         ShowMarker = true`,
    `         NumOfContextualActions = 0`,
    `         RestrictorVolume = ${RESTRICTOR}`,
    `      struct.end`,
  ].join("\n");

/**
 * Called from meta's onFinish (prepare-configs wipes raw cfgs before every run). Writes the vanilla shelter file at
 * its vanilla path with the new entries after its one volume, and the two triggers appended.
 */
export const writeShelter = async () => {
  const vanilla = await readFile(path.join(baseCfgDir, "GameData", SHELTER_FILE), "utf8");
  const text = vanilla.replace(/\r\n/g, "\n");
  const volumesEnd = "      struct.end\n   struct.end\n   bUseCustomLocation";
  if (text.split(volumesEnd).length !== 2) throw new Error(`${SHELTER_FILE}: Volumes list not found as expected`);
  const entries = VOLUMES.map((v, i) => volumeEntry(i + 1, v.sid)).join("\n");
  const applied = [
    "   NodePrototypeAppliedMods : struct.begin",
    "      DepoMapChanges : struct.begin",
    `         NodePrototypeModVersion = ${SHELTER_VERSION}`,
    "      struct.end",
    "   struct.end",
  ].join("\n");
  const spawnType = "   SpawnType = ESpawnType::Shelter";
  if (text.split(spawnType).length !== 2) throw new Error(`${SHELTER_FILE}: SpawnType line not found as expected`);
  const shelter = text
    .replace(volumesEnd, `      struct.end\n${entries}\n   struct.end\n   bUseCustomLocation`)
    .replace(spawnType, `${applied}\n${spawnType}`);
  const triggers = VOLUMES.map((v) => boxTrigger(v.sid, v.pos, v.size).toString());
  const target = path.join(modFolderRaw, rawCfgEnclosingFolder, "GameData", SHELTER_FILE);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, [shelter.trimEnd(), ...triggers].join("\n\n") + "\n");
};
