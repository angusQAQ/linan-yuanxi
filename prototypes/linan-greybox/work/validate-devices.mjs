import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planFollowCamera,cameraClearance} from '../dist/follow-camera.js';
import {colliderFor,walkable,bridgeHeight} from '../dist/spatial.js';
import * as THREE from '../dist/vendor/three.module.js';
import {createDynamicBatches} from '../dist/dynamic-batches.js';
import {chooseDevice,stickVector} from '../dist/touch-controls.js';
import {observationTarget} from '../dist/quest-targets.js';
assert.equal(chooseDevice({touch:false}),'desktop');assert.equal(chooseDevice({touch:true,width:1024,height:768}),'ipad');assert.equal(chooseDevice({touch:true,width:390,height:844}),'iphone');assert.equal(chooseDevice({touch:false,override:'ipad'}),'ipad');
assert.deepEqual(stickVector(0,0),{right:0,forward:0});assert.equal(stickVector(0,-52).forward,1);assert.equal(stickVector(52,0).right,1);assert(Math.hypot(...Object.values(stickVector(100,-100)))<=1.000001);
const common={horse:[0,0,0],maidens:[[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1]],lanternTree:[-55,0,34],dragon:[0,3,-42],moon:[44,0,16],woman:[59,0,54]};
for(let n=0;n<100;n++){
 const a=observationTarget('avenue',{...common,horse:[n,2,n*2]}),b=observationTarget('adornment',{...common,maidens:common.maidens.map(p=>[p[0]+n,p[1],p[2]+n*2])});assert.equal(a.point[0],n);assert.equal(a.point[2],n*2);assert.equal(a.point[1],4.7);assert.equal(b.point[0],n);assert.equal(b.point[2],n*2);assert.equal(b.owner,'four-maidens');
}
const scene=new THREE.Scene(),a=new THREE.Group(),b=new THREE.Group(),geo=new THREE.BoxGeometry(),mat=new THREE.MeshBasicMaterial(),m1=new THREE.Mesh(geo,mat),m2=new THREE.Mesh(geo,mat);a.position.x=3;b.position.z=5;a.add(m1);b.add(m2);scene.add(a,b);m2.position.y=2;const batches=createDynamicBatches(THREE,scene,new Map([['a',a],['b',b]]));assert.equal(batches.batchCount,1);assert.equal(batches.partCount,2);batches.update();const batch=scene.children.find(n=>n.isInstancedMesh),matrix=new THREE.Matrix4();batch.getMatrixAt(0,matrix);assert.equal(matrix.elements[12],3);batch.getMatrixAt(1,matrix);assert.equal(matrix.elements[13],2);assert.equal(matrix.elements[14],5);b.visible=false;batches.update();assert.equal(batch.count,1,'隱藏的圖標或城外刷新船隻不可被合批重新顯示');b.visible=true;b.position.z=8;batches.update();batch.getMatrixAt(1,matrix);assert.equal(matrix.elements[14],8);
console.log(JSON.stringify({deviceModes:3,analogStick:true,movingQuestSamples:100,dynamicBatchTransforms:true,hiddenInstanceExclusion:true},null,2));

const layout=JSON.parse(fs.readFileSync(new URL('../dist/layout.json',import.meta.url))),walls=layout.instances.filter(i=>!i.motion).flatMap(colliderFor),boxes=walls.filter(b=>b.h>2).map(b=>({min:[b.x-b.w/2,0,b.z-b.d/2],max:[b.x+b.w/2,b.h,b.z+b.d/2]}));let cameraCases=0,orbitCases=0;
for(const x of [-44,0,44])for(let z=-60;z<=60;z+=2){if(!walkable(layout,walls,x,z,.38))continue;const pivot=[x,bridgeHeight(layout,x,z)+1.45,z];for(let k=0;k<8;k++){const p=planFollowCamera(pivot,k*Math.PI/4,6.4,.25,boxes);assert(p.position.every(Number.isFinite));const length=Math.hypot(...p.position.map((v,i)=>v-pivot[i]));assert(cameraClearance(pivot,p.position,boxes)+.001>=length,'手機鏡頭至人物的路徑必須避開建築物');if(p.mode!=='follow')orbitCases++;cameraCases++;}}
assert(orbitCases>0);const empty=planFollowCamera([0,1.45,0],0,6.4,.25,[]);assert(Math.abs(Math.hypot(...empty.position.map((v,i)=>v-[0,1.45,0][i]))-6.4)<1e-6,'空曠處不可因重複碰撞檢查而不斷拉近');console.log(JSON.stringify({phoneCameraCases:cameraCases,automaticOrbitOrRaiseCases:orbitCases,sphereMargin:.24,openSpaceDistanceStable:true},null,2));
