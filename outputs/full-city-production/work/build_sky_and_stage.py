import bpy,json,math,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';D=R/'prototypes/linan-greybox/dist/full-city';rng=np.random.default_rng(61025)
bpy.ops.wm.read_factory_settings(use_empty=True)
w,h=2048,1024;yy,xx=np.mgrid[0:h,0:w];u=xx/w;v=yy/h
haze=(np.sin(u*math.tau*3+np.sin(v*math.tau*2))*.5+.5)*(np.cos(v*math.pi)**2)*.003
pixels=np.zeros((h,w,4),dtype=np.float32);pixels[:,:,:3]=np.stack([.006+haze*.4,.019+haze*.6,.031+haze],axis=-1);pixels[:,:,3]=1
for n in range(4600):
 a=rng.random()*math.tau;polar=math.acos(rng.uniform(.02,1));x=int(a/math.tau*w);y=int(polar/math.pi*h);power=rng.uniform(.2,1)**3*.6+.035
 for dy,dx,gain in [(0,0,1),(-1,0,.12),(1,0,.12),(0,-1,.12),(0,1,.12)]:
  if 0<=y+dy<h:pixels[y+dy,(x+dx)%w,:3]+=np.array([.72,.83,1])*power*gain
image=bpy.data.images.new('全周星空｜含頭頂天空',width=w,height=h,alpha=True);image.pixels.foreach_set(np.flipud(pixels).ravel());image.filepath_raw=str(D/'environment/linan-night-sky.png');image.file_format='PNG';image.save()
world=bpy.data.worlds.new('全周星空');world.use_nodes=True;nt=world.node_tree;tex=nt.nodes.new('ShaderNodeTexEnvironment');tex.image=image;nt.links.new(tex.outputs['Color'],nt.nodes['Background'].inputs['Color']);nt.nodes['Background'].inputs['Strength'].default_value=.55;bpy.context.scene.world=world;bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-night-sky.blend'),compress=True)
# The real stage turns toward the crowd; a ray below its roof finds the platform.
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(R/'outputs/asset-audit/mobile/B08-music-stage.glb'));bpy.context.view_layer.update();vs=[];fs=[]
for obj in bpy.context.scene.objects:
 if obj.type!='MESH':continue
 n=len(vs);vs.extend([Vector((p.x,p.y*6/13.910939438,.55*p.z)) for v in obj.data.vertices for p in [obj.matrix_world@v.co]]);fs.extend([tuple(n+i for i in p.vertices) for p in obj.data.polygons])
bvh=BVHTree.FromPolygons(vs,fs,all_triangles=True);layout=json.loads((D/'layout.json').read_text());stage=next(i for i in layout['instances'] if i['asset']=='B08');stage['yaw']=math.pi;deck=[]
for item in layout['instances']:
 if item['asset'] in ['C13','C14']:
  item['position'][2]=-53.1 if item['asset']=='C13' else -53.0;item['yaw']=math.pi
 if item['asset']=='P11':item['position'][2]=-52.35
 if item.get('stagePerformance'):item['position'][2]=-53.5
 if item['asset'] in ['C13','C14','P11'] or item.get('stagePerformance'):
  x,_,z=item['position'];localX=-(x-stage['position'][0]);localY=z-stage['position'][2];hit=bvh.ray_cast(Vector((localX,localY,2.8)),Vector((0,0,-1)),3)[0]
  if hit:
   item['position'][1]=float(hit.z)+.012
   if item.get('stagePerformance'):item['stagePerformance']['anchor']=item['position'][:]
   deck.append({'instance':item['instance'],'platformY':float(hit.z),'position':item['position']})
# Distribute high lanterns over the entire upper hemisphere, including zenith.
existing={i['instance'] for i in layout['instances']}
for n in range(48):
 name=f'L08-{97+n:03d}'
 if name in existing:continue
 angle=n*2.39996323;up=.25+((n*29)%47)/47*.74;r=78;pos=[round(math.cos(angle)*math.sqrt(1-up*up)*r,3),round(32+up*48,3),round(math.sin(angle)*math.sqrt(1-up*up)*r,3)]
 layout['instances'].append({'instance':name,'asset':'L08','position':pos,'yaw':angle,'zone':'moon','size':[.7,.95,.7],'role':'高空漂浮天燈；包含城上方天空','collidable':False,'motion':{'kind':'sky','phase':n*.73}})
(D/'layout.json').write_text(json.dumps(layout,ensure_ascii=False,indent=2));(O/'reports/sky-and-stage.json').write_text(json.dumps({'stars':4600,'skyCoverage':'Full 360-degree sphere, upper hemisphere including zenith','additionalHighLanterns':48,'stageFacing':'South toward the audience','platformContacts':deck},ensure_ascii=False,indent=2));print('SKY_STAGE_READY',deck,flush=True)
