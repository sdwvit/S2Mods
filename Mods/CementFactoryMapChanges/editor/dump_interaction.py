# Read-only: for each actor selected in the level, print every component's class and the editor
# properties of interaction / signal / sleep components (names containing Interact, Signal, Sleep,
# Active, Enable, Guid). Select the placed arena chair (and, to compare, a vanilla bed or arena
# chair), then run this. Changes and saves nothing.
import unreal

KEYS = ("interact", "signal", "sleep", "active", "enable", "guid", "show", "channel")

actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_selected_level_actors()
if not actors:
    unreal.log_warning("dump_interaction: select an actor first")

for actor in actors:
    unreal.log(f"=== {actor.get_actor_label()} ({actor.get_class().get_name()}) {actor.get_actor_location()}")
    for comp in actor.get_components_by_class(unreal.ActorComponent):
        cls = comp.get_class().get_name()
        unreal.log(f"  - {comp.get_name()} : {cls}")
        if not any(k in cls.lower() for k in ("interact", "signal", "sleep")):
            continue
        for attr in sorted(dir(comp)):
            if attr.startswith("_") or not any(k in attr.lower() for k in KEYS):
                continue
            try:
                value = comp.get_editor_property(attr)
            except Exception:
                continue
            unreal.log(f"      {attr} = {value}")
