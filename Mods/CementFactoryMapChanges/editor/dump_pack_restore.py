# Read-only: dump GSC actor-pack restore data so it can be read outside the kit.
# Run in the OPEN Zone Kit with WorldMap_WP open, the region loaded and the API_* actor selected.
# It changes nothing in the level and saves no asset. Output: <Saved>/pack_restore/
#   summary.txt                       - what get_actor_pack_restore_data returned, controllers and their entries
#   <APC>_<i>_restore_string.txt      - each entry's restore_string, verbatim
#   <APC>_<i>_actors.csv              - each entry's packed_actors_metadata, one row per original actor
import os
import unreal

out_dir = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_saved_dir()), "pack_restore")
os.makedirs(out_dir, exist_ok=True)
lines = []


def log(s="", echo=True):
    lines.append(str(s))
    if echo:  # the Output Log widget is the bottleneck: per-entry lines go to summary.txt only
        unreal.log("PACKDUMP " + str(s))


def csv_cell(v):
    s = str(v).replace('"', '""')
    return '"%s"' % s


def dump_entry(tag, entry):
    rs = entry.get_editor_property("restore_string") or ""
    md = list(entry.get_editor_property("packed_actors_metadata") or [])
    log("  %s: version=%s actors=%d restore_string=%d chars" % (
        tag, entry.get_editor_property("restore_data_custom_version"), len(md), len(rs)), echo=False)
    log("    restore_string head: %r" % rs[:400], echo=False)
    with open(os.path.join(out_dir, tag + "_restore_string.txt"), "w", encoding="utf-8") as f:
        f.write(rs)
    cols = ["actor_name", "actor_label", "class_", "asset_path", "bounds_location", "bounds_extent",
            "runtime_grid", "data_layers", "guid", "actor_package"]
    with open(os.path.join(out_dir, tag + "_actors.csv"), "w", encoding="utf-8") as f:
        f.write(",".join(cols) + "\n")
        for m in md:
            row = []
            for c in cols:
                try:
                    row.append(csv_cell(m.get_editor_property(c)))
                except Exception as e:
                    row.append(csv_cell("<error %s>" % e))
            f.write(",".join(row) + "\n")


eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
sel = [a for a in eas.get_selected_level_actors() if a.get_class().get_name() == "ActorPackInstance"]

# 1. GSC's own lookup for the selected pack.
lib = getattr(unreal, "EditorUtilsBlueprintLibrary", None)
fn = getattr(lib, "get_actor_pack_restore_data", None) if lib else None
log("get_actor_pack_restore_data doc: %s" % ((fn.__doc__ or "").strip() if fn else "<missing>"))
for a in sel[:1]:
    log("selected: %s" % a.get_actor_label())
    if fn:
        try:
            res = fn(a)
            log("  returned type %s" % type(res).__name__)
            items = res if isinstance(res, (list, tuple)) else [res]
            for i, r in enumerate(items):
                if isinstance(r, unreal.PackedActorsRestoreData):
                    dump_entry("SELECTED_%d" % i, r)
                else:
                    log("  [%d] %s" % (i, str(r)[:400]))
        except Exception as e:
            log("  call failed: %s" % e)

# 2. Every loaded controller, every entry (names only in the log; data in files).
for c in [a for a in eas.get_all_level_actors() if a.get_class().get_name() == "ActorPackController"]:
    entries = list(c.get_editor_property("packed_actors_restore_data_list") or [])
    log("")
    log("controller %s at %s: %d entries" % (c.get_actor_label(), c.get_actor_location(), len(entries)))
    for i, e in enumerate(entries):
        dump_entry("%s_%d" % (c.get_actor_label(), i), e)

with open(os.path.join(out_dir, "summary.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(lines) + "\n")
unreal.log("PACKDUMP wrote %s" % out_dir)
