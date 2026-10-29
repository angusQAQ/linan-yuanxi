import bpy,json,math,numpy as np
from pathlib import Path
from mathutils import Vector,Quaternion
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';report={}
for aid,stem in [('V01','V01-carriage'),('V03','V03-horse')]:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(R/'outputs/asset-audit/mobile'/(stem+'.glb')));bpy.context.view_layer.update();meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for o in meshes:
  m=o.matrix_world.copy();o.parent=None;o.matrix_world.identity();o.data.transform(m)
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
 if aid=='V01':
  for obj in meshes:
   for v in obj.data.vertices:
    if v.co.y>.55 and v.co.z<1.0:v.co.y=.55+(v.co.y-.55)*2.35
 defs={'body':((0,0,.9),(0,0,1.15),None)}
 if aid=='V01':
  p=np.array([list(v.co) for o in meshes for v in o.data.vertices]);low=p[(abs(p[:,0])>.62)&(p[:,2]<.78)];yy=float(np.median(low[:,1]));radius=.455;centreZ=.46
  for sign,side in [(1,'L'),(-1,'R')]:defs['wheel.'+side]=((sign*.70,yy,centreZ),(sign*.80,yy,centreZ),'body')
 else:
  for y,tag in [(.31,'front'),(-.66,'back')]:
   for sign,side in [(1,'L'),(-1,'R')]:
    key=tag+'.'+side;x=sign*.15
    defs['upper.'+key]=((x,y,.95),(x,y,.49),'body');defs['lower.'+key]=((x,y,.49),(x,y,.13),'upper.'+key);defs['hoof.'+key]=((x,y,.13),(x,y+.06,.04),'lower.'+key)
  defs['neck']=((0,.36,1.10),(0,.62,1.45),'body');defs['head']=((0,.62,1.45),(0,.91,1.48),'neck');defs['tail']=((0,-.72,1.1),(0,-1.00,.58),'body')
 arm=bpy.data.armatures.new(aid+'_skeleton');rig=bpy.data.objects.new(aid+'_rig',arm);bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 for n,(a,b,parent) in defs.items():
  bone=arm.edit_bones.new(n);bone.head=a;bone.tail=b
  if parent:bone.parent=arm.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT')
 for o in meshes:
  g={n:o.vertex_groups.new(name=n) for n in defs};mod=o.modifiers.new('Articulated vehicle skin','ARMATURE');mod.object=rig;o.parent=rig
  for v in o.data.vertices:
   x,y,z=v.co
   if aid=='V01':
    wheel=abs(x)>.60 and (y-yy)**2+(z-centreZ)**2<(.48)**2
    g['wheel.'+('L' if x>0 else 'R') if wheel else 'body'].add([v.index],1,'REPLACE')
   elif z<.83 and abs(y)<.91:
    key=('front' if y>-.12 else 'back')+'.'+('L' if x>0 else 'R');names=['upper.'+key,'lower.'+key,'hoof.'+key];weights=[]
    for n in names:
     a=np.array(defs[n][0]);b=np.array(defs[n][1]);p=np.array(v.co);d=b-a;t=np.clip(np.dot(p-a,d)/np.dot(d,d),0,1);weights.append(1/max(.025,np.linalg.norm(p-a-t*d))**3)
    if z>.70:names.append('body');weights.append(1000*((z-.70)/.13))
    s=sum(weights)
    for n,w in zip(names,weights):g[n].add([v.index],w/s,'REPLACE')
   elif y>.40 and z>1.05:g['head' if y>.65 else 'neck'].add([v.index],1,'REPLACE')
   elif y<-.82:g['tail'].add([v.index],1,'REPLACE')
   else:g['body'].add([v.index],1,'REPLACE')
 def rot(n,axis,angle):
  pb=rig.pose.bones[n];pb.rotation_mode='QUATERNION';pb.rotation_quaternion=Quaternion(pb.bone.matrix_local.to_quaternion().inverted()@Vector(axis),angle)
 for clip in (['WheelRoll'] if aid=='V01' else ['HorseIdle','HorseWalk']):
  rig.animation_data_clear()
  for f in range(33):
   ph=f/32*math.tau
   for pb in rig.pose.bones:pb.rotation_mode='QUATERNION';pb.rotation_quaternion=Quaternion();pb.location=(0,0,0)
   if aid=='V01':
    for side in ['L','R']:rot('wheel.'+side,(1,0,0),-ph)
   else:
    rot('neck',(1,0,0),(.028 if clip=='HorseWalk' else .01)*math.sin(ph));rot('tail',(0,0,1),.09*math.sin(ph+.5))
    if clip=='HorseWalk':
     # Four separate footfalls, staggered by quarter-cycle, rather than diagonal hopping.
     for i,key in enumerate(['back.L','front.L','back.R','front.R']):
      a=ph+i*math.pi/2;rot('upper.'+key,(1,0,0),.34*math.sin(a));rot('lower.'+key,(1,0,0),-.48*max(0,math.cos(a)));rot('hoof.'+key,(1,0,0),.12*math.sin(a))
     rig.pose.bones['body'].location.z=.012*math.sin(ph*2)
   for pb in rig.pose.bones:
    pb.keyframe_insert(data_path='rotation_quaternion',frame=f+1);pb.keyframe_insert(data_path='location',frame=f+1)
  action=rig.animation_data.action;action.name=aid+'_'+clip;action.use_fake_user=True
 rig.animation_data_clear();rig.animation_data_create();rig.animation_data.action=next(iter(bpy.data.actions));bpy.context.scene.render.fps=24
 bpy.ops.export_scene.gltf(filepath=str(O/'models'/(stem+'-animated.glb')),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_skins=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender'/(stem+'-animated.blend')),compress=True)
 report[aid]={'bones':len(defs),'wheelRadius':radius if aid=='V01' else None,'axleBlenderY':yy if aid=='V01' else None,'clips':[a.name for a in bpy.data.actions]}
(O/'reports/vehicle-animation.json').write_text(json.dumps(report,indent=2));print(report,flush=True)
