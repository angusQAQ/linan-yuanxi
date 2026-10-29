import bpy,math,random,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';PACK=R/'outputs/hunyuan-reference-pack'
random.seed(81213)
def material(name,col):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1);m.use_nodes=True;bs=m.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(*col,1);bs.inputs['Roughness'].default_value=.88
 noise=m.node_tree.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=24;bump=m.node_tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.012;m.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);m.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal']);return m
def box(name,p,s,mat,bevel=.015):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=name;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(mat)
 if bevel:mod=o.modifiers.new('柔和石邊','BEVEL');mod.width=bevel;mod.segments=1;o.modifiers.new('加權法線','WEIGHTED_NORMAL')
 return o
def wall_segment(a,b,mats):
 start=Vector(a);end=Vector(b);axis=(end-start).normalized();length=(end-start).length;perp=Vector((-axis.y,axis.x,0));mid=(start+end)/2
 # Brick courses are real geometry; the centre remains solid, not a hollow shell.
 body=box('實心牆體',(mid.x,mid.y,2.43),(length,2.18,3.30),mats[1],.025);body.rotation_euler.z=math.atan2(axis.y,axis.x)
 for row in range(2):
  pitch=1.;n=math.ceil(length/pitch)
  for i in range(n):
   l=length/n-.012;p=start+axis*((i+.5)*length/n);o=box('條石基座',(p.x,p.y,.20+row*.4),(length/n-.012,2.4,.39),mats[(i+row)%len(mats)],.025);o.rotation_euler.z=math.atan2(axis.y,axis.x)
 for side in [-1,1]:
  for row in range(13):
   z=.80+(row+.5)*.24;offset=.25 if row%2 else 0;cursor=0
   while cursor<length-.005:
    w=min(.50 if cursor else .50-offset,length-cursor);p=start+axis*(cursor+w/2)+perp*(side*1.112);o=box('磚石面層',(p.x,p.y,z),(w-.008,.025,.23),random.choice(mats),0);o.rotation_euler.z=math.atan2(axis.y,axis.x);cursor+=w
  # Long cap and periodic parapet maintain the same phase on repeated 8m units.
  p=mid+perp*side*1.06;o=box('牆頂壓石',(p.x,p.y,4.02),(length,.30,.18),mats[0],.018);o.rotation_euler.z=math.atan2(axis.y,axis.x)
  n=round(length/1.6)
  for i in range(n):
   p=start+axis*((i+.5)*length/n)+perp*side*1.05;o=box('城垛',(p.x,p.y,4.41),(.78,.34,.78),mats[0],.025);o.rotation_euler.z=math.atan2(axis.y,axis.x)
 walkway=box('牆頂步道',(mid.x,mid.y,3.95),(length,1.72,.12),mats[2],.01);walkway.rotation_euler.z=math.atan2(axis.y,axis.x)
for aid,stem in [('E12','E12-song-city-wall'),('E13','E13-city-wall-corner')]:
 bpy.ops.wm.read_factory_settings(use_empty=True);mats=[material('灰石'+str(i),(.30+i*.018,.285+i*.016,.25+i*.015)) for i in range(5)]
 if aid=='E12':wall_segment((-4,0,0),(4,0,0),mats)
 else:
  wall_segment((-2,1.2,0),(2,1.2,0),mats);wall_segment((-2,-2.8,0),(-2,1.2,0),mats)
 # The sources are intentionally labelled as reference/temporary wall geometry.
 objects=list(bpy.context.scene.objects)
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.convert(target='MESH');bpy.ops.object.join();model=bpy.context.object;model.name=aid+'_參考幾何母件';model['purpose']='Temporary reference geometry; final Hunyuan model supplied by user.'
 points=[v.co for v in model.data.vertices];cx=(min(v.x for v in points)+max(v.x for v in points))/2;cy=(min(v.y for v in points)+max(v.y for v in points))/2
 for v in model.data.vertices:v.co.x-=cx;v.co.y-=cy

 folder=PACK/stem;folder.mkdir(exist_ok=True)
 bpy.ops.export_scene.gltf(filepath=str(O/'models'/(stem+'-preview.glb')),export_format='GLB',export_animations=False)
 scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.world=bpy.data.worlds.new('白色工作室');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(1,1,1,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=1;scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True;scene.render.resolution_x=1024;scene.render.resolution_y=1024;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='Standard'
 for pos in [(4,-6,10),(-5,4,7)]:
  data=bpy.data.lights.new('柔光','AREA');data.energy=950;data.size=7;o=bpy.data.objects.new('柔光',data);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,2.4))-o.location).to_track_quat('-Z','Y').to_euler()
 data=bpy.data.cameras.new('正交相機');cam=bpy.data.objects.new('正交相機',data);scene.collection.objects.link(cam);data.type='ORTHO';data.ortho_scale=10.4;scene.camera=cam
 centre=Vector((0,0,2.4));views={}
 for label,direction in [('front',(0,1,0)),('back',(0,-1,0)),('left',(-1,0,0)),('right',(1,0,0))]:
  cam.location=centre+Vector(direction)*20;cam.rotation_euler=(centre-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(folder/(label+'.png'));bpy.ops.render.render(write_still=True);views[label]={'orthographic':True,'cameraDirection':direction,'orthoScaleMeters':10.4,'objectHeightMeters':4.8,'file':label+'.png'}
 (folder/'views.json').write_text(json.dumps({'asset':aid,'stem':stem,'views':views,'sheetLayout':['front','back','left','right'],'note':'All views are actual rotations of one immutable reference mesh, with identical orthographic scale. E13 is a connected perpendicular assembly.'},ensure_ascii=False,indent=2))
 (folder/'規格.md').write_text('# '+aid+' 城牆參考\n\n'+('直牆：長 8 米、厚 2.4 米、總高 4.8 米。兩端為平接面。' if aid=='E12' else '轉角：兩段互相垂直的城牆；厚度與高度沿用 E12。接點應與直牆一致。')+'\n\nfront.png、back.png、left.png、right.png 為同一幾何母件的正交渲染，按混元的對應視角欄位上傳；sheet.png 只作總覽。這是配合遊戲比例的風格化設計，並非考古復原圖。完成後請將 GLB 存到 outputs/model-assets/'+stem+'.glb。\n')
 bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender'/(stem+'-reference.blend')),compress=True);print('WALL_REFERENCE',aid,flush=True)
