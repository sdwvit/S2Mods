---
name: eng-runtime-integration
description: Work on this repository's JavaScript and C++ runtime integration, memory primitives, reflection layouts, and edit/deploy/log iteration loop. Use for NodeBridge, bindings.cpp, or runtime memory-layout work in this repository.
---

# Runtime integration

## Primitives in C++, logic in JS
When debugging engine internals (UStruct layout, property offsets, vtable hunts), iterate in
**JS** over the existing memory primitives — `dumpObjectMemory`, `dumpClassMemory`,
`readMemory`, `scanAOB`, `mainExeBase`, `fnameToString` — instead of adding high-level
handlers to `bindings.cpp`.

Every new C++ binding forces a Windows-only rebuild cycle (tag → workflow →
pull-nodebridge → inject → restart game) for what could be a one-line JS change.
Before proposing a new `game.X` handler, ask: can this be done with `readMemory` + JS
parsing? The only legitimate new bindings are *primitives* — one engine call wrapped, no
business logic (e.g. `fnameToString`, `writeMemory`). Walker, list and `find_*` operations
belong in `Mods/NodeBridge/nodebridge/main.mts`.

The fallback C++ walker in `src/nodebridge/src/uproperty.{h,cpp}` is deprecated — fix the JS
constants instead, never patch those offsets.

## Iteration loop — skip typecheck
1. Edit `Mods/NodeBridge/nodebridge/main.mts`
2. `npm run inject-nodebridge` (hot-reload is wired; it rebuilds `runtime/dist/`, which mods
   import in place of `s2lib.mts`)
3. Read the last ~50–100 lines of
   `$STALKER2_FOLDER/Stalker2/Binaries/Win64/NodeBridge/logs/bridge.log`

Skip `tsc --noEmit`, `node --check`, manual syntax verification — errors surface in the
bridge log and cost one extra iteration; pre-checking just slows the loop.

## Verified GSC UE 5.1 offsets (2026-09-29 game build)
Live in `GSC` and `BUILD_RVA` at the top of `src/nodebridge/runtime/s2lib.mts`, confirmed by
in-game JS probes 2026-10-19/20. A game update can move any of them; re-probe before trusting.

- `UStruct.PropertyLink` @ +0x70, `PropertiesSize` @ +0x58, `SuperStruct` @ +0x40, `Children` @ +0x48
- `FField.NamePrivate` @ +0x20 (stock +0x28: FFieldVariant Owner is 8 bytes in this build)
- `FProperty.offset_internal` @ +0x44, `PropertyLinkNext` @ +0x48 (+0x50 is the RefLink chain)
- `UObjectBase.class_ptr` @ +0x10, `NamePrivate` @ +0x18
- GUObjectArray, FNamePool and UObject::ProcessEvent are resolved at runtime (`getBuildAddrs`):
  AllocateObjectPool AOB, GUObjectArray-0xf5c40 (checked by decoding "None"), UObject vtable slot 79
  (checked for the FUNC_Native `+0xB1` test). The 2026-10-29 update moved all three; a hardcoded
  ProcessEvent RVA then hooked an unrelated function. The DLL keeps the first ProcessEvent hook of a
  game run, so a wrong hook needs a game restart.
- C++ FName::ToString has no trusted candidate in this build; `decodeFName` falls back to
  reading FNamePool in JS.

Look properties up by name (`findPropertyOffset` up the SuperStruct chain), not by fixed
offsets: `RootComponent` moved 0x1A0 → 0x1C0 with the update.

Console commands: `runConsoleCommand` calls `KismetSystemLibrary.ExecuteConsoleCommand`
(params: WorldContextObject @0, FString Command @8, SpecificPlayer @0x18) through ProcessEvent,
which the DLL runs on the game thread via its ProcessEvent detour. `APlayerController::ConsoleCommand`
is not a UFunction. The player controller class is `BP_Stalker2PlayerContoller_C` (GSC spelling).

During play, use the HTTP API in `Mods/NodeBridge/nodebridge/main.mts` (127.0.0.1:47811:
`/cmd?c=`, `/pos`, `/squad?faction=&size=`). The console session finds the PlayerController
through GameEngine.GameInstance → LocalPlayers[0] → PlayerController on every command (level
loads recreate it). The GameEngine and `Default__KismetSystemLibrary` object indices are cached
per game build in `<Win64>/NodeBridge/cache/<PE timestamp>-<SizeOfImage>.json` and checked by name.
Only a new build (or a mismatch) rescans GUObjectArray (~30 s). Every inject restarts node.exe,
so don't edit bridge files mid-session.
URL-encode the command (`curl "http://127.0.0.1:47811/cmd?c=$(python3 -c 'import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))' 'XSetFactionGodMode Player true')"`).
The reply `{"ok":true,"ran":...}` only means the command was sent; check the effect in game.

Player god mode for test sessions (either one; user-provided 2026-10-23):
- `XSetFactionGodMode Player true` (`false` to turn it off)
- `XApplyEffectOnPlayer GodMode` (`XRemoveEffectFromPlayer GodMode` to remove)

Teleport the player to world coordinates: `XTeleportTo X Y Z` (UE units, cm; not in
stalker_commands.txt; user-provided 2026-10-23). Read the current position with `/pos`. Region
centres are in `MarkerPrototypes.cfg` (`WorldPosition` of the region markers, e.g. `sircaa`
659997 473997); their Z is about 0, so add height and let god mode absorb the drop.
Other test-session helpers: `XCreateItemInInventoryByID <ItemSID> 0 <count> 1` puts items straight
into the inventory; `XSpawnObjBySID <ObjPrototypeSID> <rank> 0 X Y Z 0 0 0` spawns an NPC.

`USceneComponent`: `RelativeLocation` +0x130 (FVector3d, 24B). `ComponentToWorld` is **not**
a UProperty in the GSC fork — the cached FTransform's Translation slot is at
SceneComponent+0x260. Locate it by reading 0x400 bytes after RelativeLocation and finding
the second 24-byte run matching the live RelativeLocation.

Visual teleport needs both writes (RelativeLocation **and** +0x260); zero
`CharacterMovement.Velocity` each tick or the movement component re-integrates and snaps the
pawn back.

If a game patch drifts these, re-run `probeUStructLayout` (also in `main.mts`) — it sweeps
candidate offsets and scores against expected pawn class names.

## Inspecting live objects (HTTP)
The C++ `listObjects({filter})` matches nothing in this build (it relies on the broken FName
path). Use the JS endpoints instead: `/find?q=` (GUObjectArray scan decoding names via
FNamePool, ~50 s), `/obj?addr=`, `/props?struct=` (property chain with field types),
`/mem?addr=&n=`. Wwise example: `AkAudioEvent.EventCookedData` (+0x60) is
`WwiseLocalizedEventCookedData`; its `EventLanguageMap` elements hold `WwiseEventCookedData`
at +0x10, whose `Media` TArray (+0x18 inside it) lists `WwiseMediaCookedData` with `MediaId`
at +0. Compare that id with the mod's `GeneratedSoundBanks/.../Event/<Event>.json` to tell
whether the mod's override or the vanilla event is loaded.

## Global variables (`/gv`)
`XPrintGlobalVariable` is a no-op: its native thunk is code-folded with an unrelated NPC function. Values live in
`UGlobalVariableManager`; the exe holds its pointer at RVA 0xa2c85f0 (2026-09-29/10-29 build, 101 code refs;
`globalVariableManager` in zone.mts `BUILD_LAYOUTS`). Manager +0x80 is a TSet: TSparseArray data ptr/num/max, allocation
bits inline at +0x90 (heap ptr +0xa0 once large). Elements are 0x1c bytes: FName SID (8), int32 value @+8, int32 type
@+0xc (0 Int, 1 String, 2 Bool), hash next/index. String values are an index that is neither an FName nor a SID-table
index; not decoded yet. Found via the RTTI-less route: live UObject scan for class `GlobalVariableManager`, then the
static pointer by scanning exe .data for the instance address.

## Game menus

### Startup to in-game, step by step (verified 2026-11-19)
1. Mod-download popup `W_StalkerDownloadModsPopup_C` over the idle screen: `/menu/key?k=Enter` (its `ConfirmHint`).
   A mod-conflict screen can follow it (same popup class): it needs `/menu/key?k=F` (user, 2026-11-19).
   Verified recipe (2026-11-19): mod popup -> posted F; idle screen -> wait for `/menu` idle.text ==
   "Text_PressAnyKey" (idle.compiling false), then `/menu/focus`, real=1 Space, real=1 F -> main menu;
   `/menu/select?action=LoadLastSaveAction&press=1`; loading.waitingForKey true -> posted Space -> HUD.
   Shader-cooking screen: Space, then F to confirm (user, 2026-11-19). The skip is Enhanced Input (IA_Jump):
   posted keys never reach it, only `real=1` SendInput with the game window focused (the bridge can't take
   focus under Wayland). A SendInput left click on the window (`/menu/click?x=1920&y=1080&b=left`) gives it
   focus; then `real=1` Space and F pass it (verified 2026-11-19). Otherwise wait (cooking took ~30 min once). After a save loads there is a "press any button" prompt; `/menu` can report
   `screen: "game"`, `loading: null`, no gameViews while it waits. Posted Space/F do not pass it; a left click
   does (`/menu/click?x=1920&y=1080&b=left`, sent via SendInput) - verified 2026-11-19.
   `/menu/key?k=Enter` can arrive as Alt+Enter and toggle the window; prefer Space/F or clicks. `/menu` can keep reporting
   `screen: "popup"` (W_StalkerDownloadModsPopup_C) after the main menu is up.
2. Idle / shader-cooking screen (`W_IdleScreenView_C`, `SkipShadersHint` = `IA_Jump`): wait. Tapping or holding F
   did nothing; it finishes on its own and opens the main menu (`W_StartMenuMainView_C`).
3. Main menu: `/menu/select?action=LoadLastSaveAction&press=1` (Continue / Продовжити). Nothing is focused until the
   player moves the highlight; Down+Enter from that state did nothing.
4. Loading screen `W_LoadingScreen_C`: when loading finishes, `LoadingProgressBar` collapses and `PressAnyButtonText`
   shows; `/menu` reports `screen: "loading", loading.waitingForKey: true`. `/menu/key?k=Enter` continues. It then fades
   out over `W_GameHUD_C`, and `/menu` reports `game-ui`.

### How the menu code finds things (no scans)
- Rule: avoid full GUObjectArray scans; cache object indices in the build cache, check them by name/class, and treat
  a stale entry as "not on screen". `/find` and Python scans over all objects take 1-2 min.
- Robust addressing (same idea as the Living Zone Tracker's native_layout.json): exe globals are at a fixed RVA per
  exe build, so exe base + RVA survives restarts; only heap addresses and GUObjectArray slots change. Key such RVAs
  by `getBuildId` and verify the object's name on read.
- Game singleton table in exe .data, 2b1aeebf-b954000 build: exe+0xa2c8598..0xa2c8780, one pointer per manager in
  creation order (SoundManager, MusicManager, TimeManager +0xa2c85a8, ..., GlobalVariableManager +0xa2c85f0,
  UIMainMenuManager +0xa2c8618, UIManagerEx +0xa2c8640, SaveLoadManager +0xa2c8698, ALifeDirector +0xa2c86d0,
  PopupManager +0xa2c8718, ...). `SINGLETON_RVAS` in menu.mts. After a game update, re-find it by searching exe
  .data for qwords equal to a live manager's address.
- `PopupManager.PopupView.ActivePopupWidget` = active popup; `UIMainMenuManager.OpenViews` = menu view stack;
  `UIManagerEx.OpenViews` = in-game views; `WC_InitScreensViewController_C.InitScreensView.PresenterSizeBox` content =
  current init screen. The init controller is not in the singleton table and is destroyed after startup; it comes
  from build cache `menuIndices` (stale = not on screen).
- Loading screen: `LoadingScreenManager` is not in the singleton table, has no reflected fields and no native pointer
  to the widget, and nothing in the exe points at it. `W_LoadingScreen_C` (outer `BP_SML_C`) is found by build cache
  `loadingScreenIndex`; each level load makes a new widget, so the index goes stale. Open item: find a stable route
  (e.g. through BP_SML_C/GameInstance native fields, or the game viewport's widgets).
- Widget tree walk: UserWidget `WidgetTree` → `RootWidget`; panels `Slots[]` → slot `Content`. `UWidget.Visibility`
  is a byte at +0xdc (0 Visible, 1 Collapsed, 2 Hidden, 3 HitTestInvisible, 4 SelfHitTestInvisible); `RenderOpacity`
  float at +0xe0.
- Key hints (`W_HintInputController_C`): input action FName at `ControllerSettings` +0 (e.g. `IA_UI_PopupConfirm`).
- Menu buttons (`W_PushOptionButton_C`): `ButtonAction` object's class name says what it does; the highlighted one has
  `HoverBackground.RenderOpacity` 1.0 (others 0). Slot order = on-screen order, top to bottom.
- Text: UMG `Text` properties are empty; the shown strings live in Slate. Not decoded; go by widget/action names.

### Input
- `game.windowMessage` (DLL v0.2.30+) posts WM_KEYDOWN/WM_CHAR/WM_KEYUP to the `UnrealWindow`; the game takes these
  even when the window is not focused. Enter, Up/Down and Escape work.
- Posted mouse clicks do nothing: Slate hit-tests at the real cursor. `game.setCursor` (DLL v0.2.31, built, not yet
  installed) moves the real cursor first. Click coordinates come from `UWidget::GetCachedGeometry` (Size, Scale,
  AbsolutePosition as floats at +0/+8/+12); the window is 3840x2160 at 0,0.
- Never call UI handlers or console commands to drive menus; the user wants real input only. `/cmd` may not work at
  the menu.
- DLL changes go through CI (tag `nodebridge-v*`): push or tag only when the user says so.
