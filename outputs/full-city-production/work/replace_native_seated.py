import bpy,json
from pathlib import Path
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';L=json.loads((R/'prototypes/linan-greybox/dist/full-city/layout.json').read_text());bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-full-city-final.blend'));scene=bpy.context.scene;by={o.get('instance_id'):o for o in scene.objects if o.get('instance_id')}
for i in L['instances']:
 if i.get('behavior',{}).get('kind')!='picnic':continue
 root=by[i['instance']]
 for obj in root.children_recursive:obj.hide_render=True;obj.hide_viewport=True
 before=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/'seated'/(i['asset']+'-kneeling.glb')));new=set(scene.objects)-before
 for obj in new:
  if obj.name.startswith('Icosphere'):obj.hide_render=True;obj.hide_viewport=True
  if obj.parent not in new:obj.parent=root
  if obj.type=='ARMATURE' and obj.animation_data:
   ad=obj.animation_data;action=ad.action or next((strip.action for track in ad.nla_tracks for strip in track.strips),None)
   for track in ad.nla_tracks:track.mute=True
   if action:ad.action=action;ad.action_slot=action.slots[0]
 root['seated_version']='Dedicated lower mesh and original upper-body eating animation';print('NATIVE_SEATED',i['instance'],flush=True)
scene.frame_set(28);bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-full-city-delivery.blend'),compress=True);scene.render.filepath=str(O/'renders/native-kneeling-accepted.png');scene.cycles.samples=8;bpy.ops.render.render(write_still=True);print('NATIVE_SEATED_DELIVERY',flush=True)
