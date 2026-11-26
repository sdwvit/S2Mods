# Read-only: name the mesh at the centre of the level viewport, even inside a packed API_* group.
# Fly the editor camera so the target (e.g. the roof hatch) is dead centre, then run this.
# Prints: hit actor, component, mesh, instance index and transform, plus every mesh placement within
# NEAR_RADIUS of the hit point (a hatch is often lid + frame + hinges). Changes and saves nothing.
import unreal

TRACE_LENGTH = 100000.0
NEAR_RADIUS = 250.0

ues = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)
world = ues.get_editor_world()
cam_loc, cam_rot = ues.get_level_viewport_camera_info()
end = cam_loc + cam_rot.get_forward_vector() * TRACE_LENGTH

hit = unreal.SystemLibrary.line_trace_single(
    world, cam_loc, end, unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, [],
    unreal.DrawDebugTrace.NONE, True)
if hit is None:
    unreal.log_warning("LOOK no hit (target has no collision?) camera=%s rot=%s" % (cam_loc, cam_rot))
else:
    t = hit.to_tuple()
    point, actor, comp, item = t[5], t[9], t[10], t[13]
    unreal.log("LOOK camera=%s" % cam_loc)
    unreal.log("LOOK hit point=%s actor=%s comp=%s instance=%s" % (
        point, actor.get_actor_label() if actor else None, comp.get_name() if comp else None, item))
    if isinstance(comp, unreal.StaticMeshComponent):
        unreal.log("LOOK mesh=%s" % (comp.static_mesh.get_path_name() if comp.static_mesh else None))
        if isinstance(comp, unreal.InstancedStaticMeshComponent) and item >= 0:
            unreal.log("LOOK instance transform=%s" % comp.get_instance_transform(item, True))
        else:
            unreal.log("LOOK component transform=%s" % comp.get_world_transform())

    # Everything placed near the hit point, in the hit actor (packed groups included).
    if actor:
        for c in actor.get_components_by_class(unreal.StaticMeshComponent):
            mesh = c.static_mesh.get_path_name() if c.static_mesh else None
            if isinstance(c, unreal.InstancedStaticMeshComponent):
                ts = [(i, c.get_instance_transform(i, True)) for i in range(c.get_instance_count())]
            else:
                ts = [(-1, c.get_world_transform())]
            for i, tr in ts:
                d = (tr.translation - point).length()
                if d <= NEAR_RADIUS:
                    r = tr.rotation.rotator()
                    unreal.log("LOOK near %.0fcm %s[%d] %s loc=(%.1f, %.1f, %.1f) rot=(%.1f, %.1f, %.1f)" % (
                        d, c.get_name(), i, mesh, tr.translation.x, tr.translation.y, tr.translation.z,
                        r.pitch, r.yaw, r.roll))
