import bpy,math,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';catalog={a['id']:a for a in json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog']}
for aid,clip,frame in [('C01','Walk',8),('C01','Run',8),('C02','Craft',15),('C12','DragonDance',12),('C14','PlayFlute',15),('C15','Drive',8),('C07','SitPicnic',38),('C18','SellFood',30)]:
 bpy.ops.wm.open_mainfile(filepath=str(O/'blender-repaired'/(catalog[aid]['stem']+'-animated.blend')));rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');ad=rig.animation_data
 for t in ad.nla_tracks:t.mute=True
 action=bpy.data.actions[aid+'_'+clip];ad.action=action;ad.action_slot=action.slots[0];scene=bpy.context.scene;scene.frame_set(frame);
 for obj in scene.objects:
  if obj.type=='MESH' and obj.data.shape_keys and 'KneelingRobe' in obj.data.shape_keys.key_blocks:obj.data.shape_keys.key_blocks['KneelingRobe'].value=1 if clip=='SitPicnic' else 0
 scene.world=bpy.data.worlds.new('檢查背景');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.19,.23,.26,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.7
 for pos in [(3,4,5),(-3,-2,3)]:
  data=bpy.data.lights.new('柔光','AREA');data.energy=220;data.size=4;obj=bpy.data.objects.new('柔光',data);scene.collection.objects.link(obj);obj.location=pos;obj.rotation_euler=(Vector((0,0,.8))-obj.location).to_track_quat('-Z','Y').to_euler()
 data=bpy.data.cameras.new('姿勢檢查');cam=bpy.data.objects.new('姿勢檢查',data);scene.collection.objects.link(cam);cam.location=(2,5,2.2);cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler();data.type='ORTHO';data.ortho_scale=2.2;scene.camera=cam;scene.render.engine='CYCLES';scene.cycles.samples=6;scene.render.resolution_x=360;scene.render.resolution_y=420;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX';scene.render.filepath=str(O/'renders'/('verified-'+aid+'-'+clip+'.png'));bpy.ops.render.render(write_still=True);print('CHECK_RENDER',aid,clip,flush=True)
