"""
ScopedDrahunka editor setup: attach animations for the SVDM silencer (RU_Silen_3) and the PU scope
(GunThreeLine_Scope) on the Three-Line and Drahunka, which share AnimCollection_fp_threeline. Run in the Mod Editor's Cmd box (Python):

    py "S:/STALKER2ZoneKit/Stalker2/Saved/silencer_setup.py"

Before running: check out AnimCollection_fp_threeline into ScopedDrahunka (Mod Editor checkout).
Safe to re-run: an existing montage or map entry is skipped.

Vanilla maps only EN_ColimScope_1, so both attaches reuse the equip ("take from inventory") montage,
as X16Scopes does for M701. The silencer montage got its attach notifies copied in by hand; the scope
montage is cloned from it, so it inherits them and only needs its SID rebound.
"""
import os
import unreal

MOD = "/ScopedDrahunka"
P = "/Game/_STALKER2/Animations/Player/AnimSequences/sr/ThreeLine"
W = "/Game/_STALKER2/Animations/Weapons/sr/ThreeLine"
HANDS_EQUIP = f"{P}/equip/MG_fp_threeline_equip"
WEAPON_EQUIP = f"{W}/AnimSequences/fp/equip/MG_threeline_fp_equip"
MOD_EQUIP_DIR = f"{MOD}/_STALKER2/Animations/Player/AnimSequences/sr/ThreeLine/equip"
SILENCER_MONTAGE = f"{MOD_EQUIP_DIR}/MG_fp_threeline_silencer_attach"
# (attach SID, new hands montage name, montage to clone)
ENTRIES = [
    ("RU_Silen_3", "MG_fp_threeline_silencer_attach", HANDS_EQUIP),
    ("GunThreeLine_Scope", "MG_fp_threeline_pu_scope_attach", SILENCER_MONTAGE),
]
NOTIFY_SOURCE = f"{P}/Attaches/MG_fp_threeline_sight_colim_attach"
COLLECTION = f"{MOD}/_STALKER2/Animations/Weapons/sr/ThreeLine/AnimCollections/AnimCollection_fp_threeline"

assets = unreal.EditorAssetLibrary
report = []


def log(msg):
    report.append(msg)
    unreal.log(f"[silencer] {msg}")


def rebind_attach_notifies(montage, sid):
    """Points every AnimNotify_AttachItem at sid. Returns (attach notifies found, changed)."""
    found = changed = 0
    for event in unreal.AnimationLibrary.get_animation_notify_events(montage):
        notify = event.get_editor_property("notify")
        if not notify or "AttachItem" not in notify.get_class().get_name():
            continue
        found += 1
        if str(notify.get_editor_property("binded_attach_sid")) != sid:
            notify.set_editor_property("binded_attach_sid", sid)
            changed += 1
    return found, changed


def do_montage(sid, name, src):
    dst = f"{MOD_EQUIP_DIR}/{name}"
    created = not assets.does_asset_exist(dst)
    if created and not assets.duplicate_asset(src, dst):
        log(f"FAILED duplicate {src} -> {dst}")
        return None, 0
    montage = unreal.load_asset(dst)
    found, changed = rebind_attach_notifies(montage, sid)
    if created or changed:
        assets.save_loaded_asset(montage)
    log(f"montage {name}: {found} attach notifies, {changed} rebound -> {sid}")
    return dst, found


def anims(character, weapon):
    a = unreal.CharacterWeaponAnimations()
    a.set_editor_property("character", unreal.load_asset(character))
    a.set_editor_property("weapon", unreal.load_asset(weapon))
    a.set_editor_property("play_rate", 1.0)
    return a


def do_collection(sid, hands):
    coll = unreal.load_asset(COLLECTION)
    if not coll:
        log(f"NOT CHECKED OUT {COLLECTION}")
        return
    try:
        internal = coll.get_editor_property("internal_animations")
        attaching = internal.get_editor_property("attaching_by_sid")
        if sid in attaching:
            log(f"collection already has {sid}")
            return
        entry = unreal.AttachDetachAnimations()
        entry.set_editor_property("attach_animation", anims(hands, WEAPON_EQUIP))
        attaching[sid] = entry
        internal.set_editor_property("attaching_by_sid", attaching)
        coll.set_editor_property("internal_animations", internal)
        ok = sid in coll.get_editor_property("internal_animations").get_editor_property("attaching_by_sid")
        assets.save_loaded_asset(coll, only_if_is_dirty=False)
        log(f"collection: added attach {sid}" + ("" if ok else " - MISSING after write"))
    except Exception as ex:
        assets.save_asset(COLLECTION, only_if_is_dirty=False)
        log(f"PASTE NEEDED AnimCollection_fp_threeline ({ex})")


for sid, name, src in ENTRIES:
    hands, found = do_montage(sid, name, src)
    if not hands:
        continue
    do_collection(sid, hands)
    if not found:
        log(f"By hand: in {name} copy the three notifies from {os.path.basename(NOTIFY_SOURCE)} "
            "(AttachItem JoinAttachToHand, RemoveAttachFromHandAndAttachToWeapon, WeaponAction UnlockLeftHandIdle), "
            f"set each AttachItem's BindedAttachSid to {sid}, save, then re-run this script.")
unreal.log("[silencer] ---- report ----\n" + "\n".join(report))
