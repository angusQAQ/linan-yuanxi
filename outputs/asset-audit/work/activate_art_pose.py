import bpy
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';scene=bpy.context.scene
for col in bpy.data.collections:
 for obj in col.objects:
  if obj.type!='ARMATURE' or not obj.animation_data:continue
  desired='Work' if obj.name.startswith('C02') else 'Idle'
  for track in obj.animation_data.nla_tracks:
   track.mute=desired not in track.name
   for strip in track.strips:strip.use_animated_influence=False;strip.influence=1.0
scene.frame_set(1);bpy.context.view_layer.update();bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-lantern-street.blend'),compress=True);scene.cycles.samples=12;scene.render.filepath=str(O/'renders/lantern-street-blender.png');bpy.ops.render.render(write_still=True);print('POSE_ACTIVE_ART_SAVED',flush=True)
