import bpy,math,json,random
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';P=R/'prototypes/linan-greybox/dist/art-slice';spec=json.loads((P/'scene.json').read_text());assets=json.loads((P/'assets.json').read_text());bpy.ops.wm.read_factory_settings(use_empty=True);libs={}
def xyz(v):return (v[0],-v[2],v[1])
def library(aid):
 if aid in libs:return libs[aid]
 a=assets[aid];path=O/('rigged' if aid.startswith('C') else 'web-lod' if aid in ['N01','N02','N03'] else 'mobile' if aid.startswith('N') or aid in ['B01','B02','B03'] else 'runtime')/f"{a['stem']}.glb";before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(path));new=set(bpy.context.scene.objects)-before;col=bpy.data.collections.new(a['stem']+'_library')
 for obj in new:
  if aid.startswith('C') and obj.type=='MESH' and obj.name.startswith('Icosphere'):obj.hide_render=True;obj.hide_viewport=True
  for c in list(obj.users_collection):c.objects.unlink(obj)
  col.objects.link(obj)
  if obj.type=='ARMATURE' and obj.animation_data:
   ad=obj.animation_data;desired='Work' if aid=='C02' else 'Idle';chosen=next((st for tr in ad.nla_tracks for st in tr.strips if desired in st.action.name),None)
   for tr in ad.nla_tracks:tr.mute=True
   if chosen:ad.action=chosen.action;ad.action_slot=chosen.action_slot
  if aid.startswith('L') and obj.type=='MESH':
   for mat in obj.data.materials:
    if not mat.use_nodes:continue
    bs=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if bs:
     bs.inputs['Emission Color'].default_value=(1,.35,.07,1);bs.inputs['Emission Strength'].default_value=2
     link=next(iter(bs.inputs['Base Color'].links),None)
     if link:mat.node_tree.links.new(link.from_socket,bs.inputs['Emission Color'])
 libs[aid]=col;return col
def inst(aid,pos,yaw=0,scale=1,name=None):
 col=library(aid);o=bpy.data.objects.new(name or aid,None);o.instance_type='COLLECTION';o.instance_collection=col;bpy.context.scene.collection.objects.link(o);o.location=xyz(pos);o.rotation_euler.z=yaw;o.scale=(scale,)*3;o['asset_id']=aid;return o
def material(name,color,emission=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=.85
 if emission:b.inputs['Emission Color'].default_value=(*color,1);b.inputs['Emission Strength'].default_value=emission
 return m
def box(name,pos,size,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz(pos));o=bpy.context.object;o.name=name;o.scale=(size[0],size[2],size[1]);o.data.materials.append(mat);return o
def beam(a,b,r=.025):
 aa=Vector(xyz(a));bb=Vector(xyz(b));d=bb-aa;bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=r,depth=d.length,location=(aa+bb)/2);o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(wood);return o
wood=material('Warm timber',(.15,.075,.03));earth=material('Grass verge',(.055,.10,.055));box('Verge ground',[0,-.22,3],[68,.3,50],earth);box('North bank ground',[0,-.22,-60],[90,.3,37],earth)
placed=[]
for row in spec['instances']:placed.append(inst(row['asset'],row['position'],row['yaw'],row['scale']))
bpy.context.scene.frame_set(1);bpy.context.view_layer.update()
boy=next(o for o in placed if o.get('asset_id')=='C05');fish=next(o for o in placed if o.get('asset_id')=='L03' and abs(o.location.x+3.8)<.01);rig=next(o for o in boy.instance_collection.objects if o.type=='ARMATURE');bone=rig.pose.bones.get('hand.R')
if bone:
 point=boy.matrix_world@rig.matrix_world@bone.matrix.translation;fish.location=point-Vector((0,0,assets['L03']['dimensions'][1]*.65));fish['attachment']='C05 hand.R at frame 1; web version follows animated bone.'
for z in [i*2.5-18.75 for i in range(19)]:
 for x in [-3.75,-1.25,1.25,3.75]:
  o=inst('E01',[x,-.04,z]);o.scale=(.251,.251,.08)
for z in [-22.4,-41.6]:
 for sign in [-1,1]:
  for i in range(9):inst('E04',[sign*(6.35+i*(assets['E04']['dimensions'][0]-.04)),-2.1,z],math.pi if z<-30 else 0)
for sign in [-1,1]:
 for i in range(16):inst('E05',[sign*(5+i*(assets['E05']['dimensions'][0]-.06)),0,-22.3])
for row in spec['instances']:
 if row['asset'].startswith('L') and row['asset'] not in ['L05','L08'] and row['position'][1]>2:
  x,y,z=row['position'];top=y+assets[row['asset']]['dimensions'][1];anchor=[x+(-1 if x<0 else 1)*1.4,top+.18,z];beam([x,top,z],anchor);beam([anchor[0],.02,anchor[2]],anchor,.04)
beam([-5.2,2.45,-4.6],[-5.2,2.45,1.6],.035)
for z in [-4.6,1.6]:beam([-5.2,.02,z],[-5.2,2.45,z],.04)
for row in spec['instances']:
 if row['asset'] in ['L03','L06','L07'] and row['position'][0]==-5.2:
  x,y,z=row['position'];beam([x,y+assets[row['asset']]['dimensions'][1],z],[x,2.45,z],.008)
inst('C01',[0,0,10],name='C01_player_preview')
# Geometry is ordinary editable Blender mesh, without an add-on dependency.
random.seed(7654);verts=[];faces=[]
for i in range(2200):
 x=random.choice([-1,1])*(5.1+random.random()*14);z=-20+random.random()*48
 if 7<abs(x)<15 and -20<z<18:continue
 h=.08+random.random()*.18;idx=len(verts);verts.extend([xyz([x-.025,.01,z]),xyz([x+.025,.01,z]),xyz([x,h,z+.02])]);faces.append((idx,idx+1,idx+2))
m=bpy.data.meshes.new('Grass blade geometry');m.from_pydata(verts,[],faces);m.materials.append(material('Grass blades',(.09,.17,.07)));o=bpy.data.objects.new('Verge grass — roads and river excluded',m);bpy.context.scene.collection.objects.link(o)
water=material('River water',(.035,.11,.15));bs=water.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.22;bs.inputs['Metallic'].default_value=.45;noise=water.node_tree.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=4;noise.inputs['Detail'].default_value=2;bump=water.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.06;water.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);water.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal']);box('River surface',[0,-.73,-32],[100,.02,19.2],water)
for x,z,power in [(-5,-2,500),(5,0,450),(-5,6,350),(5,-9,350)]:
 d=bpy.data.lights.new('Lantern warm fill','AREA');d.energy=power;d.color=(1,.48,.17);d.shape='DISK';d.size=5;o=bpy.data.objects.new('Lantern warm fill',d);bpy.context.scene.collection.objects.link(o);o.location=xyz((x,4,z))
d=bpy.data.lights.new('Moon','SUN');d.energy=1.5;d.color=(.53,.70,1);d.angle=.09;o=bpy.data.objects.new('Moon',d);bpy.context.scene.collection.objects.link(o);o.rotation_euler=(.45,-.35,-.4)
# Exterior image supplied by the earlier environment-reference work.
bpy.ops.mesh.primitive_plane_add(size=2,location=(0,100,20));o=bpy.context.object;o.name='Northern city backdrop';o.scale=(90,27.5,1);o.rotation_euler.x=math.pi/2;mat=bpy.data.materials.new('Northern city image');mat.use_nodes=True;nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');tex=nt.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(R/'prototypes/linan-greybox/environment/textures/city-north-night.png'));tex.image.pack();nt.links.new(tex.outputs['Color'],bs.inputs['Base Color']);nt.links.new(tex.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.3;o.data.materials.append(mat)
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('Linan night');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.075,.13,.22,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45;scene.unit_settings.system='METRIC';scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=16;scene.cycles.use_denoising=True;scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG'
d=bpy.data.cameras.new('Third-person art camera');cam=bpy.data.objects.new('Third-person art camera',d);scene.collection.objects.link(cam);scene.camera=cam;cam.location=xyz([math.sin(.25)*10.5,6.2,10+math.cos(.25)*10.5]);target=Vector(xyz([0,1.25,10]));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=39;scene.frame_set(1)
readme=bpy.data.texts.new('READ_ME');readme.write('Lantern Street art slice. All buildings, people and lanterns are imported GLB derivatives, arranged at metre scale. Libraries use collection instancing. Editable grass and procedural river materials are included. Character rigs and four baseline actions are imported; these are prototype skin weights, not final animation approval. Northern exterior image is packed. This is one art slice, not the full city.');bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-lantern-street.blend'),compress=True)
scene.render.filepath=str(O/'renders/lantern-street-blender.png');bpy.ops.render.render(write_still=True);print('ART_SLICE_SAVED',flush=True)
