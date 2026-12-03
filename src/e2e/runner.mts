/**
 * Minimal Playwright-style runner for in-game STALKER 2 e2e specs (*.e2e.mts).
 * Talks to NodeBridge (127.0.0.1:47811) and the Living Zone Tracker (127.0.0.1:8765) over HTTP.
 * Run specs with: node src/e2e/run.mts <spec files...>
 */
import { spawn, execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const BRIDGE = "http://127.0.0.1:47811";
const TRACKER = "http://127.0.0.1:8765";
const REQUEST_TIMEOUT = 5_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Step log on stderr, timestamped (E2E_QUIET=1 turns it off): every bridge/tracker request with its time and result
 * size, console commands, unit lookups and expect.poll attempts. A run that hangs shows where.
 */
const QUIET = !!process.env.E2E_QUIET;
export const trace = (msg: string) => {
  if (!QUIET) process.stderr.write(`  · ${new Date().toISOString().slice(11, 23)} ${msg}\n`);
};

async function getJson(base: string, path: string, timeout = REQUEST_TIMEOUT): Promise<any> {
  const t0 = Date.now();
  let res: Response;
  try {
    res = await fetch(base + path, { signal: AbortSignal.timeout(timeout) });
  } catch (e) {
    trace(`GET ${path} failed after ${Date.now() - t0} ms: ${(e as Error).message}`);
    throw e;
  }
  const text = await res.text();
  trace(`GET ${path} -> ${res.status} in ${Date.now() - t0} ms (${text.length} B)`);
  if (!res.ok) throw new Error(`GET ${path} -> HTTP ${res.status}: ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
const bridge = (path: string) => getJson(BRIDGE, path);
const tracker = (path: string) => getJson(TRACKER, path);
const enc = encodeURIComponent;

async function waitFor<T>(what: string, fn: () => Promise<T | undefined | null | false>, timeout: number, interval = 500): Promise<T> {
  const end = Date.now() + timeout;
  let lastErr: unknown;
  while (true) {
    try {
      const v = await fn();
      if (v) return v as T;
    } catch (e) {
      lastErr = e;
    }
    if (Date.now() >= end) throw new Error(`timed out after ${timeout} ms waiting for ${what}${lastErr ? ` (last error: ${(lastErr as Error).message})` : ""}`);
    await sleep(interval);
  }
}

/**
 * Retry a flaky step: up to `tries` attempts, `between` runs after each failure (cleanup before the next try).
 * The last failure is thrown; the runner then restarts the whole test from the main menu.
 */
export async function retry<T>(label: string, fn: () => Promise<T>, tries = 3, between?: () => Promise<unknown>): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= tries) throw e;
      trace(`retry ${label} (${i}/${tries - 1}): ${(e as Error).message}`);
      if (between) await between().catch(() => {});
    }
  }
}

/** Ends any dialog, stuck or queued (a hello line that never advances can't be skipped by keys, 2026-11-29). */
async function clearDialogs() {
  await cmd("XClearDialogQueue");
  await sleep(1_000);
}

// ---------- fixtures ----------

export interface Npc {
  uid: number;
  sid: string;
}
export interface Pos {
  x: number;
  y: number;
  z: number;
}
/** Horizontal distance in cm (game units). */
export const dist2d = (a: Pos, b: Pos) => Math.hypot(a.x - b.x, a.y - b.y);

const cmd = (c: string) => bridge(`/cmd?c=${enc(c)}`);

function gameRunning(): boolean {
  const out = execSync("ps -eo cmd", { encoding: "utf8" });
  return out.split("\n").some((l) => /^[SZ]:.*Stalker2-Win64-Shipping/.test(l));
}

/**
 * Once in play: make the player's faction invulnerable (`XSetFactionGodMode Player 1`) so mutants, anomalies and
 * emissions can't end a run. Opt out with --no-godmode (E2E_NO_GODMODE=1).
 */
/** Set by game.newGame() once it has made this run's fresh game. */
let newGameDone = false;
/** newGame's relaunches for a NodeBridge that came up broken (build unknown), reset once a game is good. */
let bridgeRelaunches = 0;
/** Set once restart() launches the game in this run: its boot screens are not a loaded world. */
let launchedThisRun = false;
/** Set by game.restart() on its first call in this run. */
let restartDone = false;

async function enterPlay() {
  if (process.env.E2E_NO_GODMODE) return;
  await cmd("XSetFactionGodMode Player 1");
  trace("god mode on for the Player faction");
}

/**
 * Close the game window gracefully through KWin (like its close button), for when the bridge can't send `quit`
 * (a faulted native call, a DLL that never attached). The user prefers this over killing (2026-11-29).
 */
function kwinOnGameWindow(name: string, body: string) {
  const js = path.join(os.tmpdir(), `e2e-${name}.js`);
  writeFileSync(
    js,
    `const ws = workspace.windowList ? workspace.windowList() : workspace.clientList();
for (const w of ws) if (w.caption && w.caption.indexOf("S.T.A.L.K.E.R. 2") >= 0) { ${body} }`,
  );
  try {
    const id = execSync(`qdbus6 org.kde.KWin /Scripting org.kde.kwin.Scripting.loadScript ${js} e2e${name}`, { encoding: "utf8" }).trim();
    execSync(`qdbus6 org.kde.KWin /Scripting/Script${id} org.kde.kwin.Script.run`, { stdio: "ignore" });
  } finally {
    try {
      execSync(`qdbus6 org.kde.KWin /Scripting org.kde.kwin.Scripting.unloadScript e2e${name}`, { stdio: "ignore" });
    } catch {}
  }
}

/** Whether the game window is the active window (a KWin script prints it; read back from the user journal). */
function gameWindowActive(): boolean {
  const tag = `E2EACTIVE${Date.now()}`;
  const since = new Date(Date.now() - 1000).toISOString().replace("T", " ").slice(0, 19);
  kwinOnGameWindow("ActiveStalker", `print("${tag} " + w.active);`);
  try {
    const out = execSync(`journalctl --user --since "${since}" -o cat | grep ${tag} | tail -1`, { encoding: "utf8", shell: "/bin/bash" });
    return /true\s*$/.test(out.trim());
  } catch {
    return false;
  }
}

/**
 * Focus etiquette for real input (SendInput reaches only the focused window). The runner may raise the game
 * window, but when the user takes focus back it waits 1, 2, 4, 8... s (2^N, N = times the user took it this run)
 * before taking it again (user, 2026-11-29). Returns whether the game has focus now.
 */
let focusBackoff = 0;
let focusPausedUntil = 0;
let focusTaken = false;
function takeFocus(): boolean {
  if (gameWindowActive()) return (focusTaken = true);
  if (focusTaken) {
    // We had focus and lost it: the user took it.
    const wait = 2 ** focusBackoff++;
    focusPausedUntil = Date.now() + wait * 1000;
    focusTaken = false;
    trace(`focus: the user took the window; pausing ${wait} s before taking it back`);
    return false;
  }
  if (Date.now() < focusPausedUntil) return false;
  kwinOnGameWindow("ActivateStalker", "w.minimized = false; workspace.activeWindow = w;");
  focusTaken = gameWindowActive();
  trace(`focus: raised the game window${focusTaken ? "" : " (KWin did not activate it)"}`);
  return focusTaken;
}

/** Space for "press any key" screens: real input when the screen needs it and takeFocus() allows, else posted. */
async function pressAnyKey() {
  const m = await bridge("/menu");
  if (m.needsRealInput && takeFocus()) await bridge("/menu/key?k=Space&real=1");
  else await bridge("/menu/key?k=Space");
}

function closeGameWindow() {
  kwinOnGameWindow("CloseStalker", "w.closeWindow();");
  trace("closed the game window through KWin");
}

/**
 * Why the game can't be driven, or "" when it can: not running, NodeBridge down, or the bridge asking for a game
 * restart (a faulted native call, the DLL never attached: "restartGame", "not ready", "build unknown").
 */
export async function brokenReason(): Promise<string> {
  if (!gameRunning()) return "game not running";
  // /pos answers even when the unit pool can't be read; /npcs fails then ("no unit-pool layout for game build
  // unknown", 2026-11-29), so probe both.
  let text = "";
  try {
    for (const probe of ["/pos", "/npcs?limit=1"]) {
      const res = await fetch(BRIDGE + probe, { signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
      text += (await res.text()) + "\n";
    }
  } catch (e) {
    return `NodeBridge unreachable (${(e as Error).message})`;
  }
  if (/restartGame|not ready|build unknown|AOB hit unreadable/.test(text)) return `NodeBridge needs a game restart: ${text.slice(0, 160)}`;
  return "";
}

const game = {
  cmd,
  running: gameRunning,
  async restart() {
    // Once per run: several specs in one run share the restarted game (the second spec restarted it again).
    if (restartDone) return;
    restartDone = true;
    if (gameRunning()) {
      try {
        await cmd("quit");
      } catch {
        /* the bridge dies with the game, or refuses (faulted): the KWin close below covers it */
      }
      try {
        await waitFor("game process to exit after quit", async () => !gameRunning(), 30_000, 1000);
      } catch {
        closeGameWindow();
        await waitFor("game process to exit after the window close", async () => !gameRunning(), 120_000, 1000);
      }
      // A relaunch 6 s after exit crashed at startup twice (DXGI_ERROR_DEVICE_REMOVED, 2026-11-29); give the GPU time.
      await sleep(20_000);
    }
    // Launch, and relaunch if the game dies during startup (the same GPU crash), up to 3 tries.
    for (let attempt = 1; attempt <= 3; attempt++) {
      // A crashed game's CrashReportClient keeps Steam's launch session alive, and Steam then ignores new launches
      // (2026-11-29). The game is already dead at this point; close its crash dialog.
      try {
        execSync("pkill -f CrashReportClient.exe", { stdio: "ignore" });
        trace("restart: closed a leftover CrashReportClient");
        await sleep(8_000);
      } catch {
        /* none running */
      }
      trace(`restart: launching the game (try ${attempt})`);
      launchedThisRun = true;
      spawn("steam", ["steam://rungameid/1643320"], { detached: true, stdio: "ignore" }).unref();
      await waitFor("game process to start", async () => gameRunning(), 120_000, 2000).catch((e) => {
        // Steam holds the launch behind a dialog ("Launching...", ShowInterstitials) that only a person can answer
        // (2026-11-29): say so; relaunching just queues more launches behind it.
        const log = path.join(os.homedir(), ".local/share/Steam/logs/console_log.txt");
        const tail = existsSync(log) ? readFileSync(log, "utf8").split("\n").slice(-40).join("\n") : "";
        const waiting = /LaunchApp waiting for user response to (\w+)/.exec(tail.slice(tail.lastIndexOf("1643320, ActionID")));
        if (waiting) throw new Error(`restart: Steam is waiting for a click on its launch dialog (${waiting[1]}); answer it, then rerun`);
        throw e;
      });
      const up = await waitFor("NodeBridge", async () => !!(await bridge("/menu").catch(() => null)) || !gameRunning(), 180_000, 2000);
      if (up && gameRunning()) return;
      trace("restart: the game exited during startup; relaunching");
      await sleep(20_000);
    }
    throw new Error("restart: the game exited during startup 3 times");
  },
  async loadLastSave(timeout = 10 * 60_000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      let m: any;
      try {
        m = await bridge("/menu");
      } catch {
        await sleep(2_000); // bridge not up yet
        continue;
      }
      try {
        const gameViews: string[] = m.gameViews ?? [];
        const menuViews: string[] = m.menuViews ?? [];
        if (gameViews.includes("W_GameHUD_C")) {
          await enterPlay();
          return;
        }
        if (m.popup) {
          await bridge("/menu/key?k=F");
        } else if (m.idle?.text === "Text_PressAnyKey") {
          await bridge("/menu/focus");
          await bridge("/menu/key?k=Space&real=1");
          await sleep(1_000);
          await bridge("/menu/key?k=F&real=1");
        } else if (menuViews.includes("W_StartMenuMainView_C")) {
          await getJson(BRIDGE, "/menu/select?action=LoadLastSaveAction&press=1", 30_000);
          await sleep(3_000);
        } else if (m.loading?.waitingForKey || (m.screen === "game" && gameViews.length === 0)) {
          await bridge("/menu/key?k=Space");
        }
      } catch {
        /* transient; retry */
      }
      await sleep(1_000);
    }
    throw new Error(`loadLastSave: W_GameHUD_C not shown within ${timeout} ms`);
  },
  /**
   * Quicksave, then quickload it: runs the mods' world-load nodes again without leaving the session. Waits for the
   * HUD, pressing Space through the loading screen's "press any key".
   */
  async quickReload(timeout = 3 * 60_000) {
    await cmd("XCallQuickSave");
    await sleep(3_000);
    await cmd("XCallQuickLoad");
    trace("quickReload: quickload sent");
    await sleep(5_000);
    await game.waitForHud("the HUD after quickload", timeout);
  },
  /**
   * Waits for the world's HUD with no loading screen, pressing Space through "press any key". A fast-travel trip
   * moves the player at once while its loading screen still shows (e2e 2026-12-03): wait here before looking.
   */
  async waitForHud(what = "the HUD", timeout = 3 * 60_000) {
    await waitFor(
      what,
      async () => {
        const m = await bridge("/menu");
        if ((m.gameViews ?? []).includes("W_GameHUD_C") && !m.loading) return true;
        if (m.loading?.waitingForKey || (m.screen === "game" && !(m.gameViews ?? []).length)) await pressAnyKey();
        return false;
      },
      timeout,
      1_500,
    );
    await enterPlay();
  },
  /** A fresh game again from the main menu, game kept running (the runner's retry after a test fails for good). */
  async freshStart(slot = 3) {
    trace("freshStart: a new game (newGame restarts the game first if a world is loaded)");
    newGameDone = false;
    await game.newGame(slot);
  },
  /** Restart the game and make a fresh game again (the runner's recovery when the game is stuck or dead). */
  async recover(slot = 3) {
    trace(`recover: ${(await brokenReason()) || "requested"}`);
    restartDone = false;
    newGameDone = false;
    await game.restart();
    await game.newGame(slot);
  },
  /**
   * A fresh prologue game in campaign slot `slot` (overwritten), so every run starts from the same state and nothing
   * needs cleaning up (user, 2026-11-29). Menu flow worked out by hand that day; `/menu` returns no widget text, so
   * each step checks view/widget names, never a guessed position:
   *  main menu (from play: Escape, QuitToMainMenuAction, F) > New Game (GotoViewAction_1) > click the slot-th
   *  W_CampaignSlotButton* > overwrite popup F > "play from the beginning" (left, highlighted) F > difficulty: the
   *  highlighted default, F > popups F (achievements disabled) > cutscene: hold Space 3 s > loading "press any
   *  key" (not flagged by /menu): Space > HUD > god mode. No save/load after (user: no reload on game start); if a
   *  mod's gameStartCommand doesn't run in a brand-new game, its specs fail and show it.
   */
  async newGame(slot = 3, timeout = 10 * 60_000) {
    // Once per run: several specs in one run share the fresh game.
    if (newGameDone) return enterPlay();
    // --reuse-game (E2E_REUSE_GAME=1): already in play, keep this world for a quick rerun (user, 2026-11-29). Skips the
    // restart below and the new game; the world has been played in, so it's less clean than a fresh run.
    // A world mid fast-travel or behind a dialog hides the HUD for a while: it never quits a game here, it waits for the
    // HUD (a run stopped mid-travel then rerun with --reuse-game quit the game, 2026-12-03), and fails if none comes.
    if (process.env.E2E_REUSE_GAME) {
      await closeDialog();
      await waitFor("the HUD of the loaded world (--reuse-game never quits the game)", async () => ((await bridge("/menu").catch(() => ({}))).gameViews ?? []).includes("W_GameHUD_C"), 90_000, 2_000);
      trace("newGame: --reuse-game, keeping the loaded world");
      await enterPlay();
      newGameDone = true;
      return;
    }
    // A new game started after quitting a loaded world hangs on its loading screen (3 of 3 tries, 2026-11-29; from a
    // freshly launched game it worked 2 of 2): with a world loaded, restart the game first.
    const first = await waitFor("NodeBridge", async () => await bridge("/menu").catch(() => null), 5 * 60_000, 2_000);
    // A game this run just launched shows "screen: game" with no views while it boots (e2e 2026-11-29): only a HUD or
    // pause menu proves a loaded world then.
    const views: string[] = first.gameViews ?? [];
    const worldShown = views.includes("W_GameHUD_C") || views.includes("W_PauseMenuMainView_C");
    if (launchedThisRun ? worldShown : first.screen === "game" || first.screen === "game-ui" || views.length) {
      trace(`newGame: a world is loaded (screen ${first.screen}); restarting the game first`);
      restartDone = false;
      await game.restart();
    }
    const end = Date.now() + timeout;
    const menu = () => bridge("/menu");
    const classes = async () => new Set<string>(((await bridge("/menu?debug=1")).items ?? []).map((i: any) => i.class));
    const until = async (what: string, ok: (m: any) => boolean | Promise<boolean>, ms = 60_000, poke?: () => Promise<unknown>) => {
      const stop = Date.now() + ms;
      while (Date.now() < stop) {
        try {
          if (await ok(await menu())) return;
        } catch {}
        if (poke) await poke().catch(() => {});
        await sleep(1_500);
      }
      throw new Error(`newGame: timed out waiting for ${what}`);
    };
    const popupF = async () => {
      for (let i = 0; i < 5 && (await menu()).popup; i++) {
        await bridge("/menu/key?k=F");
        await sleep(2_000);
      }
    };
    trace(`newGame: campaign slot ${slot}, prologue`);
    // After restart() the game and NodeBridge take a while to come up.
    await waitFor("NodeBridge after launch", async () => !!(await bridge("/menu").catch(() => null)), 5 * 60_000, 2_000);
    // 1. To the main menu, from whatever state a previous step left: HUD > Escape; pause menu > Quit to main menu;
    // its confirm popup > F (a timed-out select can leave the popup open, e2e 2026-11-29); start-up logos and the
    // shader-compilation screen > Space (user, 2026-11-29); "press any key" > Space.
    await until(
      "main menu",
      async (x) =>
        (x.menuViews ?? []).includes("W_StartMenuMainView_C") && !x.idle && !x.popup && (await bridge("/menu/options")).length > 0,
      180_000,
      async () => {
        const x = await menu();
        const views: string[] = x.gameViews ?? [];
        // A sub-screen (New Game start point, campaign slots) left open by a stopped run hides the main options:
        // back out with Escape. Only then: Escape on the bare main menu asks to quit the game.
        if ((x.menuViews ?? []).includes("W_StartMenuMainView_C") && !x.popup && !x.idle && !(await bridge("/menu/options")).length) {
          await bridge("/menu/key?k=Escape");
          return;
        }
        if (x.popup && views.includes("W_PauseMenuMainView_C")) await bridge("/menu/key?k=F");
        else if (views.includes("W_PauseMenuMainView_C")) await getJson(BRIDGE, "/menu/select?action=QuitToMainMenuAction&press=1", 30_000);
        else if (views.includes("W_GameHUD_C")) await bridge("/menu/key?k=Escape");
        else if (x.popup) await bridge("/menu/key?k=F"); // start-up notices (we never press Escape here, so not "quit game")
        else if (x.idle?.compiling) await bridge("/menu/key?k=Space&hold=1500");
        else if (x.idle?.text === "Text_PressAnyKey" || !(x.menuViews ?? []).length) await pressAnyKey();
      },
    );
    // 2. New Game > slot.
    // The main menu can show before its options are visible ("no visible menu option", 2026-11-29): retry.
    await retry(
      "New Game",
      async () => {
        await getJson(BRIDGE, "/menu/select?action=GotoViewAction_1&press=1", 30_000);
        await until("campaign slots", async () => (await classes()).has("W_CompaignSlotsSubView_C"), 15_000);
      },
      5,
      () => sleep(2_000),
    );
    const slots = ((await bridge("/menu?debug=1")).items ?? []).filter((i: any) => /^W_CampaignSlotButton(Empty)?_C$/.test(i.class));
    if (slots.length < slot) throw new Error(`newGame: only ${slots.length} campaign slots`);
    await bridge("/menu/focus");
    await bridge(`/menu/click?name=${enc(slots[slot - 1].name)}`);
    await sleep(2_000);
    await popupF(); // overwrite this slot?
    // 3. Play from the beginning (the left, highlighted choice; the right one is the "Cost of Hope" mid-game start).
    await until("start choice", async () => (await classes()).has("W_StartNewGameEntryPointButton_C"), 15_000);
    await bridge("/menu/key?k=F");
    // 4. Difficulty: keep the highlighted default (Master; the specs never save, so its save limit doesn't matter).
    await until("difficulty", async () => (await classes()).has("W_DifficultySubView_C"), 15_000);
    await bridge("/menu/key?k=F");
    await sleep(2_000);
    await popupF(); // Story mode, achievements disabled
    // 5. Cutscene, loading, "press any key".
    await sleep(5_000);
    await bridge("/menu/key?k=Space&hold=3000");
    await until(
      "HUD",
      (x) => (x.gameViews ?? []).includes("W_GameHUD_C"),
      // The cutscene skip and loading take ~1-2 min; longer means a stuck game (a white frame, 2026-11-29).
      Math.min(4 * 60_000, Math.max(30_000, end - Date.now())),
      // "Press any key" may ignore posted keys (needsRealInput; also set on plain loading screens): real Space when
      // takeFocus() allows, else a posted one. takeFocus backs off while the user works in another window.
      pressAnyKey,
    );
    await enterPlay();
    // The bridge sometimes misses the game build on a launch ("no unit-pool layout for game build unknown",
    // 2026-11-29): no NPC queries work then. Restart and make the game again, before any test spends its retries.
    const why = await brokenReason();
    if (why) {
      if (bridgeRelaunches >= 2) throw new Error(`newGame: NodeBridge broken after ${bridgeRelaunches} relaunches: ${why}`);
      bridgeRelaunches++;
      trace(`newGame: in play but ${why}; restarting the game (${bridgeRelaunches}/2)`);
      restartDone = false;
      await game.restart();
      return game.newGame(slot, timeout);
    }
    bridgeRelaunches = 0;
    newGameDone = true;
    trace("newGame: in play");
  },
};

const quest = {
  async activeNodes(qsid: string): Promise<string[]> {
    const q = await bridge(`/quest?sid=${enc(qsid)}`);
    return (q.active ?? []).map((a: any) => a.sid);
  },
  async isRunning(qsid: string): Promise<boolean> {
    const q = await bridge(`/quest?sid=${enc(qsid)}`);
    return !!q.running;
  },
};

/** allBySid's endpoint choice: undefined until /npcs is tried, then whether it answered fast. */
let npcsFast: boolean | undefined;
const npc = {
  async bySidOrNull(sid: string): Promise<Npc | null> {
    // NodeBridge reads the live unit pool; the tracker lags behind a fresh load (it held no units for a
    // while after a restart on 2026-11-19), so it's only the fallback.
    try {
      const r = await bridge(`/npcs?sid=${enc(sid)}&limit=5`);
      const e = (r.items ?? []).find((x: any) => x.sid === sid && x.alive !== false);
      if (e) return { uid: e.uid, sid: e.sid };
    } catch {}
    try {
      const s = await tracker("/api/state");
      const e = (s.entities ?? []).find((x: any) => x.sid === sid);
      if (e) return { uid: e.uid, sid: e.sid };
    } catch {}
    return null;
  },
  async bySid(sid: string): Promise<Npc> {
    return waitFor(`npc ${sid} (NodeBridge /npcs, tracker /api/state)`, () => npc.bySidOrNull(sid), 60_000, 2000);
  },
  /**
   * Every live unit whose ObjPrototype SID is exactly `sid`, with its position. Tries NodeBridge /npcs first
   * (pipelined pool scan, ~0.3 s once 1fa82a3e is deployed; /npcs?sid= matches a substring, so the exact filter
   * below matters). If /npcs has never answered within 3 s, it stays on /npc?sid= (SID index, record re-read: ~10 s).
   */
  async allBySid(sid: string): Promise<(Npc & { pos: Pos })[]> {
    const pick = (r: any) => {
      const units = ((Array.isArray(r) ? r : (r.items ?? [])) as any[])
        .filter((x) => x.sid === sid && x.alive !== false)
        .map((x) => ({ uid: x.uid, sid: x.sid, pos: x.pos }));
      const at = units.map((u) => `uid ${u.uid} @ ${Math.round(u.pos?.x)},${Math.round(u.pos?.y)},${Math.round(u.pos?.z)}`);
      trace(`${sid}: ${units.length} unit(s)${at.length ? ` [${at.join("; ")}]` : ""} via ${npcsFast ? "/npcs" : "/npc"}`);
      return units;
    };
    if (npcsFast !== false) {
      try {
        const r = await getJson(BRIDGE, `/npcs?sid=${enc(sid)}&alive=1&limit=50`, 3_000);
        npcsFast = true;
        return pick(r);
      } catch {
        if (npcsFast === undefined) npcsFast = false; // a fast endpoint that answered once keeps being tried
      }
    }
    return pick(await getJson(BRIDGE, `/npc?sid=${enc(sid)}&fresh=1`, 30_000));
  },
  /** Units with exactly this SID, dead ones included, with an `alive` flag (NodeBridge /npcs). */
  async allBySidWithDead(sid: string): Promise<(Npc & { pos: Pos; alive: boolean })[]> {
    const r = await getJson(BRIDGE, `/npcs?sid=${enc(sid)}&limit=50`, 10_000);
    const units = ((r.items ?? []) as any[]).filter((x) => x.sid === sid).map((x) => ({ uid: x.uid, sid: x.sid, pos: x.pos, alive: x.alive !== false }));
    trace(`${sid}: ${units.map((u) => `uid ${u.uid} ${u.alive ? "alive" : "dead"}`).join("; ") || "none"} (dead included)`);
    return units;
  },
  /** Whether allBySid is on the fast /npcs endpoint (known after its first call); specs poll faster then. */
  fast: () => npcsFast === true,
};

const relation = {
  async toPlayer(n: Npc): Promise<number> {
    const u = await tracker(`/api/unit/${n.uid}`);
    const v = u.player_relation ?? u.unit?.player_relation;
    if (typeof v !== "number") throw new Error(`no player_relation for uid ${n.uid}`);
    return v;
  },
  /** Player's relation to the NPC's whole faction (tracker player_relation_faction; ChangeRelationships on a faction moves this). */
  async factionToPlayer(n: Npc): Promise<number> {
    const u = await tracker(`/api/unit/${n.uid}`);
    const v = u.player_relation_faction ?? u.unit?.player_relation_faction;
    if (typeof v !== "number") throw new Error(`no player_relation_faction for uid ${n.uid}`);
    return v;
  },
};

const toNum = (v: unknown) => (typeof v === "boolean" ? Number(v) : Number(v));

const globals = {
  async get(sid: string): Promise<number> {
    const r = await bridge(`/gv?sid=${enc(sid)}`);
    const item = r.items ? r.items.find((i: any) => i.sid === sid) : r;
    if (!item || item.value === undefined) throw new Error(`global var ${sid} not found`);
    return toNum(item.value);
  },
  async trueSids(re: RegExp): Promise<string[]> {
    // literal prefix after ^ for /gv?q=
    const prefix = /^\^?([A-Za-z0-9_]*)/.exec(re.source)?.[1] ?? "";
    const r = await bridge(`/gv?q=${enc(prefix)}`);
    return (r.items ?? []).filter((i: any) => re.test(i.sid) && toNum(i.value)).map((i: any) => i.sid);
  },
};

const player = {
  async pos(): Promise<Pos> {
    const p = await bridge("/pos");
    return { x: Number(p.x ?? p.X), y: Number(p.y ?? p.Y), z: Number(p.z ?? p.Z) };
  },
  async giveItem(itemSid: string, n: number) {
    await cmd(`XCreateItemInInventoryByID ${itemSid} 0 ${n} 1`);
  },
  async itemCount(_sid: string): Promise<number> {
    throw new Error("player.itemCount not supported yet: NodeBridge has no inventory endpoint");
  },
};

async function replies(): Promise<{ sid: string; index: number }[]> {
  const m = await bridge("/menu");
  return m.dialogReplies ?? [];
}

async function chooseBy(pred: (sid: string) => boolean, label: string) {
  await retry(`dialog reply ${label}`, () => chooseOnce(pred, label), 3);
}

async function chooseOnce(pred: (sid: string) => boolean, label: string) {
  const r = await waitFor(`dialog reply ${label}`, async () => (await replies()).find((x) => pred(x.sid)), 20_000);
  const res = await getJson(BRIDGE, `/dialog/select?reply=${enc(r.sid)}&press=1`, 30_000); // walks the highlight key by key
  if (res && typeof res === "object" && (res.ok === false || res.error)) throw new Error(`dialog/select ${r.sid}: ${JSON.stringify(res).slice(0, 300)}`);
  await waitFor(`reply ${r.sid} to go away`, async () => !(await replies()).some((x) => x.sid === r.sid), 10_000);
}

const dialog = {
  /**
   * A talk queued behind another dialog hangs on the NPC's hello line with no replies, and keys can't skip it
   * (2026-11-29): clear the dialog queue first, and again before each retry.
   */
  async talkTo(n: Npc) {
    await retry(
      `talk to ${n.sid}`,
      async () => {
        await clearDialogs();
        await bridge(`/npc/talk?uid=${n.uid}`);
        await waitFor("dialog replies", async () => (await replies()).length > 0, 15_000);
      },
      3,
    );
  },
  choose: (sid: string) => chooseBy((s) => s === sid, sid),
  chooseMatching: (re: RegExp) => chooseBy((s) => re.test(s), String(re)),
  async currentNode(): Promise<string | undefined> {
    const d = await bridge("/dialog");
    const list: any[] = d.dialogs ?? [];
    return (list.find((x) => x.current) ?? list[0])?.node;
  },
};

export interface MainHandWeapon {
  sid: string;
  /** Attached magazine's AttachPrototype SID, or null. */
  magazine: string | null;
  /** Rounds in the magazine now. */
  ammo: number;
  /** Magazine capacity after upgrades, as the game uses it on reload. */
  maxAmmo: number;
  /** Installed upgrade SIDs, preinstalled ones included. */
  upgrades: string[];
}

const NO_WEAPON_ENDPOINT = "NodeBridge has no /weapon endpoints yet (equip, attach, reload, read the main-hand weapon)";

const weapon = {
  /** Puts the weapon in the inventory and in the player's hands. */
  async equip(_sid: string): Promise<void> {
    throw new Error(`weapon.equip not supported yet: ${NO_WEAPON_ENDPOINT}`);
  },
  /** Attaches a magazine from the inventory to the main-hand weapon. */
  async attach(_attachSid: string): Promise<void> {
    throw new Error(`weapon.attach not supported yet: ${NO_WEAPON_ENDPOINT}`);
  },
  /** Reloads the main-hand weapon from inventory ammo. */
  async reload(): Promise<void> {
    throw new Error(`weapon.reload not supported yet: ${NO_WEAPON_ENDPOINT}`);
  },
  async mainHand(): Promise<MainHandWeapon> {
    throw new Error(`weapon.mainHand not supported yet: ${NO_WEAPON_ENDPOINT}`);
  },
};

export const fixtures = { game, quest, npc, dialog, player, globals, relation, weapon };
export type Fixtures = typeof fixtures;

// ---------- registry ----------

type Fn = (f: Fixtures) => Promise<void> | void;
export interface TestCase { name: string; fn: Fn; only: boolean }
export interface Suite {
  name: string;
  file: string;
  beforeAll: Fn[];
  beforeEach: Fn[];
  afterEach: Fn[];
  afterAll: Fn[];
  tests: TestCase[];
}

export const suites: Suite[] = [];
let current: Suite | null = null;
/** Set by run.mts before each spec import, so suites know their file. */
export let loadingFile = "";
export const setLoadingFile = (f: string) => (loadingFile = f);
const newSuite = (name: string): Suite => ({ name, file: loadingFile, beforeAll: [], beforeEach: [], afterEach: [], afterAll: [], tests: [] });
const rootSuite = (): Suite => {
  let s = suites.find((x) => x.name === "" && x.file === loadingFile);
  if (!s) suites.push((s = newSuite("")));
  return s;
};
const here = () => current ?? rootSuite();

export class SkipError extends Error {}

function testFn(name: string, fn: Fn) {
  here().tests.push({ name, fn, only: false });
}
/** Runs only the .only tests (across all loaded specs); hooks still run. */
testFn.only = (name: string, fn: Fn) => here().tests.push({ name, fn, only: true });
testFn.describe = (name: string, body: () => void) => {
  const prev = current;
  current = newSuite(prev?.name ? `${prev.name} > ${name}` : name);
  if (prev) {
    // nested suites inherit the parent's per-test hooks
    current.beforeEach.push(...prev.beforeEach);
    current.afterEach.push(...prev.afterEach);
  }
  suites.push(current);
  try {
    body();
  } finally {
    current = prev;
  }
};
testFn.beforeAll = (fn: Fn) => here().beforeAll.push(fn);
testFn.beforeEach = (fn: Fn) => here().beforeEach.push(fn);
testFn.afterEach = (fn: Fn) => here().afterEach.push(fn);
testFn.afterAll = (fn: Fn) => here().afterAll.push(fn);
testFn.skip = (cond: unknown, reason = "") => {
  if (cond) throw new SkipError(reason);
};
export const test = testFn;

// ---------- diagnostics ----------

/** Game state at a failure: screen, popup, open dialog and its replies, player position. Never throws. */
export async function snapshot(): Promise<string> {
  if (!gameRunning()) return "game not running";
  const parts: string[] = [];
  try {
    const m = await bridge("/menu");
    parts.push(`screen=${m.screen}`);
    if (m.popup) parts.push(`popup=${typeof m.popup === "string" ? m.popup : JSON.stringify(m.popup).slice(0, 120)}`);
    if (m.gameViews?.length) parts.push(`gameViews=${m.gameViews.join(",")}`);
    if (m.menuViews?.length) parts.push(`menuViews=${m.menuViews.join(",")}`);
    if (m.dialogReplies?.length) parts.push(`replies=${m.dialogReplies.map((r: any) => r.sid).join(",")}`);
  } catch (e) {
    return `NodeBridge unreachable (${(e as Error).message})`;
  }
  try {
    const node = await dialog.currentNode();
    if (node) parts.push(`dialogNode=${node}`);
  } catch {}
  try {
    const p = await bridge("/pos");
    const xyz = [p.x, p.y, p.z].map((v: any) => Math.round(Number(v)));
    if (xyz.every(Number.isFinite)) parts.push(`pos=${xyz.join(" ")}`);
  } catch {}
  return parts.join(" | ");
}

/** After a failed test: leave an open dialog so the next test starts in play. Returns what it did, or "". */
export async function closeDialog(): Promise<string> {
  if (!gameRunning()) return "";
  try {
    if (!(await bridge("/dialog")).active && !(await replies()).length) return "";
    await clearDialogs();
    return (await bridge("/dialog")).active ? "dialog still active after XClearDialogQueue" : "cleared the dialog queue";
  } catch (e) {
    return `could not close the dialog: ${(e as Error).message}`;
  }
}

export async function probe(base: "bridge" | "tracker"): Promise<boolean> {
  try {
    await getJson(base === "bridge" ? BRIDGE : TRACKER, base === "bridge" ? "/" : "/api/state");
    return true;
  } catch {
    return false;
  }
}
export { gameRunning, BRIDGE, TRACKER };

// ---------- expect ----------

const fmt = (v: unknown) => {
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
};

const MATCHERS = {
  toBe: (a: any, exp: unknown) => [Object.is(a, exp), `${fmt(a)} to be ${fmt(exp)}`] as const,
  toEqual: (a: any, exp: unknown) => [fmt(a) === fmt(exp), `${fmt(a)} to equal ${fmt(exp)}`] as const,
  toBeTruthy: (a: any) => [!!a, `${fmt(a)} to be truthy`] as const,
  toBeLessThan: (a: any, n: number) => [a < n, `${fmt(a)} to be < ${n}`] as const,
  toBeGreaterThan: (a: any, n: number) => [a > n, `${fmt(a)} to be > ${n}`] as const,
  toBeGreaterThanOrEqual: (a: any, n: number) => [a >= n, `${fmt(a)} to be >= ${n}`] as const,
  toHaveLength: (a: any, n: number) => [a?.length === n, `length ${a?.length} (${fmt(a)}) to be ${n}`] as const,
  toContain: (a: any, x: unknown) => [Array.isArray(a) || typeof a === "string" ? a.includes(x as any) : false, `${fmt(a)} to contain ${fmt(x)}`] as const,
  toContainMatch: (a: any, re: RegExp) => [Array.isArray(a) && a.some((x) => re.test(String(x))), `some element of ${fmt(a)} to match ${re}`] as const,
};
type M = typeof MATCHERS;
type Matchers = { [K in keyof M]: M[K] extends (a: any, ...rest: infer P) => any ? (...a: P) => void : never };
type AsyncMatchers = { [K in keyof Matchers]: (...a: Parameters<Matchers[K]>) => Promise<void> };

function check(actual: unknown, negate = false): Matchers {
  const out = {} as any;
  for (const [name, m] of Object.entries(MATCHERS)) {
    out[name] = (...args: any[]) => {
      const [ok, msg] = (m as any)(actual, ...args);
      if (ok === negate) throw new Error(`expected ${negate ? "not " : ""}${msg}`);
    };
  }
  return out;
}

function expectFn(actual: unknown): Matchers & { not: Matchers } {
  return Object.assign(check(actual), { not: check(actual, true) });
}
function pollMatchers(fn: () => unknown, timeout: number, interval: number, negate: boolean): AsyncMatchers {
  const out = {} as any;
  for (const name of Object.keys(MATCHERS)) {
    out[name] = async (...args: any[]) => {
      const t0 = Date.now();
      const end = t0 + timeout;
      for (let attempt = 1; ; attempt++) {
        try {
          (check(await fn(), negate) as any)[name](...args);
          if (attempt > 1) trace(`poll ${name}: passed on attempt ${attempt} after ${Date.now() - t0} ms`);
          return;
        } catch (e) {
          trace(`poll ${name} attempt ${attempt} (${Date.now() - t0}/${timeout} ms): ${(e as Error).message}`);
          if (Date.now() >= end) throw new Error(`expect.poll timed out after ${timeout} ms: ${(e as Error).message}`);
        }
        await sleep(interval);
      }
    };
  }
  return out;
}
expectFn.poll = (fn: () => unknown, opts: { timeout?: number; interval?: number } = {}): AsyncMatchers & { not: AsyncMatchers } => {
  const t = opts.timeout ?? 10_000,
    i = opts.interval ?? 500;
  return Object.assign(pollMatchers(fn, t, i, false), { not: pollMatchers(fn, t, i, true) });
};
export const expect = expectFn;
