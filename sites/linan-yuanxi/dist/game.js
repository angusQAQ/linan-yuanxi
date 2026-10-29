import * as T from 'three';
import {ground,normal,plant,character,animateCharacter,R} from './art.js';
import {createWorld,REGION_POINTS,ROADS,canalX,surface} from './world.js';
import {REGIONS,OBSERVATIONS,POEM} from './content.js';
import {findPath} from './navigation.js';
import {NightAudio} from './audio.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const show=(s,v=true)=>$(s).classList.toggle('hidden',!v);
const canvas=$('#world');const coarse=matchMedia('(pointer:coarse)').matches;
let renderer,scene,camera,world,player;
let running=false,modal=null,dialogue=null,nearest=null,region='01',time=0,azimuth=0,zoom=1,reduceMotion=false;
let position={x:-24,z:36},heading=Math.PI,path=[],keyState={},joy={x:0,y:0};
let previousTime=0,saveTimer=0,lastRegionTime=0,toastTimer,selectedNote=null;
const observed=new Set(),audio=new NightAudio();
const cameraTarget=new T.Vector3(),desiredCam=new T.Vector3(),desiredLook=new T.Vector3();
const raycaster=new T.Raycaster(),pointer=new T.Vector2();
let save=null;
try{save=JSON.parse(localStorage.getItem('linan-yuanxi-save-v1')||'null');if(save?.observed)for(const id of save.observed)if(OBSERVATIONS.some(o=>o.id===id))observed.add(id);}catch{}
function saveGame(){try{localStorage.setItem('linan-yuanxi-save-v1',JSON.stringify({observed:[...observed],position,azimuth,quality:$('#quality').value}));}catch{}}
function toast(s){$('#toast').textContent=s;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200);}
function setLoading(n,text){$('#load-progress').style.width=n+'%';$('#loading-text').textContent=text;}
const nextFrame=()=>new Promise(r=>requestAnimationFrame(r));

async function init(){
 try{
 setLoading(10,'鋪好長街，架起橋梁。');await nextFrame();
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,coarse?1.4:1.75));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();scene.background=new T.Color('#102c3a');scene.fog=new T.Fog('#102c3a',65,160);camera=new T.PerspectiveCamera(44,innerWidth/innerHeight,.15,420);camera.position.set(-85,65,110);camera.lookAt(0,-1,0);
 setLoading(28,'掛起花燈，點亮街屋。');await nextFrame();
 world=createWorld(scene);
 setLoading(76,'迎來遊人，備好見聞。');await nextFrame();
 player=character({color:'#334657',scholar:true});scene.add(player);plant(player,position.x,position.z,surface(position.x,position.z)-ground(position.x,position.z),heading);player.visible=false;
 buildJournal();buildMap();bindUI();applyRecorded();
 setLoading(95,'一夜燈火，已候君來。');await renderer.compileAsync(scene,camera);renderer.render(scene,camera);
 setLoading(100,'臨安燈火已亮。');await nextFrame();
 $('#loading').style.opacity='0';setTimeout(()=>show('#loading',false),550);show('#title-screen');if(save)show('#continue');
 canvas.dataset.ready='true';canvas.dataset.worldBatches=world.staticBatches;requestAnimationFrame(loop);
 }catch(error){console.error(error);show('#loading',false);show('#fatal');}
}

function begin(resume=false){running=true;show('#title-screen',false);show('#hud');player.visible=true;path=[];if(resume&&save?.position&&world.isWalkable(save.position.x,save.position.z)){position={...save.position};azimuth=save.azimuth||0;}else{position={x:-24,z:36};azimuth=0;}heading=Math.PI;plant(player,position.x,position.z,surface(position.x,position.z)-ground(position.x,position.z),heading);updateCamera(true);audio.start();announceRegion('01');toast('循著燈火漫遊，靠近人物即可觀察。');canvas.dataset.playing='true';canvas.focus();}
function applyRecorded(){for(const e of world.events)e.recorded=observed.has(e.id);$('#count-label').textContent=`見聞 ${observed.size} / 12`;$('#journal-count').textContent=`已記錄 ${observed.size} / 12`;canvas.dataset.observed=observed.size;}
function announceRegion(id){const r=REGIONS.find(r=>r.id===id);$('#location-name').textContent=r.name;$('#location-sub').textContent=id==='06'?'元夕・夜漸深':'元夕・燈火正盛';const el=$('#region-arrival');el.querySelector('strong').textContent=r.name;el.querySelector('p').textContent=r.poemLine;el.classList.remove('hidden');el.style.animation='none';void el.offsetWidth;el.style.animation='';setTimeout(()=>el.classList.add('hidden'),3800);}
function openModal(id){if(dialogue)closeDialogue();modal=id;show('#modal-backdrop');$$('.modal').forEach(m=>m.classList.add('hidden'));show('#'+id);document.body.classList.add('modal-open');keyState={};joy={x:0,y:0};if(id==='journal-modal'){renderNotes();}if(id==='map-modal')drawMap();$('#'+id+' .close')?.focus();}
function closeModal(){show('#modal-backdrop',false);$$('.modal').forEach(m=>m.classList.add('hidden'));modal=null;document.body.classList.remove('modal-open');canvas.focus();}
function bindUI(){
 $('#begin').onclick=()=>begin(false);$('#continue').onclick=()=>begin(true);$('#title-help').onclick=()=>openModal('settings-modal');
 $('#journal-open').onclick=()=>openModal('journal-modal');$('#map-open').onclick=()=>openModal('map-modal');$('#settings-open').onclick=()=>openModal('settings-modal');$$('.modal-close').forEach(b=>b.onclick=closeModal);
 $('#modal-backdrop').addEventListener('click',e=>{if(e.target===$('#modal-backdrop'))closeModal();});
 $('#interact').onclick=()=>openObservation(nearest);$('#dialogue-close').onclick=closeDialogue;$('#dialogue-next').onclick=nextDialogue;
 $('#cancel-path').onclick=()=>{path=[];show('#walk-target',false);};
 $('#home-return').onclick=()=>{saveGame();closeModal();running=false;player.visible=false;show('#hud',false);show('#title-screen');show('#continue');canvas.dataset.playing='false';};
 $('#sound-toggle').onclick=()=>{$('#sound-toggle').textContent=audio.toggle()?'開啟':'關閉';};
 $('#quality').onchange=()=>{const low=$('#quality').value==='low';renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:coarse?1.4:1.75));renderer.shadowMap.enabled=!low;world.glows.visible=!low;world.lampLights.forEach((l,i)=>l.visible=!low||i%2===0);saveGame();};
 $('#motion-toggle').onclick=()=>{reduceMotion=!reduceMotion;$('#motion-toggle').textContent=reduceMotion?'減少':'開啟';};
 $('#ending-poem').onclick=()=>{openModal('journal-modal');setJournalTab('poem');};
 $$('.journal-tab').forEach(b=>b.onclick=()=>setJournalTab(b.dataset.tab));
 window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{keyState={};previousTime=0;if(document.hidden)saveGame();});
 window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key==='Escape'){if(dialogue)closeDialogue();else if(modal)closeModal();else if(running)openModal('settings-modal');return;}if(modal||!running)return;const k=e.key.toLowerCase();if(k==='e'&&!e.repeat){if(dialogue)nextDialogue();else openObservation(nearest);return;}if(k==='m'&&!e.repeat){openModal('map-modal');return;}if(k==='j'&&!e.repeat){openModal('journal-modal');return;}keyState[k]=true;});window.addEventListener('keyup',e=>delete keyState[e.key.toLowerCase()]);window.addEventListener('blur',()=>{keyState={};joy={x:0,y:0};});
 let down=null,last=null;canvas.addEventListener('pointerdown',e=>{if(!running||modal||dialogue)return;down={x:e.clientX,y:e.clientY,moved:false};last={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!down||!last)return;const dx=e.clientX-last.x;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down.moved=true;if(down.moved)azimuth-=dx*.005;last={x:e.clientX,y:e.clientY};});canvas.addEventListener('pointerup',e=>{if(down&&!down.moved){pointer.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.ray.intersectSphere(new T.Sphere(new T.Vector3(0,-R,0),R+.2),new T.Vector3());if(hit&&Math.hypot(hit.x,hit.z)<49){const ev=world.events.find(ev=>Math.hypot(ev.x-hit.x,ev.z-hit.z)<1.5);if(ev&&Math.hypot(ev.x-position.x,ev.z-position.z)<4.5)openObservation(ev);else navigate(hit.x,hit.z);}}down=null;last=null;});canvas.addEventListener('pointercancel',()=>{down=null;last=null;});canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.0006,.65,1.65);},{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
 const joystick=$('#joystick'),stick=$('#stick');let jid=null;function updateStick(e){const rect=joystick.getBoundingClientRect(),max=rect.width*.31;let dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2),d=Math.hypot(dx,dy);if(d>max){dx*=max/d;dy*=max/d;}joy={x:dx/max,y:dy/max};stick.style.transform=`translate(${dx}px,${dy}px)`;path=[];show('#walk-target',false);}joystick.addEventListener('pointerdown',e=>{e.stopPropagation();jid=e.pointerId;joystick.setPointerCapture(jid);updateStick(e);});joystick.addEventListener('pointermove',e=>{if(e.pointerId===jid)updateStick(e);});function release(){jid=null;joy={x:0,y:0};stick.style.transform='';}joystick.addEventListener('pointerup',release);joystick.addEventListener('pointercancel',release);
 canvas.tabIndex=0;
}

function navigate(x,z){const p=findPath(position,{x,z},world.isWalkable);if(!p||!p.length){toast('此處不便通行，試試沿街道前往。');return;}path=p;show('#walk-target');}
function openObservation(ev){if(!ev||!running||modal)return;const content=OBSERVATIONS.find(o=>o.id===ev.id);if(!content)return;path=[];show('#walk-target',false);keyState={};joy={x:0,y:0};heading=Math.atan2(ev.x-position.x,ev.z-position.z);dialogue={ev,content,index:0,pages:[content.description,...content.lines,content.insight]};show('#dialogue');show('#interact-wrap',false);renderDialogue();audio.note(392,1,'sine',.2);}
function renderDialogue(){const d=dialogue,c=d.content;$('#speaker').textContent=d.index===0?c.title:d.index===d.pages.length-1?'詞意拾遺':c.speaker;$('#dialogue-step').textContent=`${d.index+1} / ${d.pages.length}`;$('#dialogue-text').textContent=d.pages[d.index];$('#dialogue-meta').textContent=d.index===d.pages.length-1?c.poemLine:'市井人物・依詞意創作';$('#dialogue-next').textContent=d.index===d.pages.length-1?(observed.has(c.id)?'返回漫遊':'記下見聞'):'繼續聆聽 →';}
function nextDialogue(){if(!dialogue)return;if(dialogue.index<dialogue.pages.length-1){dialogue.index++;renderDialogue();return;}const id=dialogue.content.id,title=dialogue.content.title,fresh=!observed.has(id);observed.add(id);applyRecorded();saveGame();closeDialogue();if(fresh){toast(`已記下：${title}`);audio.chime();if(observed.size===12)setTimeout(()=>openModal('ending-modal'),900);}}
function closeDialogue(){dialogue=null;show('#dialogue',false);canvas.focus();}

function buildJournal(){const pv=$('#poem-view');const h=document.createElement('h3');h.textContent=POEM.title;pv.append(h);const au=document.createElement('p');au.className='poet';au.textContent=POEM.author;pv.append(au);for(const s of POEM.lines){const p=document.createElement('p');p.className='poem-line';p.textContent=s;pv.append(p);}const note=document.createElement('p');note.className='poem-note';note.textContent=POEM.note;pv.append(note);}
function setJournalTab(tab){$$('.journal-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));show('#notes-view',tab==='notes');show('#poem-view',tab==='poem');}
function renderNotes(){applyRecorded();const list=$('#note-list');list.replaceChildren();for(const o of OBSERVATIONS){const b=document.createElement('button');b.className='note-card'+(observed.has(o.id)?'':' locked')+(selectedNote===o.id?' selected':'');b.dataset.note=o.id;const strong=document.createElement('strong');strong.textContent=o.title;const small=document.createElement('small');small.textContent=REGIONS.find(r=>r.id===o.region).name+' · '+(observed.has(o.id)?'已記錄':'尚未觀察');b.append(strong,small);b.onclick=()=>{selectedNote=o.id;renderNotes();};list.append(b);}if(!selectedNote)selectedNote=[...observed][0]||OBSERVATIONS[0].id;renderNote(selectedNote);}
function renderNote(id){const o=OBSERVATIONS.find(o=>o.id===id),el=$('#note-detail');el.replaceChildren();const make=(tag,cls,txt)=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;el.append(e);return e;};make('div','note-illustration',{'01':'燈','02':'行','03':'舞','04':'花','05':'月','06':'尋'}[o.region]);make('p','note-detail-place',REGIONS.find(r=>r.id===o.region).name);make('h3','note-detail-title',o.title);if(observed.has(id)){make('p','note-description',o.description);make('blockquote','poem-excerpt',o.poemLine);make('p','note-insight-label','詞意拾遺');make('p','note-insight',o.insight);}else{make('p','note-description','這一則見聞仍在城中等待。循著燈火，走近人物或風物，停步觀察便能記下。');const b=make('button','paper-button compact','尋路前往');b.onclick=()=>{const ev=world.events.find(e=>e.id===id);closeModal();navigate(ev.x,ev.z);};}}

function buildMap(){for(const r of REGIONS){const b=document.createElement('button');b.className='map-region';b.dataset.region=r.id;const n=document.createElement('span');n.textContent=r.id;const wrap=document.createElement('div');const title=document.createElement('strong');title.textContent=r.name;const small=document.createElement('small');small.textContent='循路前往 →';wrap.append(title,small);b.append(n,wrap);b.onclick=()=>{const p=REGION_POINTS.find(p=>p.id===r.id);closeModal();navigate(p.x,p.z);};$('#map-list').append(b);}}
function drawMap(){const c=$('#map-canvas'),ctx=c.getContext('2d'),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);const sc=5.6,pt=(x,z)=>[w/2+x*sc,h/2+z*sc];ctx.fillStyle='#e5d9bd';ctx.beginPath();ctx.ellipse(w/2,h/2,300,310,0,0,7);ctx.fill();ctx.strokeStyle='#6d8f88';ctx.lineWidth=37;ctx.lineCap='round';ctx.beginPath();for(let z=-51;z<=51;z++){const [x,y]=pt(canalX(z),z);if(z===-51)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();ctx.strokeStyle='#c2b18b';ctx.lineWidth=30;ctx.beginPath();ROADS.forEach(([x,z],i)=>{const p=pt(x,z);i?ctx.lineTo(...p):ctx.moveTo(...p);});ctx.stroke();for(const z of [-28,12,36]){const x=canalX(z),a=pt(x-9,z),b=pt(x+9,z);ctx.lineWidth=19;ctx.strokeStyle='#d4c6a5';ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.strokeStyle='#887c60';ctx.lineWidth=2;for(const dy of [-10,10]){ctx.beginPath();ctx.moveTo(a[0],a[1]+dy);ctx.lineTo(b[0],b[1]+dy);ctx.stroke();}}
 ctx.fillStyle='#8a836b';for(const b of world.colliders){if(b.r)continue;const [x,y]=pt(b.x,b.z);ctx.save();ctx.translate(x,y);ctx.rotate(-b.angle);ctx.fillRect(-b.hw*sc,-b.hd*sc,b.hw*2*sc,b.hd*2*sc);ctx.strokeStyle='#686e62';ctx.lineWidth=2;ctx.strokeRect(-b.hw*sc,-b.hd*sc,b.hw*2*sc,b.hd*2*sc);ctx.restore();}
 for(const r of REGION_POINTS){const [x,y]=pt(r.x,r.z),count=OBSERVATIONS.filter(o=>o.region===r.id&&observed.has(o.id)).length;ctx.fillStyle=count===2?'#3d6658':'#9d633e';ctx.beginPath();ctx.arc(x,y,17,0,7);ctx.fill();ctx.strokeStyle='#f2e4c4';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#f6e7c6';ctx.font='16px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(r.id,x,y);const title=REGIONS.find(n=>n.id===r.id).name;ctx.font='18px "Songti TC",serif';ctx.fillStyle='#eee2c6';ctx.fillRect(x-58,y+23,116,30);ctx.fillStyle='#4e4937';ctx.fillText(title,x,y+38);}
 const [px,py]=pt(position.x,position.z);ctx.fillStyle='#315d66';ctx.beginPath();ctx.arc(px,py,8,0,7);ctx.fill();ctx.strokeStyle='#f9eac4';ctx.lineWidth=3;ctx.stroke();ctx.font='14px serif';ctx.fillStyle='#325757';ctx.fillText('你在此處',px,py-17);
 ctx.textAlign='left';ctx.font='13px serif';ctx.fillStyle='#8b7e63';ctx.fillText('選擇街區，即可循路前往。',45,h-24);
}

function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);if(modal==='map-modal')drawMap();}
function updateCamera(snap=false,dt=.016){const py=surface(position.x,position.z);const dist=(coarse?17:19)*zoom;const elevation=(coarse?14:15)*zoom;desiredCam.set(position.x+Math.sin(azimuth)*dist,py+elevation,position.z+Math.cos(azimuth)*dist);desiredLook.set(position.x,py+1.15,position.z-1.1);const factor=snap?1:1-Math.exp(-dt*5.5);camera.position.lerp(desiredCam,factor);cameraTarget.lerp(desiredLook,factor);camera.up.set(0,1,0);camera.lookAt(cameraTarget);}
function loop(now){requestAnimationFrame(loop);if(document.hidden){previousTime=0;return;}const dt=Math.min(.05,previousTime?(now-previousTime)/1000:.016);previousTime=now;time+=dt;
 if(running){let moved=0;if(!modal&&!dialogue){let ix=(keyState.d||keyState.arrowright?1:0)-(keyState.a||keyState.arrowleft?1:0)+joy.x,iz=(keyState.s||keyState.arrowdown?1:0)-(keyState.w||keyState.arrowup?1:0)+joy.y;let vx=0,vz=0;const inputLen=Math.hypot(ix,iz);if(inputLen>.12){path=[];show('#walk-target',false);ix/=Math.max(1,inputLen);iz/=Math.max(1,inputLen);vx=ix*Math.cos(azimuth)+iz*Math.sin(azimuth);vz=-ix*Math.sin(azimuth)+iz*Math.cos(azimuth);}else if(path.length){const p=path[0],dx=p.x-position.x,dz=p.z-position.z,len=Math.hypot(dx,dz);if(len<.3){path.shift();if(!path.length){show('#walk-target',false);toast('已到達，停步看看四周。');}}else{vx=dx/len;vz=dz/len;}}
 const speed=keyState.shift?7.7:5.25,dx=vx*speed*dt,dz=vz*speed*dt;
 if(Math.abs(dx)+Math.abs(dz)>0){const ox=position.x,oz=position.z;if(world.isWalkable(position.x+dx,position.z+dz)){position.x+=dx;position.z+=dz;}else{if(world.isWalkable(position.x+dx,position.z))position.x+=dx;if(world.isWalkable(position.x,position.z+dz))position.z+=dz;}moved=Math.hypot(position.x-ox,position.z-oz)/dt;const targetHeading=Math.atan2(vx,vz);heading+=Math.atan2(Math.sin(targetHeading-heading),Math.cos(targetHeading-heading))*Math.min(1,dt*12);if(path.length&&moved<.1){path=[];show('#walk-target',false);}}
 }
 plant(player,position.x,position.z,surface(position.x,position.z)-ground(position.x,position.z),heading);animateCharacter(player,time,moved);updateCamera(false,dt);
 if(!modal&&!dialogue){let best=null,bd=4.2;for(const e of world.events){const d=Math.hypot(e.x-position.x,e.z-position.z);if(d<bd){best=e;bd=d;}}nearest=best;show('#interact-wrap',!!best);show('#npc-label',!!best);if(best){$('#interact-title').textContent=observed.has(best.id)?'已記錄・仍可再聽':best.name;const v=new T.Vector3(best.x,surface(best.x,best.z)+2.8,best.z).project(camera);$('#npc-label').style.left=(v.x*.5+.5)*innerWidth+'px';$('#npc-label').style.top=(-v.y*.5+.5)*innerHeight+'px';$('#npc-label').textContent=best.name;canvas.dataset.nearby=best.id;}else canvas.dataset.nearby='';}
 if(dialogue||modal){show('#interact-wrap',false);show('#npc-label',false);}
 let closest=REGION_POINTS[0],dist=Infinity;for(const r of REGION_POINTS){const d=Math.hypot(r.x-position.x,r.z-position.z);if(d<dist){closest=r;dist=d;}}if(closest.id!==region&&time-lastRegionTime>6){region=closest.id;lastRegionTime=time;announceRegion(region);}audio.tick(time,region);saveTimer+=dt;if(saveTimer>6){saveGame();saveTimer=0;}
 }else{const a=.08*Math.sin(time*.035);camera.position.set(-83+Math.sin(a)*40,58,102+Math.cos(a)*5);camera.lookAt(-2,-1,0);}
 world.tick(time,dt,position,reduceMotion);renderer.render(scene,camera);if(Math.floor(time*2)!==Math.floor((time-dt)*2)){canvas.dataset.position=`${position.x.toFixed(1)},${position.z.toFixed(1)}`;canvas.dataset.drawCalls=renderer.info.render.calls;canvas.dataset.triangles=renderer.info.render.triangles;canvas.dataset.region=region;}
}
init();
