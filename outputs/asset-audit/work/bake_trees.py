import bpy,json,time
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';(O/'web-lod').mkdir(exist_ok=True);reports=[]
for stem in ['N01-willow','N02-street-tree','N03-blossom-tree']:
 t=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(O/'mobile'/f'{stem}.glb'));high=next(o for o in bpy.context.scene.objects if o.type=='MESH');mw=high.matrix_world.copy();high.parent=None;high.matrix_world.identity();high.data.transform(mw);high.name='Source high';before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/'runtime'/f'{stem}.glb'));low=next(o for o in set(bpy.context.scene.objects)-before if o.type=='MESH');mw=low.matrix_world.copy();low.parent=None;low.matrix_world.identity();low.data.transform(mw);low.name=stem+'_rebaked_LOD'
 for o in list(bpy.context.scene.objects):
  if o not in [high,low]:bpy.data.objects.remove(o,do_unlink=True)
 low.data.materials.clear();mat=bpy.data.materials.new(stem+'_baked');mat.use_nodes=True;bs=mat.node_tree.nodes['Principled BSDF'];bs.inputs['Roughness'].default_value=.95;bs.inputs['Metallic'].default_value=0;low.data.materials.append(mat)
 bpy.ops.object.select_all(action='DESELECT');low.select_set(True);bpy.context.view_layer.objects.active=low;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.007);bpy.ops.object.mode_set(mode='OBJECT')
 image=bpy.data.images.new(stem+'_baked_albedo',width=1024,height=1024,alpha=False);image.generated_color=(.08,.16,.05,1);node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;mat.node_tree.nodes.active=node
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=4;scene.render.bake.use_selected_to_active=True;scene.render.bake.cage_extrusion=.10;scene.render.bake.max_ray_distance=.20;scene.render.bake.margin=12;scene.render.bake.use_pass_direct=False;scene.render.bake.use_pass_indirect=False;scene.render.bake.use_pass_color=True
 bpy.ops.object.select_all(action='DESELECT');high.select_set(True);low.select_set(True);bpy.context.view_layer.objects.active=low;bpy.ops.object.bake(type='DIFFUSE');mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color']);image.pack();bpy.data.objects.remove(high,do_unlink=True)
 for v in low.data.vertices:
  pass
 ground=min(v.co.z for v in low.data.vertices)
 for v in low.data.vertices:v.co.z-=ground
 bpy.ops.object.select_all(action='DESELECT');low.select_set(True);bpy.ops.export_scene.gltf(filepath=str(O/'web-lod'/f'{stem}.glb'),export_format='GLB',use_selection=True)
 reports.append({'id':stem[:3],'triangles':len(low.data.polygons),'image':[1024,1024],'method':'UV re-unwrap and selected-to-active diffuse-color bake from seam-safe mobile source; no normal map','seconds':round(time.time()-t,2),'groundCorrection':ground});(O/'work/tree-bake-report.json').write_text(json.dumps(reports,indent=2));print('BAKED',stem,time.time()-t,flush=True)
