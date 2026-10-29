"""Editable, deterministic animation authoring. Original GLBs remain untouched.
Metres, Blender +Z up/+Y forward. Two-bone IK is baked to exportable FK.
"""
import bpy, json, math, numpy as np, sys
from pathlib import Path
from mathutils import Vector, Quaternion, Matrix
sys.path.insert(0,str(Path(__file__).parent))
from motion_retarget import apply_motion, kneel, MOTION

ROOT=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger')
OUT=ROOT/'outputs/full-city-production'; AUDIT=ROOT/'outputs/asset-audit'
catalog=json.loads((ROOT/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog']
selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
CLIPS={'Idle':MOTION['clips']['Idle']['duration'],'Walk':MOTION['clips']['Walk']['duration'],'Run':MOTION['clips']['Run']['duration'],'HoldLantern':3.2,'CarryWalk':MOTION['clips']['Walk']['duration'],
 'Chat':4.,'Craft':3.2,'SellFood':4.,'PourTea':4.,'Eat':4.,'Drink':4.,
 'PlayFlute':3.2,'Drum':1.6,'DragonDance':2.4,'StageDance':3.2,
 'ReleaseLotus':4.8,'SitPicnic':4.,'Drive':3.2,'Watch':4.}
report=[]
def smooth(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
def pulse(t,a,b,c,d):return smooth((t-a)/(b-a))-smooth((t-c)/(d-c))
def two_bone(a,target,l1,l2,hint):
 v=target-a;distance=min(v.length,l1+l2-.001);direction=v.normalized()
 bend=hint-direction*hint.dot(direction)
 if bend.length<.001:bend=Vector((0,1,0))
 bend.normalize();along=(l1*l1-l2*l2+distance*distance)/(2*max(distance,.001))
 middle=a+direction*along+bend*math.sqrt(max(0,l1*l1-along*along))
 return middle,a+direction*distance

for asset in catalog:
 aid=asset['id']
 if not aid.startswith('C') or selected and aid not in selected:continue
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(AUDIT/('desktop' if aid=='C01' else 'mobile')/(asset['stem']+'.glb')))
 meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for obj in meshes:
  transform=obj.matrix_world.copy();obj.parent=None;obj.matrix_world.identity();obj.data.transform(transform)
 for obj in list(bpy.context.scene.objects):
  if obj.type!='MESH':bpy.data.objects.remove(obj,do_unlink=True)
 h=max(v.co.z for obj in meshes for v in obj.data.vertices)
 long_robe=aid in ['C01','C04','C06','C07','C08','C09','C11','C14','C16','C17','C18','C19','C20','C21','C22']
 defs={'root':((0,0,0),(0,0,.12),None),'hips':((0,0,.46),(0,0,.57),'root'),
       'spine':((0,0,.57),(0,0,.69),'hips'),'chest':((0,0,.69),(0,0,.79),'spine'),
       'neck':((0,0,.79),(0,0,.87),'chest'),'head':((0,0,.87),(0,0,.99),'neck')}
 for sign,side in [(1,'L'),(-1,'R')]:
  defs.update({f'clavicle.{side}':((sign*.025,0,.79),(sign*.115,0,.79),'chest'),
   f'upper_arm.{side}':((sign*.115,0,.79),(sign*.20,0,.64),f'clavicle.{side}'),
   f'forearm.{side}':((sign*.20,0,.64),(sign*.27,.008,.50),f'upper_arm.{side}'),
   f'hand.{side}':((sign*.27,.008,.50),(sign*.29,.016,.455),f'forearm.{side}'),
   f'thigh.{side}':((sign*.075,0,.46),(sign*.075,.008,.25),'hips'),
   f'shin.{side}':((sign*.075,.008,.25),(sign*.075,0,.055),f'thigh.{side}'),
   f'foot.{side}':((sign*.075,0,.055),(sign*.075,.09,.025),f'shin.{side}'),
   f'toe.{side}':((sign*.075,.09,.025),(sign*.075,.135,.022),f'foot.{side}')})
  for n in range(5):
   x=sign*(.270+(n-2)*.010);y=.012+(n%2)*.007;z=.465+(n==0)*.015
   defs[f'finger{n}.01.{side}']=((x,y,z),(x+sign*.003,y+.003,z-.017),f'hand.{side}')
   defs[f'finger{n}.02.{side}']=((x+sign*.003,y+.003,z-.017),(x+sign*.005,y+.005,z-.032),f'finger{n}.01.{side}')
 for name,x,y in [('front',0,.085),('back',0,-.085),('left',.11,0),('right',-.11,0)]:
  defs['skirt.'+name]=((x,y,.46),(x*1.4,y*1.4,.17),'hips')
 # Diagnose the hand from its actual texture and mesh, instead of assuming all
 # characters share the same A-pose. C01 has much narrower arms than C12.
 hand_bounds={}
 for obj in meshes:
  if not obj.data.uv_layers.active:continue
  pts=np.array([list(v.co) for v in obj.data.vertices])/h;uv=np.zeros((len(pts),2))
  for loop in obj.data.loops:uv[loop.vertex_index]=obj.data.uv_layers.active.data[loop.index].uv
  bs=obj.data.materials[0].node_tree.nodes.get('Principled BSDF');link=next(iter(bs.inputs['Base Color'].links),None)
  if not link or not hasattr(link.from_node,'image'):continue
  image=link.from_node.image;pixels=np.array(image.pixels[:]).reshape(image.size[1],image.size[0],4)
  cc=pixels[np.clip((uv[:,1]*image.size[1]).astype(int),0,image.size[1]-1),np.clip((uv[:,0]*image.size[0]).astype(int),0,image.size[0]-1),:3]
  skin=(abs(pts[:,0])>.17)&(pts[:,2]>.40)&(pts[:,2]<.56)&(cc[:,0]>cc[:,1]*1.12)&(cc[:,1]>cc[:,2]*1.10)&(cc[:,0]>.25)
  for sign,side in [(1,'L'),(-1,'R')]:
   q=pts[skin&(pts[:,0]*sign>0)]
   if len(q)<12:continue
   q=q[abs(q[:,0])>np.quantile(abs(q[:,0]),.40)]
   lo=np.quantile(q,.01,axis=0)-np.array([.025,.018,.012]);hi=np.quantile(q,.99,axis=0)+np.array([.025,.018,.010]);hand_bounds[side]=(lo,hi)
   upper=q[q[:,2]>np.quantile(q[:,2],.78)];lower=q[q[:,2]<np.quantile(q[:,2],.24)]
   wrist=upper.mean(0);wrist[2]+=.007;end=lower.mean(0);end[2]-=.003
   elbow=defs[f'forearm.{side}'][0];defs[f'forearm.{side}']=(elbow,tuple(wrist),f'upper_arm.{side}');defs[f'hand.{side}']=(tuple(wrist),tuple(end),f'forearm.{side}')
 arm=bpy.data.armatures.new(aid+'_deform');rig=bpy.data.objects.new(aid+'_rig',arm)
 bpy.context.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT')
 for name,(head,tail,parent) in defs.items():
  bone=arm.edit_bones.new(name);bone.head=Vector(head)*h;bone.tail=Vector(tail)*h
  if parent:bone.parent=arm.edit_bones[parent]
 bpy.ops.object.mode_set(mode='OBJECT')
 for bone in arm.bones:bone.use_deform=bone.name!='root' and not bone.name.startswith('finger')
 rig['authoring']='CC BY Mannequiny body motion, target-length IK, cloth corrective and hand sockets'
 rig['nominalWalkSpeed']=1.65;rig['nominalRunSpeed']=4.6
 # Continuous regional envelopes prevent the old hard cuts across wide sleeves.
 def distance(p,name):
  a=np.array(defs[name][0]);b=np.array(defs[name][1]);v=b-a;t=np.clip(np.dot(p-a,v)/np.dot(v,v),0,1)
  return np.linalg.norm(p-(a+t*v))
 for obj in meshes:
  obj.name=aid+'_body';obj.vertex_groups.clear()
  # A shape for a folded robe keeps its continuous surface intact when kneeling.
  # Bones animate the body; this cloth correction shortens the skirt before hip descent.
  if long_robe:
   obj.shape_key_add(name='Basis');fold=obj.shape_key_add(name='KneelingRobe')
   for v in fold.data:
    x,y,z=v.co/h
    if z<.48:
     u=max(0,1-z/.48);v.co.z+=h*.28*u;v.co.x+=h*x*.30*u*u;v.co.y+=h*.08*u*u
   fold.value=0

  groups={n:obj.vertex_groups.new(name=n) for n in defs if n!='root'}
  mod=obj.modifiers.new('Smooth armature deformation','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True;obj.parent=rig
  for vertex in obj.data.vertices:
   p=np.array(vertex.co)/h;x,y,z=p;side='L' if x>=0 else 'R';ax=abs(x)
   in_hand=side in hand_bounds and np.all(p>=hand_bounds[side][0]) and np.all(p<=hand_bounds[side][1])
   if in_hand:names=[f'hand.{side}']
   elif z>.82:names=['head','neck','chest']
   elif z>.48:
    names=['hips','spine','chest','neck',f'clavicle.{side}',f'upper_arm.{side}',f'forearm.{side}',f'hand.{side}']
    # Generated finger geometry is not reliably separable: preserve the palm silhouette.
   elif ax>.22 and z>.40:
    names=[f'upper_arm.{side}',f'forearm.{side}',f'hand.{side}']
   else:
    names=['hips',f'thigh.{side}',f'shin.{side}',f'foot.{side}',f'toe.{side}']
    hem={'C01':.085,'C04':.10,'C07':.085,'C08':.085,'C09':.085,'C11':.15,'C14':.14,'C16':.085,'C17':.11,'C18':.12,'C19':.12,'C20':.12,'C21':.12,'C22':.12,'C02':.22,'C03':.32,'C10':.36,'C05':.30,'C06':.18,'C12':.35,'C13':.30,'C15':.22}.get(aid,.15)
    if (long_robe and z<.49) or hem<z<.49:names=['hips','skirt.front','skirt.back','skirt.left','skirt.right']
   values=[]
   for name in names:
    weight=1/max(distance(p,name),.015)**3.2
    if name.startswith(('upper_arm','forearm','hand','finger','clavicle')):weight*=.02+.98*smooth((ax-.105)/.085)
    elif name in ['hips','spine','chest','neck'] and z<.80:weight*=1-.94*smooth((ax-.14)/.09)
    if name.startswith('skirt'):weight*=3.5
    values.append((weight,name))
   values=sorted(values,reverse=True)[:4];total=sum(w for w,n in values)
   for w,n in values:groups[n].add([vertex.index],w/total,'REPLACE')
 rest={n:(Vector(a)*h,Vector(b)*h) for n,(a,b,_) in defs.items()}
 def rotate(name,angles):
  pb=rig.pose.bones[name];q=Quaternion()
  for axis,angle in zip([(1,0,0),(0,1,0),(0,0,1)],angles):
   local=pb.bone.matrix_local.to_quaternion().inverted()@Vector(axis);q=q@Quaternion(local,angle)
  pb.rotation_mode='QUATERNION';pb.rotation_quaternion=q
 def aim(name,start,end):
  pb=rig.pose.bones[name];a,b=rest[name];q=(b-a).rotation_difference(end-start)@pb.bone.matrix_local.to_quaternion()
  pb.matrix=Matrix.Translation(start)@q.to_matrix().to_4x4()
 def arms(side,target,gesture=0):
  sign=1 if side=='L' else -1
  shoulder=rig.pose.bones[f'upper_arm.{side}'].head.copy()
  l1=(rest[f'upper_arm.{side}'][1]-rest[f'upper_arm.{side}'][0]).length
  l2=(rest[f'forearm.{side}'][1]-rest[f'forearm.{side}'][0]).length
  elbow,wrist=two_bone(shoulder,Vector(target)*h,l1,l2,Vector((sign,.25,-.25)))
  aim(f'upper_arm.{side}',shoulder,elbow);bpy.context.view_layer.update();aim(f'forearm.{side}',elbow,wrist)
  rotate(f'hand.{side}',(gesture,0,sign*.06))
 def pose(clip,t):
  ph=math.tau*t;sn=math.sin(ph);cs=math.cos(ph);moving=clip in ['Walk','Run','CarryWalk'];running=clip=='Run'
  for pb in rig.pose.bones:pb.rotation_mode='QUATERNION';pb.rotation_quaternion=Quaternion();pb.location=(0,0,0);pb.scale=(1,1,1)
  rotate('spine',(.07 if running else .02 if moving else .012*sn,0,-.018*sn))
  rotate('chest',(0,0,.04*sn if moving else .018*math.sin(ph+.6)))
  rotate('head',(.01*sn,0,-.022*sn))
  rig.pose.bones['hips'].location.z=h*((.016 if running else .007)*(1-math.cos(2*ph)) if moving else .0015*sn)
  for sign,side in [(1,'L'),(-1,'R')]:
   rotate(f'upper_arm.{side}',(sign*sn*(.43 if running else .22) if moving else .025*sn,sign*.08,0))
   rotate(f'forearm.{side}',(.85 if running else .12,0,0))
   if moving:
    q=(t+(0 if sign==1 else .5))%1;stance=.39 if running else .60;stride=.34 if running else .23
    if q<stance:yy=stride*(1-2*q/stance);zz=.055
    else:
     u=(q-stance)/(1-stance);yy=stride*(-1+2*smooth(u));zz=.055+(.19 if running else .085)*math.sin(u*math.pi)
    bpy.context.view_layer.update();hip=rig.pose.bones[f'thigh.{side}'].head.copy();ankle=Vector((sign*.075,yy,zz))*h
    knee,ankle=two_bone(hip,ankle,(rest[f'thigh.{side}'][1]-rest[f'thigh.{side}'][0]).length,(rest[f'shin.{side}'][1]-rest[f'shin.{side}'][0]).length,Vector((0,1,0)))
    aim(f'thigh.{side}',hip,knee);bpy.context.view_layer.update();aim(f'shin.{side}',knee,ankle);bpy.context.view_layer.update()
    aim(f'foot.{side}',ankle,ankle+Vector((0,.09*h,-.03*h)))
   grip=clip in ['HoldLantern','CarryWalk','Craft','SellFood','PourTea','Eat','Drink','PlayFlute','Drum','DragonDance','Drive','ReleaseLotus']
   for finger in range(5):
    rotate(f'finger{finger}.01.{side}',((.45 if grip else .1),0,0));rotate(f'finger{finger}.02.{side}',((.55 if grip else .08),0,0))
  for n in ['front','back','left','right']:rotate('skirt.'+n,((.018 if running else .012)*sn if moving else .008*sn,0,0))
  bpy.context.view_layer.update()
  apply_motion(rig,rest,clip,t,h,aim)
  if clip in ['HoldLantern','CarryWalk']:arms('R',(-.19,.10,.62),.12)
  elif clip=='Chat':
   arms('R',(-.20,.12+.035*sn,.66+.035*cs));rotate('head',(.03*math.sin(ph*2),0,.055*sn))
  elif clip=='Craft':
   arms('L',(.075+.018*sn,.20,.61));arms('R',(-.07,.21+.03*cs,.62+.025*sn));rotate('spine',(.10,0,.025*sn))
  elif clip=='SellFood':
   reach=pulse(t,.08,.30,.55,.83);arms('R',(-.12,.14+.18*reach,.62-.06*reach));arms('L',(.16,.16,.63));rotate('head',(.06*reach,0,.06*sn))
  elif clip=='PourTea':
   reach=pulse(t,.10,.25,.65,.9);arms('R',(-.06,.19,.64+.07*reach),.55*reach);arms('L',(.12,.21,.61))
  elif clip in ['Eat','Drink','SitPicnic']:
   sip=pulse(t,.08,.32,.56,.83);arms('R',(-.115,.17,.61+.22*sip),-.2*sip);arms('L',(.12,.16,.59));rotate('head',(.06*sip,0,0))
  elif clip=='PlayFlute':
   arms('L',(.03,.17,.81),-.1);arms('R',(-.23,.18,.80),.08);rotate('spine',(0,.012*sn,.022*sn))
  elif clip=='Drum':
   arms('L',(.10,.19,.61+.09*(.5+.5*sn)),.2);arms('R',(-.10,.19,.61+.09*(.5-.5*sn)),.2)
  elif clip=='DragonDance':
   arms('L',(0,.30/h,.68),.2);arms('R',(0,.30/h,.59),.2);rotate('hips',(0,0,.025*sn))
  elif clip=='StageDance':
   arms('L',(.22,.03+.12*sn,.72+.13*cs));arms('R',(-.22,.03-.12*sn,.72-.13*cs));rotate('spine',(0,.05*sn,.08*sn))
  elif clip=='ReleaseLotus':
   bend=pulse(t,.06,.32,.58,.88);rotate('spine',(.40*bend,0,0));arms('R',(-.12,.18+.12*bend,.59-.17*bend));arms('L',(.12,.16+.12*bend,.59-.17*bend))
  elif clip=='Drive':
   arms('L',(.11,.20,.65+.008*sn));arms('R',(-.11,.20,.65+.008*sn))
  elif clip=='Watch':rotate('head',(.03*cs,0,.12*sn));arms('R',(-.21,.06,.57))
  if clip=='Drive':
   for side in ['L','R']:rotate('thigh.'+side,(math.pi/2,0,0));rotate('shin.'+side,(-math.pi/2,0,0))
   for n in ['front','back','left','right']:rotate('skirt.'+n,(1.25,0,0))
  if clip=='SitPicnic':
   kneel(rig,rest,h,aim)
   for n in ['front','back','left','right']:rotate('skirt.'+n,((.025 if long_robe else .7),0,0))
  bpy.context.view_layer.update()
 # Export clips share an identical bind skeleton; all paths are keyed to avoid pose leakage.
 for clip,duration in CLIPS.items():
  rig.animation_data_clear();frames=round(duration*24)
  for frame in range(frames+1):
   pose(clip,frame/frames)
   for pb in rig.pose.bones:
    pb.keyframe_insert(data_path='rotation_quaternion',frame=frame+1)
    if pb.name=='hips':pb.keyframe_insert(data_path='location',frame=frame+1)
  action=rig.animation_data.action;action.name=aid+'_'+clip;action.use_fake_user=True
  track=rig.animation_data.nla_tracks.new();track.name=clip;track.strips.new(clip,1,action);rig.animation_data.action=None
 # Clearing animation_data at each clip would discard preceding NLA references, so
 # the exporter finds the retained compatible actions through its action slots.
 rig.animation_data_clear();pose('Idle',0)
 rig.animation_data_create();rig.animation_data.action=next(a for a in bpy.data.actions if a.name==aid+'_Idle')
 bpy.context.scene.render.fps=24;bpy.context.scene.frame_end=116
 bpy.ops.export_scene.gltf(filepath=str(OUT/'rigged'/(asset['stem']+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'blender'/(asset['stem']+'-animated.blend')),compress=True)
 entry={'id':aid,'bones':len(arm.bones),'clips':CLIPS,'height':h,'handBounds':{k:[a.tolist(),b.tolist()] for k,(a,b) in hand_bounds.items()},'vertices':sum(len(o.data.vertices) for o in meshes),'motionSource':'Mannequiny CC BY 4.0 – GDQuest, Luciano Muñoz and contributors; rest-axis retargeting and target-length leg IK','method':'Continuous four-influence weights, skirt controls and baked two-bone IK. Finger guides are non-deforming: the supplied dense generated meshes do not reliably isolate individual fingers. Long robes use dedicated skirt panels rather than leg weights.'}
 report.append(entry);(OUT/'reports/character-animation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print('ANIMATED',aid,entry['bones'],flush=True)
