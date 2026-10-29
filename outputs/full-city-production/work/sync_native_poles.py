import bpy,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';D=R/'prototypes/linan-greybox/dist/full-city';L=json.loads((D/'layout.json').read_text());A=json.loads((D/'assets.json').read_text());bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-full-city-reviewed.blend'));scene=bpy.context.scene;by={o.get('instance_id'):o for o in scene.objects if o.get('instance_id')};xyz=lambda p:Vector((p[0],-p[2],p[1]))
for i in L['instances']:
 if i['asset']=='L03' and i.get('socket')=='poleTop':
  root=by[i['instance']];root.parent=by[i['heldBy']];root.location=xyz(i['localOffset']);root.rotation_mode='XYZ';root.rotation_euler=(0,0,i.get('localYaw',0))
bpy.context.view_layer.update()
for i in L['instances']:
 if i['asset']!='P16' or not i.get('heldBy'):continue
 carried=next((x for x in L['instances'] if x.get('heldBy')==i['heldBy'] and x['asset'] in ['L03','L09','L10','L11']),None)
 if not carried:continue
 rig=next((o for o in by[i['heldBy']].children if o.type=='ARMATURE'),None)
 if not rig:continue
 hand=rig.pose.bones.get('hand.R') or rig.pose.bones.get('handR');p=rig.matrix_world@hand.head;aid=carried['asset'];tip=by[carried['instance']].matrix_world@xyz((0,.03 if aid=='L09' else A['L03']['dimensions'][1]*.4 if aid=='L03' else .06,.28 if aid=='L09' else 0));up=(tip-p).normalized();root=by[i['instance']];root.parent=None;root.location=p-up*.18;root.rotation_mode='QUATERNION';root.rotation_quaternion=Vector((0,0,1)).rotation_difference(up)
 for child in root.children:child.scale.z=((tip-p).length+.18)/A['P16']['dimensions'][1]
d=bpy.data.cameras.new('地席跪坐檢查');cam=bpy.data.objects.new('地席跪坐檢查',d);scene.collection.objects.link(cam);cam.location=xyz((50.8,3.1,-45));cam.rotation_euler=(xyz((50.5,.7,-49.4))-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=35;scene.camera=cam;scene.cycles.samples=8;scene.render.resolution_x=900;scene.render.resolution_y=650;scene.render.resolution_percentage=100;scene.render.filepath=str(O/'renders/native-kneeling-on-mat.png');bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-full-city-final.blend'),compress=True);bpy.ops.render.render(write_still=True);print('NATIVE_POLES_AND_SEATS_READY',flush=True)
