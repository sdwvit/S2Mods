import { spawn } from "node:child_process";
import { logger } from "./logger.mts";

const STALKER2_STEAM_ID = "1643320";

export function maybeLaunchStalker2() {
  if (process.env.DRY || process.env.LAUNCH_STALKER2_AFTER_INJECT !== "1") {
    return;
  }

  const child = spawn("steam", [`steam://run/${STALKER2_STEAM_ID}`], {
    stdio: "ignore",
    detached: true,
    // Steam may start here and outlive us: keep the SDK lock's run token off it, or a later lock
    // takeover (sdk-mutation-lock.mts) would treat it as part of this run.
    env: { ...process.env, S2_SDK_LOCK_TOKEN: undefined },
  });
  child.unref();
  logger.log(`Requested Steam launch for app ${STALKER2_STEAM_ID}`);
}
