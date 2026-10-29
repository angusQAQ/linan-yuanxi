import bpy,json,numpy as np
from pathlib import Path
r=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger')
for name in ['V01-carriage','V03-horse','B08-music-stage','B13-stone-bridge','E11-wood-pier']:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(r/'outputs/asset-audit/mobile'/(name+'.glb')));bpy.context.view_layer.update();p=np.array([list(o.matrix_world@v.co) for o in bpy.context.scene.objects if o.type=='MESH' for v in o.data.vertices]);print(name,'BOUND',p.min(0),p.max(0),flush=True)
 for z in [.1,.3,.5,.7,1.,1.5,2.]:
  q=p[abs(p[:,2]-z)<.06]
  if len(q):print('Z',z,'xy',np.round(np.quantile(q[:,:2],[.05,.5,.95],axis=0),3),flush=True)
