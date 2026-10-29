import bpy,json,math,numpy as np,time
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';catalog=json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text())['catalog'];bpy.ops.wm.read_factory_settings(use_empty=True);checks=[]
for idx,a in enumerate(catalog):
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/'mobile'/f"{a['stem']}.glb"));new=set(bpy.context.scene.objects)-before;bpy.context.view_layer.update();meshes=[o for o in new if o.type=='MESH'];pts=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box];lo=Vector([min(p[k] for p in pts) for k in range(3)]);hi=Vector([max(p[k] for p in pts) for k in range(3)])
 collection=bpy.data.collections.new(a['stem']);bpy.context.scene.collection.children.link(collection);anchor=bpy.data.objects.new(a['id']+'_display_origin',None);collection.objects.link(anchor)
 triangles=0;deg=0;finite=0
 for o in new:
  for c in list(o.users_collection):c.objects.unlink(o)
  collection.objects.link(o)
  if o.parent is None:o.parent=anchor
  if o.type=='MESH':
   m=o.data;m.calc_loop_triangles();triangles+=len(m.loop_triangles);v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3);finite+=int(np.count_nonzero(~np.isfinite(v)));f=np.empty(len(m.loop_triangles)*3,np.int32);m.loop_triangles.foreach_get('vertices',f);f=f.reshape(-1,3);area=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1);deg+=int(np.count_nonzero(area<1e-15));o.name=a['id']+'_mesh'
 anchor.location=((idx%12)*32,-(idx//12)*32,0);anchor['asset_id']=a['id'];anchor['source_path']=str(R/'outputs/model-assets'/f"{a['stem']}.glb");anchor['front_axis']='Blender +Y / glTF -Z';anchor['units']='metres';anchor['original_preserved']=True
 font=bpy.data.curves.new(a['id']+'_label','FONT');font.body=a['stem'];font.size=.65;txt=bpy.data.objects.new(a['id']+'_label',font);collection.objects.link(txt);txt.location=(anchor.location.x-6,anchor.location.y+7,.02)
 checks.append({'id':a['id'],'floorErrorMeters':float(lo.z),'dimensionsXYZ':[float(hi.x-lo.x),float(hi.z-lo.z),float(hi.y-lo.y)],'triangles':triangles,'nonFinite':finite,'zeroAreaTriangles':deg,'reimport':'PASS','floorCheck':'PASS' if abs(lo.z)<.002 else 'FAIL'});(O/'work/reimport-report.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2));print('GALLERY',a['id'],flush=True)
scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new('Gallery world');scene.world.color=(.1,.1,.1)
d=bpy.data.cameras.new('Gallery overview');cam=bpy.data.objects.new('Gallery overview',d);scene.collection.objects.link(cam);cam.location=(176,-300,280);target=Vector((176,-112,0));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();d.type='ORTHO';d.ortho_scale=400;scene.camera=cam
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':area.spaces.active.region_3d.view_distance=160;area.spaces.active.region_3d.view_location=(176,-112,0)
text=bpy.data.texts.new('READ_ME');text.write('Calibrated mobile derivative gallery. 92 asset collections at true metre scale. Original files remain in outputs/model-assets. Each display origin records source path. Blender +Y is front, Z is up. glTF -Z is front, Y is up. Basic character rigs are in the separate rig files. Boundary counts and self-intersection limitations are documented in the audit report.');bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-92-asset-gallery.blend'),compress=True);print('GALLERY_SAVED',flush=True)
