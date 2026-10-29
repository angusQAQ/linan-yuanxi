import bpy, json, random, math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';D=R/'prototypes/linan-greybox/dist/full-city/environment';D.mkdir(exist_ok=True)
layout=json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,color):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*color,1);m.diffuse_color=(*color,1);return m
grassMaterial=mat('草葉',(.13,.24,.10));verts=[];faces=[]
for n in range(7):
 a=n*2.3999;r=.045*(n%3);x=math.sin(a)*r;y=math.cos(a)*r;w=.012;h=.12+(n%4)*.028;k=len(verts)
 verts.extend([(x-w*math.cos(a),y-w*math.sin(a),0),(x+w*math.cos(a),y+w*math.sin(a),0),(x+.028*math.cos(a),y+.028*math.sin(a),h)])
 faces.append((k,k+1,k+2))
mesh=bpy.data.meshes.new('七葉草叢');mesh.from_pydata(verts,[],faces);mesh.materials.append(grassMaterial);tuft=bpy.data.objects.new('草叢母件',mesh);bpy.context.collection.objects.link(tuft)
bpy.ops.object.select_all(action='DESELECT');tuft.select_set(True);bpy.context.view_layer.objects.active=tuft
bpy.ops.export_scene.gltf(filepath=str(D/'grass-tuft.glb'),use_selection=True,export_format='GLB',export_animations=False)
def excluded(x,z):
 if abs(z)<10:return True
 for road in layout['roads']:
  a,b,w=road['a'],road['b'],road['width']/2+.35
  if min(a[0],b[0])-w<x<max(a[0],b[0])+w and min(a[1],b[1])-w<z<max(a[1],b[1])+w:return True
 for item in layout['instances']:
  if item['asset'].startswith(('B','S')) or item['asset']=='P18':
   size=item.get('size',[3,2,3]);p=item['position'];c=abs(math.cos(item.get('yaw',0)));s=abs(math.sin(item.get('yaw',0)));w=(size[0]*c+size[2]*s)/2+.3;d=(size[2]*c+size[0]*s)/2+.3
   if abs(x-p[0])<w and abs(z-p[2])<d:return True
 return False
random.seed(20261025);points=[]
for n in range(26000):
 x=random.uniform(-76.4,76.4);z=random.uniform(-68.4,69.4)
 if not excluded(x,z):points.append([round(x,3),.012,round(z,3)])
(D/'grass-scatter.json').write_text(json.dumps(points,separators=(',',':')))
# Editable geometry-node scatter uses the identical road/river/foundation mask.
scatterMesh=bpy.data.meshes.new('草地遮罩採樣');scatterMesh.from_pydata([(x,-z,y) for x,y,z in points],[],[]);scatter=bpy.data.objects.new('全城草地散佈｜道路、河道與地基留空',scatterMesh);bpy.context.collection.objects.link(scatter)
nodes=bpy.data.node_groups.new('草地散佈｜可編輯母件與遮罩','GeometryNodeTree');nodes.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry');nodes.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry');n=nodes.nodes;l=nodes.links;inp=n.new('NodeGroupInput');out=n.new('NodeGroupOutput');info=n.new('GeometryNodeObjectInfo');info.inputs['Object'].default_value=tuft;info.inputs['As Instance'].default_value=True;instance=n.new('GeometryNodeInstanceOnPoints');l.new(inp.outputs['Geometry'],instance.inputs['Points']);l.new(info.outputs['Geometry'],instance.inputs['Instance']);l.new(instance.outputs['Instances'],out.inputs['Geometry']);modifier=scatter.modifiers.new('全城草地幾何節點','NODES');modifier.node_group=nodes;tuft.hide_render=True;tuft.hide_set(True)
earth=mat('草地基底',(.04,.09,.045))
for lo,hi in [(-69,-9),(9,70)]:
 bpy.ops.mesh.primitive_cube_add(size=1,location=(0,-(lo+hi)/2,-.17));o=bpy.context.object;o.name='河岸草地基底';o.scale=(154,hi-lo,.3);o.data.materials.append(earth)
water=mat('夜河｜程序化水紋',(.018,.075,.10));bs=water.node_tree.nodes['Principled BSDF'];bs.inputs['Roughness'].default_value=.22;bs.inputs['Metallic'].default_value=.65;noise=water.node_tree.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=6;bump=water.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.22;bump.inputs['Distance'].default_value=.045;water.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);water.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal']);bpy.ops.mesh.primitive_plane_add(size=2,location=(0,0,-.7));o=bpy.context.object;o.name='臨安河水';o.scale=(130,9,1);o.data.materials.append(water)
scene=bpy.context.scene;scene.unit_settings.system='METRIC';bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-environment.blend'),compress=True)
# Bake the actual E01 top surface into a cheap road material, retaining its stone pattern.
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(R/'outputs/asset-audit/mobile/E01-stone-road.glb'));bpy.context.view_layer.update()
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 for m in o.data.materials:
  nt=m.node_tree;bs=nt.nodes.get('Principled BSDF');source=next(iter(bs.inputs['Base Color'].links),None);em=nt.nodes.new('ShaderNodeEmission')
  if source:nt.links.new(source.from_socket,em.inputs['Color'])
  else:em.inputs['Color'].default_value=bs.inputs['Base Color'].default_value
  nt.links.new(em.outputs[0],nt.nodes.get('Material Output').inputs['Surface'])
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=1;scene.render.resolution_x=1024;scene.render.resolution_y=1024;scene.render.resolution_percentage=100;scene.view_settings.view_transform='Standard';scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False;scene.world=bpy.data.worlds.new('材質烘焙背景');scene.world.color=(.2,.2,.2)
data=bpy.data.cameras.new('青石路材質俯拍');cam=bpy.data.objects.new('青石路材質俯拍',data);scene.collection.objects.link(cam);cam.location=(0,0,20);cam.rotation_euler=(0,0,0);data.type='ORTHO';data.ortho_scale=9.8;scene.camera=cam;scene.render.filepath=str(D/'road-albedo.png');bpy.ops.render.render(write_still=True)
# Actual bridge centreline and underside, used by navigation and boat acceptance.
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(R/'outputs/asset-audit/mobile/B13-stone-bridge.glb'));bpy.context.view_layer.update();vs=[];fs=[]
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 offset=len(vs);vs.extend([o.matrix_world@v.co for v in o.data.vertices]);fs.extend([tuple(offset+i for i in p.vertices) for p in o.data.polygons])
bvh=BVHTree.FromPolygons(vs,fs,all_triangles=True);profile=[]
for n in range(89):
 z=-11+n*.25;hit=bvh.ray_cast(Vector((0,-z,10)),Vector((0,0,-1)),12)[0];profile.append([z,float(hit.z) if hit else 0])
clear=[]
for x in [-2.6,-1.3,0,1.3,2.6]:
 for z in [-3,-1.5,0,1.5,3]:
  hit=bvh.ray_cast(Vector((x,-z,-.7)),Vector((0,0,1)),10)[0]
  if hit:clear.append({'x':x,'z':z,'underside':float(hit.z),'waterClearance':float(hit.z+.7)})
(D/'bridge-profile.json').write_text(json.dumps(profile));(O/'reports/environment.json').write_text(json.dumps({'grassTufts':len(points),'grassTriangles':len(points)*7,'mask':'Roads + river + buildings + stalls + picnic mats excluded','bridgeProfile':profile,'bridgeClearance':clear},ensure_ascii=False,indent=2));print('ENVIRONMENT_READY',len(points),max(p[1] for p in profile),flush=True)
