import { Struct, type BinocularsPrototype } from "s2cfgtojson";

const DETECTION_FACTOR = 10;

/** Full-frame (36 mm wide) horizontal FOV in degrees for a focal length in mm. */
const fovForFocalLength = (mm: number) => (2 * Math.atan(18 / mm) * 180) / Math.PI;

/** Zoom steps in full-frame focal lengths; the first is the base AimingFOV. */
const FOCAL_LENGTHS = [35, 50, 85, 135, 200, 300, 400, 600];
const BASE_FOV = fovForFocalLength(FOCAL_LENGTHS[0]);
const round = (n: number) => Math.round(n * 10000) / 10000;

const DISCRETE_ZOOM_IN =
  "/Script/AkAudio.AkAudioEvent'/Game/_STALKER2/Audio/WwiseAudio/Events/S2_Live/Equipment/Binocular/Binocular_02/SFX_Binocular02_ZoomIn.SFX_Binocular02_ZoomIn'";
const DISCRETE_ZOOM_OUT =
  "/Script/AkAudio.AkAudioEvent'/Game/_STALKER2/Audio/WwiseAudio/Events/S2_Live/Equipment/Binocular/Binocular_02/SFX_Binocular02_ZoomOut.SFX_Binocular02_ZoomOut'";

const DISCRETE_ZOOM_CHANGE_CURVE =
  "CurveFloat'/Game/GameLite/Blueprints/Curves/Binoculars/BinocularsDiscreteZoomCurve.BinocularsDiscreteZoomCurve'";

/**
 * Test: 10x highlight (detection) distance, and discrete zoom steps from 35 mm to 600 mm (full-frame
 * equivalent) on every binoculars. Smooth zoom uses curve assets a cfg can't edit, so all become discrete.
 */
export function transformBinocularsPrototypes(struct: BinocularsPrototype) {
  if (struct.SID === "TemplateBinoculars") return null;
  const fork = struct.fork();

  if (typeof struct.MaxHighlightDistance === "number" && struct.MaxHighlightDistance > 0) {
    fork.MaxHighlightDistance = struct.MaxHighlightDistance * DETECTION_FACTOR;
  }

  fork.MaxHighlightsCount = 100;
  fork.AimingFOV = round(BASE_FOV);
  fork.ZoomType = "EZoomType::Discrete";
  const modifiers = new Struct() as any;
  modifiers.__internal__.useAsterisk = false;
  FOCAL_LENGTHS.forEach((mm, i) => modifiers.addNode(round(fovForFocalLength(mm) / BASE_FOV), i));
  fork.ZoomModifiers = modifiers;
  fork.DefaultZoomModifier = 0;
  if (struct.ZoomType !== "EZoomType::Discrete") {
    fork.ZoomInSound = DISCRETE_ZOOM_IN;
    fork.ZoomOutSound = DISCRETE_ZOOM_OUT;
    fork.ZoomChangeCurve = DISCRETE_ZOOM_CHANGE_CURVE;
  }
  return fork;
}

transformBinocularsPrototypes.files = ["ItemPrototypes/BinocularsPrototypes.cfg"];
