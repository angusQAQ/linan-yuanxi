// Exercise the actual production animatePeople function with its real road,
// bridge-admission, formation, evasion and collision modules, without WebGL.
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../dist/full-city/vendor/three.module.js';
import * as nav from '../dist/full-city/navigation.js';
import * as flow from '../dist/full-city/crowd-routing.js';
import * as traffic from '../dist/full-city/traffic-evasion.js';
import * as avoid from '../dist/full-city/avoidance.js';
import * as spatial from '../dist/full-city/spatial.js';
import * as girls from '../dist/full-city/maidens.js';
import * as shows from '../dist/full-city/performances.js';
import {stepPartyCrossing,advanceBridgeTransit} from '../dist/full-city/party-crossing.js';
import {dragonPose} from '../dist/full-city/dragon.js';
import {angleDelta} from '../dist/full-city/follow-camera.js';
import {boatPose} from '../dist/full-city/boats.js';
const root=new URL('../dist/full-city/',import.meta.url),layout=JSON.parse(fs.readFileSync(new URL('layout.json',root)));
layout.bridgeProfile=JSON.parse(fs.readFileSync(new URL('environment/bridge-walk-profile.json',root)));
const worldGroups=new Map(layout.instances.map(item=>[item.instance,{position:new THREE.Vector3(...item.position),rotation:new THREE.Euler(0,item.yaw||0,0),userData:{}}]));
function positionOf(item){const g=worldGroups.get(item.instance);if(item.heldBy||item.mountedOn){const parent=layout.instances.find(i=>i.instance===(item.heldBy||item.mountedOn)),p=positionOf(parent),q=worldGroups.get(parent.instance).rotation.y,c=Math.cos(q),s=Math.sin(q),o=item.localOffset;return [p[0]+o[0]*c+o[2]*s,p[1]+o[1],p[2]-o[0]*s+o[2]*c];}return g.position.toArray();}
const npcItems=layout.instances.filter(i=>i.asset.startsWith('C')&&i.asset!=='C01'&&!i.mountedOn),familyChildren=layout.instances.filter(i=>i.motion?.kind==='family'&&i.asset!=='C07');
let budget=1;const budgetNavigator=n=>({...n,path:(...a)=>budget-->0?n.path(...a):[]});
const navigators=new Map([-44,0,44].map(x=>[x,budgetNavigator(nav.createNavigator(layout,.48,{pedestrian:true,bridgeX:x}))])),navigator=navigators.get(-44);
const slots=layout.instances.filter(i=>i.asset.startsWith('C')&&!i.motion&&!['stroll','eat','family','watch','chat'].includes(i.behavior?.kind)).map(i=>[i.position[0],i.position[2]]),walkers=[];
for(const item of layout.instances.filter(i=>i.behavior&&['stroll','eat','family','watch','chat'].includes(i.behavior.kind)&&!i.quayActivity)){
 if(item.role.includes('兔子燈')||item.instance==='C11-001'||item.behavior.kind==='family'&&item.asset!=='C07')continue;
 const g=worldGroups.get(item.instance),n=walkers.length,commuter=n%9===0||item.behavior.kind==='family',bridgeX=item.behavior.kind==='family'?0:[-44,0,44][Math.floor(n/9)%3],allStops=flow.distributedStops(layout,navigator.obstacles,nav.cityStops,n,slots),stops=commuter?allStops:allStops.filter(stop=>stop.point[1]*g.position.z>0);
 walkers.push({item,group:g,state:{x:g.position.x,z:g.position.z,yaw:g.rotation.y,speed:item.behavior.kind==='family'?nav.speeds.child:nav.speeds.npc+(n%3)*.12,wait:(n%17)*.18+Math.floor(n/17)*.1,path:null,cursor:0,stop:n%stops.length,moving:false},stops,nav:navigators.get(bridgeX),bridgeX,travel:0,visits:0});
}
const wagon=worldGroups.get('V01-001');Object.assign(wagon.userData,{shafts:[],reins:[],yoke:{position:{}}});worldGroups.get('V03-001').userData.horseLegs=[];
const dynamic=layout.instances.filter(i=>i.motion).map(item=>({item,group:worldGroups.get(item.instance),base:worldGroups.get(item.instance).position.clone()}));
const player={x:layout.spawn[0],z:layout.spawn[2],vx:0,vz:0},ctx={...nav,...flow,...traffic,...avoid,...spatial,...girls,...shows,THREE,layout,worldGroups,positionOf,stepPartyCrossing,advanceBridgeTransit,partyNavigators:new Map([-44,0,44].map(x=>[x,nav.createNavigator(layout,.48,{pedestrian:true,bridgeX:x})])),npcItems,familyChildren,navigator,walkers,dynamic,player,dragonPose,angleDelta,boatPose,paused:false,peopleTick:0,elapsed:0,vehicleDistance:0,vehicleSpeed:0,vehicleWaiting:false,dragonClock:0,actorClocks:new Map(),bridgeFlow:flow.createBridgeFlow(layout),maidenNavigator:girls.createMaidenNavigator(layout),maidenState:girls.createMaidenState(),maidens:layout.instances.filter(i=>i.socialGroup?.id==='four-maidens').sort((a,b)=>a.socialGroup.index-b.socialGroup.index),scentPuffs:[],wheelItems:[],behaviorItems:[],moon:{position:{}},moonPatch:{position:{}},bridgeMoonPatches:[],endingActive:false,endingAudio:{currentTime:0},$(){return {};},nearbyPeople:()=>npcItems.map(i=>{const p=positionOf(i);return {x:p[0],z:p[2],radius:avoid.npcRadius(i)};})};
ctx.bridgeFlow.setCarriagePath(nav.carriagePose);
const source=fs.readFileSync(new URL('app.js',root),'utf8'),body=source.slice(source.indexOf('function animatePeople(dt){'),source.indexOf('function cameraUpdate('));vm.createContext(ctx);vm.runInContext(body,ctx);const step=vm.runInContext('(dt)=>{elapsed+=dt;animatePeople(dt)}',ctx);
const dt=Number(process.env.SIM_DT)||.05;let quaySum=0,quaySamples=0,quayMax=0,quietEntries=0;let waits=0,contacts=0,maxBridge=[0,0,0],worst=[],centreLaneViolations=0,maidenTravel=0,lastMaiden=[ctx.maidenState.x,ctx.maidenState.z];
for(let n=0;n<Math.round(300/dt);n++){const oldBand=walkers.map(a=>flow.pedestrianBandClear(layout,a.state.x,a.state.z));budget=1;step(dt);if(process.env.TRACE_BAND){const at=walkers.findIndex((a,i)=>oldBand[i]&&!flow.pedestrianBandClear(layout,a.state.x,a.state.z));if(at>=0){const a=walkers[at];console.log(JSON.stringify({time:ctx.elapsed,id:a.item.instance,x:a.state.x,z:a.state.z,yaw:a.state.yaw,task:a.group.userData.task,path:a.state.path?.slice(a.state.cursor,a.state.cursor+3),car:nav.carriagePose(ctx.vehicleDistance)},null,2));process.exit(0);}}maidenTravel+=Math.hypot(ctx.maidenState.x-lastMaiden[0],ctx.maidenState.z-lastMaiden[1]);lastMaiden=[ctx.maidenState.x,ctx.maidenState.z];if(ctx.vehicleWaiting)waits+=dt;
 if(n%20===0){const quay=walkers.filter(a=>Math.abs(a.group.position.z)<18).length;quaySum+=quay;quaySamples++;quayMax=Math.max(quayMax,quay);quietEntries+=npcItems.filter(i=>i.asset!=='C16').filter(i=>{const p=positionOf(i);return p[0]>50&&p[2]>44;}).length;const counts=layout.bridges.map(b=>({x:b.x,count:npcItems.filter(i=>{const p=positionOf(i);return flow.bridgeAt(layout,p[0],p[2])?.x===b.x;}).length+(flow.bridgeAt(layout,nav.carriagePose(ctx.vehicleDistance).x,nav.carriagePose(ctx.vehicleDistance).z)?.x===b.x?1:0)}));counts.forEach((b,i)=>maxBridge[i]=Math.max(maxBridge[i],b.count));const pose=nav.carriagePose(ctx.vehicleDistance);centreLaneViolations+=npcItems.filter(item=>{const p=positionOf(item);return Math.abs(p[0])<.98&&Math.abs(p[2])<10.5;}).length;for(const item of npcItems){const p=positionOf(item);if(nav.carriageContains(pose,p[0],p[2],avoid.npcRadius(item)-.03)){contacts++;if(!worst.includes(item.instance))worst.push(item.instance);}}}
}
const report={meanQuayWalkers:+(quaySum/quaySamples).toFixed(2),maxQuayWalkers:quayMax,quietDistrictEntries:quietEntries,seconds:300,dt,walkers:walkers.length,carriageDistance:+ctx.vehicleDistance.toFixed(2),carriageCircuits:+(ctx.vehicleDistance/nav.carriageLoopLength).toFixed(2),carriageWaitSeconds:+waits.toFixed(3),vehicleContacts:contacts,vehicleContactNPCs:worst,maxBridgeOccupancy:maxBridge,centreLaneViolations,maidenTravel:+maidenTravel.toFixed(2),maidenStop:ctx.maidenState.stop,stopped:walkers.filter(a=>a.travel<3).map(a=>a.item.instance),minimumWalked:+Math.min(...walkers.map(a=>a.travel)).toFixed(2),visits:walkers.reduce((n,a)=>n+a.visits,0)};
player.x=0;player.z=-20;player.vz=3.6;let crossing=0,blocked=0;
while(player.z<20&&crossing<30){budget=1;const next=Math.min(20,player.z+3.6*dt),people=npcItems.map(i=>{const p=positionOf(i);return {x:p[0],z:p[2],radius:avoid.npcRadius(i)};});if(avoid.playerClear(0,next,people))player.z=next;else blocked+=dt;step(dt);crossing+=dt;}
report.centreBridgeCrossing={completed:player.z>=20,seconds:+crossing.toFixed(3),blockedSeconds:+blocked.toFixed(3)};
console.log(JSON.stringify(report,null,2));fs.writeFileSync('outputs/full-city-production/reports/city-flow-v45-'+Math.round(1/dt)+'fps.json',JSON.stringify(report,null,2)+'\n');
if(quietEntries||contacts||Math.max(...maxBridge)>1||report.stopped.length||!report.centreBridgeCrossing.completed)process.exitCode=1;
