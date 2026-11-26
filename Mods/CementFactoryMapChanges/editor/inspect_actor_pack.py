# Read-only inspector for GSC "ActorPackInstance" actors (the API_* files under WorldMap_WP/Packed/).
# Run in the OPEN Zone Kit: Output Log > Cmd dropdown "Python", or File > Execute Python Script.
# Preconditions: WorldMap_WP is open and the Cement Factory region is loaded
# (World Partition Editor > select area > Load Region From Selection).
# Targets: the actors selected in the viewport/Outliner; with nothing selected, every loaded actor whose
# label, name or package contains NAME_FILTER.
# It changes nothing and saves nothing. Output: the Output Log, plus two files in <kit>/Stalker2/Saved/:
#   inspect_actor_pack.txt  - class info, pack/unpack-related API, per-mesh summary per actor
#   inspect_actor_pack.csv  - one row per mesh instance (world transform), for re-placing parts later
import os
import unreal

NAME_FILTER = "dynCFtop"
PACK_WORDS = ("pack", "unpack", "break", "group", "merge")

out_dir = unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_saved_dir())
txt_path = os.path.join(out_dir, "inspect_actor_pack.txt")
csv_path = os.path.join(out_dir, "inspect_actor_pack.csv")
lines = []


def log(s=""):
    lines.append(str(s))
    unreal.log("INSPECT " + str(s))


def public_members(obj):
    return {m for m in dir(obj) if not m.startswith("_")}


def try_prop(obj, name):
    try:
        return obj.get_editor_property(name)
    except Exception:
        return "<n/a>"


def fmt_t(t):
    loc, rot, sc = t.translation, t.rotation.rotator(), t.scale3d
    return (loc.x, loc.y, loc.z, rot.pitch, rot.yaw, rot.roll, sc.x, sc.y, sc.z)


eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
actors = list(eas.get_selected_level_actors())
if not actors:
    for a in eas.get_all_level_actors():
        keys = (a.get_actor_label(), a.get_name(), a.get_package().get_name())
        if any(NAME_FILTER.lower() in k.lower() for k in keys):
            actors.append(a)
log("targets: %d actor(s)" % len(actors))

# Python API that may unpack/break a pack: classes, subsystems and libraries named like it.
log("")
log("== unreal module names containing %s ==" % (PACK_WORDS,))
for n in sorted(dir(unreal)):
    if any(w in n.lower() for w in PACK_WORDS):
        log("  " + n)

seen_classes = set()
csv_rows = ["actor,component,component_class,mesh,instance,x,y,z,pitch,yaw,roll,sx,sy,sz"]

for a in actors:
    cls = a.get_class()
    log("")
    log("== %s ==" % a.get_actor_label())
    log("  name=%s class=%s package=%s" % (a.get_name(), cls.get_name(), a.get_package().get_name()))
    log("  location=%s rotation=%s folder=%s" % (a.get_actor_location(), a.get_actor_rotation(), a.get_folder_path()))

    if cls.get_name() not in seen_classes:
        seen_classes.add(cls.get_name())
        py_cls = type(a)
        log("  python type=%s mro=%s" % (py_cls.__name__, [c.__name__ for c in py_cls.__mro__]))
        extra = sorted(public_members(a) - public_members(unreal.Actor))
        log("  members beyond Actor (%d):" % len(extra))
        for m in extra:
            log("    " + m)
        doc = (py_cls.__doc__ or "").strip()
        if doc:
            log("  class doc (editor properties):")
            for d in doc.splitlines():
                log("    " + d)

    comps = a.get_components_by_class(unreal.ActorComponent)
    by_class = {}
    for c in comps:
        by_class[c.get_class().get_name()] = by_class.get(c.get_class().get_name(), 0) + 1
    log("  components: %s" % by_class)

    per_mesh = {}
    for c in comps:
        if not isinstance(c, unreal.StaticMeshComponent):
            continue
        mesh = c.static_mesh
        mesh_path = mesh.get_path_name() if mesh else "None"
        if isinstance(c, unreal.InstancedStaticMeshComponent):
            n = c.get_instance_count()
            transforms = [c.get_instance_transform(i, True) for i in range(n)]
        else:
            n = 1
            transforms = [c.get_world_transform()]
        per_mesh[mesh_path] = per_mesh.get(mesh_path, 0) + n
        for i, t in enumerate(transforms):
            csv_rows.append("%s,%s,%s,%s,%d,%s" % (a.get_actor_label(), c.get_name(), c.get_class().get_name(),
                                                   mesh_path, i, ",".join("%.3f" % v for v in fmt_t(t))))

    # PackingOldActorName records: look for them on the first few mesh components (asset user data / tags).
    shown = 0
    for c in comps:
        if not isinstance(c, unreal.StaticMeshComponent) or shown >= 3:
            continue
        shown += 1
        log("  sample component %s: tags=%s asset_user_data=%s" % (
            c.get_name(), list(c.component_tags), try_prop(c, "asset_user_data")))

    log("  meshes (%d distinct, %d placements):" % (len(per_mesh), sum(per_mesh.values())))
    for mesh_path, n in sorted(per_mesh.items(), key=lambda kv: -kv[1]):
        log("    %5d  %s" % (n, mesh_path))

with open(txt_path, "w", encoding="utf-8") as f:
    f.write("\n".join(lines) + "\n")
with open(csv_path, "w", encoding="utf-8") as f:
    f.write("\n".join(csv_rows) + "\n")
unreal.log("INSPECT wrote %s and %s (%d instance rows)" % (txt_path, csv_path, len(csv_rows) - 1))
