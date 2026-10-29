import bpy,numpy as np,json
from pathlib import Path
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger')
for stem in ['C01-hero','C02-lantern-artisan','C07-green-woman','C12-dragon-dancer']:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(R/'outputs/asset-audit/mobile'/(stem+'.glb')));bpy.context.view_layer.update()
 for o in bpy.context.scene.objects:
  if o.type!='MESH':continue
  p=np.array([list(o.matrix_world@v.co) for v in o.data.vertices]);p/=p[:,2].max();uv=np.zeros((len(p),2))
  for l in o.data.loops:uv[l.vertex_index]=o.data.uv_layers.active.data[l.index].uv
  m=o.data.materials[0];bs=m.node_tree.nodes.get('Principled BSDF');tex=bs.inputs['Base Color'].links[0].from_node.image;pix=np.array(tex.pixels[:]).reshape(tex.size[1],tex.size[0],4);cc=pix[np.clip((uv[:,1]*tex.size[1]).astype(int),0,tex.size[1]-1),np.clip((uv[:,0]*tex.size[0]).astype(int),0,tex.size[0]-1),:3]
  mask=(abs(p[:,0])>.16)&(p[:,2]<.63)&(p[:,2]>.27)&(cc[:,0]>cc[:,1]*1.12)&(cc[:,1]>cc[:,2]*1.10)&(cc[:,0]>.25)
  for sign in [-1,1]:
   q=p[mask&(p[:,0]*sign>0)];print(stem,sign,len(q),np.round(np.quantile(q,[0,.1,.5,.9,1],axis=0),3).tolist() if len(q) else [],flush=True)
