"""Non-destructive, dedicated seiza meshes for permanently seated NPCs."""
import bpy,math,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';catalog={a['id']:a for a in json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog']};report=[];(O/'seated-natural-v2').mkdir(exist_ok=True);(O/'blender-seated-natural-v2').mkdir(exist_ok=True)
def smooth(v):v=max(0,min(1,v));return v*v*(3-2*v)
for aid in ['C07','C08','C10','C11']:
 stem=catalog[aid]['stem'];bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(O/'rigged-natural-v2'/(stem+'.glb')));rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers)];h=max(v.co.z for o in meshes for v in o.data.vertices);long=aid!='C10';rig.animation_data_clear()
 for bone in rig.pose.bones:bone.rotation_mode='QUATERNION';bone.rotation_quaternion=(1,0,0,0);bone.location=(0,0,0);bone.scale=(1,1,1)
 def fold(p):
  x,y,z=p/h
  if z>=.5:return Vector((x,y,z-.28))*h
  if long:
   u=max(0,min(1,(z-.098)/.402));return Vector((x*(1+.25*(1-u)),y*.8+.14*(1-u),.22*u))*h
  if z>=.46:return Vector((x,y,z-.28))*h
  if z>=.25:
   t=(.46-z)/.21;cy=.18*t;cz=.18*(1-t)+.04*t;ny=.614;nz=.789
  elif z>=.055:
   t=(.25-z)/.195;cy=.18*(1-t)-.045*t;cz=.04*(1-t)+.055*t;ny=-.0665;nz=-.998
  else:return Vector((x,-.045-y,max(0,z*.55)))*h
  return Vector((x,cy+y*ny,max(0,cz+y*nz)))*h
 for obj in meshes:
  if obj.data.shape_keys:obj.shape_key_clear()
  for v in obj.data.vertices:
   original=v.co.copy();x,y,z=original/h;factor=1 if z<.4 else (1-smooth((abs(x)-.14)/.08))*(1-smooth((z-.46)/.04));upper=original-Vector((0,0,.28*h));v.co=upper.lerp(fold(original),factor)
   if factor>0:
    weights={obj.vertex_groups[g.group].name:g.weight*(1-factor) for g in v.groups};weights['hips']=weights.get('hips',0)+factor
    for group in obj.vertex_groups:group.remove([v.index])
    for name,w in weights.items():
     if w>1e-7:(obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)).add([v.index],w,'REPLACE')
  # Original upper-body and facial normals remain intact.
  obj.data.update()
 # Upper-body rest axes stay unchanged. Lower guide bones are retained for editability;
 # folded clothing is bound to the pelvis and does not inherit a second leg fold.
 bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 for b in rig.data.edit_bones:
  if b.name=='root':continue
  b.head.z-=.28*h;b.tail.z-=.28*h
 bpy.ops.object.mode_set(mode='OBJECT')
 old=next((a for a in bpy.data.actions if a.name.startswith(aid+'_SitPicnic')),None)
 if old:old.name='Archived_'+aid+'_SitPicnic'
 action=next(a for a in bpy.data.actions if a.name.startswith(aid+'_Eat')).copy();action.name=aid+'_SitPicnic';action.use_fake_user=True;rig.animation_data_create();rig.animation_data.action=action;rig.animation_data.action_slot=action.slots[0];bpy.context.scene.frame_set(1)
 for obj in bpy.context.scene.objects:
  if obj.type=='MESH' and obj not in meshes:obj.hide_render=True;obj.hide_viewport=True
 bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
 for obj in meshes:obj.select_set(True)
 modes={i.identifier for i in bpy.ops.export_scene.gltf.get_rna_type().properties['export_animation_mode'].enum_items};mode='ACTIVE_ACTIONS' if 'ACTIVE_ACTIONS' in modes else 'ACTIONS'
 bpy.ops.export_scene.gltf(filepath=str(O/'seated-natural-v2'/(aid+'-kneeling.glb')),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode=mode,export_skins=True,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender-seated-natural-v2'/(stem+'-kneeling.blend')),compress=True);report.append({'id':aid,'sourcePreserved':True,'method':'Dedicated folded lower mesh; original upper-body Eat motion; pelvis remains fixed at mat level','meshFloor':min(v.co.z for o in meshes for v in o.data.vertices),'height':h-.28*h,'exportMode':mode});print('SEATED_VARIANT',aid,mode,flush=True)
(O/'reports/seated-natural-v2.json').write_text(json.dumps(report,indent=2))
