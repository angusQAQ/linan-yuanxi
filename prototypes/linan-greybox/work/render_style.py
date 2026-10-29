import bpy, math
from pathlib import Path
from mathutils import Vector
BASE=Path(__file__).resolve().parents[1]
ROOT=BASE.parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=12
scene.render.resolution_x=1600;scene.render.resolution_y=850;scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
for filename,x,target in [('C01-hero.glb',-5,3.8),('B01-lantern-shop.glb',0,3.8),('S01-stocked-lantern-stall.glb',5.1,3.8)]:
    before=set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'outputs/model-assets'/filename))
    objs=set(scene.objects)-before
    meshes=[o for o in objs if o.type=='MESH']
    corners=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
    low=Vector([min(v[i] for v in corners) for i in range(3)]);high=Vector([max(v[i] for v in corners) for i in range(3)])
    height=high.z-low.z;scale=target/max(height,.001)
    parent=bpy.data.objects.new(filename,None);scene.collection.objects.link(parent)
    for o in objs:
        if o.parent not in objs:o.parent=parent
    parent.scale=(scale,)*3;parent.location=(x-(low.x+high.x)*.5*scale,-(low.y+high.y)*.5*scale,-low.z*scale)
for im in bpy.data.images:
    if im.type=='IMAGE' and max(im.size)>1024:im.scale(1024,1024)
world=bpy.data.worlds.new('StyleWorld');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.5,.5,.5,1);world.node_tree.nodes['Background'].inputs[1].default_value=.5;scene.world=world
for name,location,power,size in [('Key',(-5,-8,10),1800,8),('Fill',(7,-2,7),900,7)]:
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size
    o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=location;o.rotation_euler=(Vector((0,0,2))-o.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Camera');camera=bpy.data.objects.new('Camera',data);scene.collection.objects.link(camera);camera.location=(6,-18,10);camera.rotation_euler=(Vector((0,0,1.8))-camera.location).to_track_quat('-Z','Y').to_euler();data.type='ORTHO';data.ortho_scale=17;scene.camera=camera
scene.render.image_settings.file_format='PNG';scene.render.filepath=str(BASE/'reference/model-style-board.png');bpy.ops.render.render(write_still=True)
print('STYLE_REFERENCE_READY')
