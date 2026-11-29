import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Struct } from "s2cfgtojson";
import { baseCfgDir, modFolderRaw, rawCfgEnclosingFolder } from "./base-paths.mts";

export type Pos = { x: number; y: number; z: number };

/** A new root struct named after its SID, optionally inheriting `refkey`. */
export const rootStruct = (SID: string, fields: Record<string, unknown>, refkey?: string) => {
  const s = new Struct({ SID, ...fields });
  s.__internal__.rawName = SID;
  s.__internal__.isRoot = true;
  if (refkey) s.__internal__.refkey = refkey;
  return s as Struct & { SID: string };
};

/**
 * A contextual-action spot, as vanilla's `ESpawnType::ContextualAction` actors (e.g. 4BDA63044FC2FF0A247A488269613B77).
 * Z is the floor, also for chairs: vanilla CA_sit_chair spots sit at the same Z as stand spots beside them.
 * `user` reserves it for one NPC prototype, as vanilla reserves its named NPCs' spots (sava_0's CA_sit_barrel
 * 79898C22...): nobody else takes it, and he uses it when his needs pick it, with no quest goal.
 */
export const contextualActionActor = (SID: string, pos: Pos, action: string, yaw: number, spawnOnStart = true, user?: string) => {
  const at = () =>
    new Struct({
      Vector: new Struct({ X: pos.x, Y: pos.y, Z: pos.z }),
      Rotation: new Struct({ Pitch: 0, Yaw: yaw, Roll: 0 }),
    });
  return rootStruct(SID, {
    SpawnOnStart: spawnOnStart,
    PositionX: pos.x,
    PositionY: pos.y,
    PositionZ: pos.z,
    RotatorAngleYaw: yaw,
    RotatorAnglePitch: 0,
    RotatorAngleRoll: 0,
    ScaleX: 1,
    ScaleY: 1,
    ScaleZ: 1,
    TextAboveActor: "",
    DLC: "None",
    LevelName: "WorldMap_WP",
    PlaceholderMapPath: "/Game/_Stalker_2/maps/_Stalker2_WorldMap/WorldMap_WP",
    SpawnType: "ESpawnType::ContextualAction",
    ContextualActionSID: action,
    CanInteractWithPlayer: true,
    ContextualActionPreconditions: user
      ? new Struct({ 0: new Struct({ Type: "EContextualActionPreconditionType::NPCPrototype", AllowedUserRestriction: user }) })
      : "",
    CompoundAnimationReferences: "",
    AttachReferences: "",
    InLocationRotation: new Struct({ 0: new Struct({ 0: at() }) }),
    CenterLocationRotation: new Struct({ 0: at() }),
  });
};

/**
 * An NPC of ObjPrototype `unit` at `pos` (where he lands; lift it above the floor), shaped like vanilla Sura's
 * (DFC368EE...). Off at start: a quest spawns him (quest-node-builders.mts placedNpc).
 */
export const npcActor = (SID: string, unit: string, pos: Pos, yaw: number) =>
  rootStruct(SID, {
    NodePrototypeVersion: 11,
    SpawnOnStart: false,
    PositionX: pos.x,
    PositionY: pos.y,
    PositionZ: pos.z,
    RotatorAngleYaw: yaw,
    RotatorAnglePitch: 0,
    RotatorAngleRoll: 0,
    ScaleX: 1,
    ScaleY: 1,
    ScaleZ: 1,
    TextAboveActor: "",
    DLC: "None",
    LevelName: "WorldMap_WP",
    PlaceholderMapPath: "/Game/_Stalker_2/maps/_Stalker2_WorldMap/WorldMap_WP",
    MeshPath: "SkeletalMesh'/Game/_STALKER2/SkeletalMeshes/anim_test/SK_Human_Placeholder.SK_Human_Placeholder'",
    SpawnedPrototypeSID: unit,
    OverrideRank: false,
    DisableRagdollForQuestProtection: true,
    EnableSmartLootIfPossible: true,
    SpawnType: "ESpawnType::Obj",
    HP: 100,
    DamageMultiplier: 1,
    MoveSpeedMultiplier: 1.0,
    PsyNPCType: "EPsyNPCType::None",
    CanBeWounded: false,
    AllowSpawnOnIsolatedNavMesh: false,
    AllowNightVisionForQuestNPC: false,
    CombatTacticsOverride: "ECombatTactics::None",
  });

/**
 * A player stash: an item container of vanilla's `PlayerStash` prototype (ItemContainerPrototypes.cfg) in the
 * hub blue chest's mesh, shaped like vanilla's BlueBox containers. Z is the floor.
 */
export const playerStashActor = (SID: string, pos: Pos, yaw: number, spawnOnStart = true) =>
  rootStruct(SID, {
    SpawnOnStart: spawnOnStart,
    PositionX: pos.x,
    PositionY: pos.y,
    PositionZ: pos.z,
    RotatorAngleYaw: yaw,
    RotatorAnglePitch: 0,
    RotatorAngleRoll: 0,
    ScaleX: 1,
    ScaleY: 1,
    ScaleZ: 1,
    TextAboveActor: "",
    DLC: "None",
    LevelName: "WorldMap_WP",
    PlaceholderMapPath: "/Game/_Stalker_2/maps/_Stalker2_WorldMap/WorldMap_WP",
    MeshPath: "SkeletalMesh'/Game/_STALKER2/SkeletalMeshes/item/chests/SK_int_chest/SK_int_chest.SK_int_chest'",
    SpawnedPrototypeSID: "PlayerStash",
    DisablePhysicsAndCollision: true,
    SpawnType: "ESpawnType::ItemContainer",
    bRandomChancesForSeparateItems: false,
    ClueVariablePrototypeSID: "EmptyInherited",
  });

/**
 * Writes a vanilla spawn-actor file (path relative to GameData/) into the mod's raw/ with `actors` appended.
 * A `_patch_` file would sit in a new folder under the one-file-per-actor WorldMap_WP tree; the full file
 * keeps it at the vanilla path. Call from meta's onFinish: prepare-configs wipes raw cfgs before every run.
 */
export const writeSpawnActorsInto = async (spawnFile: string, actors: Struct[]) => {
  const vanilla = await readFile(path.join(baseCfgDir, "GameData", spawnFile), "utf8");
  const target = path.join(modFolderRaw, rawCfgEnclosingFolder, "GameData", spawnFile);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, [vanilla.trimEnd(), ...actors.map((s) => s.toString())].join("\n\n") + "\n");
};
