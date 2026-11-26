import type { CoreVariable } from "s2cfgtojson";

/** Turns off the extra binocular magnification tied to A-Life streaming distance (vanilla up to 1.8x), so zoom steps are exact. */
export function transformCoreVariables(struct: CoreVariable) {
  if (struct.__internal__.rawName !== "DefaultConfig") return null;
  const fork = struct.fork();
  fork.BinocularsStreamingMagnificationAtMaxDistance = 1.0;
  return fork;
}

transformCoreVariables.files = ["/CoreVariables.cfg"];
