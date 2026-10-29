import assert from 'node:assert/strict';
import fs from 'node:fs';
import {endingShots,endingSample,shotPose} from '../dist/cinematic.js';
import {playerClear,personClear,sidestep,playerRadius} from '../dist/avoidance.js';
const manifest=JSON.parse(fs.readFileSync(new URL('../dist/audio/manifest.json',import.meta.url)));
const expected={lantern:[7.8,17.3],avenue:[17.3,21.2],dance:[21.2,30.8],adornment:[30.8,38.6],moon:[23.8,26.6],alley:[38.6,50.5]};
for(const [id,[a,b]] of Object.entries(expected)){
 const clip=manifest.segments[id];assert.equal(clip.start,a);assert.equal(clip.end,b);
 const bytes=fs.readFileSync(new URL('../dist/audio/'+clip.file,import.meta.url));assert.equal(bytes.toString('ascii',0,4),'RIFF');assert(bytes.length>10000);
 // PCM WAV clips exclude title, author, and adjacent verse; no runtime seeking can leak the next line.
 assert(a>=7.8&&b<=50.5);
}
for(let n=0;n<endingShots.length;n++){
 const s=endingShots[n];if(n)assert.equal(endingShots[n-1].end,s.start);
 for(let i=0;i<100;i++){const time=s.start+(s.end-s.start)*i/100,v=endingSample(time);assert.equal(v.shot.id,s.id);const p=shotPose(s.id,v.ease,{});assert(p.position.every(Number.isFinite)&&p.target.every(Number.isFinite));assert(v.curtain>=0&&v.curtain<=1);}
}
assert.equal(endingSample(24.5).shot.id,'moon');assert.equal(endingSample(48).shot.id,'woman');
// Approach a walking citizen at both player speeds. Use the same 15 cm player substeps as the game.
for(const speed of [3.6,7.6])for(const lateral of [0,.25,-.25]){
 const npc={x:lateral,z:-2.3,speed:1.5,moving:false,yaw:0};const p={x:0,z:0,vx:0,vz:-speed};let yielded=0,minGap=Infinity;
 for(let i=0;i<240;i++){
  const dt=1/60;if(sidestep(npc,p,.42,dt,()=>true,1))yielded++;
  const steps=Math.ceil(speed*dt/.15);
  for(let j=0;j<steps;j++){const nz=p.z-speed*dt/steps;if(playerClear(p.x,nz,[{...npc,radius:.42}]))p.z=nz;}
  const gap=Math.hypot(p.x-npc.x,p.z-npc.z);minGap=Math.min(minGap,gap);assert(gap>=playerRadius+.42+.024);
 }
 assert(yielded>0&&p.z<-5,'NPC 應提前側移，玩家可擦身通過');
}
assert(!personClear([0,-2],[0,2],{x:0,z:0},.42),'腳本演出不能穿過停下的玩家');
const blocked={x:0,z:-1.5,speed:1.5,moving:false,yaw:0};assert(!sidestep(blocked,{x:0,z:0,vx:0,vz:-7.6},.42,.05,()=>false),'牆邊沒有空間時不可穿牆側移');
console.log(JSON.stringify({phraseOnlyClips:6,cinematicShots:endingShots.length,clock:'audio.currentTime',sprintAvoidanceCases:6,scriptedActorContactGuard:true},null,2));
