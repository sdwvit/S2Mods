import { createHash } from "node:crypto";
import type { SpawnActorPrototype } from "s2cfgtojson";
import { Struct } from "s2cfgtojson";

/**
 * Cfg-only world-map spawn actors for lairs a mod adds: the lair spawner and its trigger volumes (core: where it
 * spawns, territory: where its units stay). Used by LairWars (mutantLairs.mts) and one-unit-lairs.mts.
 */

/** Stable 32-hex SID from a mod name and a seed, so saves keep the same actors across builds. */
export const lairGuid = (mod: string, seed: string) => createHash("md5").update(`${mod}_${seed}`).digest("hex").toUpperCase();

/** A cfg array (`[0] = ...`). */
export const listStruct = (values: string[]) => {
  const s = new Struct();
  values.forEach((v, i) => s.addNode(v, i));
  s.__internal__.isArray = true;
  return s;
};

/** A WorldMap_WP spawn actor at a position, off at start unless `fields` says otherwise. */
export const worldActor = (sid: string, x: number, y: number, z: number, fields: Record<string, unknown>) =>
  new Struct({
    __internal__: { rawName: sid, isRoot: true },
    SID: sid,
    SpawnOnStart: false,
    PositionX: x,
    PositionY: y,
    PositionZ: z,
    RotatorAngleYaw: 0,
    RotatorAnglePitch: 0,
    RotatorAngleRoll: 0,
    ScaleX: 1,
    ScaleY: 1,
    ScaleZ: 1,
    DLC: "None",
    LevelName: "WorldMap_WP",
    PlaceholderMapPath: "/Game/_Stalker_2/maps/_Stalker2_WorldMap/WorldMap_WP",
    ...fields,
  }) as SpawnActorPrototype;

/** A box trigger volume; `scale` as vanilla lair volumes state it (a median mutant core volume is 470 x 530 x 200). */
export const triggerVolume = (sid: string, x: number, y: number, z: number, scale: number[]) =>
  worldActor(sid, x, y, z, {
    ScaleX: scale[0],
    ScaleY: scale[1],
    ScaleZ: scale[2],
    SpawnType: "ESpawnType::Trigger",
    TriggerShape: "ETriggerShape::Box",
  });

export type LairSpawnerOptions = {
  prototype: string;
  faction: string;
  core: string;
  territory: string;
  /** Mod name and version for NodePrototypeAppliedMods: saves respawn the actor when the version changes. */
  mod: string;
  version: number;
  canBeCaptured?: boolean;
  canAttack?: boolean;
  /** How far units may roam from the spawner; vanilla A-Life lairs 600 m, guard posts 12-80 m. */
  restrictionRadius?: number;
  /** False: the lair starts switched off (a quest ToggleLairActivity switches it on). */
  active?: boolean;
};

/** An active A-Life lair spawner that spawns in its core volume, at every player rank. */
export const lairSpawner = (sid: string, x: number, y: number, z: number, o: LairSpawnerOptions) =>
  worldActor(sid, x, y, z, {
    SpawnOnStart: true,
    DLC: "BaseGame",
    SpawnedPrototypeSID: o.prototype,
    SpawnType: "ESpawnType::LairSpawner",
    LairPrototypeSID: o.prototype,
    LairType: "ELairType::ALifeLair",
    CanBeCaptured: o.canBeCaptured ?? true,
    CanAttack: o.canAttack ?? true,
    CanDefend: true,
    InitialInhabitantFaction: o.faction,
    ActiveLair: o.active ?? true,
    AllowSpawnInShelter: false,
    LairPreferredSpawnType: "ELairPreferredSpawnType::CoreVolume",
    Volumes: new Struct({
      LairCoreVolumes: listStruct([o.core]),
      LairTerritoryVolumes: listStruct([o.territory]),
    }),
    RestrictionRadius: o.restrictionRadius ?? 60000,
    bRestrictorVolumeEnabled: false,
    MaxSpawnRank: "ERank::Master",
    MinSpawnRank: "ERank::Newbie",
    NodePrototypeAppliedMods: new Struct({
      __internal__: { bpatch: true },
      [o.mod]: new Struct({ NodePrototypeModVersion: o.version }),
    }),
  });
