from pathlib import Path
D=Path('prototypes/linan-greybox/dist/full-city');p=D/'app.js';s=p.read_text()
s=s.replace("function start(){started=true;", "function lockDesktopLook(){if(device!=='desktop'||!started)return;try{canvas.requestPointerLock?.()?.catch?.(()=>{});}catch{}}\nfunction releaseDesktopLook(){if(document.pointerLockElement===canvas)document.exitPointerLock();}\nfunction start(){started=true;lockDesktopLook();")
s=s.replace("function openChat(item){", "function openChat(item){\n  releaseDesktopLook();")
s=s.replace("function openStudy(zone){", "function openStudy(zone){\n  releaseDesktopLook();")
s=s.replace("function interact(){\n  updateInspection();\n  if(nearest)return openStudy(nearest);\n  const npc=nearestNPC();if(npc)return openChat(npc);\n  toast('靠近漂浮感嘆號按 E 記下見聞，或面向附近人物按 E 交談。');\n}", "function interact(){updateInspection();if(nearest)return openStudy(nearest);toast('靠近漂浮感嘆號，按 E 記下見聞。');}\nfunction talkNearby(){const npc=nearestNPC();if(npc)return openChat(npc);toast('面向附近人物，按 T 交談。');}")
s=s.replace("if(e.code==='KeyE')interact();", "if(e.code==='KeyE')interact();if(e.code==='KeyT')talkNearby();")
a=s.index("canvas.addEventListener('pointerdown',e=>{if(device!=='desktop'")
b=s.index("canvas.addEventListener('wheel'",a)
s=s[:a]+"""canvas.addEventListener('pointerdown',()=>{if(device==='desktop'&&started&&!overview&&!endingActive){canvas.focus();lockDesktopLook();}});
document.addEventListener('mousemove',e=>{if(device!=='desktop'||!started||overview||endingActive||$('asset-dialog').open||$('story-dialog').open||$('npc-dialog').open||$('journal-dialog').open||$('settings-dialog').open)return;if(document.pointerLockElement!==canvas&&e.target!==canvas)return;yaw-=(e.movementX||0)*.0024;pitch=THREE.MathUtils.clamp(pitch+(e.movementY||0)*.0019,.18,.95);});
"""+s[b:]
s=s.replace("if(Math.hypot(player.x-ox,player.z-oz)>.001){player.yaw=Math.atan2(-dx,-dz);hero.rotation.y=player.yaw;}", "if(Math.hypot(player.x-ox,player.z-oz)>.001){player.yaw=Math.atan2(-(player.x-ox),-(player.z-oz));hero.rotation.y+=angleDelta(player.yaw,hero.rotation.y)*(1-Math.exp(-dt*16));}")
s=s.replace("WASD 行走 · 拖曳滑鼠轉向 · E 記錄／交談 · M 全城俯覽", "WASD 行走 · 滑鼠移動轉向 · E 記錄 · T 交談 · Esc 釋放滑鼠")
s=s.replace("按 E 閒聊", "按 T 閒聊").replace("按 E 交談", "按 T 交談").replace("按 E 與她交談", "按 T 與她交談").replace("按 E 與人物交談", "按 T 與人物交談")
s=s.replace("showMap:()=>setOverview(!overview)","releaseLook:releaseDesktopLook,showMap:()=>{releaseDesktopLook();setOverview(!overview);}")
p.write_text(s)
p=D/'game-ui.js';s=p.read_text().replace('showMap,captureScene}', 'showMap,captureScene,releaseLook}')
s=s.replace("function openJournal(){renderJournal();", "function openJournal(){releaseLook?.();renderJournal();")
s=s.replace("$(id).onclick=()=>$('settings-dialog').showModal();", "$(id).onclick=()=>{releaseLook?.();$('settings-dialog').showModal();};")
s=s.replace("拖曳轉向，按 E 觀察或交談", "滑鼠移動轉向，按 E 記錄，按 T 交談")
s=s.replace("'　｜　按 E 記下見聞或交談'", "'　｜　E 記錄・T 交談'")
p.write_text(s)
p=D/'index.html';s=p.read_text().replace('拖曳滑鼠／方向鍵轉視角','移動滑鼠／方向鍵轉視角').replace('按 E 交談','按 T 交談').replace('按 E 閒聊','按 T 閒聊').replace('用方塊、球體佔位','正式場景').replace('拖曳轉向，按 E 觀察或交談','移動滑鼠轉向，按 E 記錄、T 交談');p.write_text(s)
