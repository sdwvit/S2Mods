import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { modFolderRaw, rawCfgEnclosingFolder } from "../../src/base-paths.mts";

/**
 * Spawn-actor patches the Zone Kit writes for edits to GSC's placed actors (moved radio 3827B781..., deleted chair
 * 0744F1E2...) come with `NodePrototypeModVersion = 0`, which existing saves ignore (the radio stayed put,
 * 2026-11-29). Set them to KIT_PATCH_VERSION after the pull; bump it whenever such an edit changes.
 */
const KIT_PATCH_VERSION = 1;
const SUB = path.join("GameData", "SpawnActorPrototypes", "WorldMap_WP");
/**
 * Both copies: the kit's own in the SDK mod (prepare-configs pulls it back over raw/ after onFinish, so raw alone
 * was reverted to 0) and raw/ (pushed to the cfg half before that pull).
 */
const DIRS = [
  path.join(import.meta.dirname, "sdk", "DepoMapChanges", "Content", "GameLite", SUB),
  path.join(modFolderRaw, rawCfgEnclosingFolder, SUB),
];

export const bumpKitPatchVersions = async () => {
  for (const dir of DIRS) {
    for (const file of await readdir(dir).catch(() => [] as string[])) {
      const p = path.join(dir, file);
      const text = await readFile(p, "utf8");
      if (!/\{bpatch\}/.test(text) || !/NodePrototypeModVersion = 0\b/.test(text)) continue;
      await writeFile(p, text.replace(/NodePrototypeModVersion = 0\b/g, `NodePrototypeModVersion = ${KIT_PATCH_VERSION}`));
    }
  }
};
