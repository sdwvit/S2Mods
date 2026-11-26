import type { AttachPrototype } from "s2cfgtojson";
import { forkThreeLineScope } from "../UberToz/threeLineScope.mts";
import {
  DRAHUNKA_FITS_KEY,
  SCOPE_ICON,
  SCOPE_SID,
  SILENCER_SID,
  THREE_LINE_FITS_KEY,
} from "./consts.mts";
import { writeScopedDrahunkaLocalization } from "./writeLocalization.mts";

/**
 * Turns the PU scope into a sellable item with an icon, and lists Drahunka on its "Fits:" line.
 * Lists Drahunka and the Three-Line on the SVDM silencer's "Fits:" line.
 */
export function transformAttachPrototypes(struct: AttachPrototype) {
  if (struct.SID === SILENCER_SID) {
    const fork = struct.fork();
    fork.FittingWeaponsSIDs = struct.FittingWeaponsSIDs.fork();
    for (const key of [THREE_LINE_FITS_KEY, DRAHUNKA_FITS_KEY]) {
      fork.FittingWeaponsSIDs.addNode(key, key);
    }
    return fork;
  }
  if (struct.SID !== SCOPE_SID) {
    return null;
  }
  writeScopedDrahunkaLocalization();
  return forkThreeLineScope(struct, SCOPE_ICON, [DRAHUNKA_FITS_KEY]);
}

transformAttachPrototypes.files = ["ItemPrototypes/AttachPrototypes.cfg"];
