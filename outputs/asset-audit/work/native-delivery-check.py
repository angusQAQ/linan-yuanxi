import bpy,json
from pathlib import Path
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';reports=[]
# Replace the three experimental image-baked foliage libraries with final vertex-color derivatives.
bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-lantern-street.blend'))
for stem in ['N01-willow','N02-street-tree','N03-blossom-tree']:
 col=bpy.data.collections.get(stem+'_library')
 for o in list(col.objects):bpy.data.objects.remove(o,do_unlink=True)
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(O/'web-lod'/f'{stem}.glb'))
 for obj in set(bpy.context.scene.objects)-before:
  for c in list(obj.users_collection):c.objects.unlink(obj)
  col.objects.link(obj)
bpy.context.scene.frame_set(1);bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-lantern-street.blend'),compress=True);bpy.context.scene.cycles.samples=8;bpy.context.scene.render.filepath=str(O/'renders/lantern-street-blender.png');bpy.ops.render.render(write_still=True)
for name in ['linan-92-asset-gallery','linan-lantern-street','linan-assembly-checks']:
 bpy.ops.wm.open_mainfile(filepath=str(O/'blender'/f'{name}.blend'));missing=[]
 for image in bpy.data.images:
  if image.source=='FILE' and not image.packed_file and not Path(bpy.path.abspath(image.filepath)).is_file():missing.append(image.name)
 rigs=[{'name':o.name,'action':o.animation_data.action.name if o.animation_data and o.animation_data.action else None} for o in bpy.data.objects if o.type=='ARMATURE']
 reports.append({'file':name+'.blend','reopen':'PASS','missingImages':missing,'externalLibraries':len(bpy.data.libraries),'visibleCustomShapeHelpers':[o.name for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('Icosphere') and not o.hide_render],'rigActions':rigs,'collections':len(bpy.data.collections),'objects':len(bpy.data.objects)})
(O/'work/native-delivery-check.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2));print('NATIVE_REOPEN_CHECK',reports,flush=True)
