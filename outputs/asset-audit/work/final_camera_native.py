import bpy,math,json
from pathlib import Path
from mathutils import Vector
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';scene=bpy.context.scene;cam=scene.camera;cam.location=(math.sin(.25)*9.5,-(10+math.cos(.25)*9.5),5.8);target=Vector((-math.sin(.25)*4.5,-(10-math.cos(.25)*4.5),2));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=39;bpy.ops.wm.save_as_mainfile(filepath=str(O/'blender/linan-lantern-street.blend'),compress=True);scene.cycles.samples=8;scene.render.filepath=str(O/'renders/lantern-street-blender.png');bpy.ops.render.render(write_still=True);print('FINAL_CAMERA_SAVED',flush=True)
