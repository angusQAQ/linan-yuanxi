"""Retarget CC BY 4.0 Mannequiny motion using absolute limb directions.
T-pose to A-pose offsets are resolved explicitly; leg lengths remain the target's.
"""
import bpy,json,math
from pathlib import Path
from mathutils import Quaternion,Vector,Matrix
MOTION=json.loads((Path(__file__).parent/'open-motion.json').read_text())
def solve(a,target,l1,l2):
 v=target-a;d=min(v.length,l1+l2-.002);direction=v.normalized();hint=Vector((0,1,0));bend=hint-direction*hint.dot(direction)
 if bend.length<.001:bend=Vector((1,0,0))
 bend.normalize();along=(l1*l1-l2*l2+d*d)/(2*max(d,.001));return a+direction*along+bend*math.sqrt(max(0,l1*l1-along*along)),a+direction*d
def apply_motion(rig,rest,clip,t,h,aim):
 name='Walk' if clip=='CarryWalk' else clip if clip in ['Walk','Run','Idle'] else 'Idle'
 data=MOTION['clips'][name];frames=data['samples'];position=t*(len(frames)-1);index=min(len(frames)-1,int(position));blend=position-index;a=frames[index];b=frames[min(index+1,len(frames)-1)];sample={'orientations':{k:list(Quaternion(a['orientations'][k]).slerp(Quaternion(b['orientations'][k]),blend)) for k in a['orientations']},'positions':{k:list(Vector(a['positions'][k]).lerp(Vector(b['positions'][k]),blend)) for k in a['positions']}};moving=name in ['Walk','Run']
 mapped=list(sample['orientations'])
 if not moving:mapped=[n for n in mapped if n in ['spine','chest','neck','head']]
 restHips=Vector(MOTION['restPositions']['hips']);p=Vector(sample['positions']['hips']);delta=(p-restHips)*h
 rig.pose.bones['hips'].location=(delta.x*.45,delta.y*.40,delta.z*.65) if moving else (0,0,0)
 targets={}
 if moving:
  hipZ=rest['hips'][0].z+rig.pose.bones['hips'].location.z;limits=[]
  for sign,side in [(1,'L'),(-1,'R')]:
   key='foot.'+side;pos=Vector(sample['positions'][key]);base=Vector(MOTION['restPositions'][key]);minimum=min(f['positions'][key][2] for f in frames)
   target=Vector((sign*.075*h+(pos.x-base.x)*h*.55,(pos.y-base.y)*h*.80,.055*h+max(0,pos.z-minimum)*h*.85));targets[side]=(target,pos.z-minimum<.025)
   if targets[side][1]:
    l1=(rest['thigh.'+side][1]-rest['thigh.'+side][0]).length;l2=(rest['shin.'+side][1]-rest['shin.'+side][0]).length;horizontal=math.hypot(target.y,target.x-sign*.075*h)
    limits.append(target.z+math.sqrt(max(.01,(l1+l2-.012)**2-horizontal**2)))
  if limits:rig.pose.bones['hips'].location.z=min(hipZ,min(limits))-rest['hips'][0].z
 bpy.context.view_layer.update()
 for boneName in mapped:
  if boneName not in rig.pose.bones:continue
  pb=rig.pose.bones[boneName];source=Quaternion(sample['orientations'][boneName]);sourceRest=Quaternion(MOTION['restRotations'][boneName]);targetRest=pb.bone.matrix_local.to_quaternion()
  direction=source@Vector((0,1,0));sourceSwing=(sourceRest@Vector((0,1,0))).rotation_difference(direction)@sourceRest;twist=source@sourceSwing.inverted()
  target=twist@(targetRest@Vector((0,1,0))).rotation_difference(direction)@targetRest
  # Source stylised robot arm swings are too large for wide Song sleeves.
  if boneName.startswith(('upper_arm','clavicle')):target=targetRest.slerp(target,.42 if name=='Run' else .55)
  if boneName.startswith('forearm'):target=targetRest.slerp(target,.60 if name=='Run' else .65)
  head=pb.head.copy();pb.matrix=Matrix.Translation(head)@target.to_matrix().to_4x4();bpy.context.view_layer.update()
 if moving:
  for side,(target,stance) in targets.items():
   hip=rig.pose.bones['thigh.'+side].head.copy();l1=(rest['thigh.'+side][1]-rest['thigh.'+side][0]).length;l2=(rest['shin.'+side][1]-rest['shin.'+side][0]).length;knee,ankle=solve(hip,target,l1,l2)
   aim('thigh.'+side,hip,knee);bpy.context.view_layer.update();aim('shin.'+side,knee,ankle);bpy.context.view_layer.update()
   if stance:aim('foot.'+side,ankle,ankle+Vector((0,.09*h,-.03*h)))
   else:
    pb=rig.pose.bones['foot.'+side];source=Quaternion(sample['orientations']['foot.'+side]);sourceRest=Quaternion(MOTION['restRotations']['foot.'+side]);delta=source@sourceRest.inverted();pb.matrix=Matrix.Translation(ankle)@(delta@pb.bone.matrix_local.to_quaternion()).to_matrix().to_4x4()
 bpy.context.view_layer.update()

def kneel(rig,rest,h,aim):
 rig.pose.bones['hips'].location=(0,0,-.28*h);bpy.context.view_layer.update()
 for sign,side in [(1,'L'),(-1,'R')]:
  hip=rig.pose.bones['thigh.'+side].head.copy();target=Vector((sign*.075*h,-.045*h,.055*h));l1=(rest['thigh.'+side][1]-rest['thigh.'+side][0]).length;l2=(rest['shin.'+side][1]-rest['shin.'+side][0]).length;knee,ankle=solve(hip,target,l1,l2)
  aim('thigh.'+side,hip,knee);bpy.context.view_layer.update();aim('shin.'+side,knee,ankle);bpy.context.view_layer.update()
  pb=rig.pose.bones['foot.'+side];q=Quaternion((0,0,1),math.pi)@pb.bone.matrix_local.to_quaternion();pb.matrix=Matrix.Translation(ankle)@q.to_matrix().to_4x4()
 bpy.context.view_layer.update()
