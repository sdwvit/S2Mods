# Read-only probe of GSC's actor-packing API, a follow-up to inspect_actor_pack.py.
# Run in the OPEN Zone Kit (Output Log > Python, or File > Execute Python Script), WorldMap_WP open,
# Cement Factory region loaded; select the API_* actor first (optional: it also reads its packing records).
# It changes nothing and saves nothing. Output: Output Log + <Saved>/inspect_pack_api.txt
import os
import re
import unreal

CLASSES = [
    "ActorPackController",
    "ActorPackInstance",
    "PackedActorsRestoreData",
    "PackedActorMetadata",
    "PackedActorBaseMetadata",
    "PackingOldActorName",
    "PackingOldActorNameInstanced",
]
WORDS = ("pack", "restore")
MAX_INSTANCES = 5
MAX_VALUE_CHARS = 600

out_path = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_saved_dir()),
                        "inspect_pack_api.txt")
lines = []


def log(s=""):
    lines.append(str(s))
    unreal.log("PACKAPI " + str(s))


def public(obj):
    return {m for m in dir(obj) if not m.startswith("_")}


def doc_props(cls):
    return re.findall(r"^- ``(\w+)`` \(", cls.__doc__ or "", re.M)


def short(v):
    s = str(v)
    return s if len(s) <= MAX_VALUE_CHARS else s[:MAX_VALUE_CHARS] + "... (%d chars)" % len(s)


def dump_values(obj, cls, indent="      "):
    base = set(doc_props(unreal.Actor)) if isinstance(obj, unreal.Actor) else set()
    for p in doc_props(cls):
        if p in base:
            continue
        try:
            v = obj.get_editor_property(p)
        except Exception as e:
            log("%s%s: <error %s>" % (indent, p, e))
            continue
        if isinstance(v, unreal.StructBase) and len(indent) < 14:
            log("%s%s (%s):" % (indent, p, type(v).__name__))
            dump_values(v, type(v), indent + "  ")
        else:
            log("%s%s = %s" % (indent, p, short(v)))


eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
level_actors = list(eas.get_all_level_actors())

# 1. The packing classes: inheritance, own properties and functions, live instances.
for name in CLASSES:
    cls = getattr(unreal, name, None)
    log("")
    log("== %s ==" % name)
    if cls is None:
        log("  not exposed to Python")
        continue
    log("  mro: %s" % [c.__name__ for c in cls.__mro__])
    parent = cls.__mro__[1]
    log("  own members: %s" % sorted(public(cls) - public(parent)))
    log("  properties (doc): %s" % doc_props(cls))
    doc = (cls.__doc__ or "").strip()
    head = doc.split("**Editor Properties:**")[0].strip()
    if head:
        log("  doc: " + " | ".join(l.strip() for l in head.splitlines() if l.strip()))

    if issubclass(cls, unreal.Actor):
        found = [a for a in level_actors if isinstance(a, cls)]
        log("  loaded level actors of this class: %d" % len(found))
        if name != "ActorPackInstance":
            for a in found[:MAX_INSTANCES]:
                log("    %s (%s) at %s" % (a.get_actor_label(), a.get_package().get_name(), a.get_actor_location()))
                dump_values(a, cls)
    elif issubclass(cls, unreal.Object):
        n = 0
        try:
            for o in unreal.ObjectIterator(cls):
                if n < MAX_INSTANCES:
                    log("    instance %s" % o.get_path_name())
                    dump_values(o, cls)
                n += 1
        except Exception as e:
            log("  object iteration failed: %s" % e)
        log("  live objects of this class: %d" % n)
    else:
        log("  struct (no instances of its own; read it from the property that holds it)")

# 2. Packing records of the selected API_* actor's first two components.
sel = [a for a in eas.get_selected_level_actors() if a.get_class().get_name() == "ActorPackInstance"]
for a in sel[:1]:
    log("")
    log("== records on selected %s ==" % a.get_actor_label())
    comps = [c for c in a.get_components_by_class(unreal.StaticMeshComponent)]
    for c in comps[:2]:
        log("  component %s (%s)" % (c.get_name(), c.get_class().get_name()))
        for ud in c.get_editor_property("asset_user_data") or []:
            log("    %s" % ud.get_class().get_name())
            dump_values(ud, type(ud), "      ")

# 3. Any subsystem or function library with a function named like pack/restore.
log("")
log("== functions named like %s on subsystems / libraries / utility classes ==" % (WORDS,))
bases = tuple(b for b in (getattr(unreal, n, None) for n in (
    "BlueprintFunctionLibrary", "EditorSubsystem", "EngineSubsystem", "WorldSubsystem", "EditorUtilityObject"))
    if b is not None)
for n in sorted(dir(unreal)):
    c = getattr(unreal, n, None)
    if not isinstance(c, type):
        continue
    try:
        if not issubclass(c, bases):
            continue
    except TypeError:
        continue
    hits = sorted(m for m in public(c) - public(c.__mro__[1]) if any(w in m.lower() for w in WORDS))
    if hits:
        log("  %s: %s" % (n, hits))

with open(out_path, "w", encoding="utf-8") as f:
    f.write("\n".join(lines) + "\n")
unreal.log("PACKAPI wrote %s" % out_path)
