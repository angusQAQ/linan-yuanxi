import bpy,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/full-city-production';L=json.loads((R/'prototypes/linan-greybox/dist/full-city/layout.json').read_text());bpy.ops.wm.open_mainfile(filepath=str(O/'blender/linan-full-city-delivery.blend'));scene=bpy.context.scene;by={o.get('instance_id'):o for o in scene.objects if o.get('instance_id')};ids={i['instance'] for i in L['instances'] if i.get('seatMat')=='P18-001'}
for i in L['instances']:
 if i['instance']=='P18-001' or i['instance'] in ids or i.get('usedBy') in ids:
  if i['instance'] in by:by[i['instance']].location.x+=2.5
for i in L['instances']:
 if not i.get('heldBy') or i['heldBy'] not in by:continue
 owner=by[i['heldBy']];rig=next((o for o in owner.children if o.type=='ARMATURE' and not o.hide_render),None)
 if not rig or i['asset']!='P06':continue
 hand='L' if 'left' in i.get('socket','').lower() else 'R';bone=rig.pose.bones.get('hand.'+hand) or rig.pose.bones.get('hand'+hand);root=by[i['instance']];root.parent=None;root.location=(0,0,-i['size'][1]);c=root.constraints.new('COPY_LOCATION');c.target=rig;c.subtarget=bone.name;c.head_tail=.35;c.use_offset=True
# Suppress grass at the relocated mat using an editable Geometry Nodes mask.
for o in scene.objects:
 for mod in o.modifiers:
  if mod.type!='NODES' or not mod.node_group:continue
  group=mod.node_group;inst=next((n for n in group.nodes if n.bl_idname=='GeometryNodeInstanceOnPoints'),None)
  if not inst or not inst.inputs['Points'].links:continue
  source=inst.inputs['Points'].links[0].from_socket;nodes=group.nodes;links=group.links;delete=nodes.new('GeometryNodeDeleteGeometry');delete.domain='POINT';links.new(source,delete.inputs['Geometry']);links.new(delete.outputs['Geometry'],inst.inputs['Points']);pos=nodes.new('GeometryNodeInputPosition');sep=nodes.new('ShaderNodeSeparateXYZ');links.new(pos.outputs['Position'],sep.inputs['Vector']);conditions=[]
  for axis,centre in [('X',52.5),('Y',50)]:
   sub=nodes.new('ShaderNodeMath');sub.operation='SUBTRACT';links.new(sep.outputs[axis],sub.inputs[0]);sub.inputs[1].default_value=centre;absolute=nodes.new('ShaderNodeMath');absolute.operation='ABSOLUTE';links.new(sub.outputs[0],absolute.inputs[0]);test=nodes.new('ShaderNodeMath');test.operation='LESS_THAN';test.inputs[1].default_value=1.72;links.new(absolute.outputs[0],test.inputs[0]);conditions.append(test.outputs[0])
  both=nodes.new('ShaderNodeMath');both.operation='MULTIPLY';links.new(conditions[0],both.inputs[0]);links.new(conditions[1],both.inputs[1]);links.new(both.outputs[0],delete.inputs['Selection'])
scene.camera.location.x+=2.5;scene.frame_set(28);bpy.ops.file.pack_all();bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-full-city-review-ready.blend'),compress=True);scene.render.filepath=str(O/'renders/native-park-final.png');scene.cycles.samples=8;bpy.ops.render.render(write_still=True);print('CONTACTS_CORRECTED',flush=True)
