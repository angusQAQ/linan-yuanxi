"""Consolidate the authored parts into one mesh with four vertex-painted materials."""
import bpy
import json
from pathlib import Path

OUT=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger/outputs/model-assets/c05-local-model')
scene=bpy.data.scenes['C05_Local_Character']
previous_scene=bpy.context.window.scene
bpy.context.window.scene=scene
root=next(o for o in scene.objects if o.type=='EMPTY' and o.get('asset_id')=='C05-boy')
parts=[o for o in scene.objects if o.type=='MESH' and not o.get('runtime_mesh')]

def classify(name):
    if any(x in name for x in ['eye_white','brown_iris','eye_pupil','eye_highlight']):return 3
    if any(x in name for x in ['skin','face_vertex_paint','ear_inner','lip','nose_shadow','fingernails']):return 1
    if any(x in name for x in ['dark_brown_hair','hair_ridges','hair_grooves']):return 2
    return 0

materials=[]
for name,roughness in [('Cloth',.84),('Skin',.66),('Hair',.68),('Eyes',.26)]:
    material=bpy.data.materials.new('C05_Runtime_'+name)
    material.use_nodes=True
    material.diffuse_color=(1,1,1,1)
    shader=next(n for n in material.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value=(1,1,1,1)
    shader.inputs['Roughness'].default_value=roughness
    color=material.node_tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name='Color'
    material.node_tree.links.new(color.outputs['Color'],shader.inputs['Base Color'])
    materials.append(material)

vertices=[]
faces=[]
face_materials=[]
face_smooth=[]
corner_colors=[]
for obj in parts:
    offset=len(vertices)
    vertices.extend(tuple(obj.matrix_world@v.co) for v in obj.data.vertices)
    color_attr=obj.data.color_attributes.get('Color')
    for polygon in obj.data.polygons:
        source_material=obj.data.materials[polygon.material_index]
        faces.append(tuple(offset+i for i in polygon.vertices))
        face_materials.append(classify(source_material.name))
        face_smooth.append(polygon.use_smooth)
        for loop_index in polygon.loop_indices:
            corner_colors.append(tuple(color_attr.data[loop_index].color) if color_attr else tuple(source_material.diffuse_color))

data=bpy.data.meshes.new('C05_Boy_Runtime')
data.from_pydata(vertices,[],faces)
data.update()
for material in materials:data.materials.append(material)
for polygon,index,smooth in zip(data.polygons,face_materials,face_smooth):
    polygon.material_index=index
    polygon.use_smooth=smooth
attr=data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
for slot,color in zip(attr.data,corner_colors):slot.color=color
runtime=bpy.data.objects.new('C05_Boy_Runtime',data)
runtime['runtime_mesh']=True
runtime['asset_id']='C05-boy'
runtime['construction']='Authored mesh with vertex-painted materials'
runtime.parent=root
scene.collection.objects.link(runtime)
for obj in parts:
    obj.hide_render=True
    obj.hide_viewport=True
    obj['editable_source_part']=True
for obj in scene.objects:obj.select_set(False)
runtime.select_set(True)
root.select_set(True)
bpy.context.view_layer.objects.active=runtime
bpy.ops.export_scene.gltf(filepath=str(OUT/'C05-boy.glb'),export_format='GLB',use_selection=True,
    use_active_scene=True,export_materials='EXPORT',export_extras=True,export_animations=False,
    export_apply=True,export_vertex_color='MATERIAL')
report=json.loads((OUT/'build-report.json').read_text())
report['optimized_mesh_objects']=1
report['optimized_materials']=4
report['optimized_vertices']=len(data.vertices)
report['optimized_triangles']=sum(len(p.vertices)-2 for p in data.polygons)
report['editable_source_parts']=len(parts)
report['appearance_method']='Vertex colors, fully embedded in GLB; no external textures'
(OUT/'build-report.json').write_text(json.dumps(report,indent=2))
bpy.data.libraries.write(str(OUT/'C05-boy.blend'),{scene},fake_user=True,compress=True)
bpy.context.window.scene=previous_scene
print(json.dumps({'asset':'C05-boy','meshes':1,'materials':4,'triangles':report['optimized_triangles'],'bytes':(OUT/'C05-boy.glb').stat().st_size}))
