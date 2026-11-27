/**
 * `Mods/<Mod>/sdk/` - a directory holding one symlink per half of the mod in the Zone Kit:
 *
 *   sdk/<SdkModName>    -> $SDK/Stalker2/Mods/<SdkModName>      (assets, or the only half)
 *   sdk/<SdkModName>Cfg -> $SDK/Stalker2/Mods/<SdkModName>Cfg   (cfg half of a split mod)
 *
 * Free of import-time side effects, so a one-off script can use it without selecting a mod.
 */
import path from "node:path";
import { existsSync, lstatSync, mkdirSync, readdirSync, realpathSync, symlinkSync, unlinkSync } from "node:fs";

import { CFG_SDK_MOD_SUFFIX } from "./mod-kinds.mts";

const lstatOrUndefined = (p: string) => {
  try {
    return lstatSync(p);
  } catch {
    return undefined;
  }
};

/**
 * Make `sdkDir` a directory with a link per kit half of `baseName` that exists under
 * `kitModsFolder`. A legacy `sdk` that is itself a symlink is unlinked first (the link only,
 * never what it points at). Idempotent: existing entries are left alone.
 */
export function linkSdkHalves(sdkDir: string, kitModsFolder: string, baseName: string) {
  const stat = lstatOrUndefined(sdkDir);
  if (stat?.isSymbolicLink()) unlinkSync(sdkDir);
  else if (stat && !stat.isDirectory()) throw new Error(`${sdkDir} is neither a directory nor a symlink`);
  mkdirSync(sdkDir, { recursive: true });
  for (const name of [baseName, `${baseName}${CFG_SDK_MOD_SUFFIX}`]) {
    const target = path.join(kitModsFolder, name);
    const link = path.join(sdkDir, name);
    if (!existsSync(target) || lstatOrUndefined(link)) continue;
    symlinkSync(target, link);
  }
}

/**
 * The kit half carrying the mod's own SDK name (where its .uassets live) as reached through
 * `<modDir>/sdk`, or undefined when the mod has no SDK link. `folder` is the repo-side path, so
 * `folder/Content` is the SDK mod's Content. A legacy single `sdk` symlink still resolves.
 */
export function primarySdkLink(modDir: string): { name: string; folder: string } | undefined {
  const sdkDir = path.join(modDir, "sdk");
  const stat = lstatOrUndefined(sdkDir);
  if (!stat || !existsSync(sdkDir)) return undefined;
  if (stat.isSymbolicLink()) return { name: path.basename(realpathSync(sdkDir)), folder: sdkDir };
  // `<Name>Cfg` is always longer than `<Name>`, so the shortest live entry is the primary half.
  const [name] = readdirSync(sdkDir)
    .filter((entry) => existsSync(path.join(sdkDir, entry)))
    .sort((a, b) => a.length - b.length);
  return name ? { name, folder: path.join(sdkDir, name) } : undefined;
}
