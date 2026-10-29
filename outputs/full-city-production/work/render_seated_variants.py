import bpy,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';cat={a['id']:a for a in json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog']}
for aid in ['C07','C08','C10','C11']:
 bpy.ops.wm.open_mainfile(filepath=str(O/'blender-seated'/(cat[aid]['stem']+'-kneeling.blend')));scene=bpy.context.scene;scene.frame_set(28);scene.world=bpy.data.worlds.new('中性檢查');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.19,.23,.26,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.7
 bpy.ops.mesh.primitive_plane_add(size=10,location=(0,0,-.005));floor=bpy.context.object;m=bpy.data.materials.new('地席檢查地面');m.diffuse_color=(.35,.31,.23,1);floor.data.materials.append(m)
 for pos in [(3,4,5),(-3,-2,3)]:
  d=bpy.data.lights.new('柔光','AREA');d.energy=220;d.size=4;o=bpy.data.objects.new('柔光',d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.6))-o.location).to_track_quat('-Z','Y').to_euler()
 d=bpy.data.cameras.new('跪坐檢查');cam=bpy.data.objects.new('跪坐檢查',d);scene.collection.objects.link(cam);cam.location=(2,5,2);cam.rotation_euler=(Vector((0,0,.6))-cam.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=1.8;scene.camera=cam;scene.render.engine='CYCLES';scene.cycles.samples=8;scene.render.resolution_x=480;scene.render.resolution_y=500;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.filepath=str(O/'renders'/(aid+'-dedicated-kneeling.png'));bpy.ops.render.render(write_still=True);print('SEAT_RENDER',aid,flush=True)
