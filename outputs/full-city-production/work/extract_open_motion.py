import bpy,json,math
from pathlib import Path
from mathutils import Quaternion,Vector
O=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger/outputs/full-city-production');bpy.ops.wm.open_mainfile(filepath=str(O/'work/mannequiny-0.4.0.blend'));rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');scene=bpy.context.scene
for track in rig.animation_data.nla_tracks:track.mute=True
print('FPS',scene.render.fps,'rootTransform',rig.matrix_world,flush=True)
for name in ['pelvis','head','foot.l','upperarm.l']:
 b=rig.data.bones[name];print('REST',name,list(rig.matrix_world@b.head_local),list(rig.matrix_world@b.tail_local),flush=True)
# Make canonical +Y forward from the anatomical toe direction, then assign sides
# by spatial position so differing Blender naming conventions cannot mirror a limb.
foot=rig.data.bones['foot.l'];footVector=rig.matrix_world.to_3x3()@(foot.tail_local-foot.head_local);align=Quaternion((0,0,1),math.pi if footVector.y<0 else 0)
h=max((rig.matrix_world@b.tail_local).z for b in rig.data.bones);mapping={'hips':'pelvis','spine':'spine_01','chest':'spine_02','neck':'neck_01','head':'head'}
for side,sign in [('L',1),('R',-1)]:
 suffix=next(s for s in ['l','r'] if (align@(rig.matrix_world@rig.data.bones['thigh.'+s].head_local)).x*sign>0)
 for target,src in [('clavicle','clavicle'),('upper_arm','upperarm'),('forearm','lowerarm'),('hand','hand'),('thigh','thigh'),('shin','calf'),('foot','foot'),('toe','ball')]:mapping[target+'.'+side]=src+'.'+suffix
rest={n:(rig.matrix_world@rig.data.bones[s].matrix_local).to_quaternion().normalized() for n,s in mapping.items()};restPos={n:list((align@(rig.matrix_world@rig.data.bones[s].head_local))/h) for n,s in mapping.items()};result={'author':'GDQuest, Luciano Muñoz and contributors','source':'https://github.com/gdquest-demos/godot-3d-mannequin/releases/tag/v0.4.0','license':'CC BY 4.0','height':h,'mapping':mapping,'restPositions':restPos,'restRotations':{n:list(align@q) for n,q in rest.items()},'clips':{}}
for label,source in [('Idle','idle'),('Walk','walk'),('Run','run')]:
 action=bpy.data.actions[source];rig.animation_data.action=action;rig.animation_data.action_slot=action.slots[0];lo,hi=map(int,action.frame_range);frames=[]
 for frame in range(lo,hi+1):
  scene.frame_set(frame);bpy.context.view_layer.update();sample={'rotations':{},'orientations':{},'positions':{}}
  for name,src in mapping.items():
   pb=rig.pose.bones[src];world=rig.matrix_world@pb.matrix;delta=align@(world.to_quaternion().normalized()@rest[name].inverted())@align.inverted();sample['rotations'][name]=list(delta);sample['orientations'][name]=list(align@world.to_quaternion().normalized());sample['positions'][name]=list((align@world.translation)/h)
  frames.append(sample)
 result['clips'][label]={'duration':(hi-lo)/scene.render.fps,'samples':frames}
(O/'work/open-motion.json').write_text(json.dumps(result,separators=(',',':')));print('OPEN_MOTION_READY',[(k,v['duration']) for k,v in result['clips'].items()],flush=True)
