import bpy,bmesh,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');out=R/'outputs/asset-audit'
for level in ['desktop','mobile']:
 bpy.ops.wm.read_factory_settings(use_empty=True);src=out/level/'L05-lotus-lantern.glb';bpy.ops.import_scene.gltf(filepath=str(src));bpy.context.view_layer.update();meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for o in meshes:
  m=o.matrix_world.copy();o.parent=None;o.matrix_world.identity();o.data.transform(m);bm=bmesh.new();bm.from_mesh(o.data)
  cut=.112;bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=(0,0,cut),plane_no=(0,0,1),clear_inner=True,clear_outer=False)
  boundary=[e for e in bm.edges if e.is_boundary]
  if boundary:bmesh.ops.holes_fill(bm,edges=boundary,sides=0)
  for v in bm.verts:v.co.z-=cut-.022
  bm.to_mesh(o.data);bm.free();o.data.update()
 for o in list(bpy.context.scene.objects):
  if o.type!='MESH':bpy.data.objects.remove(o,do_unlink=True)
 mat=bpy.data.materials.new('Bamboo floating base');mat.diffuse_color=(.35,.22,.09,1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.35,.22,.09,1);bs.inputs['Roughness'].default_value=.9
 bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=.088,depth=.022,location=(0,0,.011));base=bpy.context.object;base.name='L05_float_base';base.data.materials.append(mat)
 empty=bpy.data.objects.new('L05__waterline',None);bpy.context.collection.objects.link(empty);empty.location.z=.011;empty['socket']=True
 bpy.ops.export_scene.gltf(filepath=str(src),export_format='GLB',export_extras=True)
 if level=='desktop':bpy.ops.wm.save_as_mainfile(filepath=str(out/'blender/L05-floating-lotus.blend'),compress=True)
 print('LOTUS_REPAIRED',level,flush=True)
