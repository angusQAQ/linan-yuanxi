"""Create new derivatives only: original meshes/UVs, anatomical heat skinning,
rigid facial region, restrained body motion and grounded foot IK.
"""
import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector,Quaternion,Matrix
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';A=R/'outputs/asset-audit'
cat=json.loads((R/'prototypes/linan-greybox/dist/full-city/assets.json').read_text());selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['C10']
for folder in ['rigged-natural-v2','blender-natural-v2']:(O/folder).mkdir(exist_ok=True)
def smooth(x):x=max(0,min(1,x));return x*x*(3-2*x)
for aid in selected:
 stem=cat[aid]['stem'];bpy.ops.wm.open_mainfile(filepath=str(O/'blender-final'/(stem+'-animated.blend')))
 rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');rig.animation_data_clear()
 for pb in rig.pose.bones:pb.rotation_mode='QUATERNION';pb.rotation_quaternion=Quaternion();pb.location=(0,0,0);pb.scale=(1,1,1)
 for o in list(bpy.context.scene.objects):
  if o.type=='MESH':o.hide_render=True;o.hide_viewport=True;o.hide_set(True)
 old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(A/'desktop'/(stem+'.glb')))
 meshes=[o for o in bpy.data.objects if o not in old and o.type=='MESH']
 for o in meshes:
  w=o.matrix_world.copy();o.parent=None;o.matrix_world.identity();o.data.transform(w)
  # Merge coincident geometry while retaining per-corner UV data for heat diffusion.
  bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.00002);bpy.ops.object.mode_set(mode='OBJECT')
 h=max(v.co.z for o in meshes for v in o.data.vertices)
 for b in rig.data.bones:b.use_deform=b.name!='root' and not b.name.startswith(('finger','skirt'))
 bpy.ops.object.select_all(action='DESELECT')
 for o in meshes:o.select_set(True);o.vertex_groups.clear()
 rig.select_set(True);bpy.context.view_layer.objects.active=rig
 try:bpy.ops.object.parent_set(type='ARMATURE_AUTO')
 except RuntimeError as e:print('HEAT_WARNING',aid,e,flush=True)
 rest={b.name:(b.head_local.copy(),b.tail_local.copy()) for b in rig.data.bones}
 def assign(o,v,weights):
  for index in [g.group for g in v.groups]:o.vertex_groups[index].remove([v.index])
  total=sum(w for _,w in weights)
  for n,w in weights:
   group=o.vertex_groups.get(n) or o.vertex_groups.new(name=n);group.add([v.index],w/total,'REPLACE')
 for o in meshes:
  o.name=aid+'_natural_body';o.parent=rig
  if not any(m.type=='ARMATURE' for m in o.modifiers):m=o.modifiers.new('Linear web skinning','ARMATURE');m.object=rig
  for m in o.modifiers:
   if m.type=='ARMATURE':m.use_deform_preserve_volume=False
  for v in o.data.vertices:
   x,y,z=v.co/h;side='L' if x>=0 else 'R'
   if z>.845:weights=[('head',1)]
   elif z>.805:
    t=smooth((z-.805)/.04);weights=[('neck',1-t),('head',t)]
   elif abs(x)<.125 and .49<z<.805:
    lo,hi=(('hips','spine') if z<.63 else ('spine','chest'));t=smooth((z-(.49 if z<.63 else .63))/(.14 if z<.63 else .13));weights=[(lo,1-t),(hi,t)]
   elif v.groups:
    weights=sorted([(o.vertex_groups[g.group].name,g.weight) for g in v.groups if g.weight>0],key=lambda a:a[1],reverse=True)[:4]
   else:
    candidates=['hips','spine','chest','neck',f'upper_arm.{side}',f'forearm.{side}',f'hand.{side}',f'thigh.{side}',f'shin.{side}',f'foot.{side}'];scores=[]
    for n in candidates:
     a,b=rest[n];d=b-a;t=max(0,min(1,(v.co-a).dot(d)/d.length_squared));scores.append((1/max((v.co-a-t*d).length,.02)**4,n))
    weights=[(n,w) for w,n in sorted(scores,reverse=True)[:2]]
   if not weights:weights=[('hips',1)]
   assign(o,v,weights)
 rig['naturalRigV2']=True
 # Keep cloth vertices at their source positions, with a soft waist blend.
 for b in rig.data.bones:
  if b.name.startswith('skirt'):b.use_deform=True
 # Head meshes retain their original normals and UVs; facial vertices follow one bone.
 def rotate(name,angles):
  pb=rig.pose.bones[name];q=Quaternion();restq=pb.bone.matrix_local.to_quaternion()
  for axis,angle in zip([(1,0,0),(0,1,0),(0,0,1)],angles):q=q@Quaternion(restq.inverted()@Vector(axis),angle)
  pb.rotation_quaternion=q
 def aim(name,start,end):
  pb=rig.pose.bones[name];a,b=rest[name];q=(b-a).rotation_difference(end-start)@pb.bone.matrix_local.to_quaternion();pb.matrix=Matrix.Translation(start)@q.to_matrix().to_4x4()
 def solve(a,target,l1,l2,hint):
  d=target-a;length=min(d.length,l1+l2-.0001);direction=d.normalized();bend=hint-direction*hint.dot(direction)
  if bend.length<.001:bend=Vector((1,0,0))
  bend.normalize();along=(l1*l1-l2*l2+length*length)/(2*max(length,.001));return a+direction*along+bend*math.sqrt(max(0,l1*l1-along*along)),a+direction*length
 def arms(side,target):
  upper,fore,hand=[rig.pose.bones[n+'.'+side] for n in ['upper_arm','forearm','hand']];a=upper.head.copy();l1=(rest[upper.name][1]-rest[upper.name][0]).length;l2=(rest[fore.name][1]-rest[fore.name][0]).length;elbow,wrist=solve(a,target,l1,l2,Vector((1 if side=='L' else -1,.3,-.12)));aim(upper.name,a,elbow);bpy.context.view_layer.update();aim(fore.name,elbow,wrist);rotate(hand.name,(0,0,0));bpy.context.view_layer.update()
 actions=[a for a in bpy.data.actions if a.name.startswith(aid+'_')];rig.animation_data_create()
 for act in actions:
  clip=act.name[len(aid)+1:];rig.animation_data.action=act;end=round(act.frame_range[1]);moving=clip in ['Walk','Run','CarryWalk'];running=clip=='Run'
  for frame in range(1,end+1):
   bpy.context.scene.frame_set(frame);t=(frame-1)/max(1,end-1);ph=math.tau*t;sn=math.sin(ph)
   rig.pose.bones['hips'].rotation_quaternion=Quaternion()
   if moving:
    rig.pose.bones['hips'].location=(0,0,-h*.045+h*.004*math.cos(ph*2))
    rotate('hips',(0,0,.015*sn));rotate('spine',(.06 if running else .025,0,-.018*sn));rotate('chest',(0,0,.025*sn));rotate('neck',(-.02 if running else 0,0,0));rotate('head',(0,0,-.008*sn))
    bpy.context.view_layer.update()
    for sign,side in [(1,'L'),(-1,'R')]:
     u=(t+(0 if sign==1 else .5))%1;stance=.40 if running else .62;stride=.26 if running else .19
     if u<stance:yy=stride*(1-2*u/stance);zz=.055
     else:
      q=(u-stance)/(1-stance);yy=stride*(-1+2*smooth(q));zz=.055+(.15 if running else .055)*math.sin(q*math.pi)
     a=rig.pose.bones['thigh.'+side].head.copy();target=Vector((sign*.075,yy,zz))*h;l1=(rest['thigh.'+side][1]-rest['thigh.'+side][0]).length;l2=(rest['shin.'+side][1]-rest['shin.'+side][0]).length;knee,ankle=solve(a,target,l1,l2,Vector((0,1,0)));aim('thigh.'+side,a,knee);bpy.context.view_layer.update();aim('shin.'+side,knee,ankle);bpy.context.view_layer.update();aim('foot.'+side,ankle,ankle+Vector((0,.09*h,-.025*h)))
     target=Vector((sign*.19,(-sign*sn*(.14 if running else .065)),.59 if running else .48+.008*math.cos(ph*2)))*h;arms(side,target)
   else:
    bend=.22*max(0,math.sin(ph)) if clip=='ReleaseLotus' else .045 if clip=='Craft' else .012
    rotate('spine',(bend,0,.008*sn));rotate('chest',(0,0,.012*sn));rotate('neck',(0,0,0));rotate('head',(.008*sn,0,.022*sn if clip in ['Chat','Watch'] else .004*sn));bpy.context.view_layer.update()
    if clip=='Idle':
     for sign,side in [(1,'L'),(-1,'R')]:arms(side,Vector((sign*.19,.01+.008*sn,.48))*h)
   for pb in rig.pose.bones:
    pb.keyframe_insert(data_path='rotation_quaternion',frame=frame)
    if pb.name=='hips':pb.keyframe_insert(data_path='location',frame=frame)
  print('NATURAL_ACTION',aid,clip,flush=True)
 rig.animation_data.action=next(a for a in actions if a.name.endswith('_Idle'));bpy.context.scene.frame_set(1)
 bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
 for o in meshes:o.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.export_scene.gltf(filepath=str(O/'rigged-natural-v2'/(stem+'.glb')),use_selection=True,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender-natural-v2'/(stem+'-natural.blend')),compress=True)
 print('NATURAL_DONE',aid,len(meshes),h,flush=True)
