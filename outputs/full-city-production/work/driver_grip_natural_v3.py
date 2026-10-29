import bpy,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';stem='C15-carriage-driver';catalog=json.loads((R/'prototypes/linan-greybox/dist/full-city/assets.json').read_text());stem=catalog['C15']['stem']
bpy.ops.wm.open_mainfile(filepath=str(O/'blender-natural-v2'/(stem+'-natural.blend')))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE');meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render]
# Keep the original hand mesh in the archived source. Curl its finger region into
# the palm rather than deleting vertices or altering the original asset.
for obj in meshes:
 for side in ['L','R']:
  name='hand.'+side;group=obj.vertex_groups.get(name)
  if not group:continue
  bone=rig.data.bones[name];m=bone.matrix_local;inv=m.inverted()
  for v in obj.data.vertices:
   if not any(g.group==group.index and g.weight>.80 for g in v.groups):continue
   co=inv@v.co
   if co.y>.035:
    u=min(1,max(0,(co.y-.035)/.08));co.y=.035+.022*(1-u);co.z+=.022*u;v.co=m@co
# Reuse the authored closed palms, parented to the identical rest skeleton.
with bpy.data.libraries.load(str(O/'blender-final'/(stem+'-animated.blend')),link=False) as (src,dst):dst.objects=[n for n in src.objects if n.startswith('馬伕握韁掌心_')]
for obj in dst.objects:
 bpy.context.collection.objects.link(obj);obj.hide_render=False;obj.hide_viewport=False;obj.hide_set(False);obj.parent=rig
 for mod in obj.modifiers:
  if mod.type=='ARMATURE':mod.object=rig;mod.use_deform_preserve_volume=False
 meshes.append(obj)
rig.animation_data.action=next(a for a in bpy.data.actions if a.name=='C15_Drive');bpy.context.scene.frame_set(1)
for folder in ['rigged-natural-v3','blender-natural-v3']:(O/folder).mkdir(exist_ok=True)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for obj in meshes:obj.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(O/'rigged-natural-v3'/(stem+'.glb')),use_selection=True,export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_extras=True)
bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender-natural-v3'/(stem+'-natural.blend')),compress=True)
print('DRIVER_GRIP_V3',len(meshes),flush=True)
