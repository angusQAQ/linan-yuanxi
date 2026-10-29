import bpy,json
from pathlib import Path
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';catalog=json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog']
for a in catalog:
 aid=a['id']
 if not aid.startswith('C'):continue
 bpy.ops.wm.open_mainfile(filepath=str(O/'blender'/(a['stem']+'-animated.blend')))
 for action in bpy.data.actions:
  clip=action.name.removeprefix(aid+'_')
  if clip in ['Walk','Run','CarryWalk','SitPicnic']:continue
  for layer in action.layers:
   for strip in layer.strips:
    for slot in action.slots:
     bag=strip.channelbag(slot)
     if not bag:continue
     for fc in bag.fcurves:
      if fc.data_path=='pose.bones["hips"].location':
       for k in fc.keyframe_points:k.co.y=0;k.handle_left.y=0;k.handle_right.y=0
      if fc.data_path=='pose.bones["hips"].rotation_quaternion' and clip!='DragonDance':
       value=1 if fc.array_index==0 else 0
       for k in fc.keyframe_points:k.co.y=value;k.handle_left.y=value;k.handle_right.y=value
 bpy.ops.export_scene.gltf(filepath=str(O/'rigged'/(a['stem']+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender'/(a['stem']+'-animated.blend')),compress=True);print('GROUND_FIXED',aid,flush=True)
