"""Reopen the exact game loft snapshot and original display GLBs in a separate scene."""
import bpy,json,math
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');D=R/'prototypes/linan-greybox/dist/full-city';O=R/'outputs/full-city-production';data=json.load(open('/tmp/linan-dragon-v46.json'))
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
def xyz(p):return (p[0],-p[2],p[1])
for i,part in enumerate(data['parts']):
 before=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(D/'models'/(part['asset']+'.glb')));objects=list(set(scene.objects)-before)
 root=bpy.data.objects.new(part['asset']+'_'+str(i),None);scene.collection.objects.link(root);root.location=xyz(part['position']);root.rotation_euler.z=part['yaw']
 for obj in objects:
  if obj.parent not in objects:obj.parent=root
mat=bpy.data.materials.new('L10原布面_接點共用');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.9;tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(D/'environment/dragon-cloth-v46.png'));mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
for link in data['links']:
 a=link['position'];verts=[xyz(a[k:k+3]) for k in range(0,len(a),3)];a=link['index'];faces=[a[k:k+3] for k in range(0,len(a),3)]
 mesh=bpy.data.meshes.new(link['name']);mesh.from_pydata(verts,[],faces);mesh.update();uv=mesh.uv_layers.new(name='L10原布面')
 for poly in mesh.polygons:
  poly.use_smooth=True
  for li in poly.loop_indices:
   n=mesh.loops[li].vertex_index;uv.data[li].uv=link['uv'][n*2:n*2+2]
 obj=bpy.data.objects.new(link['name'],mesh);scene.collection.objects.link(obj);mesh.materials.append(mat)
scene.world=bpy.data.worlds.new('中性檢查光');scene.world.color=(.35,.35,.35)
ld=bpy.data.lights.new('柔光','AREA');light=bpy.data.objects.new('柔光',ld);scene.collection.objects.link(light);light.location=(0,30,14);ld.energy=2200;ld.shape='DISK';ld.size=18
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.render.resolution_x=1280;scene.render.resolution_y=640;scene.render.resolution_percentage=100
for name,position,target,size in [('側視',(-1,15,8),(-1,42,4.5),24),('龍首斜視',(-18,27,8),(-6,42,4.6),12)]:
 cd=bpy.data.cameras.new(name);cam=bpy.data.objects.new(name,cd);scene.collection.objects.link(cam);cam.location=position;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cd.type='ORTHO';cd.ortho_scale=size;scene.camera=cam
 scene.render.filepath=str(O/'renders'/('dragon-v46-'+name+'.png'));bpy.ops.render.render(write_still=True)
bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/dragon-joints-reviewed-v46.blend'),compress=True)
print('DRAGON_REVIEW_RENDERED',flush=True)
