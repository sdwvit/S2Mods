# UNTESTED helper for the OPEN Zone Kit GUI (Output Log > Cmd dropdown "Python", or File > Execute Python Script).
# NOT a headless commandlet script: content-bundle routing only happens through the GUI mod selector.
# Preconditions: DepoMapChanges exists in the kit (CreatePlainMod), is picked in the toolbar mod selector,
# WorldMap_WP is open and the Depot region is loaded (World Partition Editor > Load Region From Selection).
# Afterwards: check Outliner shows both in the DepoMapChanges bundle, then Save icon (top-left), not Ctrl+S.
import unreal

ACTORS = [
    # (blueprint, label, location, rotation(pitch, yaw, roll)) - decoded from SpecialistMerchants' external actors
    ("/Game/GameLite/Blueprints/Interactable/ItemContainers/BP_PlayerStash.BP_PlayerStash_C", "BP_PlayerStash",
     unreal.Vector(356370.0, 476000.0, 550.0), unreal.Rotator(pitch=0.0, yaw=-89.99999930282695, roll=0.0)),
    ("/Game/_STALKER2/GameDesign/InteractiveObjects/Bed/BP_Bed_OnGround.BP_Bed_OnGround_C", "BP_Bed_OnGround",
     unreal.Vector(357057.4134631309, 475764.58112430194, 550.7688243270419),
     unreal.Rotator(pitch=0.0, yaw=-109.99999914789964, roll=0.0)),
]

eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
for cls_path, label, loc, rot in ACTORS:
    cls = unreal.load_class(None, cls_path)
    a = eas.spawn_actor_from_class(cls, loc, rot)
    a.set_actor_label(label)
    a.set_actor_scale3d(unreal.Vector(1.0, 1.0, 1.0))
    unreal.log("PLACED %s at %s rot %s pkg %s" % (label, a.get_actor_location(), a.get_actor_rotation(),
                                                   a.get_package().get_name()))
# The logged package must start with /DepoMapChanges/__ExternalActors__/ContentBundle/. If it starts with /Game/,
# the actor went into GSC's level: delete it (Ctrl+Z) and do NOT save.
