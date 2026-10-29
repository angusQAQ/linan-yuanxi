from pathlib import Path
import json
D=Path('prototypes/linan-greybox/dist/full-city');p=D/'app.js';s=p.read_text()
s=s.replace("import * as THREE from 'three';","import * as THREE from 'three';\nimport {buildFormalWorld} from './formal-world.js';\nimport {bindGameUI} from './game-ui.js';")
s=s.replace("const catalog=new Map", "layout.bridgeProfile=await fetch('./environment/bridge-profile.json').then(r=>r.json());\nconst catalog=new Map")
s=s.replace("antialias:true,powerPreference", "antialias:true,alpha:true,powerPreference")
s=s.replace("Math.min(devicePixelRatio,device==='desktop'?1.5:1.25)","Math.min(devicePixelRatio,1)")
s=s.replace("renderer.outputColorSpace=THREE.SRGBColorSpace;", "renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;")
s=s.replace("scene.background=new THREE.Color(layout.environment.sky.background);", "scene.background=new THREE.Color('#142d46');")
s=s.replace("new THREE.Fog(layout.environment.sky.background,105,295)","new THREE.Fog('#18324a',65,180)")
s=s.replace("scene.add(new THREE.HemisphereLight('#c6d7f0','#697c78',1.9));", "scene.add(new THREE.HemisphereLight('#a2c6ed','#3d3424',1.8));scene.add(new THREE.AmbientLight('#9dabae',.45));")
s=s.replace("new THREE.DirectionalLight('#dce8fa',1.9)","new THREE.DirectionalLight('#a5c9f5',2.3)")
s=s.replace("device==='iphone'?68:58", "device==='iphone'?64:48")
s=s.replace("function shape(group,kind,pos,scale,color,parts){", "function shape(group,kind,pos,scale,color,parts){\n  if(!parts)return null; // Proxy geometry is retained only as hidden motion/control structure.")
s=s.replace("if(dynamicObject){scene.add(g);worldGroups.set(item.instance,g);if(item.motion)dynamic.push({item,group:g,base:g.position.clone()});}", "scene.add(g);worldGroups.set(item.instance,g);if(item.motion)dynamic.push({item,group:g,base:g.position.clone()});")
s=s.replace("distance=6.4,overview=false,started=false,paused=false,showLabels=device==='desktop',showOrientation=device==='desktop'", "distance=8.5,overview=false,started=false,paused=false,showLabels=false,showOrientation=false")
s=s.replace("const dynamicBatches=createDynamicBatches(THREE,scene,worldGroups);scene.matrixWorldAutoUpdate=false;", "for(const root of worldGroups.values())root.traverse(o=>{if(o.isMesh)o.layers.set(1);});\nconst dynamicBatches={update(){scene.updateMatrixWorld();},partCount:0,batchCount:0};\nconst formal=await buildFormalWorld({scene,layout,groups:worldGroups,renderer,device,onProgress:(n,total)=>{$('loading').textContent=`正在佈置臨安城　${n}／${total}`;}});\nscene.matrixWorldAutoUpdate=false;")
s=s.replace("3.7", "3.0")
# All old proxy animation still computes state, but no proxies are rendered.
s=s.replace("function start(){started=true;", "function start(){started=true;document.body.dataset.playing='true';gameUI?.hideTitle();")
s=s.replace("這是灰盒檢查捷徑。", "可沿街繼續漫遊。")
s=s.replace("updateQuest();$('story-dialog').showModal();", "gameUI?.capture(zone.id,zone.name,studies[zone.id].poem,studies[zone.id].translation);saveProgress();updateQuest();$('story-dialog').showModal();")
s=s.replace("$('npc-name').textContent=item.asset", "gameUI?.capturePerson(item,$('npc-name')?.textContent||catalog.get(item.asset).name,chatContext.opening);\n  $('npc-name').textContent=item.asset")
s=s.replace("if(finish){endingComplete=true;", "if(finish){endingComplete=true;saveProgress();")
s=s.replace("scene.fog=value?null:walkingFog", "scene.fog=value?new THREE.Fog('#18324a',140,350):walkingFog")
s=s.replace("${catalog.size}／${catalog.size} 項均有佔位，共 ${layout.instances.length} 個實例；正式 GLB 已有 ${layout.catalog.filter(a=>a.modelPresent).length} 項。", "${catalog.size} 項模型已載入，全城共有 ${layout.instances.length} 個擺位實例。")
s=s.replace("${catalog.size} 項資產 · ${layout.instances.length} 個佔位 · 棕箭頭＝正面／藍點＝背面 · O 朝向標記 · 1–6 定位街區", "${catalog.size} 項正式資產 · 全城自由漫遊")
s=s.replace("function frame(now){", "let saveAt=0,shadowAt=0;\nfunction frame(now){")
s=s.replace("updateFireworks(endingActive?endingAudio.currentTime-12.7:elapsed);dynamicBatches.update();renderer.render(scene,overview?overviewCamera:camera);", "updateFireworks(endingActive?endingAudio.currentTime-12.7:elapsed);dynamicBatches.update();\n  const modalPaused=!!chatContext||$('story-dialog').open||$('journal-dialog').open||$('settings-dialog').open;\n  formal.update(dt,elapsed,{player,hero,running:sprint||touchInput?.state.run,paused:paused||modalPaused,chat:chatContext?.item.instance,overview,camera:overview?overviewCamera:camera,vehicleSpeed,vehicleDistance});\n  if(started){renderer.render(scene,overview?overviewCamera:camera);if(now>saveAt){saveProgress();saveAt=now+5000;}if(now>shadowAt){sun.position.set(player.x-18,35,player.z+18);sun.target.position.set(player.x,0,player.z);sun.target.updateMatrixWorld();sun.shadow.needsUpdate=true;shadowAt=now+1600;}}\n  gameUI?.update(dt,started,{district:$('district').textContent,inspect:$('inspect-title').textContent,records,alleyDiscovered,endingComplete});")
s=s.replace("if(started&&!endingActive&&!$('asset-dialog').open", "if(started&&!endingActive&&!$('journal-dialog').open&&!$('settings-dialog').open&&!$('asset-dialog').open")
s=s.replace("if(endingActive||e.target.matches('input,textarea')", "if($('journal-dialog').open||$('settings-dialog').open||endingActive||e.target.matches('input,textarea')")
s=s.replace("if(!started){if(e.code==='Enter')start();return;}","if(!started){if(e.code==='Enter')gameUI?.newGame();return;}")
s=s.replace("$('start-button').addEventListener('click',start);", "")
insert="""
let gameUI=null;
const SAVE_KEY='linan-full-city-progress-v1';
function progressData(){return {version:1,player:{x:player.x,z:player.z,yaw},records:[...records],alleyDiscovered,endingComplete,chatTurns:[...chatTurns],elapsed};}
function saveProgress(){if(!started)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(progressData()));}catch{}}
function resumeProgress(){let saved;try{saved=JSON.parse(localStorage.getItem(SAVE_KEY));}catch{}if(!saved||saved.version!==1)return false;records.clear();for(const id of saved.records||[])if(observationIds.includes(id))records.add(id);alleyDiscovered=!!saved.alleyDiscovered;endingComplete=!!saved.endingComplete;elapsed=Number(saved.elapsed)||0;chatTurns.clear();for(const [k,v] of saved.chatTurns||[])chatTurns.set(k,v);start();jump(saved.player?.x??layout.spawn[0],saved.player?.z??layout.spawn[2],saved.player?.yaw??layout.spawnYaw);updateQuest();$('ending-revisit').hidden=!endingComplete;return true;}
gameUI=bindGameUI({THREE,renderer,formal,layout,start:()=>{records.clear();alleyDiscovered=false;endingComplete=false;chatTurns.clear();elapsed=0;jump(layout.spawn[0],layout.spawn[2],layout.spawnYaw);start();updateQuest();saveProgress();},resume:resumeProgress,save:saveProgress,goHome:()=>{saveProgress();started=false;keys.clear();document.body.dataset.playing='false';gameUI.showTitle();},getState:()=>({records,alleyDiscovered,endingComplete}),showMap:()=>setOverview(!overview)});
document.body.dataset.ready='true';document.body.dataset.formalAssets='92';
"""
s=s.replace("let perfWindow=performance.now()", insert+"\nlet perfWindow=performance.now()")
p.write_text(s)
p=D/'spatial.js';s=p.read_text().replace("return bridge.rise*Math.cos(Math.PI*z/(bridge.halfLength*2))**2;", "if(layout.bridgeProfile){const profile=layout.bridgeProfile,idx=Math.max(0,Math.min(profile.length-2,Math.floor((z+11)/.25))),a=profile[idx],b=profile[idx+1],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));return a[1]*(1-t)+b[1]*t;}\n  return bridge.rise*Math.cos(Math.PI*z/(bridge.halfLength*2))**2;");p.write_text(s)
p=D/'dragon.js';s=p.read_text().replace('.34*Math.cos(yaw)-.18*Math.sin(yaw)','-.30*Math.sin(yaw)').replace('-.34*Math.sin(yaw)-.18*Math.cos(yaw)','-.30*Math.cos(yaw)');p.write_text(s)
p=D/'layout.json';j=json.loads(p.read_text())
for i in j['instances']:
 if i['asset']=='P16':i['localOffset']=[0,.88,-.30]
 if i.get('assembly'):i['localOffset']=[0,3.35,-.30]
p.write_text(json.dumps(j,ensure_ascii=False,indent=2))
