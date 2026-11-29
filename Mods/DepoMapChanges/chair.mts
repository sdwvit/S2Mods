import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { baseCfgDir, modFolderRaw, rawCfgEnclosingFolder } from "../../src/base-paths.mts";

/**
 * The Depot technician's chair (MoreTraders' CA_Quest_Sit_Chair spot stands at it), as a spawn actor of this mod's
 * own: GSC's movable chair (destructible 0744F1E2..., M_WodenMovableChair_16, bSimulatePhysics) is deleted in the kit
 * (its removenode patch), and this copy under a new SID stands in its place with bForceCodePhysicsDisabled = true, so
 * it can't be pushed off the spot. No PlaceholderActorGuid: the vanilla placeholder is gone. A version bump on the
 * vanilla actor had already made saves spawn the frozen chair as a new actor beside the old one (2026-11-29).
 */
const VANILLA_FILE = "SpawnActorPrototypes/WorldMap_WP/0744F1E24AC5C07F7697E08ACD6378E3.cfg";
const VANILLA_SID = "0744F1E24AC5C07F7697E08ACD6378E3";
/**
 * The technician chair's spawn actor. A GUID like every spawn actor SID (vanilla and every mod here); quest nodes
 * address spawn actors through GUID fields, so a plain name is untested. The cfg's first line names it.
 */
const TECHNICIAN_CHAIR_SID = "B17D464956824A718F449E0C4C64D055";
const CHAIR_FILE = `SpawnActorPrototypes/WorldMap_WP/${TECHNICIAN_CHAIR_SID}.cfg`;

/** Bump when the chair changes: saves respawn an actor whose NodePrototypeAppliedMods version changed. */
const CHAIR_VERSION = 1;

/** Called from meta's onFinish: the vanilla chair's fields under the new SID, physics off, placeholder dropped. */
export const writeChair = async () => {
  const text = (await readFile(path.join(baseCfgDir, "GameData", VANILLA_FILE), "utf8")).replace(/\r\n/g, "\n").replace(/^﻿/, "");
  const off = "   bForceCodePhysicsDisabled = false";
  if (text.split(off).length !== 2) throw new Error(`${VANILLA_FILE}: bForceCodePhysicsDisabled line not found as expected`);
  const applied = [
    "   NodePrototypeAppliedMods : struct.begin",
    "      DepoMapChanges : struct.begin",
    `         NodePrototypeModVersion = ${CHAIR_VERSION}`,
    "      struct.end",
    "   struct.end",
  ].join("\n");
  const chair = text
    .replaceAll(VANILLA_SID, TECHNICIAN_CHAIR_SID)
    .replace(/^\/\/.*\n/, `// DepoMapChanges: Depot technician's chair (frozen copy of GSC's movable chair ${VANILLA_SID})\n`)
    .replace(/^ {3}PlaceholderActorGuid = .*\n/m, "")
    .replace(/^ {3}PlaceholderMapPath = .*\n/m, "   PlaceholderMapPath = /Game/_Stalker_2/maps/_Stalker2_WorldMap/WorldMap_WP\n")
    .replace(off, `   bForceCodePhysicsDisabled = true\n${applied}`);
  const target = path.join(modFolderRaw, rawCfgEnclosingFolder, "GameData", CHAIR_FILE);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, chair);
};
