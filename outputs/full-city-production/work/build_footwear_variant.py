import bpy,json,sys
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';catalog=json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog'];selected=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [];long=['C01','C04','C06','C07','C08','C09','C11','C14','C16','C17','C18','C19','C20','C21','C22'];(O/'rigged-final').mkdir(exist_ok=True);(O/'blender-final').mkdir(exist_ok=True)
for a in catalog:
 aid=a['id']
 if not aid.startswith('C') or selected and aid not in selected:continue
 source=O/('blender-repaired' if aid=='C15' else 'blender')/(a['stem']+'-animated.blend');bpy.ops.wm.open_mainfile(filepath=str(source));rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];h=max(v.co.z for o in meshes for v in o.data.vertices)
 if aid in long:
  for obj in meshes:
   for v in obj.data.vertices:
    if v.co.z<h*.105:
     v.co.z=h*.098+v.co.z*.065
     for g in obj.vertex_groups:g.remove([v.index])
     obj.vertex_groups['hips'].add([v.index],1,'REPLACE')
   if obj.data.shape_keys:
    basis=obj.data.shape_keys.key_blocks['Basis'];fold=obj.data.shape_keys.key_blocks.get('KneelingRobe')
    for v in obj.data.vertices:
     basis.data[v.index].co=v.co.copy()
     if fold:
      x,y,z=v.co/h;co=v.co.copy()
      if z<.48:u=max(0,1-z/.48);co.z+=h*.28*u;co.x+=h*x*.30*u*u;co.y+=h*.08*u*u
      fold.data[v.index].co=co
  mat=bpy.data.materials.new('布面皂靴');mat.diffuse_color=(.025,.022,.019,1);mat.use_nodes=True;mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.025,.022,.019,1);mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.92
  for side,sign in [('L',1),('R',-1)]:
   pieces=[]
   for center,scale in [((sign*.075,.056,.024),(.047,.086,.024)),((sign*.075,-.010,.068),(.040,.042,.051))]:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8);obj=bpy.context.object
    for v in obj.data.vertices:v.co=Vector((v.co.x*scale[0]+center[0],v.co.y*scale[1]+center[1],v.co.z*scale[2]+center[2]))*h
    pieces.append(obj)
   bpy.ops.object.select_all(action='DESELECT')
   for obj in pieces:obj.select_set(True)
   bpy.context.view_layer.objects.active=pieces[0];bpy.ops.object.join();boot=bpy.context.object;boot.name=aid+'_animated_cloth_boot_'+side;boot.data.materials.append(mat);boot.parent=rig;g=boot.vertex_groups.new(name='foot.'+side);g.add(list(range(len(boot.data.vertices))),1,'REPLACE');m=boot.modifiers.new('跟隨腳骨','ARMATURE');m.object=rig
 bpy.ops.export_scene.gltf(filepath=str(O/'rigged-final'/(a['stem']+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_extras=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender-final'/(a['stem']+'-animated.blend')),compress=True);print('FINAL_VARIANT',aid,flush=True)
