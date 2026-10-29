import bpy,json,math,numpy as np
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';stem=json.loads((R/'prototypes/linan-greybox/dist/full-city/assets.json').read_text())['P11']['stem'];bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(R/'outputs/asset-audit/mobile'/(stem+'.glb')))
obj=next(o for o in bpy.context.scene.objects if o.type=='MESH');matrix=obj.matrix_world.copy();pts=np.array([tuple(matrix@v.co) for v in obj.data.vertices]);uv=np.zeros((len(pts),2));
for l in obj.data.loops:uv[l.vertex_index]=obj.data.uv_layers.active.data[l.index].uv
image=next(n.image for n in obj.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image and n.image.colorspace_settings.name=='sRGB');px=np.array(image.pixels[:]).reshape(image.size[1],image.size[0],4);colors=px[np.clip((uv[:,1]*image.size[1]).astype(int),0,image.size[1]-1),np.clip((uv[:,0]*image.size[0]).astype(int),0,image.size[0]-1),:3]
white=(colors.min(axis=1)>.55)&(pts[:,2]>.34)&(np.abs(pts[:,0])<.44)
mat=bpy.data.materials.new('完整淺色鼓皮');mat.use_nodes=True;bs=mat.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(.72,.65,.49,1);bs.inputs['Roughness'].default_value=.87
for sign in [-1,1]:
 face=pts[white&(pts[:,1]*sign>.10)];a,b=np.linalg.lstsq(np.c_[face[:,2],np.ones(len(face))],face[:,1],rcond=None)[0];error=face[:,1]-(a*face[:,2]+b);offset=np.quantile(error*sign,.92)*sign+sign*.004
 z0=.749;rx=.421;rz=.421;verts=[(0,a*z0+b+offset,z0)];faces=[]
 for n in range(96):
  angle=math.tau*n/96;x=math.cos(angle)*rx;z=z0+math.sin(angle)*rz;y=a*z+b+offset;verts.append((x,y,z))
 for n in range(96):faces.append((0,n+1,(n+1)%96+1) if sign<0 else (0,(n+1)%96+1,n+1))
 mesh=bpy.data.meshes.new('連續無裂縫鼓皮');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('修復鼓皮_'+str(sign),mesh);bpy.context.collection.objects.link(o);o.data.materials.append(mat);print('MEMBRANE',sign,'plane',float(a),float(b),'offset',float(offset),'samples',len(face),flush=True)
(O/'models-repaired').mkdir(exist_ok=True);(O/'blender-props-repaired').mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(O/'models-repaired'/(stem+'.glb')),export_format='GLB',export_animations=False)
bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender-props-repaired'/(stem+'-membrane.blend')),compress=True)
