import fs from 'node:fs';
import assert from 'node:assert/strict';
import {bridgeHeight,colliderFor,walkable} from '../dist/spatial.js';
import {dragonPose} from '../dist/dragon.js';
import {fishDancePose,stageDancePose,parkPlayPose} from '../dist/performances.js';
import {maidenStops,createMaidenNavigator,createMaidenState,maidenPositions,stepMaidens} from '../dist/maidens.js';
import {speeds,cityStops,createNavigator,carriagePose,carriageLoopLength,carriageContains,carriageSwept,pedestrianBlocked,stepWalker,stepTraffic} from '../dist/navigation.js';
const layout=JSON.parse(fs.readFileSync(new URL('../dist/layout.json',import.meta.url)));
const all=layout.instances,byId=new Map(all.map(i=>[i.instance,i]));
const stage=all.find(i=>i.asset==='B08'),guests=all.filter(i=>i.stagePerformance);
assert.equal(guests.length,4,'樂臺必須有鼓手、吹奏者及兩位舞者');
assert(guests.some(i=>i.behavior.kind==='drum')&&guests.some(i=>i.behavior.kind==='flute'));
assert.equal(guests.filter(i=>i.behavior.kind==='stageDance').length,2);
for(const guest of guests){
 assert.equal(guest.stagePerformance.stage,stage.instance);
 assert.equal(guest.position[1],stage.position[1]+stage.size[1],'嘉賓腳底必須站在臺面');
 assert(!['stroll','chat','watch','family'].includes(guest.behavior.kind),'臺上嘉賓不可加入市民漫遊');
 if(guest.behavior.kind==='stageDance')for(let t=0;t<60;t+=.2){
  const p=stageDancePose(t,guest.stagePerformance.anchor,guest.stagePerformance.phase);
  assert(Math.abs(p.position[0]-stage.position[0])<stage.size[0]/2-.7);
  assert(Math.abs(p.position[2]-stage.position[2])<stage.size[2]/2-.7);
  assert.equal(p.position[1],stage.size[1]);
 }
}
const fishDancers=all.filter(i=>i.motion?.kind==='fishDance');assert.equal(fishDancers.length,2);
for(const actor of fishDancers){
 assert(all.some(i=>i.asset==='L03'&&i.heldBy===actor.instance));
 assert(all.some(i=>i.asset==='P16'&&i.heldBy===actor.instance));
 assert.notDeepEqual(fishDancePose(0,actor.motion.anchor,actor.motion.phase).position,fishDancePose(2,actor.motion.anchor,actor.motion.phase).position);
}
const rabbit=all.find(i=>i.asset==='L04'&&i.supportedBy),support=byId.get(rabbit.supportedBy);
assert.equal(rabbit.zone,'dance');assert.equal(rabbit.position[1],support.position[1]+support.size[1]);
assert.equal(all.filter(i=>i.watchTarget===rabbit.instance).length,6);
assert.equal(all.filter(i=>i.role.startsWith('魚龍舞場前方街坊建築')).length,2);
assert(layout.bounds.x[1]-layout.bounds.x[0]<164&&layout.bounds.z[1]-layout.bounds.z[0]<148,'外圍城界必須收窄');
assert(all.every(i=>i.frontAxis==='-Z'));
assert(!layout.catalog.some(i=>i.id==='L12'),'玉壺只採明月，不得加入白玉燈');
assert(all.filter(i=>i.asset==='L08').length>=40);
assert(all.filter(i=>i.asset==='L08').every(i=>!i.mountedOn&&i.position[1]>=26));
for(const tree of all.filter(i=>['N02','N03'].includes(i.asset))){
 const lights=all.filter(i=>i.mountedOn===tree.instance);assert(lights.length>=4);
 assert(lights.every(i=>i.asset!=='L08'));
}
for(const shop of all.filter(i=>['B01','B02','B03','B04','B06','B07'].includes(i.asset)||i.asset.startsWith('S'))){
 const lamps=all.filter(i=>i.mountedOn===shop.instance);
 assert(lamps.some(i=>i.asset==='L01')&&lamps.some(i=>i.asset==='L02'),shop.instance+' 店門兩側需要燈籠');
}
for(const p of all.filter(i=>i.heldBy||i.mountedOn)){assert(byId.has(p.heldBy||p.mountedOn));assert(p.localOffset?.length===3);}
assert.equal(all.filter(i=>i.asset==='C15').length,1);
const coach=all.find(i=>i.asset==='C15'),horse=all.find(i=>i.asset==='V03'),wagon=all.find(i=>i.asset==='V01');
assert.equal(coach.mountedOn,wagon.instance);assert.equal(horse.mountedOn,wagon.instance);
assert(horse.localOffset[2]<coach.localOffset[2]&&coach.localOffset[2]<0&&coach.localOffset[1]>1);
const parts=all.filter(i=>i.assembly?.id==='festival-dragon').sort((a,b)=>a.assembly.index-b.assembly.index);
assert.equal(parts.length,8);assert.equal(parts[0].asset,'L09');assert.equal(parts[7].asset,'L11');
assert(parts.slice(1,7).every(i=>i.asset==='L10'));
for(let t=0;t<360;t+=.5){const poses=dragonPose(t);for(let i=0;i<7;i++)assert(Math.hypot(...poses[i].rear.map((v,k)=>v-poses[i+1].front[k]))<1e-8,'頭身尾共用接點不得分離');}
for(const bridge of layout.bridges){assert.equal(bridgeHeight(layout,bridge.x,0),2.2);assert(bridgeHeight(layout,bridge.x,11)<1e-8);}
for(const road of all.filter(i=>i.asset==='E01')){const depth=Math.abs(Math.sin(road.yaw))*road.size[0]+Math.abs(Math.cos(road.yaw))*road.size[2];assert(Math.abs(road.position[2])-depth/2>=9-1e-5,'E01 不可延伸進河流');}
const nav=createNavigator(layout),familyNav=createNavigator(layout,1.15);
const picnickers=all.filter(i=>i.parkActivity?.kind==='picnic'),children=all.filter(i=>i.motion?.kind==='parkPlay');
assert.equal(picnickers.length,5);assert.equal(children.length,5);
for(const person of picnickers){assert.equal(person.behavior.kind,'picnic');assert(walkable(layout,nav.obstacles,person.position[0],person.position[2]));}
for(const child of children){
 assert(all.some(i=>i.heldBy===child.instance&&i.asset.startsWith('L')),'玩燈孩童必須實際持有花燈');
 for(let t=0;t<180;t+=.25){const p=parkPlayPose(t,child.motion.anchor,child.motion.phase).position;assert(walkable(layout,nav.obstacles,p[0],p[2],.3),'公園孩童的路徑不可穿過亭柱以外的固定場景');}
}
assert.equal(all.filter(i=>i.role.startsWith('塔旁草坪')).length,7);
assert(layout.infillTrees.length>20);
assert.equal(layout.marketStalls.length,3);
const kiosk=byId.get(layout.stockedKiosks[0]),kioskVendor=byId.get(kiosk.vendor);
assert(kioskVendor.stall===kiosk.instance&&kioskVendor.callout);
assert.equal(all.filter(i=>i.usedBy===kioskVendor.instance&&i.goods).length,3);
assert.equal(layout.socialGroups[0].members.length,4);
const maidenNav=createMaidenNavigator(layout),maidenState=createMaidenState(),maidenVisited=new Set();
for(const a of maidenStops)for(const b of maidenStops)assert(maidenNav.path(a.point,b.point).length,'四人小隊的主要道路路線必須連通');
assert.equal(layout.environment.backdrops.length,4);
assert.equal(layout.environment.grass.excludeRiver,true);
for(const id of layout.marketStalls){const stall=byId.get(id),vendor=byId.get(stall.vendor);assert(vendor.callout&&vendor.behavior.kind==='hawker');assert(stall.position[0]> -61&&stall.position[0]< -27);}
for(const z of [-9.2,9.2]){
 const walls=all.filter(i=>i.asset==='E04'&&i.position[2]===z);
 for(const wall of walls)assert(Math.abs(wall.position[1]+wall.size[1])<1e-8,'河岸石牆頂部必須與岸面齊平');
 for(let x=layout.bounds.x[0];x<=layout.bounds.x[1];x+=.1){
  if(layout.bridges.some(b=>Math.abs(x-b.x)<b.halfWidth))continue;
  assert(walls.some(w=>Math.abs(x-w.position[0])<=w.size[0]/2+.001),'河岸石牆不得在橋旁或其他位置留下空隙');
 }
 for(const bridge of layout.bridges)for(const side of [-1,1]){
  const edge=bridge.x+side*bridge.halfWidth;
  assert(walls.some(w=>Math.abs(w.position[0]-side*w.size[0]/2-edge)<.001),'E04 石牆端點必須接上橋緣');
 }
}
for(const actor of fishDancers)for(let t=0;t<180;t+=.25){
 const p=fishDancePose(t,actor.motion.anchor,actor.motion.phase).position;
 assert(walkable(layout,nav.obstacles,p[0],p[2],.45),'魚燈表演路徑不可穿過場景物件');
 assert(Math.abs(p[0])<18&&Math.abs(p[2]+42)<5,'魚燈必須在龍舞附近演出');
}
for(const a of cityStops)for(const b of cityStops){const path=nav.path(a.point,b.point);assert(path.length);assert(path.every(p=>walkable(layout,nav.obstacles,...p,.33)));}
// Check the complete swept assembly against fixed scenery, including all turns.
const fixedHits=new Set();
for(let d=0;d<carriageLoopLength;d+=.25){const p=carriagePose(d);
 for(const x of [-1.52,0,1.52])for(const z of [-5.25,-3.5,-1.7,0,1.8]){
  const wx=p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),wz=p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw);
  for(const b of nav.obstacles)if(Math.abs(wx-b.x)<b.w/2+.10&&Math.abs(wz-b.z)<b.d/2+.10)fixedHits.add(b.instance);
 }
}
assert.equal(fixedHits.size,0,'馬車環線碰到固定物件：'+[...fixedHits].join('、'));
const actors=[];
for(const i of all.filter(i=>i.behavior&&['stroll','eat','family','watch','chat'].includes(i.behavior.kind)&&!i.quayActivity)){
 if(i.role.includes('兔子燈')||i.instance==='C11-001'||i.behavior.kind==='family'&&i.asset!=='C07')continue;
 const n=actors.length;
 actors.push({item:i,state:{x:i.position[0],z:i.position[2],speed:i.behavior.kind==='family'?speeds.child:speeds.npc+(n%3)*.12,wait:n%5,path:null,cursor:0,stop:n%cityStops.length},visited:new Set()});
}
const movingIds=new Set(actors.map(a=>a.item.instance));
const stationary=all.filter(i=>i.asset.startsWith('C')&&i.asset!=='C01'&&!i.mountedOn&&!i.socialGroup&&!movingIds.has(i.instance)&&i.motion?.kind!=='family').map(i=>[i.position[0],i.position[2]]);
let distance=0,speed=0,yieldFrames=0;
for(let t=0;t<600;t+=.1){
 const current=carriagePose(distance),look=carriagePose(distance+Math.max(.4,speed*.55));
 for(const a of actors){const s=a.state;
  const result=stepWalker(s,.1,a.item.behavior.kind==='family'?familyNav:nav,cityStops[s.stop],(x,z)=>pedestrianBlocked(current,look,speed,[s.x,s.z],x,z,a.item.behavior.kind==='family'));
  if(result==='arrived'){a.visited.add(s.stop);s.stop=(s.stop+3)%cityStops.length;}
 }
 const maidenResult=stepMaidens(maidenState,.1,maidenNav,current,look,speed);
 if(maidenResult==='arrived')maidenVisited.add(maidenState.lastStop);
 const groupPoints=maidenPositions(maidenState);
 assert(groupPoints.every(p=>walkable(layout,nav.obstacles,...p,.33)),'四位姑娘保持隊形時不可穿過固定場景');
 const people=[...stationary,...actors.map(a=>[a.state.x,a.state.z]),...groupPoints];
 const family=actors.find(a=>a.item.behavior.kind==='family');
 if(family)people.push([family.state.x+.8,family.state.z+.15],[family.state.x-.7,family.state.z+.25]);
 const next=stepTraffic(distance,speed,.1,people);distance=next.distance;speed=next.speed;if(next.waiting)yieldFrames++;
 const pose=carriagePose(distance);
 assert(!people.some(p=>carriageContains(pose,...p,.30)),'馬車與行人碰撞，t='+t.toFixed(1));
}
assert(distance>=carriageLoopLength,'馬車必須能完成環城，不能因讓路而永久停住');
assert(maidenVisited.size>=5,'四位姑娘應結伴到達至少五個主要道路活動點');
assert(actors.filter(a=>a.visited.size>=3).length>=actors.length*.8,'大部分市民應到達三種以上活動位置');
assert(actors.find(a=>a.item.behavior.kind==='family').visited.size>=3,'親子組必須跨區賞燈');
assert(speeds.run>speeds.walk&&speeds.carriage>speeds.npc);
console.log(JSON.stringify({treeCount:all.filter(i=>/^N0[123]$/.test(i.asset)).length,skyLanterns:all.filter(i=>i.asset==='L08').length,stockedStalls:all.filter(i=>i.asset.startsWith('S')).length+layout.stockedKiosks.length,wanderingCitizens:actors.length,stageGuests:guests.length,fishPerformers:fishDancers.length,rabbitSpectators:6,picnickers:picnickers.length,parkChildren:children.length,hawkers:layout.marketStalls.length+layout.stockedKiosks.length,npcRoutes:cityStops.length**2,maidenRoutePairs:maidenStops.length**2,maidenVisited:maidenVisited.size,dragonConnectionSamples:720,simulationSeconds:600,carriageLaps:+(distance/carriageLoopLength).toFixed(2),yieldFrames,noPedestrianCollisions:true},null,2));
