import bpy,json,math,numpy as np
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';catalog={a['id']:a for a in json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog']};bpy.ops.wm.read_factory_settings(use_empty=True);libs={};sockets={}
def xyz(p):return Vector((p[0],-p[2],p[1]))
def library(aid,clip=None):
 key=(aid,clip)
 if key in libs:return libs[key]
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/('rigged' if aid.startswith('C') else 'mobile')/f"{catalog[aid]['stem']}.glb"));new=set(bpy.context.scene.objects)-before;bpy.context.view_layer.update();col=bpy.data.collections.new(aid+'_'+str(clip)+'_library')
 points=[]
 for obj in new:
  if aid.startswith('C') and obj.type=='MESH' and obj.name.startswith('Icosphere'):obj.hide_render=True;obj.hide_viewport=True
  if obj.type=='MESH':points.extend([obj.matrix_world@v.co for v in obj.data.vertices])
  if obj.type=='ARMATURE' and obj.animation_data:
   ad=obj.animation_data;chosen=next((st for tr in ad.nla_tracks for st in tr.strips if clip and clip in st.action.name),None)
   for tr in ad.nla_tracks:tr.mute=True
   if chosen:ad.action=chosen.action;ad.action_slot=chosen.action_slot
  for c in list(obj.users_collection):c.objects.unlink(obj)
  col.objects.link(obj)
 if aid in ['L09','L10','L11']:
  p=np.array(points);ys=p[:,1];lo=ys.min();hi=ys.max();front=p[ys>hi-(hi-lo)*.035];back=p[ys<lo+(hi-lo)*.035]
  def center(q):return [(float(q[:,k].min())+float(q[:,k].max()))/2 for k in range(3)]
  f=center(front);b=center(back);f[1]=float(hi);b[1]=float(lo);sockets[aid]={'join_front':list(xyz([f[0],f[2],-f[1]])),'blenderFront':f,'blenderBack':b,'join_back':[b[0],b[2],-b[1]],'method':'End section bounding centre, sampled within 3.5 percent of length.'}
 libs[key]=col;return col
def place(aid,pos,clip=None,name=None):
 col=library(aid,clip);o=bpy.data.objects.new(name or aid,None);bpy.context.scene.collection.objects.link(o);o.instance_type='COLLECTION';o.instance_collection=col;o.location=xyz(pos);o['asset_id']=aid;return o
def mat(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*c,1);return m
red=mat('Red fabric joint',(.65,.075,.025));gold=mat('Gold seam binding',(.65,.4,.08));wood=mat('Shaft wood',(.17,.08,.025));rope=mat('Dark reins',(.07,.035,.012))
def pipe(name,points,radius,material):
 data=bpy.data.curves.new(name,'CURVE');data.dimensions='3D';data.bevel_depth=radius;data.bevel_resolution=3;s=data.splines.new('BEZIER');s.bezier_points.add(len(points)-1)
 for p,c in zip(s.bezier_points,points):p.co=xyz(c);p.handle_left_type=p.handle_right_type='AUTO'
 o=bpy.data.objects.new(name,data);bpy.context.scene.collection.objects.link(o);data.materials.append(material);return o
def socket(name,p):
 o=bpy.data.objects.new(name,None);bpy.context.scene.collection.objects.link(o);o.location=xyz(p);o.empty_display_type='SPHERE';o.empty_display_size=.08;o['socket']=True;return o
# Dragon body joins use measured end-section centres, not nominal bounding-box midpoints.
col=library('L10');f=np.array(sockets['L10']['blenderFront']);b=np.array(sockets['L10']['blenderBack']);fG=np.array([f[0],f[2],-f[1]]);bG=np.array([b[0],b[2],-b[1]]);segment=bG-fG;origin=np.array([0,2.35,0]);joints=[]
for j in range(6):
 pos=origin+j*segment;place('L10',pos.tolist(),name='L10_segment_'+str(j+1));join=pos+fG;socket('dragon_join_'+str(j),join);joints.append(join.tolist())
 if j:
  # An overlapping sleeve conceals the small differences between generated end profiles.
  centre=join;pipe('Fabric overlap sleeve '+str(j),[(centre+np.array([0,0,-.09])).tolist(),(centre+np.array([0,0,.09])).tolist()],.50,red)
 dancer=place('C12',[pos[0],0,pos[2]],'Work',name='C12_pole_holder_'+str(j+1));place('P16',[pos[0],.03,pos[2]-.30],name='P16_support_'+str(j+1))
# Tail opening is canonical -Z. Align its measured front to the last body back.
library('L11');tf=np.array(sockets['L11']['blenderFront']);tf=np.array([tf[0],tf[2],-tf[1]]);last=origin+5*segment+bG;tailOrigin=last-tf;place('L11',tailOrigin.tolist());pipe('Tail overlap sleeve',[(last+np.array([0,0,-.1])).tolist(),(last+np.array([0,0,.1])).tolist()],.49,red)
# The head neck points downward; a curved cloth neck turns into the horizontal body.
head=place('L09',[0,2.65,float(fG[2]-1.35)]);first=origin+fG;headNeck=np.array([0,2.7,float(fG[2]-1.35)+.25]);pipe('Curved head neck connector',[headNeck.tolist(),[0,2.65,float(fG[2]-.7)],first.tolist()],.39,red);socket('Head neck to body',first);place('C12',[0,0,float(fG[2]-1)],'Work');place('P16',[0,.1,float(fG[2]-1)-.30])
# Carriage: built-in wheels are retained, the spare V02 is displayed separately.
cartOrigin=np.array([9,0,3]);cart=place('V01',cartOrigin.tolist());horseOrigin=cartOrigin+np.array([0,0,-3.0]);place('V03',horseOrigin.tolist());seat=cartOrigin+np.array([0,.86,-.28]);driverRoot=seat-np.array([0,.9,0]);place('C15',driverRoot.tolist(),'Sit');socket('Carriage driver seat',seat);place('V02',[12,0,4],name='V02_spare_not_duplicated_on_cart')
for sign in [-1,1]:
 pipe('Connected shaft '+str(sign),[(cartOrigin+np.array([sign*.34,.57,-1.4])).tolist(),(horseOrigin+np.array([sign*.30,.80,.25])).tolist()],.035,wood)
 pipe('Rein '+str(sign),[(seat+np.array([sign*.22,.22,-.2])).tolist(),(horseOrigin+np.array([sign*.24,1.25,-.75])).tolist()],.012,rope)
# Handheld instrument preview. Transverse bamboo flute remains an art interpretation issue.
place('C14',[-5,0,3],'Work');place('P12',[-5,1.02,2.75]);socket('Flute centre between hands',[-5,1.02,2.75])
(O/'work/assembly-sockets.json').write_text(json.dumps({'dragon':sockets,'joints':joints,'bodySocketCoincidenceMaxMeters':float(max(np.linalg.norm((origin+(j-1)*segment+bG)-(origin+j*segment+fG)) for j in range(1,6))),'vehicle':{'driverSeat':seat.tolist(),'horseOrigin':horseOrigin.tolist(),'builtInWheels':True,'extraV02WheelsOnCart':0},'poseReview':'Basic Sit and Work clips; final hand/seat cloth deformation and performance choreography still require animation polish.'},ensure_ascii=False,indent=2))
scene=bpy.context.scene;scene.frame_set(1);scene.unit_settings.system='METRIC';scene.world=bpy.data.worlds.new('Neutral assembly world');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.16,.18,.21,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.7
for pos in [(-8,-8,15),(12,8,14)]:
 d=bpy.data.lights.new('Assembly softbox','AREA');d.energy=1800;d.size=9;o=bpy.data.objects.new('Assembly softbox',d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((2,-5,2))-o.location).to_track_quat('-Z','Y').to_euler()
d=bpy.data.cameras.new('Assembly camera');cam=bpy.data.objects.new('Assembly camera',d);scene.collection.objects.link(cam);scene.camera=cam;cam.location=(22,-22,17);target=Vector((3,-5,2));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=27;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=12;scene.cycles.use_denoising=True;scene.render.resolution_x=1280;scene.render.resolution_y=800;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-assembly-checks.blend'),compress=True);scene.render.filepath=str(O/'renders/assembly-checks.png');bpy.ops.render.render(write_still=True);print('ASSEMBLIES_SAVED',flush=True)
