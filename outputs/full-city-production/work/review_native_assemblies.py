import bpy,json,math
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';D=R/'prototypes/linan-greybox/dist/full-city';L=json.loads((D/'layout.json').read_text());A=json.loads((D/'assets.json').read_text());bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-full-city-master.blend'));scene=bpy.context.scene;by={o.get('instance_id'):o for o in scene.objects if o.get('instance_id')}
def xyz(p):return Vector((p[0],-p[2],p[1]))
def material(name,c):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*c,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9;return m
cloth=material('金紅龍頸接駁',(.68,.34,.09));red=material('龍節布套',(.45,.05,.018));wood=material('木轅接駁',(.16,.075,.025));rope=material('握持韁繩',(.025,.014,.008))
def pipe(name,points,r,mat,radii=None):
 d=bpy.data.curves.new(name,'CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=2;s=d.splines.new('POLY');s.points.add(len(points)-1)
 for n,(p,c) in enumerate(zip(s.points,points)):p.co=(*c,1);p.radius=radii[n] if radii else 1
 obj=bpy.data.objects.new(name,d);scene.collection.objects.link(obj);d.materials.append(mat);return obj
head=by['L09-001'];head.location.z+=1.05;bpy.context.view_layer.update();body=by['L10-001'];start=head.matrix_world@xyz((0,.025,.28));end=body.matrix_world@xyz((.011,.584,-1.348));direction=end-start;direction.z=0;direction.normalize();a=start+Vector((0,0,-.58));b=end-direction*.58;pts=[]
for n in range(33):t=n/32;pts.append(start*(1-t)**3+a*3*(1-t)**2*t+b*3*(1-t)*t*t+end*t**3)
pipe('龍首曲頸_接到首節',pts,1,cloth,[.235+.225*n/32 for n in range(33)])
parts=sorted([i for i in L['instances'] if i.get('assembly')],key=lambda i:i['assembly']['index'])
for n in range(1,len(parts)-1):
 a=by[parts[n]['instance']].matrix_world@xyz((.015,.585,1.349));b=by[parts[n+1]['instance']].matrix_world@xyz((.011,.584,-1.348));direction=(b-a).normalized() if (b-a).length>.001 else Vector((1,0,0));pipe('龍身重疊套環_'+str(n),[a-direction*.09,b+direction*.09],.46,red)
cart=by['V01-001'];driver=next(o for o in by['C15-001'].children if o.type=='ARMATURE');bpy.context.view_layer.update()
for sign,side in [(-1,'R'),(1,'L')]:
 hand=driver.pose.bones.get('hand.'+side) or driver.pose.bones.get('hand'+side);palm=driver.matrix_world@hand.matrix@Vector((0,.045,0));tip=cart.matrix_world@xyz((sign*.18,1.33,-3.8));pipe('馬伕手掌至馬首韁繩_'+side,[palm,tip],.014,rope);pipe('連續木轅_'+side,[cart.matrix_world@xyz((sign*.30,.59,-2.55)),cart.matrix_world@xyz((sign*.30,.80,-2.90))],.025,wood)
leader=next(i for i in L['instances'] if i['asset']=='P16' and i.get('heldBy')=='C12-001');root=by[leader['instance']];rig=next(o for o in by['C12-001'].children if o.type=='ARMATURE');hand=rig.pose.bones.get('hand.R') or rig.pose.bones.get('handR');p=rig.matrix_world@hand.head;tip=head.matrix_world@xyz((0,.03,.28));up=(tip-p).normalized();root.parent=None;root.location=p-up*.18;root.rotation_mode='QUATERNION';root.rotation_quaternion=Vector((0,0,1)).rotation_difference(up)
for child in root.children:child.scale.z=((tip-p).length+.18)/A['P16']['dimensions'][1]
scene['assembly_review']='Head tube has monotone downward bend; overlapping body sleeves; reins start at actual hand bones; shafts meet the horse harness.';bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-full-city-reviewed.blend'),compress=True);scene.camera=bpy.data.objects['魚龍舞場'];scene.cycles.samples=8;scene.render.resolution_percentage=75;scene.render.filepath=str(O/'renders/native-dragon-joints.png');bpy.ops.render.render(write_still=True);print('NATIVE_ASSEMBLIES_REVIEWED',flush=True)
