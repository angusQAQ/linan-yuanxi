import bpy,json,math,numpy as np,traceback
from pathlib import Path
from mathutils import Vector,Quaternion
ROOT=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');OUT=ROOT/'outputs/asset-audit';(OUT/'rigged').mkdir(exist_ok=True)
assets=json.loads((ROOT/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog'];reports=[]
for a in assets:
 if a['id']!='C15':continue
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/('desktop' if a['id']=='C01' else 'mobile')/f"{a['stem']}.glb"));bpy.context.view_layer.update()
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for o in meshes:
  m=o.matrix_world.copy();o.parent=None;o.matrix_world.identity();o.data.transform(m)
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
 h=max(v.co.z for o in meshes for v in o.data.vertices);arm=bpy.data.armatures.new(a['id']+'_skeleton');rig=bpy.data.objects.new(a['id']+'_rig',arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 defs={'hips':((0,0,.40),(0,0,.56),None),'spine':((0,0,.56),(0,0,.77),'hips'),'neck':((0,0,.77),(0,0,.86),'spine'),'head':((0,0,.86),(0,0,1),'neck')}
 for sign,side in [(1,'L'),(-1,'R')]:
  defs.update({f'upper_arm.{side}':((sign*.115,0,.79),(sign*.20,0,.64),'spine'),f'forearm.{side}':((sign*.20,0,.64),(sign*.255,.01,.51),f'upper_arm.{side}'),f'hand.{side}':((sign*.255,.01,.51),(sign*.26,.02,.46),f'forearm.{side}'),f'thigh.{side}':((sign*.075,0,.49),(sign*.075,0,.255),'hips'),f'shin.{side}':((sign*.075,0,.255),(sign*.075,0,.06),f'thigh.{side}'),f'foot.{side}':((sign*.075,0,.06),(sign*.075,.09,.035),f'shin.{side}')})
 for name,(head,tail,parent) in defs.items():
  b=arm.edit_bones.new(name);b.head=Vector(head)*h;b.tail=Vector(tail)*h
  if parent:b.parent=arm.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT')
 def dist(point,name):
  aa=np.array(defs[name][0]);bb=np.array(defs[name][1]);v=bb-aa;t=max(0,min(1,np.dot(point-aa,v)/np.dot(v,v)));return np.linalg.norm(point-(aa+v*t))
 for o in meshes:
  o.name=a['id']+'_body';groups={name:o.vertex_groups.new(name=name) for name in defs};mod=o.modifiers.new('Character skin','ARMATURE');mod.object=rig;o.parent=rig
  for v in o.data.vertices:
   p=np.array(v.co)/h;x,y,z=p;side='L' if x>=0 else 'R'
   if abs(x)>.16 and .43<z<.82:names=[f'upper_arm.{side}',f'forearm.{side}',f'hand.{side}','spine']
   elif z>.84:names=['head','neck']
   elif z>.76:names=['neck','spine']
   elif z>.48:names=['spine','hips']
   elif z>.27:names=['hips',f'thigh.{side}']
   else:names=[f'thigh.{side}',f'shin.{side}',f'foot.{side}']
   weights=sorted([(1/max(dist(p,n),.006)**4,n) for n in names],reverse=True)[:3];total=sum(w for w,n in weights)
   for w,n in weights:groups[n].add([v.index],w/total,'REPLACE')
 def set_rotation(pb,global_axis,angle):
  axis=pb.bone.matrix_local.to_quaternion().inverted()@Vector(global_axis);pb.rotation_mode='QUATERNION';pb.rotation_quaternion=Quaternion(axis,angle)
 for clip in ['Idle','Walk','Work','Sit']:
  rig.animation_data_clear()
  for pb in rig.pose.bones:pb.rotation_mode='QUATERNION';pb.rotation_quaternion=Quaternion();pb.location=(0,0,0)
  for frame in [1,7,13,19,25]:
   phase=(frame-1)/24*math.tau
   for sign,side in [(1,'L'),(-1,'R')]:
    set_rotation(rig.pose.bones[f'upper_arm.{side}'],(0,1,0),sign*.20)
    if clip=='Walk':
     q=rig.pose.bones[f'upper_arm.{side}'].rotation_quaternion.copy();axis=rig.pose.bones[f'upper_arm.{side}'].bone.matrix_local.to_quaternion().inverted()@Vector((1,0,0));rig.pose.bones[f'upper_arm.{side}'].rotation_quaternion=q@Quaternion(axis,sign*math.sin(phase)*.13)
     set_rotation(rig.pose.bones[f'thigh.{side}'],(1,0,0),sign*math.sin(phase)*.22);set_rotation(rig.pose.bones[f'shin.{side}'],(1,0,0),max(0,-sign*math.sin(phase))*.18)
    elif clip=='Work':set_rotation(rig.pose.bones[f'forearm.{side}'],(1,0,0),.65+.12*math.sin(phase+sign))
    elif clip=='Sit':set_rotation(rig.pose.bones[f'forearm.{side}'],(1,0,0),.9);set_rotation(rig.pose.bones[f'thigh.{side}'],(1,0,0),math.pi/2);set_rotation(rig.pose.bones[f'shin.{side}'],(1,0,0),-math.pi/2)
   if a['id']=='C12' and clip=='Work':
    constraints=[];targets=[]
    for side,z in [('L',.65*h),('R',.59*h)]:
     target=bpy.data.objects.new('Temporary wrist IK',None);bpy.context.collection.objects.link(target);target.location=(0,.30,z);targets.append(target);pb=rig.pose.bones[f'forearm.{side}'];c=pb.constraints.new('IK');c.target=target;c.chain_count=2;c.use_stretch=False;constraints.append((pb,c))
    bpy.context.view_layer.update();solved={n:rig.pose.bones[n].matrix.copy() for side in ['L','R'] for n in [f'upper_arm.{side}',f'forearm.{side}']}
    for pb,c in constraints:pb.constraints.remove(c)
    for target in targets:bpy.data.objects.remove(target,do_unlink=True)
    for side in ['L','R']:
     for n in [f'upper_arm.{side}',f'forearm.{side}']:rig.pose.bones[n].matrix=solved[n]
   for pb in rig.pose.bones:pb.keyframe_insert(data_path='rotation_quaternion',frame=frame)
  action=rig.animation_data.action;action.name=a['id']+'_'+clip;track=rig.animation_data.nla_tracks.new();track.name=clip;track.strips.new(clip,1,action);rig.animation_data.action=None
 bpy.context.scene.frame_set(1);bpy.context.scene.render.fps=24;bpy.context.scene.frame_end=25
 # Keep NLA clips muted for neutral native inspection; exported as separate actions.
 for track in rig.animation_data.nla_tracks:track.mute=True
 bpy.ops.export_scene.gltf(filepath=str(OUT/'rigged'/f"{a['stem']}.glb"),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_extras=True)
 if a['id'] in ['C01','C02','C15']:bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'blender'/f"{a['stem']}-rig.blend"),compress=True)
 reports.append({'id':a['id'],'bones':len(arm.bones),'clips':['Idle','Walk','Work','Sit'],'weightMethod':'height regions with inverse-distance capsule weights; prototype only','status':'BASELINE_NEEDS_POSE_REVIEW'});(OUT/'work/rig-report.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2));print('RIGGED',a['id'],flush=True)
