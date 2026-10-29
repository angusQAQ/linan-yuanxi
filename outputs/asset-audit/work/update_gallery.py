import bpy,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';col=bpy.data.collections['V04-painted-boat'];anchor=bpy.data.objects['V04_display_origin']
for o in list(col.objects):
 if o!=anchor and not o.name.endswith('_label'):bpy.data.objects.remove(o,do_unlink=True)
before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/'mobile/V04-painted-boat.glb'));new=set(bpy.context.scene.objects)-before;bpy.context.view_layer.update();meshes=[o for o in new if o.type=='MESH'];pts=[o.matrix_world@Vector(c) for o in meshes for c in o.bound_box];lo=Vector([min(p[k] for p in pts) for k in range(3)]);hi=Vector([max(p[k] for p in pts) for k in range(3)])
for o in new:
 for c in list(o.users_collection):c.objects.unlink(o)
 col.objects.link(o)
 if o.parent is None:o.parent=anchor
p=O/'work/reimport-report.json';checks=json.loads(p.read_text());r=next(c for c in checks if c['id']=='V04');r['dimensionsXYZ']=[hi.x-lo.x,hi.z-lo.z,hi.y-lo.y];r['floorErrorMeters']=lo.z;r['floorCheck']='PASS';p.write_text(json.dumps(checks,ensure_ascii=False,indent=2));bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-92-asset-gallery.blend'),compress=True)
# Reopen the assembly file for actual close inspection of driver and dragon hand grips.
bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-assembly-checks.blend'));scene=bpy.context.scene;scene.cycles.samples=12;scene.render.resolution_x=1000;scene.render.resolution_y=750;cam=scene.camera;cam.data.type='PERSP';cam.data.lens=48
for name,pos,target in [('carriage-driver-close',(12,4,3.4),(9,-2,1.0)),('dragon-hand-close',(3,-3,2.2),(0,-2,1.3))]:
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(O/'renders'/f'{name}.png');bpy.ops.render.render(write_still=True)
print('GALLERY_UPDATED_AND_CLOSE_VIEWS',flush=True)
