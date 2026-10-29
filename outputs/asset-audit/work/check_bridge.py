import bpy,json
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(O/'mobile/B13-stone-bridge.glb'));bpy.context.view_layer.update();vs=[];fs=[]
for o in bpy.context.scene.objects:
 if o.type!='MESH':continue
 n=len(vs);vs.extend([o.matrix_world@v.co for v in o.data.vertices]);fs.extend([tuple(n+i for i in p.vertices) for p in o.data.polygons])
bvh=BVHTree.FromPolygons(vs,fs,all_triangles=True);result=[]
for x in [-3,-1.5,0,1.5,3]:
 for y in [-1.3,-.65,0,.65,1.3]:
  loc,normal,index,dist=bvh.ray_cast(Vector((x,y,-.7)),Vector((0,0,1)),10)
  if loc:result.append({'x':x,'z':-y,'undersideY':float(loc.z),'clearanceAboveWater':float(loc.z+.7)})
(O/'work/bridge-clearance.json').write_text(json.dumps(result,indent=2));print('BRIDGE_CLEARANCE',min(a['undersideY'] for a in result),min(a['clearanceAboveWater'] for a in result))
