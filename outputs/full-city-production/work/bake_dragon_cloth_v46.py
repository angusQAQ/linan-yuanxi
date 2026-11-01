"""Bake the existing L10 painted cloth onto an unwrapped tube; leave GLBs unchanged."""
import bpy,math,json
from pathlib import Path
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');D=R/'prototypes/linan-greybox/dist/full-city';O=R/'outputs/full-city-production'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(D/'models/L10.glb'))
sources=[o for o in bpy.context.scene.objects if o.type=='MESH']
verts=[];faces=[];uv=[];rings=65;around=64
for i in range(rings):
 t=i/(rings-1);z=-1.35+2.7*t
 for j in range(around+1):
  a=j/around*2*math.pi
  verts.append((.43*math.cos(a),-z,.585+.45*math.sin(a)));uv.append((t,j/around))
for i in range(rings-1):
 for j in range(around):
  k=i*(around+1)+j;faces.append((k,k+1,k+around+2,k+around+1))
m=bpy.data.meshes.new('龍燈布面_圓柱投影');m.from_pydata(verts,[],faces);m.update();layer=m.uv_layers.new(name='ClothUV')
for p in m.polygons:
 for li in p.loop_indices:layer.data[li].uv=uv[m.loops[li].vertex_index]
obj=bpy.data.objects.new('L10布面投影母件',m);bpy.context.scene.collection.objects.link(obj)
image=bpy.data.images.new('L10龍燈布面_衍生',1024,256,alpha=False)
mat=bpy.data.materials.new('龍燈布面_烘焙');mat.use_nodes=True;node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;mat.node_tree.nodes.active=node;m.materials.append(mat)
for o in bpy.context.selected_objects:o.select_set(False)
for o in sources:o.select_set(True)
obj.select_set(True);bpy.context.view_layer.objects.active=obj
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=1;scene.render.bake.use_selected_to_active=True;scene.render.bake.cage_extrusion=.55;scene.render.bake.max_ray_distance=1.1;scene.render.bake.margin=12
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},use_selected_to_active=True)
image.filepath_raw=str(D/'environment/dragon-cloth-v46.png');image.file_format='PNG';image.save();image.pack()
mat.node_tree.links.new(node.outputs['Color'],mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
(O/'blender').mkdir(exist_ok=True);bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/dragon-cloth-bake-v46.blend'),compress=True)
print('CLOTH_BAKED',flush=True)
