import bpy,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-full-city-master.blend'));scene=bpy.context.scene
for obj in scene.objects:
 if obj.name.startswith('星空穹頂'):obj.visible_shadow=False;obj.visible_diffuse=False;obj.visible_glossy=False
for pos in [(-44,-35,14),(-44,25,14),(0,40,16),(44,-35,14),(44,35,14)]:
 data=bpy.data.lights.new('檢查補光','AREA');data.energy=1500;data.size=24;data.color=(.65,.75,1);obj=bpy.data.objects.new('檢查補光',data);scene.collection.objects.link(obj);obj.location=pos
for obj in scene.objects:
 if obj.name in ['草叢來源','grass_tuft_source'] or obj.type=='MESH' and 'source' in obj.name.lower():obj.hide_render=True
scene.cycles.samples=8;scene.render.resolution_percentage=65;scene.render.filepath=str(O/'renders/full-city-native-light-check.png');bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-full-city-lit.blend'),compress=True);bpy.ops.render.render(write_still=True)
print('NATIVE_LIGHT_CHECK',flush=True)
