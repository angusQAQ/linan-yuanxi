"""Editable city master: linked geometry, independent actor rigs, unchanged originals."""
import bpy,json,math
from pathlib import Path
from mathutils import Vector,Matrix
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';D=R/'prototypes/linan-greybox/dist/full-city';L=json.loads((D/'layout.json').read_text());A=json.loads((D/'assets.json').read_text());bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;libraries={};roots={};rigs={};units=0

def xyz(p):return Vector((p[0],-p[2],p[1]))
def source(aid):
 stem=A[aid]['stem']
 if aid.startswith('C'):return O/'rigged-final'/(stem+'.glb')
 if aid in ['V01','V03']:return O/'models'/(stem+'-animated.glb')
 kind='web-lod' if aid in ['N01','N02','N03'] else 'mobile' if aid.startswith('B') or aid in ['L09','L10','L11'] else 'runtime'
 return R/'outputs/asset-audit'/kind/(stem+'.glb')
def library(aid):
 if aid in libraries:return libraries[aid]
 before=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(source(aid)));objects=list(set(scene.objects)-before);col=bpy.data.collections.new(aid+'_共用幾何')
 for obj in objects:
  if obj.name.startswith('Icosphere'):obj.hide_render=True
  for c in list(obj.users_collection):c.objects.unlink(obj)
  col.objects.link(obj)
 libraries[aid]=(col,objects);return col,objects
def scale_for(i):
 aid=i['asset'];dims=A[aid]['dimensions'];s=i.get('size');factor=s[0]/dims[0] if s else 1
 if aid.startswith('C') or aid.startswith('B'):scale=[factor]*3
 elif aid.startswith('N'):scale=[s[1]/dims[1] if s else 1]*3
 else:scale=[s[k]/dims[k] for k in range(3)] if s else [1,1,1]
 if aid=='B08':scale=[1,.55,6/dims[2]]
 if aid in ['B13','P01','V01','V03','V04','V05']:scale=[1,1,1]
 return (scale[0],scale[2],scale[1])
def clip_for(i):
 a=i['asset'];kind=i.get('behavior',{}).get('kind');mapping={'craft':'Craft','vendor':'SellFood','hawker':'SellFood','drive':'Drive','drum':'Drum','flute':'PlayFlute','perform':'DragonDance','stageDance':'StageDance','picnic':'SitPicnic','releaseLotus':'ReleaseLotus','gardenChat':'Chat','chat':'Chat','maidenGroup':'Chat','moonGaze':'Watch','watch':'Watch','eat':'Eat','play':'HoldLantern','family':'HoldLantern'}
 if a=='V01':return 'WheelRoll'
 if a=='V03':return 'HorseWalk'
 if a in ['C03','C22']:return 'PourTea'
 if a in ['C04','C17']:return 'Craft'
 return mapping.get(kind,'Idle')
def empty(i):
 obj=bpy.data.objects.new(i['instance']+' '+A[i['asset']]['name'],None);scene.collection.objects.link(obj);obj.location=xyz(i['position']);obj.rotation_euler.z=i.get('yaw',0);obj['asset_id']=i['asset'];obj['instance_id']=i['instance'];obj['front_axis']='Blender +Y / glTF -Z';roots[i['instance']]=obj;return obj
for aid in A:library(aid)
# Reference wall geometry is marked temporary; the final user-supplied GLB is still pending.
before=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/'models/E12-song-city-wall-preview.glb'));wallObjects=list(set(scene.objects)-before);wallCol=bpy.data.collections.new('E12_暫用城牆_等待混元檔案')
for obj in wallObjects:
 for c in list(obj.users_collection):c.objects.unlink(obj)
 wallCol.objects.link(obj)
for i in L['instances']:
 aid=i['asset'];root=empty(i)
 if i.get('renderedByHost') or aid in ['E01','E09','Q01'] or aid=='E06' and 'bridge' in i or aid=='V02' and i.get('mountedOn'):continue
 col,objects=libraries[aid];scale=scale_for(i)
 if aid.startswith('C') or aid in ['V01','V03']:
  clones={o:o.copy() for o in objects}
  for original,new in clones.items():
   scene.collection.objects.link(new);new.parent=clones.get(original.parent,root)
   if original.parent not in clones:new.matrix_parent_inverse=Matrix.Identity(4)
   for modifier in new.modifiers:
    if modifier.type=='ARMATURE' and modifier.object in clones:modifier.object=clones[modifier.object]
   if new.type=='ARMATURE':
    rigs[i['instance']]=new;ad=new.animation_data_create()
    for track in ad.nla_tracks:track.mute=True
    action=next((a for a in bpy.data.actions if a.name==aid+'_'+clip_for(i)),None)
    if action:ad.action=action;ad.action_slot=action.slots[0]
   if new.type=='MESH' and new.data.shape_keys and 'KneelingRobe' in new.data.shape_keys.key_blocks:
    if i.get('behavior',{}).get('kind')=='picnic':
     new.data=new.data.copy();new.data.shape_keys.key_blocks['KneelingRobe'].value=1
  root.scale=scale
 else:
  def part(localx=0,partscale=None):
   obj=bpy.data.objects.new(aid+'_模型',None);scene.collection.objects.link(obj);obj.parent=root;obj.instance_type='COLLECTION';obj.instance_collection=wallCol if aid=='E07' and '城界' in i['role'] else col;obj.location.x=localx;obj.scale=partscale or scale
   if aid=='P01':obj.rotation_euler.z=math.pi/2
   if aid=='E11':obj.location.z=-4.7
   if aid in ['V04','V05']:obj.location.z=-.35
   return obj
  if aid in ['E04','E05'] and i.get('size'):
   width=i['size'][0];n=math.ceil(width/A[aid]['dimensions'][0]);seg=width/n
   for k in range(n):part(-width/2+(k+.5)*seg,(seg/A[aid]['dimensions'][0],scale[1],scale[2]))
  else:
   obj=part()
   if aid=='E07' and '城界' in i['role']:obj.scale=(i['size'][0]/8,1,1);obj['status']='待用戶提供 E12 正式模型'
 units+=1
for i in L['instances']:
 if not(i.get('heldBy') or i.get('mountedOn')):continue
 root=roots[i['instance']];parent=roots[i.get('heldBy') or i.get('mountedOn')];root.parent=parent;root.location=xyz(i['localOffset']);root.rotation_euler.z=i.get('localYaw',0)
 if i['asset']=='C15':root.location=xyz([0,.03,-.28])
 if i['asset']=='V03':root.location=xyz([0,0,-3])
scene.frame_set(1);bpy.context.view_layer.update()
for i in L['instances']:
 if not i.get('heldBy') or i.get('assembly'):continue
 rig=rigs.get(i['heldBy']);root=roots[i['instance']]
 if not rig:continue
 right=rig.pose.bones.get('hand.R') or rig.pose.bones.get('handR');left=rig.pose.bones.get('hand.L') or rig.pose.bones.get('handL')
 if not right or not left:continue
 hand=left if 'left' in i.get('socket','').lower() else right;p=rig.matrix_world@hand.head;owner=roots[i['heldBy']];root.parent=None;root.location=p;root.rotation_euler.z=owner.rotation_euler.z
 h=(i.get('size') or A[i['asset']]['dimensions'])[1]
 if i['asset'].startswith('L'):root.location.z-=h
 elif i['asset']=='P12':
  a=rig.matrix_world@left.head;b=rig.matrix_world@right.head;root.location=(a+b)/2;root.rotation_mode='QUATERNION';root.rotation_quaternion=Vector((1,0,0)).rotation_difference(a-b)
 elif i['asset']=='P16':
  a=rig.matrix_world@left.head;b=rig.matrix_world@right.head;up=(a-b).normalized();root.location=b-up*.18;root.rotation_mode='QUATERNION';root.rotation_quaternion=Vector((0,0,1)).rotation_difference(up)
 else:root.location.z-=min(h,.12)
# Native editable environment, including the Geometry Nodes grass distribution.
with bpy.data.libraries.load(str(O/'blender/linan-environment.blend'),link=False) as (src,dst):dst.objects=[n for n in src.objects if n not in ['Camera'] and ('grass' in n.lower() or '草' in n or '河水' in n)]
for obj in dst.objects:
 if obj:scene.collection.objects.link(obj)
def mat(name,col,emission=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;bs=m.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=.9
 if emission:bs.inputs['Emission Color'].default_value=(*col,1);bs.inputs['Emission Strength'].default_value=emission
 return m
earth=mat('草地底色',(.025,.055,.032));stone=mat('鋪路石',(.32,.27,.20));image=bpy.data.images.load(str(D/'environment/road-albedo.png'));tex=stone.node_tree.nodes.new('ShaderNodeTexImage');tex.image=image;stone.node_tree.links.new(tex.outputs['Color'],stone.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
for lo,hi in [(L['bounds']['z'][0],-9),(9,L['bounds']['z'][1])]:
 bpy.ops.mesh.primitive_plane_add(size=1,location=(0,-(lo+hi)/2,-.03));obj=bpy.context.object;obj.name='草地地基';obj.scale=(154,hi-lo,1);obj.data.materials.append(earth)
verts=[];faces=[];seen=set()
for r in L['roads']:
 x0=min(r['a'][0],r['b'][0])-r['width']/2;x1=max(r['a'][0],r['b'][0])+r['width']/2;z0=min(r['a'][1],r['b'][1])-r['width']/2;z1=max(r['a'][1],r['b'][1])+r['width']/2
 for x in range(math.ceil(x0),math.ceil(x1)):
  for z in range(math.ceil(z0),math.ceil(z1)):
   if -10<z<10 or (x,z) in seen:continue
   seen.add((x,z));n=len(verts);verts.extend([(x,-z,.016),(x+1,-z,.016),(x+1,-z-1,.016),(x,-z-1,.016)]);faces.append((n,n+3,n+2,n+1))
mesh=bpy.data.meshes.new('道路合併幾何');mesh.from_pydata(verts,[],faces);mesh.uv_layers.new();road=bpy.data.objects.new('E01 全城鋪石路面',mesh);scene.collection.objects.link(road);mesh.materials.append(stone)
for loop in mesh.loops:v=mesh.vertices[loop.vertex_index].co;mesh.uv_layers.active.data[loop.index].uv=(v.x*.4,v.y*.4)
water=mat('夜河',(.018,.065,.075));water.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.20;water.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.5
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,-.7));obj=bpy.context.object;obj.name='河道水面';obj.scale=(260,18,1);obj.data.materials.append(water)
# Full spherical sky includes the zenith; emission preserves the night texture.
sky=mat('完整星空',(.02,.04,.07));bs=sky.node_tree.nodes['Principled BSDF'];tex=sky.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(D/'environment/linan-night-sky.png'));sky.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color']);sky.node_tree.links.new(tex.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.4
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=245);bpy.context.object.name='星空穹頂含天頂';bpy.context.object.visible_shadow=False;bpy.context.object.visible_diffuse=False;bpy.context.object.visible_glossy=False;bpy.context.object.data.materials.append(sky)
for side,pos,rot in [('north',(0,115,23),(math.pi/2,0,0)),('south',(0,-115,23),(math.pi/2,0,math.pi)),('east',(120,0,23),(math.pi/2,0,math.pi/2)),('west',(-120,0,23),(math.pi/2,0,-math.pi/2))]:
 m=mat('城外景片_'+side,(1,1,1));bs=m.node_tree.nodes['Principled BSDF'];t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(D/'environment'/('city-'+side+'-night.png')));m.node_tree.links.new(t.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.45
 bpy.ops.mesh.primitive_plane_add(size=1,location=pos,rotation=rot);obj=bpy.context.object;obj.name='城外城市景片_'+side;obj.scale=(260,64,1);obj.data.materials.append(m)
world=bpy.data.worlds.new('藍色月夜');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.05,.10,.18,1);world.node_tree.nodes['Background'].inputs[1].default_value=.35;scene.world=world
light=bpy.data.lights.new('月光','SUN');light.energy=1.5;light.color=(.64,.76,1);obj=bpy.data.objects.new('月光',light);scene.collection.objects.link(obj);obj.rotation_euler=(.45,-.4,-.65)
for i in [i for i in L['instances'] if i['asset'] in ['L01','L02'] and not i.get('heldBy')][:75:3]:
 d=bpy.data.lights.new('花燈暖光','POINT');d.energy=30;d.color=(1,.45,.16);d.shadow_soft_size=.6;obj=bpy.data.objects.new('花燈暖光',d);scene.collection.objects.link(obj);obj.location=xyz(i['position'])+Vector((0,0,.4))
for name,pos,target in [('燈市長街',[-44,5.5,48],[-44,1.8,32]),('魚龍舞場',[0,9,-25],[0,2.7,-43]),('塔下小園',[54,7,-33],[55,1,-49]),('全城俯覽',[140,120,150],[0,0,0])]:
 d=bpy.data.cameras.new(name);cam=bpy.data.objects.new(name,d);scene.collection.objects.link(cam);cam.location=xyz(pos);cam.rotation_euler=(xyz(target)-cam.location).to_track_quat('-Z','Y').to_euler();d.lens=35
 if name=='燈市長街':scene.camera=cam
scene.unit_settings.system='METRIC';scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True;scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.view_settings.view_transform='AgX';scene['delivery']='全城可編輯檢查場景；E12 城牆為暫用參考幾何，等待用戶混元模型。';bpy.ops.file.pack_all();file=O/'blender/linan-full-city-final.blend';bpy.ops.wm.save_as_mainfile(filepath=str(file),compress=True);bpy.ops.wm.open_mainfile(filepath=str(file));bpy.context.scene.render.filepath=str(O/'renders/full-city-final-lantern-street.png');bpy.ops.render.render(write_still=True)
(O/'reports/native-city.json').write_text(json.dumps({'instances':len(L['instances']),'placedModels':units,'libraries':len(libraries),'reopened':True,'render':'full-city-final-lantern-street.png','status':'Native master created; pose and runtime tests reported separately.'},indent=2));print('FULL_CITY_NATIVE_READY',flush=True)
