import bpy,bmesh,json,math,numpy as np
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';catalog=json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog'];report=[]; (O/'rigged-repaired').mkdir(exist_ok=True);(O/'blender-repaired').mkdir(exist_ok=True)
for a in catalog:
 aid=a['id']
 if not aid.startswith('C'):continue
 bpy.ops.wm.open_mainfile(filepath=str(O/'blender'/(a['stem']+'-animated.blend')));rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');count=0
 h=max(v.co.z for o in bpy.context.scene.objects if o.type=='MESH' for v in o.data.vertices)
 for obj in [o for o in bpy.context.scene.objects if o.type=='MESH']:
  if not obj.data.uv_layers.active:continue
  bs=obj.data.materials[0].node_tree.nodes.get('Principled BSDF');link=next(iter(bs.inputs['Base Color'].links),None)
  if not link or not hasattr(link.from_node,'image'):continue
  image=link.from_node.image;px=np.array(image.pixels[:]).reshape(image.size[1],image.size[0],4);uv=np.zeros((len(obj.data.vertices),2))
  for loop in obj.data.loops:uv[loop.vertex_index]=obj.data.uv_layers.active.data[loop.index].uv
  cc=px[np.clip((uv[:,1]*image.size[1]).astype(int),0,image.size[1]-1),np.clip((uv[:,0]*image.size[0]).astype(int),0,image.size[0]-1),:3]
  for v in obj.data.vertices:
   x,y,z=v.co/h;color=cc[v.index]
   if not(z<.105 and abs(x)<.16 and y>-.08 and max(color)-min(color)<.10 and float(np.mean(color))<.17):continue
   side='L' if x>=0 else 'R';names=['thigh.'+side,'shin.'+side,'foot.'+side,'toe.'+side];weights=[]
   for name in names:
    bone=rig.data.bones[name];start=bone.head_local;end=bone.tail_local;delta=end-start;t=max(0,min(1,(v.co-start).dot(delta)/delta.length_squared));dist=(v.co-start-t*delta).length;weights.append(1/max(dist,.01)**3.2)
   for g in obj.vertex_groups:g.remove([v.index])
   total=sum(weights)
   for name,w in zip(names,weights):obj.vertex_groups[name].add([v.index],w/total,'REPLACE')
   if obj.data.shape_keys and 'KneelingRobe' in obj.data.shape_keys.key_blocks:obj.data.shape_keys.key_blocks['KneelingRobe'].data[v.index].co=v.co.copy()
   count+=1
 if aid=='C15':
  skin=bpy.data.materials.new('馬伕握韁雙手');skin.diffuse_color=(.48,.28,.16,1);skin.use_nodes=True;skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.48,.28,.16,1);skin.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.8
  for side in ['L','R']:
   name='hand.'+side;bone=rig.data.bones[name];matrix=bone.matrix_local.copy();wrist=bone.head_local
   for obj in [o for o in bpy.context.scene.objects if o.type=='MESH']:
    group=obj.vertex_groups.get(name)
    if not group:continue
    remove=[]
    for v in obj.data.vertices:
     if v.co.z<wrist.z-.012*h and any(g.group==group.index and g.weight>.85 for g in v.groups):remove.append(v.index)
    if remove:
     # Apply the same bounded trim to Basis and the cloth shape before removing vertices.
     bm=bmesh.new();bm.from_mesh(obj.data);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.verts[i] for i in remove],context='VERTS');bm.to_mesh(obj.data);bm.free()
   pieces=[]
   bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8);palm=bpy.context.object;palm.name='馬伕握韁掌心_'+side
   for v in palm.data.vertices:v.co=matrix@(Vector((v.co.x*.027*h,v.co.y*.032*h+.020*h,v.co.z*.015*h)))
   pieces.append(palm)
   for i in range(4):
    x=(i-1.5)*.012*h;coords=[(x,.020*h,.010*h),(x,.046*h,.018*h),(x,.050*h,0),(x,.032*h,-.010*h)]
    data=bpy.data.curves.new('握韁指節','CURVE');data.dimensions='3D';data.bevel_depth=.005*h;data.bevel_resolution=1;spline=data.splines.new('BEZIER');spline.bezier_points.add(3)
    for point,co in zip(spline.bezier_points,coords):point.co=matrix@Vector(co);point.handle_left_type=point.handle_right_type='AUTO'
    obj=bpy.data.objects.new('彎曲指節',data);bpy.context.collection.objects.link(obj);pieces.append(obj)
   bpy.ops.object.select_all(action='DESELECT')
   for obj in pieces:obj.select_set(True)
   bpy.context.view_layer.objects.active=palm;bpy.ops.object.convert(target='MESH');bpy.ops.object.join();palm=bpy.context.object;palm.data.materials.clear();palm.data.materials.append(skin);palm.parent=rig;group=palm.vertex_groups.new(name=name);group.add(list(range(len(palm.data.vertices))),1,'REPLACE');mod=palm.modifiers.new('握韁手骨','ARMATURE');mod.object=rig
 bpy.ops.export_scene.gltf(filepath=str(O/'rigged-repaired'/(a['stem']+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender-repaired'/(a['stem']+'-animated.blend')),compress=True);report.append({'id':aid,'bootVertices':count,'sourcePreserved':str(O/'blender'/(a['stem']+'-animated.blend'))});print('BOOT_WEIGHT',aid,count,flush=True)
(O/'reports/boot-weight-repair.json').write_text(json.dumps(report,indent=2))
