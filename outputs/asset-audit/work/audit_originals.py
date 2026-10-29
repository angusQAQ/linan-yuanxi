import bpy, numpy as np, json, math, hashlib, time, traceback
from pathlib import Path
from mathutils import Vector, Matrix
ROOT=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger')
OUT=ROOT/'outputs/asset-audit';layout=json.loads((ROOT/'prototypes/linan-greybox/dist/layout.json').read_text())
# Original assets remain immutable. Uniform scaling preserves the generated silhouette.
for asset in layout['catalog']:
 stem=asset['stem'];aid=asset['id'];dest=OUT/'work/raw'/f'{stem}.json'
 if dest.exists():continue
 try:
  t=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);src=ROOT/'outputs/model-assets'/f'{stem}.glb'
  bpy.ops.import_scene.gltf(filepath=str(src));bpy.context.view_layer.update()
  objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];pts=[o.matrix_world@Vector(p) for o in objs for p in o.bound_box]
  lo=np.array([min(p[k] for p in pts) for k in range(3)]);hi=np.array([max(p[k] for p in pts) for k in range(3)]);dim=hi-lo
  instance=next(i for i in layout['instances'] if i['asset']==aid);guide=instance.get('size',[.7,1.8,.6])
  if aid.startswith('C'):axis=2;target=1.22 if aid in ['C05','C06'] else 1.8
  elif aid.startswith('B'):axis=1 if aid=='B13' else 2 if aid=='B11' else 0;target=22 if aid=='B13' else guide[1] if aid=='B11' else guide[0]
  elif aid in ['L09','L10','L11']:axis=1;target=2.7
  elif aid.startswith('N'):axis=2;target=guide[1]
  elif aid.startswith('S'):axis=0;target=3.8
  elif aid=='V03':axis=2;target=1.7
  elif aid in ['V01','V04','V05']:axis=1;target=guide[2]
  elif aid=='P18':axis=int(np.argmax(dim));target=3.2
  elif aid.startswith('E'):axis=0;target=guide[0] if guide[0]>1 else max(guide)
  elif aid in ['P01','P02']:axis=2;target=1.0 if aid=='P01' else 2.4
  elif aid=='P12':axis=int(np.argmax(dim));target=.8
  elif aid=='P16':axis=int(np.argmax(dim));target=2.65
  elif aid=='P14':axis=int(np.argmax(dim));target=.24
  elif aid=='P10':axis=int(np.argmax(dim));target=2
  elif aid=='P17':axis=int(np.argmax(dim));target=1.7
  elif aid=='V02':axis=int(np.argmax(dim));target=1.1
  elif aid.startswith('L'):axis=2;target=1 if aid=='L08' else .35 if aid=='L05' else .7
  else:axis=int(np.argmax(dim));target=max(guide)
  scale=target/max(float(dim[axis]),1e-9);center=(lo+hi)/2
  # Source fronts face Blender -Y. Canonical is Blender +Y, glTF -Z.
  yaw=math.pi
  metrics={'vertices':0,'triangles':0,'degenerateTriangles':0,'boundaryEdgesAfterPositionWeld':0,'nonManifoldEdgesAfterPositionWeld':0,'inconsistentWindingEdges':0,'nonFinitePositions':0,'nonFiniteNormals':0,'missingUVObjects':0,'looseVertices':0,'zeroAreaUVTriangles':0}
  for o in objs:
   m=o.data;m.calc_loop_triangles();v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3)
   normals=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('normal',normals)
   f=np.empty(len(m.loop_triangles)*3,np.int32);m.loop_triangles.foreach_get('vertices',f);f=f.reshape(-1,3)
   metrics['vertices']+=len(v);metrics['triangles']+=len(f);metrics['nonFinitePositions']+=int(np.count_nonzero(~np.isfinite(v)));metrics['nonFiniteNormals']+=int(np.count_nonzero(~np.isfinite(normals)))
   used=np.unique(f);metrics['looseVertices']+=len(v)-len(used)
   area=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1)
   metrics['degenerateTriangles']+=int(np.count_nonzero(area<max(float(np.linalg.norm(dim))**2*1e-14,1e-20)))
   # Position weld used only for measurement; never modifies the source mesh.
   q=np.rint(v/max(float(np.linalg.norm(dim))*1e-6,1e-9)).astype(np.int64)
   _,inverse=np.unique(q,axis=0,return_inverse=True);wf=inverse[f]
   edges=np.concatenate([wf[:,[0,1]],wf[:,[1,2]],wf[:,[2,0]]]);sign=np.where(edges[:,0]<edges[:,1],1,-1)
   edges.sort(axis=1);_,inv,cnt=np.unique(edges,axis=0,return_inverse=True,return_counts=True)
   totals=np.bincount(inv,weights=sign,minlength=len(cnt))
   metrics['boundaryEdgesAfterPositionWeld']+=int(np.count_nonzero(cnt==1));metrics['nonManifoldEdgesAfterPositionWeld']+=int(np.count_nonzero(cnt>2));metrics['inconsistentWindingEdges']+=int(np.count_nonzero((cnt==2)&(np.abs(totals)>0)))
   if not m.uv_layers:metrics['missingUVObjects']+=1
   else:
    uv=np.empty(len(m.loops)*2,np.float32);m.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2);loops=np.empty(len(m.loop_triangles)*3,np.int32);m.loop_triangles.foreach_get('loops',loops);loops=loops.reshape(-1,3);a=uv[loops[:,1]]-uv[loops[:,0]];b=uv[loops[:,2]]-uv[loops[:,0]];metrics['zeroAreaUVTriangles']+=int(np.count_nonzero(np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0])<1e-14))
  mats=[]
  for mat in bpy.data.materials:
   bs=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if mat.use_nodes else None
   mats.append({'name':mat.name,'backfaceCulling':mat.use_backface_culling,'roughness':float(bs.inputs['Roughness'].default_value) if bs else None,'baseColorMapped':bool(bs and bs.inputs['Base Color'].is_linked),'normalMapped':bool(bs and bs.inputs['Normal'].is_linked)})
  dims=[float(dim[0]*scale),float(dim[2]*scale),float(dim[1]*scale)]
  budget=60000 if aid.startswith('B') else 24000 if aid.startswith('C') else 22000 if aid.startswith('S') else 14000 if aid.startswith('N') else 24000 if aid.startswith('V') else 6000 if aid.startswith('L') else 12000 if aid.startswith('E') else 5000
  if aid in ['B01','B02','B11','B13']:budget=80000
  if aid in ['L09','L10','L11']:budget=16000
  report={'id':aid,'stem':stem,'name':asset['name'],'source':str(src),'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'bytes':src.stat().st_size,'importStatus':'PASS','nativeBoundsMin':lo.tolist(),'nativeBoundsMax':hi.tolist(),'uniformScale':scale,'sourceYawToCanonical':yaw,'canonicalDimensionsXYZ':dims,'groundCenterGLTF':[float(center[0]),float(lo[2]),float(-center[1])],'primaryScaleAxisBlender':axis,'primaryTargetMeters':target,'desktopTriangleTarget':budget,'mobileTriangleTarget':int(budget*.4),'metrics':metrics,'materials':mats,'textures':[{'name':i.name,'size':list(i.size),'packed':bool(i.packed_file),'channels':i.channels} for i in bpy.data.images if i.type=='IMAGE'],'skins':sum(o.type=='ARMATURE' for o in bpy.context.scene.objects),'animations':len(bpy.data.actions),'durationSeconds':round(time.time()-t,2),'surfaceCheck':'PASS' if not any(metrics[k] for k in ['nonFinitePositions','nonFiniteNormals','degenerateTriangles']) else 'FAIL','watertightSuitability':'UNKNOWN','selfIntersection':'NOT_CHECKED'}
  dest.write_text(json.dumps(report,ensure_ascii=False,indent=2));print('AUDITED',aid,report['durationSeconds'],flush=True)
 except Exception:
  (OUT/'work'/f'{stem}-error.txt').write_text(traceback.format_exc());print(traceback.format_exc(),flush=True)
(OUT/'work/raw-complete.txt').write_text('complete')
