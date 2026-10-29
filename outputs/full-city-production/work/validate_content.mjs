import fs from 'node:fs';
import assert from 'node:assert/strict';
import {studies,nextRemark} from '../../../prototypes/linan-greybox/dist/full-city/learning.js';
import {conversationTurn,canConverse} from '../../../prototypes/linan-greybox/dist/full-city/conversations.js';
import {boatPose} from '../../../prototypes/linan-greybox/dist/full-city/boats.js';
import {activeObservation,recordObservation} from '../../../prototypes/linan-greybox/dist/full-city/story.js';
import {bridgeHeight} from '../../../prototypes/linan-greybox/dist/full-city/spatial.js';
const layout=JSON.parse(fs.readFileSync(new URL('../../../prototypes/linan-greybox/dist/full-city/layout.json',import.meta.url)));
const npcs=layout.instances.filter(i=>i.asset.startsWith('C')&&i.asset!=='C01');
const forbidden=/[这说们车马观欢灯龙风后头发见听岁买卖时声气处为与过边东门将让来对话选择]/;
for(const item of npcs){
 assert(canConverse(item),item.instance+' 必須可以交談');let previous='';
 for(let n=0;n<24;n++){
  const turn=conversationTurn(item,item.zone,n);assert.equal(turn.choices.length,3);assert.equal(new Set(turn.choices.map(c=>c.topic)).size,1);
  assert.notEqual(turn.text,previous);previous=turn.text;
  assert(!forbidden.test(turn.text+turn.choices.map(c=>c.text).join('')),'對話必須使用繁體中文');
  for(const choice of turn.choices){assert(choice.response&&choice.topic===turn.topic);assert(!forbidden.test(choice.response));}
 }
}
for(const id of layout.zones.map(z=>z.id)){
 assert(studies[id].poem&&studies[id].translation);const counts=new Map();let previous='';
 for(let n=0;n<12;n++){const s=nextRemark(id,counts);assert.notEqual(s,previous);assert(!forbidden.test(s+studies[id].translation));previous=s;}
}
const ordered=new Set();assert.equal(activeObservation(ordered),'lantern');recordObservation(ordered,'dance');assert.equal(ordered.size,0);
for(const id of ['lantern','avenue','dance','adornment','moon']){assert.equal(activeObservation(ordered),id);recordObservation(ordered,id);}
assert.equal(activeObservation(ordered),'alley');assert.equal(activeObservation(ordered,true),null);assert.equal(layout.instances.filter(i=>i.asset==='Q01').length,6);
const boats=layout.instances.filter(i=>i.motion?.kind==='boat');assert.equal(boats.length,2);
for(const boat of boats){
 let previous=boatPose(0,boat.motion),wraps=0;const crossings=new Set();
 for(let t=.1;t<=600;t+=.1){
  const p=boatPose(t,boat.motion);
  if(p.x<previous.x){assert(!p.visible&&!previous.visible,'刷新必須在城外視線之外');wraps++;}
  else{assert(p.x>previous.x,'船隻必須持續順流前進');for(const b of layout.bridges)if(previous.x<b.x&&p.x>=b.x)crossings.add(b.x);}
  for(const b of layout.bridges)if(Math.abs(p.x-b.x)<boat.size[2]/2+b.halfWidth){
   const measured=JSON.parse(fs.readFileSync(new URL('../../../outputs/full-city-production/reports/environment.json',import.meta.url))).bridgeClearance;
   const assets=JSON.parse(fs.readFileSync(new URL('../../../prototypes/linan-greybox/dist/full-city/assets.json',import.meta.url)));
   const top=p.y-.35+assets[boat.asset].dimensions[1];
   assert(top+.12<Math.min(...measured.map(q=>q.underside)),boat.asset+' actual GLB must pass the measured bridge underside');
  }
  previous=p;
 }
 assert(wraps>=2&&crossings.size===3,'兩種船都必須穿過三橋並在城外刷新');
}
console.log(JSON.stringify({conversableNPCs:npcs.length,chatVariationsPerNPC:24,replyBranchesPerTurn:3,studyEntries:Object.keys(studies).length,boatFlowSeconds:600,bridgesPassedPerBoat:3,boatClearance:true},null,2));
