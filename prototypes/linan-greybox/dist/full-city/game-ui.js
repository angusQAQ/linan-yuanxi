import {controlsFor} from './device-copy.js?v=20261205-51';
import {clone as cloneSkinned} from './utils/SkeletonUtils.js';
import {studies} from './learning.js?v=20261101-45';

const $=id=>document.getElementById(id),JOURNAL_KEY='linan-full-city-journal-v1'+(new URLSearchParams(location.search).has('qa')?'-qa':'');
export function bindGameUI({THREE:T,renderer,formal,layout,start,resume,save,goHome,getState,showMap,captureScene,releaseLook,resumeLook,review,onAudioSettings}){
 const device=document.body.dataset.device,copy=controlsFor(device);$('settings-instructions-copy').textContent=[copy.move,copy.look,copy.interact,copy.menus].join('\n');$('settings-instructions-title').textContent=copy.name+' 操作說明';if(device!=='desktop'){for(const k of document.querySelectorAll('.hud-buttons kbd'))k.hidden=true;$('book-button').setAttribute('aria-label','開啟主線行程');$('map-hud-button').setAttribute('aria-label','開啟地圖');$('book-button').title='主線行程';$('map-hud-button').title='臨安地圖';}
 let entries=[];try{entries=JSON.parse(localStorage.getItem(JOURNAL_KEY))||[];}catch{}
 let category='people',selected=null,titleRenderer=null,titleScene,titleCamera,titleTime=0,titleActors=[],titleBoats=[],sky=[];
 function notify(text){$('menu-status').textContent=text;}
 function persist(){try{localStorage.setItem(JOURNAL_KEY,JSON.stringify(entries.slice(-28)));}catch{entries=entries.map(e=>({...e,image:''}));try{localStorage.setItem(JOURNAL_KEY,JSON.stringify(entries));}catch{}}}
 function capture(id,name,poem,translation){
  const existing=entries.find(e=>e.id===id);const entry={id,name:name||layout.zones.find(z=>z.id===id)?.name||'元夕見聞',poem,translation,kind:'scenery',location:layout.zones.find(z=>z.id===id)?.name||'臨安城',image:captureScene?.()||''};
  if(existing)Object.assign(existing,entry);else entries.push(entry);persist();$('new-entry').textContent='新見聞：'+entry.name;$('new-entry').hidden=false;setTimeout(()=>$('new-entry').hidden=true,5000);
 }
 function capturePerson(item,name,text){
  const id='person-'+item.instance;if(entries.some(e=>e.id===id))return;
  entries.push({id,name:item.displayName||item.role||name,translation:text||'燈市相逢，聽見一段市井故事。',location:layout.zones.find(z=>z.id===item.zone)?.name||'臨安城',kind:'people',image:captureScene?.()||''});persist();
 }
 function renderJournal(){
  const state=getState(),count=state.records.size+(state.alleyDiscovered?1:0);$('journal-progress').textContent=`已記錄 ${count}／6`;
  $('journal-dots').replaceChildren();for(let i=0;i<6;i++){const dot=document.createElement('i');dot.className=i<count?'filled':'';$('journal-dots').append(dot);}
  const unlocked=entries.filter(e=>e.kind==='people'||state.records.has(e.id)||e.id==='alley'&&state.alleyDiscovered);
  let visible=category==='people'?unlocked.filter(e=>e.kind==='people'):unlocked.filter(e=>e.kind==='scenery');
  $('journal-list').replaceChildren();
  if(!visible.length){const p=document.createElement('p');p.className='journal-empty';p.textContent=category==='people'?'沿街與居民交談，便可留下一段見聞。':copy.interact;$('journal-list').append(p);selected=null;}
  if(!visible.some(e=>e.id===selected))selected=visible[0]?.id;
  for(const e of visible){const button=document.createElement('button');button.className='journal-entry'+(e.id===selected?' active':'');
   if(e.image){const img=document.createElement('img');img.src=e.image;img.alt='';button.append(img);}
   const text=document.createElement('span'),name=document.createElement('strong'),location=document.createElement('small');name.textContent=e.name;location.textContent='⌖ '+e.location;text.append(name,location);button.append(text);button.onclick=()=>{selected=e.id;renderJournal();};$('journal-list').append(button);
  }
  const e=visible.find(e=>e.id===selected);$('journal-detail-title').textContent=e?.name||'元夕見聞';$('journal-detail-place').textContent=e?.location||'臨安城';
  $('journal-detail-copy').textContent=category==='meaning'?(e?.poem||'')+(e?.translation?'\n\n'+e.translation:''):e?.translation||'今夜尚長，且往燈市慢慢走。';
  $('journal-detail-image').src=e?.image||'';$('journal-detail-image').hidden=!e?.image;
  for(const b of document.querySelectorAll('[data-journal-category]'))b.setAttribute('aria-selected',String(b.dataset.journalCategory===category));
 }
 function openJournal(){releaseLook?.();renderJournal();$('journal-dialog').showModal();}
 async function newGame(){entries=[];persist();await start();}
 for(const id of ['menu-review','mobile-review'])$(id).onclick=()=>review();
 $('start-button').onclick=newGame;$('continue-button').onclick=async()=>{if(!await resume())notify('尚無遊歷紀錄，請先開始遊戲。');};
 $('mobile-start').onclick=newGame;$('mobile-continue').onclick=async()=>{if(!await resume())notify('尚無遊歷紀錄，請先開始遊戲。');};
 function openSettings(){releaseLook?.();const playing=document.body.dataset.playing==='true';$('settings-map').hidden=$('settings-resume').hidden=!playing;$('settings-title').textContent=playing?'暫停選單':'設定';if(!$('settings-dialog').open)$('settings-dialog').showModal();}
 function closeSettings(){$('settings-dialog').close();if(document.body.dataset.playing==='true')resumeLook?.();}
 for(const id of ['settings-button','menu-settings','mobile-settings'])$(id).onclick=openSettings;
 for(const id of ['journal-button'])$(id).onclick=openJournal;
 $('journal-close').onclick=$('journal-return').onclick=()=>{$('journal-dialog').close();if(document.body.dataset.playing==='true')resumeLook?.();};
 for(const b of document.querySelectorAll('[data-journal-category]'))b.onclick=()=>{category=b.dataset.journalCategory;selected=null;renderJournal();};
 $('settings-close').onclick=$('settings-resume').onclick=closeSettings;$('settings-home').onclick=()=>{$('settings-dialog').close();goHome();};
 $('settings-map').onclick=()=>{$('settings-dialog').close();showMap();};
 let settings={master:1,music:.4,ambience:.6,effects:.65,voices:.85,volume:.85,quality:'standard',textSize:1,sensitivity:1};try{settings={...settings,...JSON.parse(localStorage.getItem('linan-settings-v1'))};}catch{}
 function applySettings(){
  onAudioSettings?.(settings);
  for(const key of ['master','music','ambience','effects','voices','volume']){$(key+'-setting').value=settings[key];$(key+'-value').textContent=Math.round(settings[key]*100)+'％';}
  renderer.setPixelRatio(Math.min(devicePixelRatio,settings.quality==='economy'?.75:1));
  document.documentElement.style.setProperty('--text-scale',settings.textSize);
  document.body.dataset.lookSensitivity=String(settings.sensitivity);$('sensitivity-setting').value=settings.sensitivity;$('sensitivity-value').textContent=Number(settings.sensitivity).toFixed(2)+' 倍';
  $('volume-setting').value=settings.volume;$('quality-setting').value=settings.quality;$('text-setting').value=settings.textSize;
  try{localStorage.setItem('linan-settings-v1',JSON.stringify(settings));}catch{}
 }
 for(const key of ['master','music','ambience','effects','voices','volume'])$(key+'-setting').oninput=e=>{settings[key]=Number(e.target.value);applySettings();};
 $('sensitivity-setting').oninput=e=>{settings.sensitivity=Number(e.target.value);applySettings();};$('quality-setting').onchange=e=>{settings.quality=e.target.value;applySettings();};$('text-setting').onchange=e=>{settings.textSize=Number(e.target.value);applySettings();};applySettings();
 function createTitle(){
  if(titleRenderer)return;
  titleRenderer=new T.WebGLRenderer({canvas:$('title-world'),alpha:true,antialias:true,powerPreference:'low-power'});titleRenderer.setPixelRatio(Math.min(devicePixelRatio,1));titleRenderer.setClearColor(0,0);titleRenderer.outputColorSpace=T.SRGBColorSpace;titleRenderer.toneMapping=T.ACESFilmicToneMapping;titleRenderer.toneMappingExposure=1.08;
  titleScene=new T.Scene();titleCamera=new T.OrthographicCamera(0,1672,941,0,.1,2000);titleCamera.position.set(0,0,800);titleScene.add(new T.HemisphereLight('#acc5dc','#634a30',2.4));const light=new T.DirectionalLight('#ffd6a0',2.6);light.position.set(-300,500,500);titleScene.add(light);
  const spawn=(id,x,y,scale)=>{const o=cloneSkinned(formal.prototypes.get(id).scene);o.position.set(x,941-y,0);o.scale.setScalar(scale);titleScene.add(o);return o;};
  for(let i=0;i<5;i++){
   const id=['C07','C05','C10','C08','C06'][i],root=spawn(id,932+i*19,581+i%2*15,id==='C05'||id==='C06'?15:17);root.rotation.y=-1.3;
   const mixer=new T.AnimationMixer(root),clip=formal.prototypes.get(id).animations.find(c=>c.name.endsWith('_Walk'));if(clip)mixer.clipAction(clip).play();titleActors.push({root,mixer,x:root.position.x,y:root.position.y,phase:i*.8});
  }
  for(const [i,x,y,scale] of [[0,1213,751,14],[1,1375,714,15],[2,1300,612,7.8]]){
   const root=spawn('V04',x,y,scale);root.rotation.set(.72,-.78,.03);titleBoats.push({root,x,y:941-y,phase:i*2.2});
  }
  const lanterns=[[67,227,.6],[85,755,5.5],[478,146,1],[611,128,3.5],[722,23,.9],[1217,33,.65],[1537,76,3.1],[1604,144,.7],[1633,680,3.2],[1580,899,7],[682,872,2.5],[488,879,1.4],[659,703,1.6],[557,595,.8],[1498,345,.7],[1467,225,.8],[260,545,.65]];
  for(const [i,[x,y,s]] of lanterns.entries()){if(x<600&&y>240&&y<710)continue;const root=spawn('L08',x,y,s*12);root.rotation.y=.25+i*.31;sky.push({root,x,y:941-y,phase:i*.71,scale:s});}
  resizeTitle();
 }
 function resizeTitle(){if(!titleRenderer)return;const r=$('title-stage').getBoundingClientRect();titleRenderer.setSize(r.width,r.height,false);}
 addEventListener('resize',resizeTitle);createTitle();
 function showTitle(){document.body.dataset.playing='false';$('start').hidden=false;$('start').style.display='grid';notify('');createTitle();}
 function hideTitle(){document.body.dataset.playing='true';$('start').hidden=true;$('start').style.display='none';}
 function update(dt,playing,state){
  if(!playing&&titleRenderer){titleTime+=dt;
   for(const a of titleActors){const phase=(titleTime*.045+a.phase)%2,sign=phase<1?1:-1;a.root.position.x=a.x+(phase<1?phase:2-phase)*40;a.root.position.y=a.y+Math.sin(titleTime*6+a.phase)*.55;a.root.rotation.y=sign>0?-1.3:1.3;a.mixer.update(dt);}
   for(const b of titleBoats){const t=titleTime*.12+b.phase;b.root.position.x=b.x+Math.sin(t)*22;b.root.position.y=b.y+Math.sin(t)*12;b.root.rotation.z=.03+Math.sin(titleTime*.9+b.phase)*.012;}
   for(const l of sky){l.root.position.x=l.x+Math.sin(titleTime*.13+l.phase)*5*l.scale;l.root.position.y=l.y+Math.sin(titleTime*.19+l.phase)*10*l.scale;l.root.rotation.z=Math.sin(titleTime*.25+l.phase)*.035;}
   titleRenderer.render(titleScene,titleCamera);document.body.dataset.titleMotion='people-lanterns-boats';
  }
  if(playing){$('hud-district').textContent=state.district;$('explore-hint').textContent=state.inspect&&state.inspect!=='自由閒逛'?state.inspect:copy.hint;}
 }
 $('loading').hidden=true;$('start-button').disabled=false;notify('');
 return {update,capture,capturePerson,hideTitle,showTitle,newGame,openJournal,openSettings,closeSettings};
}
