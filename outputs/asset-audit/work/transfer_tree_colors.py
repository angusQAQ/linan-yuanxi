import bpy,json,numpy as np,math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';reports=[]
for stem in ['N01-willow','N02-street-tree','N03-blossom-tree']:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(O/'mobile'/f'{stem}.glb'));high=next(o for o in bpy.context.scene.objects if o.type=='MESH');bpy.context.view_layer.update();high.data.calc_loop_triangles();verts=[high.matrix_world@v.co for v in high.data.vertices];triangles=list(high.data.loop_triangles);faces=[tuple(t.vertices) for t in triangles];bvh=BVHTree.FromPolygons(verts,faces,all_triangles=True);uv=high.data.uv_layers.active.data;image=next(n.image for n in high.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image.colorspace_settings.name=='sRGB');w,h=image.size;pixels=np.empty(w*h*4,np.float32);image.pixels.foreach_get(pixels);pixels=pixels.reshape(h,w,4)
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/'runtime'/f'{stem}.glb'));low=next(o for o in set(bpy.context.scene.objects)-before if o.type=='MESH');mw=low.matrix_world.copy();low.parent=None;low.matrix_world.identity();low.data.transform(mw);low.name=stem+'_vertex_color_LOD'
 colors=[];fallback=0
 for vertex in low.data.vertices:
  point,normal,index,distance=bvh.find_nearest(vertex.co);tri=triangles[index];a,b,c=(verts[i] for i in tri.vertices);ua,ub,uc=[Vector((*uv[i].uv,0)) for i in tri.loops];coord=barycentric_transform(point,a,b,c,ua,ub,uc);x=int(max(0,min(w-1,coord.x*(w-1))));y=int(max(0,min(h-1,coord.y*(h-1))));color=pixels[y,x,:3].copy()
  if max(color)<.055:
   samples=[pixels[max(0,min(h-1,y+dy)),max(0,min(w-1,x+dx)),:3] for dx,dy in [(2,0),(-2,0),(0,2),(0,-2),(4,4),(-4,-4)]];color=max(samples,key=lambda c:float(c.sum())).copy();fallback+=1
  color=np.where(color<=.04045,color/12.92,((color+.055)/1.055)**2.4);colors.extend([float(color[0]),float(color[1]),float(color[2]),1])
 while low.data.uv_layers:low.data.uv_layers.remove(low.data.uv_layers[0])
 low.data.materials.clear();mat=bpy.data.materials.new(stem+'_painted_vertex_color');mat.use_nodes=True;bs=mat.node_tree.nodes['Principled BSDF'];bs.inputs['Roughness'].default_value=.95;node=mat.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Color';mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color']);low.data.materials.append(mat);attr=low.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT');attr.data.foreach_set('color',colors)
 for o in list(bpy.context.scene.objects):
  if o!=low:bpy.data.objects.remove(o,do_unlink=True)
 ground=min(v.co.z for v in low.data.vertices)
 for v in low.data.vertices:v.co.z-=ground
 bpy.ops.object.select_all(action='DESELECT');low.select_set(True);bpy.context.view_layer.objects.active=low;bpy.ops.export_scene.gltf(filepath=str(O/'web-lod'/f'{stem}.glb'),export_format='GLB',use_selection=True,export_all_vertex_colors=True)
 reports.append({'id':stem[:3],'triangles':len(low.data.polygons),'colorAttribute':'COLOR_0','colorMethod':'Nearest high-resolution source triangle and barycentric UV color transfer; sRGB converted to linear vertex color','darkMarginFallbackVertices':fallback,'textureCount':0,'bytes':(O/'web-lod'/f'{stem}.glb').stat().st_size});(O/'work/tree-color-report.json').write_text(json.dumps(reports,indent=2));print('VERTEX_COLOR',stem,len(low.data.polygons),fallback,flush=True)
