import {sourceMix,riverPoint,marketField,voiceProfile,chatterContext} from './audio-model.js?v=20261114-47-final';
const ROOT='./audio/world/';
const DEFAULTS={master:1,music:.4,ambience:.6,effects:.65,voices:.85,volume:.85};
const clamp=n=>Math.max(0,Math.min(1,Number(n)||0));
export async function createSoundscape({layout,getPosition}){
 const response=await fetch(ROOT+'manifest.json?v=20261114-47-final');if(!response.ok)throw new Error('無法載入聲音資源清單');const manifest=await response.json();
 const people=layout.instances.filter(i=>i.asset.startsWith('C')&&!['C01','C16'].includes(i.asset)&&!i.mountedOn),vendors=people.filter(i=>manifest.vendors[i.asset]),citizens=people.filter(i=>!manifest.vendors[i.asset]&&!['C12','C13','C14'].includes(i.asset));
 let context=null,master=null,buses={},unlocked=false,settings={...DEFAULTS},state=null,clock=0,nextCheck=0,mixAt=0,fetchingVoice=false,reviewMute=false;
 const marketPlaces=layout.instances.filter(i=>i.asset.startsWith('S')||['B01','B02','B03','B05','B06'].includes(i.asset));
 const loops=new Map(),voiceCache=new Map(),active=[],cooldowns=new Map(),turns=new Map(),history=[],errors=[],loopLoads=new Map();let pendingReply=null;
 const music=new Audio();music.src=ROOT+manifest.music;music.loop=true;music.preload='none';music.dataset.soundRole='music';music.id='world-bgm';document.body.append(music);let musicNode,musicGain;
 function smooth(parameter,value,time=.22){if(context)parameter.setTargetAtTime(value,context.currentTime,time);}
 function fail(label,error){if(!errors.includes(label)){errors.push(label);console.warn('聲音資源暫未載入：'+label,error?.message||'');}}
 function setSettings(next){for(const key of Object.keys(DEFAULTS))if(next[key]!==undefined)settings[key]=clamp(next[key]);if(context){smooth(master.gain,settings.master,.06);for(const key of ['music','ambience','effects','voices'])smooth(buses[key].gain,settings[key],.06);}for(const id of ['poem-audio','ending-audio']){const a=document.getElementById(id);if(a)a.volume=settings.master*settings.volume;}}
 async function unlock(){
  if(document.hidden)return;
  try{
   if(!context){const Constructor=window.AudioContext||window.webkitAudioContext;if(!Constructor)return;context=new Constructor({latencyHint:'interactive'});master=context.createGain();master.gain.value=settings.master;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=12;limiter.ratio.value=6;master.connect(limiter);limiter.connect(context.destination);
    for(const key of ['music','ambience','effects','voices']){buses[key]=context.createGain();buses[key].gain.value=settings[key];buses[key].connect(master);}
    musicNode=context.createMediaElementSource(music);musicGain=context.createGain();musicGain.gain.value=0;musicNode.connect(musicGain).connect(buses.music);setSettings(settings);
   }
   const playback=music.paused?music.play().catch(e=>fail('背景音樂',e)):Promise.resolve();await context.resume();unlocked=context.state==='running';await playback;
  }catch(error){fail('聲音啟用',error);}
 }
 const gesture=()=>{if(!context||context.state!=='running'||music.paused)void unlock();};
 document.addEventListener('pointerdown',gesture,{capture:true,passive:true});document.addEventListener('keydown',gesture,{capture:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){music.pause();context?.suspend();}else if(unlocked)void unlock();});
 async function decode(file){const r=await fetch(ROOT+file);if(!r.ok)throw new Error(String(r.status));return context.decodeAudioData(await r.arrayBuffer());}
 function channel(bus){const gain=context.createGain(),pan=context.createStereoPanner();gain.gain.value=0;gain.connect(pan).connect(buses[bus]);return {gain,pan};}
 function ensureLoop(name){
  if(loops.has(name)||loopLoads.has(name)||!context)return;
  const task=decode(manifest.loops[name]).then(buffer=>{const source=context.createBufferSource(),c=channel(['market','river'].includes(name)?'ambience':'effects');source.buffer=buffer;source.loop=true;source.connect(c.gain);source.start(0);loops.set(name,{source,...c,level:0});}).catch(e=>fail(name,e));loopLoads.set(name,task);
 }
 async function voiceBuffer(key){
  if(voiceCache.has(key)){const entry=voiceCache.get(key);voiceCache.delete(key);voiceCache.set(key,entry);return entry;}
  const buffer=await decode(manifest.lines[key].file);voiceCache.set(key,buffer);while(voiceCache.size>20)voiceCache.delete(voiceCache.keys().next().value);return buffer;
 }
 function currentMix(item,near=2,far=13){const p=getPosition(item);return sourceMix(state.listener,[p[0],p[1]+1.4,p[2]],state.yaw,near,far);}
 function keysFor(contextName,profile){const group=manifest.chats[contextName]||manifest.chats.street;return group[profile]||group[profile.includes('woman')?'woman':'man']||group[profile==='girl'?'girl':'boy']||Object.values(group)[0];}
 async function speak(item,key,kind){
  if(fetchingVoice||active.length||!key||!state?.speechAllowed||settings.voices===0)return false;fetchingVoice=true;
  try{const buffer=await voiceBuffer(key);if(!state?.speechAllowed||currentMix(item).gain<.01)return false;
   const source=context.createBufferSource(),c=channel('voices');source.buffer=buffer;source.connect(c.gain);const line={item,key,kind,source,...c,started:clock};active.push(line);source.onended=()=>{const i=active.indexOf(line);if(i>=0)active.splice(i,1);source.disconnect();c.gain.disconnect();c.pan.disconnect();};source.start();
   cooldowns.set(item.instance,clock+(kind==='vendor'?20:26));turns.set(item.instance,(turns.get(item.instance)||0)+1);history.push({npc:item.instance,key,kind,context:chatterContext(item,state.taskOf(item)),profile:manifest.lines[key].profile,text:manifest.lines[key].text});if(history.length>20)history.shift();return true;
  }catch(error){fail(key,error);cooldowns.set(item.instance,clock+20);return false;}finally{fetchingVoice=false;}
 }
 function schedule(){
  if(!state?.speechAllowed||active.length||fetchingVoice||settings.voices===0)return;
  if(pendingReply){const reply=pendingReply;if(clock<reply.at)return;pendingReply=null;if(currentMix(reply.item).distance<12){void speak(reply.item,reply.key,'chat');return;}}
  const near=vendors.filter(i=>(cooldowns.get(i.instance)||0)<=clock&&currentMix(i).distance<9).sort((a,b)=>currentMix(a).distance-currentMix(b).distance);
  if(near.length){const item=near[0],keys=manifest.vendors[item.asset],key=keys[(turns.get(item.instance)||0)%keys.length];void speak(item,key,'vendor');return;}
  const pairs=citizens.filter(i=>(cooldowns.get(i.instance)||0)<=clock&&currentMix(i).distance<8).map(item=>{const p=getPosition(item),contextName=chatterContext(item,state.taskOf(item));const partner=citizens.find(j=>j!==item&&(cooldowns.get(j.instance)||0)<=clock&&Math.hypot(getPosition(j)[0]-p[0],getPosition(j)[2]-p[2])<3.3&&chatterContext(j,state.taskOf(j))===contextName);return {item,partner,contextName};}).filter(a=>a.partner).sort((a,b)=>currentMix(a.item).distance-currentMix(b.item).distance);
  if(pairs.length){const {item,partner,contextName}=pairs[0],first=keysFor(contextName,voiceProfile(item)),second=keysFor(contextName,voiceProfile(partner));void speak(item,first[0],'chat').then(played=>{if(played){cooldowns.set(partner.instance,clock+26);pendingReply={item:partner,key:second[1]||second[0],at:clock+1.0};}});}
 }
 function update(dt,next){
  clock+=Math.min(dt,.1);state=next;state.speechAllowed=next.playing&&!next.quiet&&!next.cinema&&!document.hidden;
  if(!context||!unlocked||clock<mixAt)return;mixAt=clock+.08;
  const live=next.playing&&!next.cinema&&!document.hidden,duck=next.quiet?.18:1;reviewMute=next.cinema;const speaking=active.length>0;
  smooth(musicGain.gain,document.hidden||reviewMute?0:next.narrating?.10:speaking?.36:next.quiet?.32:.6,.4);
  if(live)for(const key of Object.keys(manifest.loops))ensureLoop(key);
  const field=live?marketField(layout,state.listener,getPosition,people,marketPlaces):{gain:0,position:state.listener};
  const river=riverPoint(layout,state.listener),wagon=layout.instances.find(i=>i.instance==='V01-001'),horse=layout.instances.find(i=>i.instance==='V03-001'),flute=layout.instances.find(i=>i.asset==='C14');
  const positions={market:field.position,river,carriage:horse?getPosition(horse):getPosition(wagon),flute:getPosition(flute)};
  const radii={market:[3,20],river:[3,22],carriage:[3,27],flute:[4,27]},levels={market:.34*field.gain,river:.28,carriage:.52*Math.min(1,state.vehicleSpeed/.5),flute:.42};
  for(const [key,loop] of loops){const mix=sourceMix(state.listener,positions[key],state.yaw,...radii[key]),gain=live?levels[key]*(key==='market'?1:mix.gain)*duck:0;loop.level=gain;smooth(loop.gain.gain,gain,.28);smooth(loop.pan.pan,mix.pan,.15);if(key==='carriage')smooth(loop.source.playbackRate,Math.max(.55,Math.min(1.15,state.vehicleSpeed/2.8)),.2);}
  for(const line of active){const mix=currentMix(line.item),gain=live&&!next.quiet?mix.gain*.92:0;smooth(line.gain.gain,gain,.12);smooth(line.pan.pan,mix.pan,.12);if((mix.distance>14||!state.speechAllowed)&&!line.stopping){line.stopping=true;smooth(line.gain.gain,0,.04);line.source.stop(context.currentTime+.2);}}
  if(!state.speechAllowed)pendingReply=null;
  if(clock>=nextCheck){nextCheck=clock+.35;schedule();document.body.dataset.soundscape=JSON.stringify({unlocked,context:context.state,musicPlaying:!music.paused,musicTime:+music.currentTime.toFixed(1),musicDuration:Number.isFinite(music.duration)?music.duration:null,settings,levels:Object.fromEntries([...loops].map(([k,l])=>[k,+l.level.toFixed(3)])),voices:active.map(v=>({npc:v.item.instance,key:v.key,profile:manifest.lines[v.key].profile})),history,voiceCache:voiceCache.size,busVolumes:{master:master.gain.value,...Object.fromEntries(Object.entries(buses).map(([k,b])=>[k,b.gain.value]))},narrationVolume:document.getElementById('poem-audio').volume,musicDuck:musicGain.gain.value,errors});}
 }
 return {unlock,setSettings,update,manifest};
}
