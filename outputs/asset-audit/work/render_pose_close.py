import bpy,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';scene=bpy.context.scene;scene.frame_set(1);scene.cycles.samples=10;scene.render.resolution_x=1000;scene.render.resolution_y=750;cam=scene.camera;cam.data.type='PERSP';cam.data.lens=48
for name,pos,target in [('carriage-driver-close',(12,4,3.4),(9,-2,1.0)),('dragon-hand-close',(3,-3,2.2),(0,-2,1.3))]:
 cam.location=pos;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=str(O/'renders'/f'{name}.png');bpy.ops.render.render(write_still=True)
