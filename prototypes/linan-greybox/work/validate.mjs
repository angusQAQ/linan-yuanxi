import fs from 'node:fs';
import assert from 'node:assert/strict';
import {colliderFor,walkable} from '../dist/spatial.js';
import {recordObservation,endingCheck} from '../dist/story.js';
const l=JSON.parse(fs.readFileSync(new URL('../dist/layout.json',import.meta.url),'utf8'));
const c=l.instances.flatMap(colliderFor),stationary=c.filter(b=>!l.instances.find(i=>i.instance===b.instance).motion);
assert.equal(l.catalog.length,92);assert.equal(new Set(l.instances.map(i=>i.asset)).size,92);
for(const asset of l.catalog){
 const file=new URL('../../../outputs/model-assets/'+asset.stem+'.glb',import.meta.url);
 assert.equal(asset.modelPresent,fs.existsSync(file),asset.id+' 模型狀態必須符合本機檔案');
 if(asset.modelPresent){const fd=fs.openSync(file,'r'),header=Buffer.alloc(12);fs.readSync(fd,header,0,12,0);fs.closeSync(fd);assert.equal(header.toString('ascii',0,4),'glTF');assert.equal(header.readUInt32LE(8),fs.statSync(file).size,asset.id+' GLB 必須下載完整');}
}
const owners=new Map(l.instances.map(i=>[i.instance,i]));
const held=l.instances.filter(i=>i.heldBy);
for(const item of held){assert(owners.has(item.heldBy));assert(item.socket);assert.equal(item.localOffset.length,3);assert(!item.motion);assert.equal(item.zone,owners.get(item.heldBy).zone);}
for(const item of l.instances.filter(i=>i.usedBy))assert(owners.has(item.usedBy));
assert(held.filter(i=>i.asset==='P16').every(i=>owners.get(i.heldBy).asset==='C12'));
assert.equal(owners.get(held.find(i=>i.asset==='P12').heldBy).asset,'C14');
assert(walkable(l,stationary,l.spawn[0],l.spawn[2]),'出生點必須不在建物或水中');
for(const z of l.zones)assert(walkable(l,stationary,...z.view),`${z.name}定位點不可被阻擋`);
for(const x of [-44,0,44])for(let z=-10;z<=10;z+=.5)assert(walkable(l,stationary,x,z),`橋面不可中斷 ${x},${z}`);
for(const x of [-70,-20,20,65])assert(!walkable(l,stationary,x,0),'不可直接走過水面');
// Flood the same collision data the player uses. No teleporting is needed to connect districts.
const gridHeight=l.bounds.z[1]-l.bounds.z[0]+1;
const key=(x,z)=>(x-l.bounds.x[0])*gridHeight+(z-l.bounds.z[0]),seen=new Set(),queue=[[Math.round(l.spawn[0]),Math.round(l.spawn[2])]];
seen.add(key(...queue[0]));
for(let k=0;k<queue.length;k++){
 const [x,z]=queue[k];
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const nx=x+dx,nz=z+dz,q=key(nx,nz);
  if(seen.has(q)||!walkable(l,stationary,nx,nz))continue;seen.add(q);queue.push([nx,nz]);
 }
}
for(const z of l.zones){assert(seen.has(key(Math.round(z.node[0]),Math.round(z.node[1]))),`${z.name}觀察點必須可由出生點步行到達`);}
assert(seen.has(key(59,54)),'C16側龕必須可步行到達');
const records=new Set();assert.equal(endingCheck(records,{x:56,z:61},0,[59.1,0,54]).reason,'materials');
for(const id of ['lantern','lantern','avenue','dance','adornment','moon'])recordObservation(records,id);
assert.equal(records.size,5,'重複交互不應重複收集');
assert.equal(endingCheck(records,{x:56,z:54},0,[59.1,0,54]).reason,'position');
assert.equal(endingCheck(records,{x:56,z:61},Math.PI,[59.1,0,54]).reason,'turn');
assert.equal(endingCheck(records,{x:56,z:61},-.4,[59.1,0,54]).ok,true);
assert.equal(l.story.length,6);assert.equal(new Set(l.story.map(s=>s.zone)).size,6);
for(const s of l.story){assert(s.text&&s.note&&s.speaker);assert(l.instances.some(i=>i.asset===s.character));}
const report={assetTypes:l.catalog.length,instances:l.instances.length,handheldOrMountedProps:held.length,connectedDistricts:6,continuousBridges:3,walkableGridCells:queue.length,riverBlocked:true,scope:'graybox_only'};
console.log(JSON.stringify(report,null,2));
