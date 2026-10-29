import bpy, json, math, time, traceback
from pathlib import Path
from mathutils import Vector
ROOT=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');OUT=ROOT/'outputs/asset-audit';layout=json.loads((ROOT/'prototypes/linan-greybox/dist/layout.json').read_text())
for a in layout['catalog']:
 stem=a['stem'];done=OUT/'work'/f'{stem}-render.json'
 if done.exists():continue
 for n in range(1500):
  if (OUT/'work/optimized'/f'{stem}.json').exists():break
  time.sleep(1)
 try:
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(OUT/'desktop'/f'{stem}.glb'));bpy.context.view_layer.update()
  meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];pts=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box];lo=Vector([min(p[k] for p in pts) for k in range(3)]);hi=Vector([max(p[k] for p in pts) for k in range(3)]);dims=hi-lo
  floorError=float(lo.z);empty=bpy.data.objects.new('Diagnostic presentation only',None);bpy.context.collection.objects.link(empty)
  for o in list(bpy.context.scene.objects):
   if o!=empty and o.parent is None:o.parent=empty
  s=3/max(dims);empty.scale=(s,)*3;empty.location=(-float((lo.x+hi.x)/2)*s,-float((lo.y+hi.y)/2)*s,-float(lo.z)*s)
  bpy.context.view_layer.update();height=dims.z*s
  scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=4;scene.render.resolution_x=256;scene.render.resolution_y=256;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'
  scene.world=bpy.data.worlds.new('Neutral');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.22,.25,.29,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.8
  for pos,power in [((4,5,7),850),((-4,-3,5),650)]:
   d=bpy.data.lights.new('Softbox','AREA');d.energy=power;d.shape='DISK';d.size=5;o=bpy.data.objects.new('Softbox',d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,height/2))-o.location).to_track_quat('-Z','Y').to_euler()
  d=bpy.data.cameras.new('Inspection');cam=bpy.data.objects.new('Inspection',d);scene.collection.objects.link(cam);scene.camera=cam;d.type='ORTHO';d.ortho_scale=3.65
  for label,angle in [('front',0),('right',math.pi/2),('back',math.pi),('left',math.pi*1.5)]:
   cam.location=(math.sin(angle)*8,math.cos(angle)*8,height/2+1.4);cam.rotation_euler=(Vector((0,0,height/2))-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(OUT/'renders'/f'{stem}-canonical-{label}.png');bpy.ops.render.render(write_still=True)
  done.write_text(json.dumps({'id':a['id'],'stem':stem,'floorErrorMeters':floorError,'dimensionsXYZ':[dims.x,dims.z,dims.y],'reimportStatus':'PASS','views':4},indent=2));print('RENDERED',a['id'],flush=True)
 except Exception:(OUT/'work'/f'{stem}-render-error.txt').write_text(traceback.format_exc());print(traceback.format_exc(),flush=True)
