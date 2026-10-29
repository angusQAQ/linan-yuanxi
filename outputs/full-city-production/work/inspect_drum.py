import bpy,json,numpy as np
from pathlib import Path
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');stem=json.loads((R/'prototypes/linan-greybox/dist/full-city/assets.json').read_text())['P11']['stem'];bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(R/'outputs/asset-audit/mobile'/(stem+'.glb')))
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 m=o.matrix_world;n=m.to_3x3();pts=np.array([tuple(m@v.co) for v in o.data.vertices]);norm=np.array([tuple(n@v.normal) for v in o.data.vertices]);print('BOUNDS',pts.min(axis=0),pts.max(axis=0))
 for sign in [-1,1]:
  v=pts[(norm[:,1]*sign>.8)&(pts[:,2]>.35)&(np.abs(pts[:,0])<.3)];
  if not len(v):continue
  print('FACE',sign,'count',len(v),'bounds',v.min(axis=0),v.max(axis=0));coef=np.linalg.lstsq(np.c_[v[:,2],np.ones(len(v))],v[:,1],rcond=None)[0];print('PLANE y=a*z+b',coef)
