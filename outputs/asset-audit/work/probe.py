import bpy, json, math, os
from mathutils import Vector
from pathlib import Path
root=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger')
report=[]
for stem in ['B01-lantern-shop','C01-hero']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(root/'outputs/model-assets'/f'{stem}.glb'))
 objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];bpy.context.view_layer.update()
 pts=[o.matrix_world@Vector(c) for o in objs for c in o.bound_box];lo=Vector([min(p[k] for p in pts) for k in range(3)]);hi=Vector([max(p[k] for p in pts) for k in range(3)]);dims=hi-lo
 empty=bpy.data.objects.new(stem,None);bpy.context.collection.objects.link(empty)
 for o in list(bpy.context.scene.objects):
  if o!=empty and o.parent is None:o.parent=empty
 scale=3/dims.z;empty.scale=(scale,)*3;empty.location=(-float((lo.x+hi.x)/2)*scale,-float((lo.y+hi.y)/2)*scale,-float(lo.z)*scale)
 bpy.context.view_layer.update()
 scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=8;scene.render.resolution_x=384;scene.render.resolution_y=384;scene.render.resolution_percentage=100
 scene.world=bpy.data.worlds.new('Neutral');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.18,.21,.25,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.7
 for pos,power,size in [((4,5,7),650,5),((-4,-3,5),450,5)]:
  d=bpy.data.lights.new('Softbox','AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new('Softbox',d);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,1.3))-o.location).to_track_quat('-Z','Y').to_euler()
 d=bpy.data.cameras.new('Camera');cam=bpy.data.objects.new('Camera',d);scene.collection.objects.link(cam);scene.camera=cam;d.type='ORTHO';d.ortho_scale=max(3.8,dims.x*scale*1.25,dims.y*scale*1.25)
 for label,angle in [('front',0),('right',math.pi/2),('back',math.pi),('left',math.pi*1.5)]:
  cam.location=(math.sin(angle)*8,math.cos(angle)*8,3.2);cam.rotation_euler=(Vector((0,0,1.5))-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(root/'outputs/asset-audit/renders'/f'{stem}-{label}.png');bpy.ops.render.render(write_still=True)
 report.append({'stem':stem,'blenderBoundsMin':list(lo),'blenderBoundsMax':list(hi),'dimensions':list(dims),'objects':len(objs),'faces':sum(len(o.data.polygons) for o in objs),'images':[{'name':i.name,'size':list(i.size)} for i in bpy.data.images]})
 (root/'outputs/asset-audit/work/probe.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print('PROBE_COMPLETE')
