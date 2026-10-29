import bpy,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit'
def activate(obj,desired):
 ad=obj.animation_data
 if not ad:return
 chosen=next((s for t in ad.nla_tracks for s in t.strips if desired in s.action.name),None)
 for track in ad.nla_tracks:track.mute=True
 if chosen:ad.action=chosen.action;ad.action_slot=chosen.action_slot
# glTF importer stashes clips and restores one active action; switch the active action and its slot.
bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-assembly-checks.blend'))
for col in bpy.data.collections:
 for obj in col.objects:
  if obj.type=='ARMATURE':activate(obj,'Sit' if obj.name.startswith('C15') else 'Work')
scene=bpy.context.scene;scene.frame_set(1);bpy.context.view_layer.update();bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-assembly-checks.blend'),compress=True);scene.cycles.samples=10;cam=scene.camera
scene.render.filepath=str(O/'renders/assembly-checks.png');bpy.ops.render.render(write_still=True)
scene.render.resolution_x=1000;scene.render.resolution_y=750;cam.data.type='PERSP';cam.data.lens=48
for name,pos,target in [('carriage-driver-close',(12,4,3.4),(9,-2,1.0)),('dragon-hand-close',(3,-3,2.2),(0,-2,1.3))]:
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(O/'renders'/f'{name}.png');bpy.ops.render.render(write_still=True)
print('ACTIVE_ACTIONS_ASSEMBLY',flush=True)
bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-lantern-street.blend'))
for col in bpy.data.collections:
 for obj in col.objects:
  if obj.type=='ARMATURE':activate(obj,'Work' if obj.name.startswith('C02') else 'Idle')
for stem in ['N01-willow','N02-street-tree','N03-blossom-tree']:
 col=bpy.data.collections.get(stem+'_library')
 if not col:continue
 for o in list(col.objects):bpy.data.objects.remove(o,do_unlink=True)
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/'web-lod'/f'{stem}.glb'));new=set(bpy.context.scene.objects)-before
 for o in new:
  for c in list(o.users_collection):c.objects.unlink(o)
  col.objects.link(o)
scene=bpy.context.scene;scene.frame_set(1);bpy.context.view_layer.update();scene.cycles.samples=12;bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-lantern-street.blend'),compress=True);scene.render.filepath=str(O/'renders/lantern-street-blender.png');bpy.ops.render.render(write_still=True);print('FINAL_NATIVE_COMPLETE',flush=True)
