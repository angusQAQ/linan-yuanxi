import bpy,json
from pathlib import Path
O=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger/outputs/full-city-production')
bpy.ops.wm.open_mainfile(filepath=str(O/'work/mannequiny-0.4.0.blend'))
info={'actions':[{'name':a.name,'frames':list(a.frame_range)} for a in bpy.data.actions],'rigs':[{'name':o.name,'bones':[b.name for b in o.data.bones]} for o in bpy.context.scene.objects if o.type=='ARMATURE']}
(O/'reports/open-motion-source.json').write_text(json.dumps(info,indent=2));print(json.dumps(info),flush=True)
