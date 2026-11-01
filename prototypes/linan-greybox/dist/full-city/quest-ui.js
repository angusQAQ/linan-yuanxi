import {controlsFor} from './device-copy.js?v=20261101-45';
import {studies} from './learning.js?v=20261101-45';

export const itinerary=['lantern','avenue','dance','adornment','moon','alley'];
const names={lantern:'東風夜放花千樹',avenue:'寶馬雕車香滿路',dance:'一夜魚龍舞',adornment:'笑語盈盈暗香去',moon:'玉壺光轉',alley:'燈火闌珊處'};
const directions={lantern:'沿燈市長街，細看掛滿花燈的樹木。',avenue:'沿主街尋找環城而行的駿馬雕車。',dance:'前往魚龍舞場，聽簫聲、賞魚龍。',adornment:'尋找結伴賞燈的四位姑娘，細看她們的頭飾與笑語。',moon:'到橋市河岸，看明月與水中的月影。',alley:'走到幽巷南端，回首尋找疏燈旁的素衣女子。'};
export function currentGoal(state){return state.endingComplete?null:itinerary.find(id=>id==='alley'?!state.alleyDiscovered:!state.records.has(id))||'alley';}

export function bindQuestUI({layout,getState,onNavigate,onCancel,releaseLook,resumeLook,showMap}){
 const $=id=>document.getElementById(id),copy=controlsFor(document.body.dataset.device);let selected='lantern',mapNext=0;
 const sheet=document.createElement('div');sheet.innerHTML=`
 <dialog id="quest-dialog" aria-label="元夕主線行程"><header class="quest-heading"><h1>元夕行程</h1><p id="itinerary-progress"></p><button class="paper-close" id="quest-close" aria-label="關閉主線行程"></button></header><div class="itinerary-body"><ol id="itinerary-list"></ol><article class="itinerary-detail"><p id="itinerary-place"></p><h2 id="itinerary-title"></h2><blockquote id="itinerary-poem"></blockquote><p id="itinerary-copy"></p><p id="itinerary-state" role="status"></p><div class="itinerary-actions"><button id="itinerary-go" class="teal-button">自動導航</button><button id="itinerary-stop">停止導航</button></div><small>${copy.interact} ${copy.takeover}</small></article></div></dialog>
 <dialog id="city-map-dialog" aria-label="臨安遊歷地圖"><header class="quest-heading"><h1>臨安遊圖</h1><p>北 ↑</p><button class="paper-close" id="city-map-close" aria-label="關閉地圖"></button></header><canvas id="city-map-canvas" width="1024" height="820" aria-label="臨安街道、河流、玩家及目前主線目標"></canvas><div class="map-legend"><span>▲ 所在位置</span><span>！ 目前見聞</span><span>金線　引路方向</span></div><div class="map-actions"><p id="city-map-goal"></p><button id="city-map-go" class="teal-button">導航至目前目標</button></div></dialog>`;
 document.body.append(sheet);
 function isComplete(id,state){return id==='alley'?state.endingComplete:state.records.has(id);}
 function render(){const state=getState(),goal=currentGoal(state);if(!selected)selected=goal||'alley';$('itinerary-progress').textContent=`已完成 ${itinerary.filter(id=>isComplete(id,state)).length}／6`;
  $('itinerary-list').replaceChildren();for(const id of itinerary){const li=document.createElement('li'),b=document.createElement('button'),name=document.createElement('strong'),status=document.createElement('span');name.textContent=names[id];status.textContent=isComplete(id,state)?'已記下':id===goal?'目前行程':'待前段完成';b.className=(id===selected?'selected ':'')+(id===goal?'current':'');b.append(name,status);b.onclick=()=>{selected=id;render();};li.append(b);$('itinerary-list').append(li);}
  $('itinerary-title').textContent=names[selected];$('itinerary-place').textContent=layout.zones.find(z=>z.id===selected)?.name||'臨安城';$('itinerary-poem').textContent=studies[selected].poem;$('itinerary-copy').textContent=selected==='alley'&&state.alleyDiscovered?'已看見疏燈旁的素衣女子，走近與她交談，完成這一夜的遊歷。':directions[selected];
  const current=selected===goal;$('itinerary-go').disabled=!current;$('itinerary-go').textContent=current?'自動導航':isComplete(selected,state)?'見聞已完成':'循序遊歷後開啟';$('itinerary-stop').hidden=!state.guide;
  $('itinerary-state').textContent=state.endingComplete?'今夜所見已留在詞中，仍可繼續自由漫遊。':state.guide?'正在引路：'+names[state.guide]:'每次只出現一處主線感嘆號，慢慢走，慢慢看。';
 }
 function close(dialog){$(dialog).close();resumeLook?.();}
 function openQuest(){if($('quest-dialog').open)return close('quest-dialog');releaseLook();selected=currentGoal(getState())||'alley';render();$('quest-dialog').showModal();}
 function openMap(){for(const id of ['quest-dialog','city-map-dialog'])if($(id).open)$(id).close();releaseLook();showMap();}
 function begin(id,dialog){if(!id)return;$(dialog).close();onNavigate(id);resumeLook?.();}
 $('quest-close').onclick=()=>close('quest-dialog');$('city-map-close').onclick=()=>close('city-map-dialog');
 $('itinerary-go').onclick=()=>begin(selected,'quest-dialog');$('city-map-go').onclick=()=>begin(currentGoal(getState()),'city-map-dialog');$('itinerary-stop').onclick=()=>{onCancel();render();};
 function drawMap(){const s=getState(),c=$('city-map-canvas'),ctx=c.getContext('2d'),w=c.width,h=c.height,pad=38,scale=Math.min((w-pad*2)/(layout.bounds.x[1]-layout.bounds.x[0]),(h-pad*2)/(layout.bounds.z[1]-layout.bounds.z[0]));const at=(x,z)=>[w/2+x*scale,h/2+z*scale];ctx.clearRect(0,0,w,h);ctx.fillStyle='#d9cda9';ctx.fillRect(0,0,w,h);
  let p=at(-78,-9);ctx.fillStyle='#6c9991';ctx.fillRect(p[0],p[1],156*scale,18*scale);
  ctx.lineCap='round';ctx.strokeStyle='#efdfbb';for(const r of layout.roads){ctx.lineWidth=r.width*scale;ctx.beginPath();ctx.moveTo(...at(...r.a));ctx.lineTo(...at(...r.b));ctx.stroke();}
  ctx.fillStyle='#9c8663';for(const i of layout.instances){if(!/^[BS]/.test(i.asset))continue;const d=i.size||layout.catalog.find(a=>a.id===i.asset)?.size||[3,3,3];p=at(i.position[0],i.position[2]);ctx.save();ctx.translate(...p);ctx.rotate(-(i.yaw||0));ctx.fillRect(-d[0]*scale/2,-d[2]*scale/2,d[0]*scale,d[2]*scale);ctx.restore();}
  ctx.strokeStyle='#6b624e';ctx.lineWidth=7;ctx.strokeRect(...at(-76,-68),152*scale,137*scale);
  for(const b of layout.bridges){p=at(b.x-2.2,-10.5);ctx.fillStyle='#eee1c4';ctx.fillRect(...p,4.4*scale,21*scale);ctx.strokeStyle='#8d7855';ctx.lineWidth=2;ctx.strokeRect(...p,4.4*scale,21*scale);}
  ctx.font='24px LinAnKai,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#483b2a';for(const z of layout.zones)ctx.fillText(z.name,...at(z.center[0],z.center[1]+5));
  if(s.path?.length){ctx.strokeStyle='#b88634';ctx.lineWidth=5;ctx.beginPath();s.path.forEach((q,i)=>i?ctx.lineTo(...at(...q)):ctx.moveTo(...at(...q)));ctx.stroke();}
  if(s.target){p=at(s.target[0],s.target[2]);ctx.beginPath();ctx.arc(...p,15,0,Math.PI*2);ctx.fillStyle='#93651f';ctx.fill();ctx.fillStyle='#fff3cf';ctx.font='bold 24px serif';ctx.fillText('!',...p);}
  p=at(s.player.x,s.player.z);ctx.save();ctx.translate(...p);ctx.rotate(-s.yaw);ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.closePath();ctx.fillStyle='#245e58';ctx.fill();ctx.restore();const goal=currentGoal(s);$('city-map-goal').textContent=goal?'目前行程：'+names[goal]:'夜遊已畢，且繼續閒逛。';$('city-map-go').disabled=!goal;
 }
 return {openQuest,openMap,update(now){if($('city-map-dialog').open&&now>mapNext){drawMap();mapNext=now+150;}},isOpen:()=>$('quest-dialog').open||$('city-map-dialog').open,close(){for(const id of ['quest-dialog','city-map-dialog'])if($(id).open){close(id);return true;}return false;}};
}
