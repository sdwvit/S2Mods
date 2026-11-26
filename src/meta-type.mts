import { Struct } from "s2cfgtojson";

export type MetaContext<T> = {
  fileIndex: number;
  index: number;
  array: T[];
  extraStructs: T[];
  filePath: string;
  fileName: string;
  structsById: Record<string, T>;
};
export type StructTransformer<T> = ((
  entries: T,
  context: MetaContext<T>,
) => Struct | Struct[] | null | void | Promise<void | Struct | Struct[] | null>) & {
  contains?: boolean;
  /**
   * Process ONLY the matching prototypes inside DLCGameData (Deluxe/Ultimate/PreOrder/DLC1),
   * skipping base GameData entirely. DLC items live in one flat ItemPrototypes.cfg per DLC;
   * only structs whose `refurl` chain leads to one of `files` are passed to the transformer.
   * Because the resulting patches require the player to own the DLC, a mod that should cover
   * both worlds must be split into a non-DLC mod and a `dlc: true` companion.
   */
  dlc?: boolean;
  contents?: string[];
  /**
   * Write nested structs that repeat an earlier one in the same file as `{refkey=<Root>.<Path>}`
   * (src/inherit-duplicate-structs.mts). For transformers that generate large, repetitive files.
   */
  inheritDuplicates?: boolean;
  /**
   * Write new structs to `<Name>_patch_New_<Mod>.cfg`, apart from the `{bpatch}` blocks in `<Name>_patch_<Mod>.cfg`.
   * A `refkey=X` in the file that also holds `X {bpatch}` inherits only the bpatch block.
   */
  splitNewStructs?: boolean;
  /**
   * Load-order slot: the patch file becomes `<Prototypes>_patch_zIndex<n>_<Mod>.cfg`, so it sorts
   * after unprefixed patches. Compat mods that bpatch structs another mod creates in its own patch
   * file (LairWars' tiered generators) need it, or they may apply before those structs exist.
   */
  zIndex?: number;
  files: string[];
  extraStructs?: Struct[]; // optional place for transformer to populate, so that other transformers can await for this information
};
export type MetaType<T = Struct> = {
  nameOverride?: string;
  sdkModNameOverride?: string;
  originalAuthor?: string;
  /** Publish without the donation footer that src/publish/donate.mts appends to every description. */
  noDonate?: boolean;
  changenote: string;
  /**
   * A console command the mod's announce blueprint runs on every world load, after the
   * `<Mod>Installed` flag (for example `XStartQuestNodeBySID <node>`). See DesignDocs/DetectInstalledModSpec.md.
   */
  gameStartCommand?: string;
  description: string;
  /** The previous release's section: shown on every platform; outside Nexus it ends with a link to the Nexus page that hosts the file. */
  previousVersion?: string;
  structTransformers: StructTransformer<T>[];
  onFinish?(): void | Promise<void>;
  onTransformerFinish?(transformer: StructTransformer<T>): void;
};
