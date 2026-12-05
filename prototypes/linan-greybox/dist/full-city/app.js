import {createSoundscape} from './soundscape.js?v=20261114-48';
import {finalStudyStartsReview} from './audio-model.js?v=20261114-48';
import {stepPartyCrossing,advanceBridgeTransit} from './party-crossing.js?v=20261101-45';
import {createBridgeFlow,distributedStops,pedestrianBandClear,pedestrianStepClear,bridgeAt} from './crowd-routing.js?v=20261101-45';
import {controlsFor} from './device-copy.js?v=20261205-51';
import {steerYaw,pathHeading,followPhoneYaw,phoneFollowTarget} from './camera-steering.js?v=20261205-51';
import {createCityMap} from './city-map.js?v=20261101-45';
import {bindQuestUI,currentGoal} from './quest-ui.js?v=20261114-47-final';
import {createRouteGuide} from './route-guide.js?v=20261101-45';
import {showLoading,hideLoading,failLoading} from './loading-screen.js?v=20261101-45';
import * as THREE from 'three';
import {convoyCorridor,convoyReserved,yieldToConvoy,createCrowdGrid,closestCorridor} from './traffic-evasion.js?v=20261101-45';
import {buildFormalWorld} from './formal-world-stream.js?v=20261101-46-final';
import {bindGameUI} from './game-ui.js?v=20261205-51';
import {planFollowCamera,keepCameraClear,angleDelta} from './follow-camera.js?v=20261101-45';
import {chooseDevice,bindTouchControls,phoneMoveSpeed} from './touch-controls.js?v=20261205-51';
const device=chooseDevice({override:new URLSearchParams(location.search).get('device'),touch:window.navigator.maxTouchPoints>0,width:innerWidth,height:innerHeight,agent:window.navigator.userAgent+' '+window.navigator.platform});document.body.dataset.device=device;const copy=controlsFor(device);document.body.dataset.build='20261205-51';
import {sizeOf,colliderFor,walkable,bridgeHeight} from './spatial.js?v=20261101-45';
import {observationIds,recordObservation,endingCheck,activeObservation} from './story.js?v=20261101-45';
import {dragonPose,facing} from './dragon.js?v=20261101-45';
import {fishDancePose,stageDancePose,parkPlayPose} from './performances.js?v=20261101-45';
import {maidenStops,createMaidenNavigator,createMaidenState,maidenPositions,stepMaidens} from './maidens.js?v=20261101-45';
import {studies,nextRemark,educationSource,cantoneseRecording} from './learning.js?v=20261101-45';
import {conversationTurn,canConverse} from './conversations.js?v=20261101-45';
import {createDynamicBatches} from './dynamic-batches.js?v=20261101-45';
import {observationTarget} from './quest-targets.js?v=20261101-45';
import {playerRadius,npcRadius,playerClear,personClear,sidestep,giveGroupRoom} from './avoidance.js?v=20261101-45';
import {endingSample,shotPose} from './cinematic.js?v=20261101-45';
import {boatPose} from './boats.js?v=20261101-45';
import {speeds,cityStops,createNavigator,carriagePose,carriageContains,carriageSwept,pedestrianBlocked,stepTraffic,stepWalker} from './navigation.js?v=20261101-45';

const $=id=>document.getElementById(id);
const layout=await fetch('./layout.json?v=20261101-45').then(r=>{if(!r.ok)throw new Error('無法載入擺位資料');return r.json()});
layout.bridgeProfile=await fetch('./environment/bridge-walk-profile.json?v=20261101-45').then(r=>r.json());
const catalog=new Map(layout.catalog.map(a=>[a.id,a]));
const instances=new Map(layout.instances.map(a=>[a.instance,a]));
const cityMap=createCityMap(layout);
const canvas=$('world');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:device==='desktop',alpha:true,powerPreference:'high-performance'});}catch(e){$('loading').textContent='無法啟動 WebGL，請使用支援 WebGL 的電腦瀏覽器。';throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene();
scene.background=new THREE.Color('#142d46');
const walkingFog=new THREE.Fog('#18324a',device==='iphone'?18:25,device==='iphone'?42:56);scene.fog=walkingFog;
scene.add(new THREE.HemisphereLight('#a2c6ed','#3d3424',1.8));scene.add(new THREE.AmbientLight('#c2c0b4',.7));
const sun=new THREE.DirectionalLight('#a5c9f5',1.05);sun.position.set(-60,90,30);sun.castShadow=true;
const shadowSize=device==='desktop'?2048:1024,shadowReach=device==='iphone'?24:device==='ipad'?32:40;sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;Object.assign(sun.shadow.camera,{left:-shadowReach,right:shadowReach,top:shadowReach,bottom:-shadowReach,near:1,far:240});
sun.shadow.normalBias=.04;sun.shadow.bias=-.0003;scene.add(sun);
const camera=new THREE.PerspectiveCamera(device==='iphone'?72:68,1,.08,350);
const overviewCamera=new THREE.OrthographicCamera(-110,110,80,-80,.1,600);
overviewCamera.position.set(0,170,100);overviewCamera.lookAt(0,3,0);
overviewCamera.zoom=.85;
const boxGeo=new THREE.BoxGeometry(1,1,1);
const sphereGeo=new THREE.SphereGeometry(1,device==='desktop'?12:8,device==='desktop'?8:6);
const palette={B:'#9fa7a2',C:'#83988d',E:'#c2c9c1',L:'#c9bea4',N:'#91a298',P:'#aaa896',S:'#aeb5a8',V:'#8c9c9b',hero:'#4b655a',road:'#b9c2ba',roof:'#838f88',water:'#8bacae',ground:'#98ad91',white:'#e8eadd',dark:'#68796d'};
const mats=new Map();
function mat(color){if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.95,emissive:color===palette.L?'#c98b37':'#000000',emissiveIntensity:color===palette.L?.3:0}));return mats.get(color);}
const batch=new Map(),temp=new THREE.Object3D(),piece=new THREE.Object3D();
const dynamic=[],labels=[],colliders=[],cameraBoxes=[];
const worldGroups=new Map();
const propOwners=new Set(layout.instances.filter(i=>i.heldBy||i.mountedOn).map(i=>i.heldBy||i.mountedOn));
let hero,heroParts;
function shape(group,kind,pos,scale,color,parts){
  if(!parts)return null; // Proxy geometry is retained only as hidden motion/control structure.
  if(parts){const o=new THREE.Mesh(kind==='sphere'?sphereGeo:boxGeo,mat(color));o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;group.add(o);parts.push(o);return o;}
  piece.position.set(...pos);piece.rotation.set(0,0,0);piece.scale.set(...scale);piece.updateMatrix();
  const matrix=new THREE.Matrix4().multiplyMatrices(group.matrix,piece.matrix);
  const key=kind+'|'+color;
  if(!batch.has(key))batch.set(key,{kind,color,matrices:[]});batch.get(key).matrices.push(matrix);
}
function proxy(item,forceDynamic=false){
  const g=new THREE.Group();g.userData.instance=item.instance;g.position.set(...item.position);g.rotation.y=item.yaw||0;g.updateMatrix();
  const dynamicObject=forceDynamic||!!item.motion||!!item.behavior||item.asset==='C01'||!!item.heldBy||!!item.mountedOn||propOwners.has(item.instance);
  const parts=dynamicObject?[]:null;
  const [w,h,d]=sizeOf(item),a=item.asset,c=palette[a[0]]||palette.P;
  const cube=(x,y,z,sx,sy,sz,col=c)=>shape(g,'box',[x,y,z],[sx,sy,sz],col,parts);
  const sphere=(x,y,z,sx,sy=sx,sz=sx,col=c)=>shape(g,'sphere',[x,y,z],[sx,sy,sz],col,parts);
  if(a.startsWith('C')){
    const s=h/1.8,col=item.socialGroup?.color||(a==='C01'?palette.hero:(a==='C16'?'#a9b4b0':c));
    const body=cube(0,.85*s,0,.46*s,.83*s,.32*s,col);
    const head=sphere(0,1.52*s,0,.23*s,.26*s,.23*s,palette.white);
    const legL=cube(-.12*s,.27*s,0,.15*s,.54*s,.2*s,palette.dark);
    const legR=cube(.12*s,.27*s,0,.15*s,.54*s,.2*s,palette.dark);
    const armL=cube(-.32*s,1.0*s,0,.16*s,.66*s,.18*s,col);
    const armR=cube(.32*s,1.0*s,0,.16*s,.66*s,.18*s,col);
    const nose=sphere(0,1.51*s,-.225*s,.055*s,.055*s,.055*s,palette.dark);
    if(a==='C16'){cube(0,.35*s,0,.52*s,.68*s,.39*s,col);sphere(0,1.64*s,.18*s,.11*s,.11*s,.11*s,palette.dark);}
    if(a==='C01'){hero=g;heroParts={legL,legR,armL,armR,head};}
    g.userData.limbs={legL,legR,armL,armR,body};
    if(item.parkActivity?.kind==='picnic'){
      body.position.y=.58*s;body.scale.y=.68*s;head.position.y=1.14*s;nose.position.y=1.13*s;
      legL.position.set(-.16*s,.13*s,-.31*s);legR.position.set(.16*s,.13*s,-.31*s);
      legL.scale.set(.17*s,.20*s,.72*s);legR.scale.set(.17*s,.20*s,.72*s);
      armL.position.y=armR.position.y=.79*s;armL.scale.y=armR.scale.y=.45*s;
    }
    if(a==='C15'){
      legL.position.set(-.12,.28,-.24);legR.position.set(.12,.28,-.24);
      legL.scale.set(.15,.18,.6);legR.scale.set(.15,.18,.6);
      armL.position.set(-.25,.95,-.25);armR.position.set(.25,.95,-.25);
      armL.scale.set(.16,.18,.6);armR.scale.set(.16,.18,.6);
    }
  }else if(a==='B09'||a==='B10'){
    for(const side of [-1,1])cube(side*w*.38,h*.45,0,w*.24,h*.9,d);
    cube(0,h*.88,0,w,h*.23,d*1.18,palette.roof);
  }else if(a==='B13'){
    for(let z=-11+.25;z<11;z+=.5)cube(0,bridgeHeight(layout,item.position[0],z)-.14,z,w,.28,.53,palette.road);
  }else if(a==='B11'){
    for(let k=0;k<5;k++){const f=1-k*.11;cube(0,(k+.5)*h/5,0,w*f,h/5*.82,d*f);cube(0,(k+.9)*h/5,0,w*f*1.18,.65,d*f*1.18,palette.roof);}
  }else if(a==='B12'){
    for(const x of [-1,1])for(const z of [-1,1])cube(x*w*.42,h*.48,z*d*.42,.35,h*.96,.35);
    cube(0,h,0,w+.5,.5,d+.5,palette.roof);
  }else if(a==='B08'){
    cube(0,h/2,0,w,h,d);for(const side of [-1,1])cube(side*(w/2-.2),2,0,.35,4,d*.15);cube(0,4.1,0,w,.35,d,palette.roof);
  }else if(a.startsWith('S')||a==='B06'||a==='B07'){
    cube(0,.6,-.6,w,1.2,d*.45);
    for(const side of [-1,1])cube(side*w*.44,h*.55,d*.15,.14,h,.14);
    cube(0,h,0,w+.3,.22,d+.3,palette.roof);
    if(a.startsWith('S'))for(let k=0;k<4;k++){
      if(a==='S01')sphere(-w*.3+k*w*.2,h-.6,0,.22,.34,.22,palette.L);
      else cube(-w*.3+k*w*.2,1.29,-d*.3,.4,.22,.38,palette.P);
    }
  }else if(a.startsWith('B')){
    cube(0,h/2,0,w,h,d);cube(0,h*.42,-d/2-.06,w*.18,h*.6,.12,palette.dark);
    if(a==='B02'||a==='B04')cube(0,h*.7,-d/2-.07,w*.7,.9,.12,palette.white);
  }else if(a.startsWith('N')){
    if(a==='N05'){sphere(0,h/2,0,w/2,h/2,d/2);}
    else if(a==='N04'){cube(0,.3,0,w*.65,.6,d*.65,palette.P);sphere(0,h*.7,0,w/2,h*.5,d/2);}
    else{cube(0,h*.37,0,.55,h*.74,.55,palette.dark);sphere(0,h*.77,0,w*.52,h*.27,d*.52);sphere(-w*.23,h*.67,0,w*.32,h*.23,d*.34);sphere(w*.23,h*.70,0,w*.30,h*.22,d*.33);}
  }else if(a==='V03'){
    cube(0,h*.64,0,w,h*.42,d*.65);g.userData.horseLegs=[];
    for(const x of [-1,1])for(const z of [-1,1])g.userData.horseLegs.push(cube(x*w*.35,h*.24,z*d*.23,.18,h*.48,.18));
    cube(0,h*.94,-d*.3,w*.55,h*.5,d*.28);
    cube(0,h*.66,-.3,w+.12,.13,.15,palette.dark);
  }else if(a==='V01'){
    cube(0,h*.55,.45,w,h*.7,d*.70);cube(0,h,.45,w*1.14,.18,d*.8,palette.roof);
    cube(0,1.48,-.95,1.5,.16,.7,palette.dark);
    g.userData.shafts=[];g.userData.reins=[];
    for(const side of [-1,1]){
      g.userData.shafts.push(cube(side*.72,.95,-2.45,.09,.09,2.5,palette.dark));
      const rein=cube(side*.24,1.775,-2.925,.035,.035,3.083,palette.dark);if(rein)rein.rotation.x=Math.atan2(-.45,3.05);g.userData.reins.push(rein);
    }
    g.userData.yoke=cube(0,.95,-3.0,1.6,.1,.12,palette.dark);
  }else if(a==='V02'){sphere(0,0,0,w/2,h/2,d/2,palette.dark);}
  else if(a==='V04'||a==='V05'){
    cube(0,h*.18,0,w,h*.36,d);if(a==='V04'){cube(0,h*.55,0,w*.65,h*.55,d*.85);cube(0,h*.9,0,w*.75,.2,d,palette.roof);}
  }else if(a.startsWith('L')){
    if(['L02','L07','L08'].includes(a))cube(0,h/2,0,w,h,d);
    else if(a==='L03'){
      sphere(0,h/2,0,w/2,h/2,d*.44);
      cube(0,h/2,d*.46,w*.85,h*.75,d*.25);
      for(const side of [-1,1])sphere(side*w*.42,h*.67,-d*.22,.055,.055,.055,palette.dark);
    }else if(a==='L04'){
      sphere(0,h*.34,0,w*.45,h*.34,d*.45);
      sphere(0,h*.64,-d*.2,w*.27,h*.23,d*.28);
      for(const side of [-1,1]){
        sphere(side*w*.13,h*.87,-d*.2,w*.09,h*.13,d*.10);
        sphere(side*w*.20,h*.70,-d*.38,w*.035,h*.035,d*.035,palette.dark);
      }
    }
    else if(['L09','L10','L11'].includes(a)){
      cube(0,h/2,0,w*.72,h*.72,d+.12);
      sphere(0,h/2,-d/2,w*.45,h*.45,.48);
      sphere(0,h/2,d/2,w*.45,h*.45,.48);
      if(a==='L09'){cube(0,h*.63,-d*.38,w,h*.6,d*.36);sphere(0,h*.78,-d*.60,w*.38,h*.27,d*.15,palette.white);}
      if(a==='L11'){cube(0,h*.55,d*.37,w*.35,h*.35,d*.32,palette.dark);}
    }
    else sphere(0,h/2,0,w/2,h/2,d/2);
    if(['L01','L02','L04','L06','L07'].includes(a))cube(0,-.08,0,.04,.17,.04,palette.dark);
    if(item.heldBy&&['L04','L06'].includes(a))cube(0,h+.05,0,.04,.10,.04,palette.dark);
    if(item.mountedOn){cube(0,h+.18,0,.035,.36,.035,palette.dark);cube(0,h+.34,.12,.06,.06,.30,palette.dark);}
    if(['L01','L02'].includes(a)&&!item.mountedOn&&!item.heldBy){
      const y=item.position[1];cube(-.5,-y/2,0,.10,y+h+.75,.10,palette.dark);cube(-.25,h+.34,0,.55,.08,.08,palette.dark);cube(0,h+.16,0,.035,.32,.035,palette.dark);
    }
  }else if(a==='E06'&&item.bridge!==undefined){
    for(let z=-10;z<=10;z+=2){const y=bridgeHeight(layout,item.bridge,z);cube(0,y+.55,z,w*1.3,1.1,.20);}
    for(let z=-10.75;z<11;z+=.5){const y=bridgeHeight(layout,item.bridge,z);cube(0,y+.94,z,w,.13,.54);cube(0,y+.4,z,w,.10,.54);}
  }else if(a==='Q01'){cube(0,h*.62,0,w*.65,h*.68,d,'#e0b55a');sphere(0,h*.10,0,w*.34,h*.10,d*.55,'#e0b55a');}
  else if(a==='P12'){cube(0,0,0,w,h,d);}
  else if(a==='P16'){cube(0,h/2,0,w,h,d,palette.dark);}
  else if(a==='P18'){cube(0,h/2,0,w,h,d,'#c5bba3');}
  else if(a==='P17'&&item.goods){
    cube(0,h/2,0,w,h,d);for(let k=0;k<3;k++)sphere(-w*.3+k*w*.3,h+.10,0,.12,.10,.12,'#c7b89b');
  }
  else if(['P05','P06','P07','P08','P11','P13'].includes(a)){sphere(0,h/2,0,w/2,h/2,d/2);}
  else if(a==='P01'||a==='P10'){
    cube(0,h*.85,0,w,h*.3,d);for(const x of [-1,1])cube(x*w*.38,h*.4,0,.15,h*.8,d*.7);
  }else cube(0,h/2,0,w,h,d,a==='E01'?palette.road:a==='E09'?palette.roof:c);
  scene.add(g);worldGroups.set(item.instance,g);if(item.motion)dynamic.push({item,group:g,base:g.position.clone()});
  return g;
}

// Infrastructure and all catalog proxies use boxes or spheres exclusively.
const infrastructure=new THREE.Group();infrastructure.updateMatrix();
// Outside the playable wall: simple proxy roofs for the future Blender texture layers.
for(let side=0;side<4;side++)for(let n=0;n<16;n++){
  const t=-100+n*13,outer=side<2?91:92;
  const x=side<2?t:(side===2?-outer:outer),z=side<2?(side===0?-outer:outer):t;
  if(side>=2&&Math.abs(z)<15)continue;
  const height=5+(n*7+side*3)%8;
  shape(infrastructure,'box',[x,height/2-1,z],[8,height,7],'#566779',null);
  shape(infrastructure,'box',[x,height-1,z],[8.8,.6,7.8],'#45566b',null);
}
const stars=new THREE.InstancedMesh(sphereGeo,new THREE.MeshBasicMaterial({color:'#d9e5fa',fog:false}),layout.environment.sky.stars);
for(let n=0;n<layout.environment.sky.stars;n++){
 const az=n*2.3999632297,up=.24+((n*73)%157)/157*.7,r=210;
 temp.position.set(Math.cos(az)*r*Math.sqrt(1-up*up),r*up,Math.sin(az)*r*Math.sqrt(1-up*up));
 temp.rotation.set(0,0,0);temp.scale.setScalar(.12+(n%4)*.035);temp.updateMatrix();stars.setMatrixAt(n,temp.matrix);
}stars.computeBoundingSphere();scene.add(stars);
const fireworks=new THREE.InstancedMesh(sphereGeo,new THREE.MeshBasicMaterial({color:'#ffe5a6',fog:false}),layout.environment.fireworks.positions.length*28);fireworks.frustumCulled=false;fireworks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(fireworks);
function updateFireworks(time){let n=0;for(const [index,origin] of layout.environment.fireworks.positions.entries()){
 const t=((time-index*1.1)%7+7)%7;
 for(let k=0;k<28;k++){const a=k*Math.PI*2/28,r=1+t*3;temp.position.set(origin[0]+Math.cos(a)*r,origin[1]+Math.sin(a)*r-t*t*.85,origin[2]+Math.sin(k*2.4)*t*.4);temp.rotation.set(0,0,0);temp.scale.setScalar(t<3?.12*(1-t/3):0);temp.updateMatrix();fireworks.setMatrixAt(n++,temp.matrix);}
 }fireworks.instanceMatrix.needsUpdate=true;}
const cityWidth=layout.bounds.x[1]-layout.bounds.x[0],cityCenterX=(layout.bounds.x[0]+layout.bounds.x[1])/2;
for(const [low,high] of [[layout.bounds.z[0],layout.river.z[0]],[layout.river.z[1],layout.bounds.z[1]]])
  shape(infrastructure,'box',[cityCenterX,-1.1,(low+high)/2],[cityWidth,2.2,high-low],palette.ground,null);
shape(infrastructure,'box',[cityCenterX,-.73,0],[cityWidth+100,.12,18],palette.water,null);
for(const surface of layout.surfaces.filter(s=>s.kind==='grass'))shape(infrastructure,'box',surface.position,surface.size,'#9eb39b',null);
for(const surface of layout.surfaces.filter(s=>s.kind==='mat'))shape(infrastructure,'box',surface.position,surface.size,'#c5bba3',null);
const moonTexture=await new THREE.TextureLoader().loadAsync('./environment/full-moon-v41.png');moonTexture.colorSpace=THREE.SRGBColorSpace;
const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTexture,color:'#ffffff',transparent:true,depthWrite:false,depthTest:true,fog:false,toneMapped:false}));
// Render after the transparent distant city plates, but keep depth testing so
// real foreground roofs still occlude the moon naturally.
moon.name='玉壺・明月';moon.renderOrder=8;moon.position.set(...layout.environment.moon.position);moon.scale.set(18,18,1);scene.add(moon);
const moonPatch=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:'#e4efff',transparent:true,opacity:.35,depthWrite:false}));
moonPatch.visible=false;moonPatch.scale.set(5,.018,12);moonPatch.position.set(44,.11,16);scene.add(moonPatch);
const bridgeMoonPatches=[];
for(let z=-8;z<=8;z++){
  const patch=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:'#e4efff',transparent:true,opacity:.1,depthWrite:false}));
  patch.scale.set(5,.018,1.03);patch.position.set(44,bridgeHeight(layout,44,z)+.025,z);scene.add(patch);patch.visible=false;bridgeMoonPatches.push(patch);
}
for(const item of layout.instances){
  proxy(item);
  colliders.push(...colliderFor(item));
}
// Ownership is structural. A handheld remains parented while its NPC moves.
for(const item of layout.instances.filter(i=>i.heldBy||i.mountedOn)){
  const parent=worldGroups.get(item.heldBy||item.mountedOn),child=worldGroups.get(item.instance);
  if(!parent||!child)throw new Error('手持物件缺少人物接點：'+item.instance);
  parent.add(child);child.position.set(...item.localOffset);child.rotation.y=item.localYaw||0;
}
for(const owner of propOwners){
  const g=worldGroups.get(owner),limbs=g.userData.limbs;
  if(!limbs)continue;
  if(instances.get(owner).asset==='C14'){
    limbs.armL.position.set(-.23,1.36,-.16);limbs.armR.position.set(.23,1.36,-.16);
    limbs.armL.scale.set(.16,.17,.46);limbs.armR.scale.set(.16,.17,.46);
  }else if(!['C05','C06'].includes(instances.get(owner).asset)){
    for(const item of layout.instances.filter(i=>i.heldBy===owner&&i.socket==='rightHand')){limbs.armR.position.set(.32,1.0,-.12);limbs.armR.scale.set(.16,.30,.42);}
  }
}
for(const b of batch.values()){
  const mesh=new THREE.InstancedMesh(b.kind==='sphere'?sphereGeo:boxGeo,mat(b.color),b.matrices.length);
  b.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
}
const heldByInstance=new Map(layout.instances.filter(i=>i.heldBy).map(i=>[i.instance,i.heldBy]));
// Hands with carried props must remain available for children even without movement.
// Static NPCs holding an object were promoted to dynamic groups during construction.
for(const b of colliders){if(!instances.get(b.instance)?.motion&&b.h>2)cameraBoxes.push(new THREE.Box3(new THREE.Vector3(b.x-b.w/2,0,b.z-b.d/2),new THREE.Vector3(b.x+b.w/2,b.h,b.z+b.d/2)));}
const player={x:layout.spawn[0],z:layout.spawn[2],yaw:0,vx:0,vz:0};
let dragonClock=0;const actorClocks=new Map();
hero.rotation.y=layout.spawnYaw;
const phoneCamera={manualUntil:0,followUntil:0,targetYaw:null,orbitYaw:layout.spawnYaw,nextPlan:0,plan:null};
const phoneCameraBoxes=cameraBoxes.map(b=>({min:[b.min.x,b.min.y,b.min.z],max:[b.max.x,b.max.y,b.max.z]}));
let cameraGround=0;let yaw=layout.spawnYaw,pitch=0,distance=9.5,overview=false,started=false,paused=false,showLabels=false,showOrientation=false,selected=null,inspectOpen=false;
const records=new Set();let endingComplete=false,alleyDiscovered=false,activeStory=null,endingActive=false,endingFinished=false;
const remarkCounts=new Map(),chatTurns=new Map();let chatContext=null,remarkTimer;
let lastTime=performance.now(),elapsed=0,drag=null,toastTimer;
let sprint=false,lastWPress=-Infinity,vehicleDistance=0,vehicleSpeed=0,vehicleWaiting=false;
const keys=new Set(),focus=new THREE.Vector3(),desired=new THREE.Vector3(),ray=new THREE.Ray(),hit=new THREE.Vector3();
const selectedMarker=new THREE.Mesh(boxGeo,new THREE.MeshBasicMaterial({color:'#355b42',wireframe:true}));scene.add(selectedMarker);selectedMarker.visible=false;
let pathBudget=1,peopleTick=0;
const budgetNavigator=nav=>({...nav,path:(...args)=>{if(pathBudget<=0)return [];pathBudget--;return nav.path(...args);}});
const bridgeNavigators=new Map([-44,0,44].map(x=>[x,budgetNavigator(createNavigator(layout,.48,{pedestrian:true,bridgeX:x}))]));
const partyNavigators=new Map([-44,0,44].map(x=>[x,createNavigator(layout,.48,{pedestrian:true,bridgeX:x})]));
const navigator=bridgeNavigators.get(-44),familyNavigator=navigator,walkers=[];
const stopSlots=layout.instances.filter(i=>i.asset.startsWith('C')&&!i.motion&&!['stroll','eat','family','watch','chat'].includes(i.behavior?.kind)).map(i=>[i.position[0],i.position[2]]);
const maidenNavigator=createMaidenNavigator(layout),maidenState=createMaidenState();
const maidens=layout.instances.filter(i=>i.socialGroup?.id==='four-maidens').sort((a,b)=>a.socialGroup.index-b.socialGroup.index);
const scentPuffs=[];
for(const member of maidens){
 const g=worldGroups.get(member.instance);
 for(let n=0;n<2;n++){
  const puff=new THREE.Mesh(sphereGeo,new THREE.MeshBasicMaterial({color:'#ead9c2',transparent:true,opacity:.09,depthWrite:false}));
  puff.scale.set(.1,.07,.1);g.add(puff);scentPuffs.push({puff,phase:member.socialGroup.index+n*.7});
 }
}
for(const item of layout.instances.filter(i=>i.behavior&&['stroll','eat','family','watch','chat'].includes(i.behavior.kind)&&!i.quayActivity)){
  // Keep rabbit spectators and teaching characters at their reference positions.
  if(item.role.includes('兔子燈')||item.instance==='C11-001')continue;
  if(item.behavior.kind==='family'&&item.asset!=='C07')continue;
  const g=worldGroups.get(item.instance),n=walkers.length;
  const state={x:g.position.x,z:g.position.z,yaw:g.rotation.y,speed:item.behavior.kind==='family'?speeds.child:speeds.npc+(n%3)*.12,wait:(n%17)*.18+Math.floor(n/17)*.1,path:null,cursor:0,stop:n%cityStops.length,moving:false};
  const commuter=n%9===0||item.behavior.kind==='family',bridgeX=item.behavior.kind==='family'?0:[-44,0,44][Math.floor(n/9)%3];
  const allStops=distributedStops(layout,navigator.obstacles,cityStops,n,stopSlots),stops=commuter?allStops:allStops.filter(stop=>stop.point[1]*g.position.z>0);state.stop=n%stops.length;

  walkers.push({item,group:g,state,stops,nav:bridgeNavigators.get(bridgeX),bridgeX,travel:0,visits:0});
}

function label(text,position,cls=''){
  const el=document.createElement('div');el.className='world-label '+cls;el.textContent=text;$('labels').append(el);
  labels.push({el,position:new THREE.Vector3(...position),zone:cls==='zone-label',instance:null});return labels.at(-1);
}
for(const z of layout.zones)label(z.name,[z.center[0],5,z.center[1]],'zone-label');
for(const item of layout.instances){
  if(item.asset==='C01'||item.asset.startsWith('E')||item.asset==='Q01')continue;
  const l=label(item.asset+' '+catalog.get(item.asset).name,[item.position[0],item.position[1]+sizeOf(item)[1]+.3,item.position[2]]);l.instance=item.instance;
}
for(const surface of layout.surfaces){const l=label(surface.name,surface.position,'surface-label');l.surface=surface;}
const moonLabel=label('玉壺＝明月',layout.environment.moon.position,'environment-label');moonLabel.environment=true;
const questMarkers=layout.instances.filter(i=>i.asset==='Q01');
const callouts=layout.instances.filter(i=>i.callout).map(item=>{
  const el=document.createElement('div');el.className='world-label callout-label';el.textContent=item.callout;$('labels').append(el);return {item,el};
});
for(const item of layout.instances.filter(i=>i.asset.startsWith('C')&&!i.mountedOn)){
 const root=worldGroups.get(item.instance);if(!root)continue;const shadow=new THREE.Mesh(sphereGeo,mat('#708175'));shadow.scale.set(.34,.008,.25);shadow.position.y=.012;root.add(shadow);
}
for(const root of worldGroups.values())root.traverse(o=>{if(o.isMesh)o.layers.set(1);});
const detached=[];for(const root of worldGroups.values())root.traverse(o=>{if(o.isMesh)detached.push(o);});for(const o of detached)o.removeFromParent();
const dynamicBatches={update(){},partCount:0,batchCount:0};
const formal=await buildFormalWorld({scene,layout,groups:worldGroups,renderer,device,onProgress:(n,total)=>showLoading('正在準備元夕夜遊',Math.min(.96,n/total))});
$('loading').textContent='正在準備燈光與人物……';try{await renderer.compileAsync(scene,camera);renderer.render(scene,camera);}catch(error){console.warn('預備繪製將在首幀完成',error);}
scene.matrixWorldAutoUpdate=false;
const p3=new THREE.Vector3();
function positionOf(item){
  const g=worldGroups.get(item.instance);if(g){if(g.parent===scene)return [g.position.x,g.position.y,g.position.z];g.getWorldPosition(p3);return [p3.x,p3.y,p3.z];}return item.position;
}
function updateLabels(){
  if(!showLabels||!started){for(const l of labels)if(l.el.style.display!=='none')l.el.style.display='none';return;}
  const cam=overview?overviewCamera:camera;
  const occupied=[];
  for(const l of labels){
    if(!showLabels||!started){l.el.style.display='none';continue;}
    let item;
    if(l.instance){item=instances.get(l.instance);const p=positionOf(item);l.position.set(p[0],p[1]+sizeOf(item)[1]+.5,p[2]);
      const angle=worldGroups.get(item.instance)?.getWorldQuaternion(new THREE.Quaternion());
      const axis=angle?new THREE.Vector3(0,0,-1).applyQuaternion(angle):new THREE.Vector3(-Math.sin(item.yaw||0),0,-Math.cos(item.yaw||0));
      const direction=facing(Math.atan2(-axis.x,-axis.z));
      const activity=item.behavior?' · '+(worldGroups.get(item.instance)?.userData.task||item.behavior.task):'';
      const part=item.assembly?` · ${item.assembly.index===0?'頭':item.assembly.index===7?'尾':'身'}${item.assembly.index+1}`:'';
      l.el.textContent=item.asset+' '+npcName(item)+part+(showOrientation?' · 正面'+direction:'')+activity;
      if(overview&&item.asset.match(/^[BS]/)){l.el.textContent=item.asset+'·'+item.instance.slice(-2);l.el.classList.add('compact-label');}
      else l.el.classList.remove('compact-label');
    }
    const range=l.position.distanceTo(cam.position);
    if(overview&&!l.zone&&!l.surface&&!item?.asset.match(/^[BS]/)&&!item?.assembly||!overview&&!l.zone&&!l.environment&&range>(item?.asset.match(/^[BS]/)?42:l.surface?45:20)){l.el.style.display='none';continue;}
    const v=l.position.clone().project(cam);
    if(v.z>1||v.z< -1||Math.abs(v.x)>1.04||Math.abs(v.y)>1.04){l.el.style.display='none';continue;}
    const x=(v.x*.5+.5)*innerWidth,y=(-v.y*.5+.5)*innerHeight;
    const width=Math.min(290,l.el.textContent.length*11+14),rect={x:x-width/2,y:y-23,w:width,h:24};
    if(!l.zone&&!(overview&&item?.asset.match(/^[BS]/))&&occupied.some(o=>rect.x<o.x+o.w&&rect.x+rect.w>o.x&&rect.y<o.y+o.h&&rect.y+rect.h>o.y)){l.el.style.display='none';continue;}
    occupied.push(rect);l.el.style.display='block';l.el.style.left=x+'px';l.el.style.top=y+'px';
  }
}
// Three box strokes form each front arrow; a blue sphere marks the back.
const arrowInstances=new THREE.InstancedMesh(boxGeo,new THREE.MeshBasicMaterial({color:'#9a571b'}),layout.instances.length*3);
const backInstances=new THREE.InstancedMesh(sphereGeo,new THREE.MeshBasicMaterial({color:'#456d99'}),layout.instances.length);
arrowInstances.frustumCulled=backInstances.frustumCulled=false;scene.add(arrowInstances,backInstances);
const markerRoot=new THREE.Object3D(),markerPiece=new THREE.Object3D(),markerMatrix=new THREE.Matrix4();
function updateOrientation(){
  const enabled=started&&showOrientation&&!endingActive;arrowInstances.visible=backInstances.visible=enabled;if(!enabled)return;
  const cam=overview?overviewCamera:camera;
  for(const [n,item] of layout.instances.entries()){
    const p=positionOf(item),[w,h,d]=sizeOf(item),g=worldGroups.get(item.instance);
    const visible=started&&!endingActive&&showOrientation&&(overview?!!item.asset.match(/^[BS]/)||!!item.assembly:Math.hypot(p[0]-player.x,p[2]-player.z)<28);
    const length=Math.min(2,Math.max(.65,d*.55));
    markerRoot.position.set(p[0],p[1]+h+.18,p[2]);
    if(g)g.getWorldQuaternion(markerRoot.quaternion);else markerRoot.rotation.set(0,item.surfaceDirection??item.yaw??0,0);
    markerRoot.updateMatrix();
    const strokes=[[0,-length*.35,.055,length*.7,0],[-.16,-length*.62,.055,.38,-.8],[.16,-length*.62,.055,.38,.8]];
    strokes.forEach(([x,z,sx,sz,angle],k)=>{markerPiece.position.set(x,0,z);markerPiece.rotation.set(0,angle,0);markerPiece.scale.set(visible?sx:0,visible?.035:0,visible?sz:0);markerPiece.updateMatrix();markerMatrix.multiplyMatrices(markerRoot.matrix,markerPiece.matrix);arrowInstances.setMatrixAt(n*3+k,markerMatrix);});
    markerPiece.position.set(0,0,length*.35);markerPiece.rotation.set(0,0,0);markerPiece.scale.setScalar(visible?.10:0);markerPiece.updateMatrix();markerMatrix.multiplyMatrices(markerRoot.matrix,markerPiece.matrix);backInstances.setMatrixAt(n,markerMatrix);
  }
  arrowInstances.instanceMatrix.needsUpdate=true;backInstances.instanceMatrix.needsUpdate=true;
}
function dynamicColliders(){
  const fixed=colliders.map(b=>{
    const i=instances.get(b.instance),g=worldGroups.get(b.instance);
    if(i?.motion&&g){const q={...i,position:[g.position.x,g.position.y,g.position.z],yaw:g.rotation.y};return colliderFor(q)[0]||b;}return b;
  });
  for(const i of layout.instances.filter(i=>i.asset==='V03'&&i.mountedOn)){
    const g=worldGroups.get(i.instance),p=positionOf(i),forward=new THREE.Vector3(0,0,-1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()));
    fixed.push(...colliderFor({...i,collidable:true,mountedOn:null,position:p,yaw:Math.atan2(-forward.x,-forward.z)}));
  }
  const rig=worldGroups.get(layout.instances.find(i=>i.asset==='V01').instance);
  if(rig){const a=rig.rotation.y,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));fixed.push({x:rig.position.x-1.275*Math.sin(a),z:rig.position.z-1.275*Math.cos(a),w:c*1.82+s*6.15,d:s*1.82+c*6.15,h:2.7,instance:'horse-carriage-rig',asset:'V01'});}
  return fixed;
}
const npcItems=layout.instances.filter(i=>i.asset.startsWith('C')&&i.asset!=='C01'&&!i.mountedOn),behaviorItems=layout.instances.filter(i=>i.behavior),familyChildren=layout.instances.filter(i=>i.motion?.kind==='family'&&i.asset!=='C07'),wheelItems=layout.instances.filter(i=>i.asset==='V02'&&i.mountedOn),conversableItems=layout.instances.filter(canConverse);
const bridgeFlow=createBridgeFlow(layout);bridgeFlow.setCarriagePath(carriagePose);
function npcName(item){return item.displayName||(item.asset==='C16'?'素衣女子':catalog.get(item.asset).name);}
function nearbyPeople(){return npcItems.map(i=>{const p=positionOf(i);return {x:p[0],z:p[2],radius:npcRadius(i)};});}
function slide(dx,dz){
  const obstacles=dynamicColliders(),people=nearbyPeople();
  $('stream-status').hidden=formal.canEnter(player.x+dx,player.z+dz);
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
  for(let n=0;n<steps;n++){
    const x=player.x+dx/steps,z=player.z+dz/steps;
    if(formal.canEnter(x,player.z)&&walkable(layout,obstacles,x,player.z,playerRadius)&&playerClear(x,player.z,people))player.x=x;
    if(formal.canEnter(player.x,z)&&walkable(layout,obstacles,player.x,z,playerRadius)&&playerClear(player.x,z,people))player.z=z;
  }
}
function move(dt){
  touchInput?.update(dt);const touch=touchInput?.state,manual=keys.has('KeyW')||keys.has('KeyS')||keys.has('KeyA')||keys.has('KeyD')||touch&&(Math.abs(touch.forward)+Math.abs(touch.right)>.01);if(manual){approach=null;navFacing=null;}if(navFacing!==null&&!manual&&!approach){yaw=steerYaw(yaw,navFacing,dt,{rate:.65,damping:1.6,dead:.015});if(Math.abs(angleDelta(navFacing,yaw))<.02)navFacing=null;}
  const auto=approachVector(dt);let forward=auto?.forward??(touch?.forward||0)+(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0),right=auto?.right??(touch?.right||0)+(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);
  const len=Math.hypot(forward,right),moving=len>.001,phoneManual=device==='iphone'&&!auto&&touch?.strength>.001;
  player.vx=player.vz=0;
  if(moving){const scale=phoneManual?len:Math.max(1,len);forward/=scale;right/=scale;const speed=phoneManual?phoneMoveSpeed(touch.strength,speeds.walk,speeds.run):sprint&&keys.has('KeyW')||touch?.run?speeds.run:speeds.walk;
    const movementYaw=phoneManual&&touch.basisYaw!==null?touch.basisYaw:yaw;
    const dx=(-Math.sin(movementYaw)*forward+Math.cos(movementYaw)*right)*speed*dt,dz=(-Math.cos(movementYaw)*forward-Math.sin(movementYaw)*right)*speed*dt;
    player.vx=dx/dt;player.vz=dz/dt;const ox=player.x,oz=player.z;slide(dx,dz);
    if(Math.hypot(player.x-ox,player.z-oz)>.001){player.yaw=Math.atan2(-(player.x-ox),-(player.z-oz));hero.rotation.y+=angleDelta(player.yaw,hero.rotation.y)*(1-Math.exp(-dt*16));
      if(phoneManual&&!touch.looking){const target=phoneFollowTarget(movementYaw,forward,right);if(target!==null){phoneCamera.targetYaw=target;phoneCamera.followUntil=elapsed+1.8;}}
    }
  }
  if(phoneManual&&forward<-.12)phoneCamera.followUntil=0;
  if(device==='iphone'&&!auto&&!touch?.looking&&!touchInput?.lookMode&&phoneCamera.targetYaw!==null&&elapsed<phoneCamera.followUntil&&elapsed>phoneCamera.manualUntil){yaw=followPhoneYaw(yaw,phoneCamera.targetYaw,dt,touch?.run);if(phoneManual)pitch=THREE.MathUtils.damp(pitch,0,1.6,dt);}
  hero.position.set(player.x,THREE.MathUtils.damp(hero.position.y,bridgeHeight(layout,player.x,player.z),22,dt),player.z);
  const swing=moving?Math.sin(elapsed*(sprint||touch?.run?12:8))*.08:0;
  $('movement-status').textContent=moving?(sprint||touch?.run?'跑步 7.6 m/s':'步行 3.6 m/s'):copy.rest;
  if(heroParts.legL){heroParts.legL.position.z=swing;heroParts.legR.position.z=-swing;heroParts.armL.position.z=-swing;heroParts.armR.position.z=swing;}
  if(keys.has('ArrowLeft'))yaw+=1.7*dt;if(keys.has('ArrowRight'))yaw-=1.7*dt;
  if(keys.has('ArrowUp'))pitch-=.65*dt;if(keys.has('ArrowDown'))pitch+=.65*dt;
  pitch=THREE.MathUtils.clamp(pitch,-1.35,1.35);
}
function animatePeople(dt){
  if(paused)return;
  bridgeFlow.begin(npcItems.map(i=>{const p=positionOf(i);return {id:i.instance,x:p[0],z:p[2]};}),{player,vehicleDistance,vehicleSpeed});
  const current=carriagePose(vehicleDistance),lookAhead=carriagePose(vehicleDistance+Math.max(.4,vehicleSpeed*.55)),corridor=convoyCorridor(vehicleDistance,vehicleSpeed),crowd=createCrowdGrid(npcItems,positionOf,npcRadius);
  const danceIds=new Set(dynamic.filter(a=>a.item.motion.kind==='dance').map(a=>a.item.instance));
  const partyNavs=partyNavigators;
  const crossingBlocked=(item,from,to,planning=false,transit=false)=>{
   const r=npcRadius(item),ignore=new Set([item.instance]);
   if(!walkable(layout,navigator.obstacles,...to,r)||!crowd.clear(...to,r,ignore,...(planning?to:from))||!personClear(planning?to:from,to,player,r))return true;
   if(planning)return false;
   if(transit)return carriageContains(current,...to,r);
   return !pedestrianStepClear(layout,...from,...to)||!bridgeFlow.allows([item.instance],from,to)||pedestrianBlocked(current,lookAhead,vehicleSpeed,from,...to)||convoyReserved(...from,...to,corridor);
  };
  const partyPlace=(item,p,yaw,moving,task)=>{const g=worldGroups.get(item.instance);if(p)g.position.set(p[0],bridgeHeight(layout,...p),p[1]);if(yaw!==null)g.rotation.y+=angleDelta(yaw,g.rotation.y)*(1-Math.exp(-dt*12));g.userData.moving=moving;g.userData.task=task;crowd.update(item);};
  const proposedChain=dragonPose(dragonClock+dt);
  const dragonSafe=dynamic.filter(a=>a.item.motion.kind==='dance').every(a=>{const p=a.group.position,n=proposedChain[a.item.motion.index].dancer;return personClear([p.x,p.z],[n[0],n[2]],player,npcRadius(a.item))&&crowd.clear(n[0],n[2],npcRadius(a.item),danceIds,p.x,p.z);});
  if(dragonSafe)dragonClock+=dt;
  const chain=dragonPose(dragonClock);

  for(const {item,group:g,base} of dynamic){
    const m=item.motion;
    if(m.kind==='dance'){
      const pose=chain[m.index];g.position.set(...pose.dancer);g.rotation.y=pose.yaw;g.userData.moving=true;
    }else if(m.kind==='fishDance'){
      const clock=actorClocks.get(item.instance)||0,pose=fishDancePose(clock+dt,m.anchor,m.phase);if(!personClear([g.position.x,g.position.z],[pose.position[0],pose.position[2]],player,npcRadius(item))||!crowd.clear(pose.position[0],pose.position[2],npcRadius(item),new Set([item.instance]),g.position.x,g.position.z))continue;actorClocks.set(item.instance,clock+dt);g.position.set(...pose.position);g.rotation.y=pose.yaw;g.userData.moving=true;g.userData.step=pose.step;
    }else if(m.kind==='parkPlay'){
      const clock=actorClocks.get(item.instance)||0,pose=parkPlayPose(clock+dt,m.anchor,m.phase);if(!personClear([g.position.x,g.position.z],[pose.position[0],pose.position[2]],player,npcRadius(item))||!crowd.clear(pose.position[0],pose.position[2],npcRadius(item),new Set([item.instance]),g.position.x,g.position.z))continue;actorClocks.set(item.instance,clock+dt);g.position.set(...pose.position);g.rotation.y=pose.yaw;g.userData.moving=true;
    }else if(m.kind==='boat'){const p=boatPose(elapsed,m);g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;g.visible=p.visible;g.userData.trip=p.cycle;}
    else if(m.kind==='sky'){g.position.y=base.y+Math.sin(elapsed*.07+m.phase)*1.3;g.position.x=base.x+Math.sin(elapsed*.025+m.phase)*2.2;g.position.z=base.z+Math.cos(elapsed*.021+m.phase)*1.5;}
    else if(m.kind==='lotus'){
      const phase=(elapsed+m.phase)%24,t=Math.min(1,phase/5);
      g.position.z=m.side*(10.1-2*t);g.position.y=.65-1.18*t;
      g.position.x=base.x+Math.max(0,phase-5)*.018;
    }
  }
  for(const {item} of dynamic)if(item.asset.startsWith('C'))crowd.update(item);
  const offset=peopleTick++%walkers.length;
  for(const actor of [...walkers.slice(offset),...walkers.slice(0,offset)]){
    const {item,group:g,state,stops,nav}=actor,oldX=state.x,oldZ=state.z,family=item.behavior.kind==='family';
    if(family){const members=[item,...familyChildren];if(stepPartyCrossing({state,members,layout,bridgeX:actor.bridgeX,targetZ:stops[state.stop].point[1],dt,position:positionOf,place:partyPlace,nav:x=>partyNavs.get(x),blocked:crossingBlocked,exitFormation:anchor=>members.map((_,n)=>[anchor[0],anchor[1]+[0,1.05,-1.05][n]]),validExit:(member,p)=>!crossingBlocked(member,p,p,true)}))continue;}

    const deck=state.bridgeTransit?.bridgeX??bridgeAt(layout,state.x,state.z)?.x;
    if(deck!==undefined){state.bridgeTransit??={bridgeX:deck,direction:stops[state.stop].point[1]<state.z?-1:1};const done=advanceBridgeTransit(state,deck,state.bridgeTransit.direction,dt,(from,to)=>!crossingBlocked(item,from,to,false,true));actor.travel+=Math.hypot(state.x-oldX,state.z-oldZ);g.position.set(state.x,bridgeHeight(layout,state.x,state.z),state.z);g.rotation.y=state.yaw;g.userData.moving=state.moving;g.userData.task='依次過橋';crowd.update(item);if(done){delete state.bridgeTransit;state.path=null;state.wait=0;}continue;}
    const onBridge=Math.abs(state.z)<13&&layout.bridges.some(b=>Math.abs(state.x-b.x)<3.5);const offsets=family?[[0,0],[0,1.05],[0,-1.05]]:[[0,0]],radius=npcRadius(item);const ignore=new Set([item.instance,...(family?familyChildren.map(c=>c.instance):[])]);
    const party=[item.instance,...(family?familyChildren.map(c=>c.instance):[])];
    const blocked=(x,z)=>!pedestrianBandClear(layout,x,z)||!bridgeFlow.allows(party,[state.x,state.z],[x,z])||offsets.some(([ox,oz],n)=>!walkable(layout,nav.obstacles,x+ox,z+oz,n?.31:radius))||convoyReserved(state.x,state.z,x,z,corridor)||offsets.some(([ox,oz],n)=>!crowd.clear(x+ox,z+oz,n?.31:radius,ignore,state.x+ox,state.z+oz))||pedestrianBlocked(current,lookAhead,vehicleSpeed,[state.x,state.z],x,z,family)||offsets.some(([ox,oz],n)=>!personClear([state.x+ox,state.z+oz],[x+ox,z+oz],player,n? .29:radius));
    blocked.point=(x,z)=>offsets.some(([ox,oz],n)=>!crowd.clear(x+ox,z+oz,n?.31:radius,ignore))||convoyReserved(state.x,state.z,x,z,corridor)||pedestrianBlocked(current,lookAhead,vehicleSpeed,[x,z],x,z,family)||offsets.some(([ox,oz],n)=>Math.hypot(x+ox-player.x,z+oz-player.z)<playerRadius+(n?.29:radius)+.025);
    const valid=(x,z)=>walkable(layout,nav.obstacles,x,z,family&&!onBridge?1.25:radius)&&!blocked(x,z)&&nearbyPeople().every(p=>Math.hypot(p.x-state.x,p.z-state.z)<1.2||Math.hypot(x-p.x,z-p.z)>=radius+p.radius+.05);
    const trafficValid=(x,z)=>offsets.every(([ox,oz],n)=>bridgeFlow.allows([n?familyChildren[n-1].instance:item.instance],[state.x+ox,state.z+oz],[x+ox,z+oz])&&pedestrianStepClear(layout,state.x+ox,state.z+oz,x+ox,z+oz)&&!pedestrianBlocked(current,lookAhead,vehicleSpeed,[state.x+ox,state.z+oz],x+ox,z+oz)&&walkable(layout,nav.obstacles,x+ox,z+oz,n?.31:radius)&&personClear([state.x+ox,state.z+oz],[x+ox,z+oz],player,n?.31:radius)&&crowd.clear(x+ox,z+oz,n?.31:radius,ignore));const trafficYield=yieldToConvoy(state,{points:corridor,dt,layout,valid:trafficValid,seed:Number(item.instance.slice(-3))});
    const yielded=trafficYield||sidestep(state,player,family&&!onBridge?1.25:radius,dt,valid,Number(item.instance.slice(-3)))||giveGroupRoom(state,maidens.map(i=>{const p=positionOf(i);return [p[0],p[2]];}),dt,valid);
    const result=yielded?'sidestep':stepWalker(state,dt,nav,stops[state.stop],blocked);
    if(!yielded&&Math.hypot(state.x-player.x,state.z-player.z)>3)state.yieldSide=0;
    if(result==='arrived'){state.stop=(state.stop+1)%stops.length;actor.visits++;}actor.travel+=Math.hypot(state.x-oldX,state.z-oldZ);
    g.position.set(state.x,bridgeHeight(layout,state.x,state.z),state.z);g.rotation.y+=angleDelta(state.yaw,g.rotation.y)*(1-Math.exp(-dt*12));g.userData.moving=state.moving;
    g.userData.task=trafficYield?'馬車將至，提前讓路':result==='sidestep'?'側身讓路':state.moving?'前往'+stops[state.stop].task:result==='yield'?'在街旁等候通行':stops[(state.stop+stops.length-1)%stops.length].task;
    if(family){for(const child of familyChildren){
      const cg=worldGroups.get(child.instance),offset=offsets[familyChildren.indexOf(child)+1]||child.motion.offset;
      cg.position.set(state.x+offset[0],bridgeHeight(layout,state.x+offset[0],state.z+offset[1]),state.z+offset[1]);cg.rotation.y+=angleDelta(state.yaw,cg.rotation.y)*(1-Math.exp(-dt*12));cg.userData.moving=state.moving;cg.userData.task='陪同家長賞燈';
    }}
    crowd.update(item);if(family)for(const child of familyChildren)crowd.update(child);
  }
  const crossingBridge=maidenState.bridgePass?.bridgeX??(Math.abs(maidenState.x+44)<Math.abs(maidenState.x-44)?-44:44);
  const maidenPassing=stepPartyCrossing({state:maidenState,members:maidens,layout,bridgeX:crossingBridge,targetZ:maidenStops[maidenState.stop].point[1],dt,position:positionOf,place:partyPlace,nav:x=>partyNavs.get(x),blocked:crossingBlocked,exitFormation:(anchor,yaw)=>maidenPositions({...maidenState,x:anchor[0],z:anchor[1],yaw,formationYaw:yaw,narrow:false,narrowBlend:0}),validExit:(member,p)=>!crossingBlocked(member,p,p,true)});
  if(!maidenPassing){
  const maidenBlocked=(x,z)=>{
   const old=maidenPositions(maidenState),candidate=maidenPositions({...maidenState,x,z}),ignore=new Set(maidens.map(i=>i.instance));
   return !pedestrianBandClear(layout,x,z)||!bridgeFlow.allows(maidens.map(i=>i.instance),[maidenState.x,maidenState.z],[x,z])||candidate.some(([px,pz],n)=>!pedestrianBandClear(layout,px,pz)||!personClear(old[n],[px,pz],player,.48)||!crowd.clear(px,pz,.48,ignore,...old[n])||!walkable(layout,maidenNavigator.obstacles,px,pz,.48)||convoyReserved(...old[n],px,pz,corridor));
  };
  maidenBlocked.point=(x,z)=>{const ignore=new Set(maidens.map(i=>i.instance));return maidenPositions({...maidenState,x,z}).some(([px,pz])=>!walkable(layout,maidenNavigator.obstacles,px,pz,.48)||!crowd.clear(px,pz,.48,ignore)||Math.hypot(px-player.x,pz-player.z)<playerRadius+.505||convoyReserved(px,pz,px,pz,corridor));};
  const maidenValid=(x,z)=>walkable(layout,maidenNavigator.obstacles,x,z,maidenState.narrow?.50:1.2)&&!maidenBlocked(x,z)&&!pedestrianBlocked(current,lookAhead,vehicleSpeed,[maidenState.x,maidenState.z],x,z);
  const oldMaiden={x:maidenState.x,z:maidenState.z,yaw:maidenState.yaw,narrow:maidenState.narrow,narrowBlend:maidenState.narrowBlend,formationYaw:maidenState.formationYaw},oldMaidenPlaces=maidenPositions(maidenState);const convoyNear=closestCorridor(maidenState.x,maidenState.z,corridor),trafficColumn=convoyNear.distance<5;maidenState.narrow=Math.abs(maidenState.z)<23||trafficColumn;maidenState.narrowBlend=THREE.MathUtils.damp(maidenState.narrowBlend||0,Math.max(THREE.MathUtils.smoothstep(25-Math.abs(maidenState.z),0,5),trafficColumn?1:0),5,dt);maidenState.formationYaw=trafficColumn?convoyNear.yaw:maidenState.narrow?(Math.cos(maidenState.yaw)>=0?0:Math.PI):maidenState.yaw;const maidenIgnore=new Set(maidens.map(i=>i.instance));maidenState.formationYaw=trafficColumn?convoyNear.yaw:maidenState.narrow?(Math.cos(maidenState.yaw)>=0?0:Math.PI):maidenState.yaw;const maidenTrafficValid=(x,z)=>maidenPositions({...maidenState,x,z}).every(([px,pz],n)=>bridgeFlow.allows([maidens[n].instance],oldMaidenPlaces[n],[px,pz])&&pedestrianStepClear(layout,...oldMaidenPlaces[n],px,pz)&&!pedestrianBlocked(current,lookAhead,vehicleSpeed,oldMaidenPlaces[n],px,pz)&&walkable(layout,maidenNavigator.obstacles,px,pz,.48)&&personClear([px,pz],[px,pz],player,.48)&&crowd.clear(px,pz,.48,maidenIgnore));const maidenTraffic=yieldToConvoy(maidenState,{points:corridor,dt,layout,valid:maidenTrafficValid,seed:4,padding:(1-maidenState.narrowBlend)*1.1});const maidenYield=maidenTraffic||sidestep(maidenState,player,maidenState.narrow?.48:1.4,dt,maidenValid);
  const maidenCinema=endingActive&&endingAudio.currentTime>=30.2&&endingAudio.currentTime<38.8;maidenState.speed=maidenCinema?.78:1.4;if(maidenCinema)maidenState.wait=0;
  const maidenResult=maidenYield?'yield':stepMaidens(maidenState,dt,maidenNavigator,current,lookAhead,vehicleSpeed,maidenBlocked);
  maidenState.yaw=oldMaiden.yaw+angleDelta(maidenState.yaw,oldMaiden.yaw)*(1-Math.exp(-dt*8));let maidenPlaces=maidenPositions(maidenState);
  if(maidenPlaces.some(([x,z],n)=>!walkable(layout,maidenNavigator.obstacles,x,z,.48)||!crowd.clear(x,z,.48,maidenIgnore,...oldMaidenPlaces[n])||!personClear(oldMaidenPlaces[n],[x,z],player,.48))){Object.assign(maidenState,oldMaiden);maidenState.path=null;maidenState.wait=.15;maidenState.moving=false;maidenPlaces=oldMaidenPlaces;}

  if(!maidenYield&&Math.hypot(maidenState.x-player.x,maidenState.z-player.z)>4)maidenState.yieldSide=0;
  for(let n=0;n<maidens.length;n++){
    const g=worldGroups.get(maidens[n].instance),[x,z]=maidenPlaces[n];
    g.position.set(x,bridgeHeight(layout,x,z),z);g.rotation.y=maidenState.yaw+(maidenState.moving?0:(n%2?-.4:.4));
    g.userData.moving=maidenState.moving;g.userData.task=maidenTraffic?'結伴讓馬車先行':maidenResult==='yield'?'結伴等候人群通過':maidenState.moving?'結伴前往'+maidenStops[maidenState.stop].task:maidenStops[maidenState.lastStop].task;
  }
  }
  for(const {puff,phase} of scentPuffs){const t=(elapsed*.4+phase)%1;puff.position.set(Math.sin(elapsed+phase)*.15,.85+t*.65,.2+t*.5);puff.material.opacity=.07*Math.sin(t*Math.PI);}
  // Publish the group's new positions before bystanders choose their yielding steps.
  for(const item of maidens)crowd.update(item);
  const walkingIds=new Set(walkers.map(a=>a.item.instance));
  for(const item of npcItems){
   if(walkingIds.has(item.instance)||item.motion||!['watch','chat','gardenChat','stroll','moonGaze'].includes(item.behavior?.kind))continue;
   const root=worldGroups.get(item.instance),ignore=new Set([item.instance]),state=root.userData.trafficState??={x:root.position.x,z:root.position.z,yaw:root.rotation.y,wait:0};
   state.x=root.position.x;state.z=root.position.z;
   const valid=(x,z)=>!bridgeAt(layout,x,z)&&bridgeFlow.allows([item.instance],[state.x,state.z],[x,z])&&pedestrianStepClear(layout,state.x,state.z,x,z)&&walkable(layout,navigator.obstacles,x,z,npcRadius(item))&&personClear([state.x,state.z],[x,z],player,npcRadius(item))&&crowd.clear(x,z,npcRadius(item),ignore)&&!pedestrianBlocked(current,lookAhead,vehicleSpeed,[state.x,state.z],x,z);
   const trafficYield=yieldToConvoy(state,{points:corridor,dt,layout,valid,seed:Number(item.instance.slice(-3))}),groupYield=(!trafficYield||!state.moving)&&giveGroupRoom(state,maidens.map(i=>{const p=positionOf(i);return [p[0],p[2]];}),dt,valid);if(trafficYield||groupYield){root.position.set(state.x,bridgeHeight(layout,state.x,state.z),state.z);root.rotation.y+=angleDelta(state.yaw,root.rotation.y)*(1-Math.exp(-dt*12));root.userData.task=groupYield?'側身讓同行遊人通過':'馬車將至，提前讓路';crowd.update(item);}
  }
  const people=npcItems.map(item=>{const p=positionOf(item);return [p[0],p[2],npcRadius(item)];});
  people.push([player.x,player.z,playerRadius]);
  let traffic=stepTraffic(vehicleDistance,vehicleSpeed,dt,people);if(!bridgeFlow.vehicleCanEnter(carriagePose(vehicleDistance),carriagePose(traffic.distance)))traffic={distance:vehicleDistance,speed:0,waiting:true};
  vehicleWaiting=traffic.waiting;vehicleSpeed=traffic.speed;vehicleDistance=traffic.distance;
  const pose=carriagePose(vehicleDistance),wagon=worldGroups.get(layout.instances.find(i=>i.asset==='V01').instance);
  wagon.position.set(pose.x,bridgeHeight(layout,pose.x,pose.z),pose.z);wagon.rotation.y=pose.yaw;
  const horseItem=layout.instances.find(i=>i.asset==='V03'),horse=worldGroups.get(horseItem.instance);
  const horseX=pose.x-Math.sin(pose.yaw)*3.0,horseZ=pose.z-Math.cos(pose.yaw)*3.0;
  horse.position.y=bridgeHeight(layout,horseX,horseZ)-wagon.position.y;
  const lift=horse.position.y;
  for(const shaft of wagon.userData.shafts){shaft.position.y=.95+lift/2;shaft.scale.z=Math.hypot(2.5,lift);shaft.rotation.x=Math.atan2(lift,2.5);}
  for(const rein of wagon.userData.reins){rein.position.y=1.775+lift/2;rein.scale.z=Math.hypot(3.05,lift-.45);rein.rotation.x=Math.atan2(lift-.45,3.05);}
  wagon.userData.yoke.position.y=.95+lift;
  for(const wheelItem of wheelItems){
    const wheel=worldGroups.get(wheelItem.instance),[lx,,lz]=wheelItem.localOffset;
    const wx=pose.x+lx*Math.cos(pose.yaw)+lz*Math.sin(pose.yaw),wz=pose.z-lx*Math.sin(pose.yaw)+lz*Math.cos(pose.yaw);
    wheel.position.y=.55+bridgeHeight(layout,wx,wz)-wagon.position.y;
  }
  for(const [i,leg] of horse.userData.horseLegs.entries())leg.rotation.x=vehicleSpeed>.05?Math.sin(elapsed*6+i*Math.PI)*.22:0;
  $('traffic-status').textContent=(vehicleWaiting?'馬車停車讓路':'馬車環城巡遊')+' · '+vehicleSpeed.toFixed(1)+' m/s · 行人約 1.5 m/s';
  for(const item of behaviorItems){
    const g=worldGroups.get(item.instance),limbs=g?.userData.limbs;if(!limbs)continue;
    const t=elapsed+item.behavior.phase,k=item.behavior.kind,swing=g.userData.moving?Math.sin(t*6)*.25:0;
    if(k!=='drive'){limbs.legL.rotation.x=swing;limbs.legR.rotation.x=-swing;}
    if(k==='stageDance'){
      const pose=stageDancePose(elapsed,item.stagePerformance.anchor,item.stagePerformance.phase);
      if(personClear([g.position.x,g.position.z],[pose.position[0],pose.position[2]],player,npcRadius(item)))g.position.set(...pose.position);limbs.body.rotation.set(...pose.body);
      limbs.armL.rotation.set(...pose.armL);limbs.armR.rotation.set(...pose.armR);
      limbs.legL.rotation.x=pose.step;limbs.legR.rotation.x=-pose.step;
    }else if(k==='picnic'){
      limbs.armR.rotation.x=-.9+Math.sin(t*1.6)*.16;limbs.armL.rotation.x=-.35;
      limbs.body.rotation.z=Math.sin(t*.8)*.025;
    }else if(k==='play'){
      limbs.legL.rotation.x=Math.sin(t*5)*.18;limbs.legR.rotation.x=-Math.sin(t*5)*.18;
      limbs.armL.rotation.x=-Math.sin(t*5)*.12;limbs.armR.rotation.x=-.25;
    }else if(k==='gardenChat'||k==='moonGaze'){
      limbs.armR.rotation.x=k==='gardenChat'?-.35+Math.sin(t*1.4)*.2:-.18;
      limbs.body.rotation.z=Math.sin(t*.8)*.025;
    }else if(k==='hawker'){
      limbs.armR.rotation.z=-.55-Math.sin(t*2)*.20;limbs.armR.rotation.x=-.35;
      limbs.armL.rotation.x=-.4+Math.sin(t)*.08;
    }else if(k==='maidenGroup'){
      limbs.armL.rotation.x=g.userData.moving?-swing*.5:-.2+Math.sin(t*1.8)*.12;
      limbs.armR.rotation.x=g.userData.moving?swing*.5:-.32+Math.sin(t*1.4)*.12;
      limbs.body.rotation.z=g.userData.moving?0:Math.sin(t)*.025;
    }else if(k==='perform'){
      limbs.armR.rotation.x=-.35+Math.sin(t*2)*.05;limbs.armL.rotation.x=-.3;
      if(item.motion?.kind==='fishDance'){limbs.legL.rotation.x=g.userData.step;limbs.legR.rotation.x=-g.userData.step;}
    }else if(k==='flute'){
      limbs.armL.rotation.x=Math.sin(t*1.7)*.035;limbs.armR.rotation.x=-Math.sin(t*1.7)*.035;limbs.body.rotation.z=Math.sin(t)*.025;
    }else if(k==='drum'){
      limbs.armL.rotation.x=-.65+Math.sin(t*4)*.45;limbs.armR.rotation.x=-.65+Math.sin(t*4+Math.PI)*.45;
    }else if(k==='vendor'||k==='craft'||k==='releaseLotus'){
      limbs.armR.rotation.x=-.5+Math.sin(t*1.8)*.22;limbs.armL.rotation.x=-.35+Math.sin(t*1.8+1)*.15;
      if(k==='releaseLotus')limbs.body.rotation.x=-.16;
    }else if(k==='watch'&&!g.userData.moving){limbs.armL.rotation.z=.2+Math.sin(t*2.5)*.1;limbs.armR.rotation.z=-.2-Math.sin(t*2.5)*.1;}
    else if(k==='eat'&&!g.userData.moving){limbs.armR.rotation.x=-1.05+Math.sin(t*2)*.12;}
    else if(['stroll','family','eat','chat','watch'].includes(k)){limbs.armL.rotation.x=-swing*.5;limbs.armR.rotation.x=swing*.5;}
  }
  moon.position.x=55+Math.sin(elapsed*.012)*8;
  moonPatch.position.x=44+Math.sin(elapsed*.045)*1.8;moonPatch.position.z=16+Math.sin(elapsed*.035)*2.2;
  for(const patch of bridgeMoonPatches){patch.position.x=44+Math.sin(elapsed*.045)*.8;patch.material.opacity=.06+.27*Math.exp(-((patch.position.z-Math.sin(elapsed*.05)*8)**2)/12);}
}
function cameraUpdate(dt,instant=false){
  cameraGround=instant?bridgeHeight(layout,player.x,player.z):THREE.MathUtils.damp(cameraGround,bridgeHeight(layout,player.x,player.z),11,dt);
  desired.set(player.x,cameraGround+1.62,player.z);camera.position.lerp(desired,instant?1:1-Math.exp(-dt*24));
  if(chatContext){const item=chatContext.item,p=positionOf(item),h=sizeOf(item)[1];focus.set(p[0],p[1]+h*.86,p[2]);camera.lookAt(focus);}
  else {focus.set(camera.position.x-Math.sin(yaw)*Math.cos(pitch),camera.position.y-Math.sin(pitch),camera.position.z-Math.cos(yaw)*Math.cos(pitch));camera.lookAt(focus);}
  document.body.dataset.cameraMode='first-person';document.body.dataset.cameraPitch=pitch.toFixed(4);document.body.dataset.cameraPosition=camera.position.toArray().map(v=>v.toFixed(3)).join(',');document.body.dataset.cameraYaw=yaw.toFixed(3);document.body.dataset.eyeHeight=(camera.position.y-cameraGround).toFixed(3);
}
function updateCallouts(){
  for(const {item,el} of callouts){
    const p=positionOf(item),near=Math.hypot(p[0]-player.x,p[2]-player.z)<22;
    const v=new THREE.Vector3(p[0],p[1]+2.5,p[2]).project(camera);
    const visible=started&&!overview&&near&&(elapsed+item.behavior.phase)%12<5&&Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z<1&&v.z> -1;
    el.style.display=visible?'block':'none';if(visible){el.style.left=(v.x*.5+.5)*innerWidth+'px';el.style.top=(-v.y*.5+.5)*innerHeight+'px';}
  }
}
function questTarget(zone){
 const horse=worldGroups.get('V03-001');horse.updateWorldMatrix(true,false);const hp=horse.localToWorld(new THREE.Vector3(0,0,-.95));
 return observationTarget(zone.id,{horse:[hp.x,hp.y,hp.z],maidens:maidens.map(positionOf),dragon:positionOf(instances.get('L09-001')),lanternTree:instances.get('N03-010').position,moon:[moonPatch.position.x,moonPatch.position.y,moonPatch.position.z],woman:positionOf(instances.get('C16-001'))});
}
function questPoint(zone){return questTarget(zone).point;}
function updateQuestMarkers(){
  const active=activeObservation(records,endingComplete||alleyDiscovered);let visible=0;
  for(const item of questMarkers){
    const g=worldGroups.get(item.instance),zone=layout.zones.find(z=>z.id===item.questZone),p=questPoint(zone);
    g.visible=started&&!endingActive&&item.questZone===active&&!chatContext&&!$('story-dialog').open&&!document.body.classList.contains('hide-ui');
    if(g.visible){g.position.set(p[0],p[1]+Math.sin(elapsed*1.8)*.16,p[2]);g.rotation.y=elapsed*.35;visible++;}
  }
  if(active){const target=questTarget(layout.zones.find(z=>z.id===active));document.body.dataset.questOwner=target.owner;document.body.dataset.questPosition=target.point.map(n=>n.toFixed(2)).join(',');}
  document.body.dataset.activeQuest=active||'';document.body.dataset.visibleQuestMarkers=String(visible);
}
function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3200);}
let unlockForUI=false,pointerWasLocked=false;
function lockDesktopLook(force=false){unlockForUI=false;if(new URLSearchParams(location.search).has('qa'))return;if(device!=='desktop'||(!started&&!force)||document.pointerLockElement===canvas)return;try{canvas.requestPointerLock?.()?.catch?.(()=>{});}catch{}}
function releaseDesktopLook(){if(document.pointerLockElement===canvas){unlockForUI=true;document.exitPointerLock();}}
document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===canvas;if(pointerWasLocked&&!locked){if(!unlockForUI&&started&&!endingActive&&!$('settings-dialog').open&&!$('story-dialog').open&&!$('npc-dialog').open&&!$('journal-dialog').open&&!questUI?.isOpen())gameUI?.openSettings();unlockForUI=false;}pointerWasLocked=locked;});
let starting=false;
async function start(){
 if(starting||document.body.dataset.ready!=='true')return;starting=true;canvas.focus();lockDesktopLook(true);showLoading('正在備妥燈市場景',0);gameUI?.hideTitle();
 try{await formal.ensureAround(player.x,player.z,{onProgress:(n,total)=>showLoading('正在備妥燈市場景',Math.min(.94,n/total*.94))});cameraUpdate(.016,true);showLoading('燈火已備，將啟夜遊',.96);await renderer.compileAsync(scene,camera);started=true;document.body.dataset.playing='true';$('start').hidden=true;$('start').style.display='none';hideLoading();lockDesktopLook();canvas.focus();toast(copy.start);}
 catch(error){releaseDesktopLook();failLoading();console.error(error);}finally{starting=false;}
}
async function setOverview(value){if(value)releaseDesktopLook();sprint=false;lastWPress=-Infinity;overview=value;keys.clear();touchInput?.reset();$('map-panel').hidden=true;cityMap.show(value);document.body.classList.toggle('map-mode',value);if(!value){cameraUpdate(.016,true);canvas.focus();}document.body.dataset.mapStyle=value?'3d-overview':'';}

function jumpZone(zone){
 if(zone.id!==activeObservation(records,endingComplete||alleyDiscovered))return jump(...zone.view,zone.yaw);
 const p=questPoint(zone),obstacles=dynamicColliders();
 for(let n=0;n<16;n++){
  const a=n*Math.PI/8;let clear=true;for(let r=2.7;r<=8;r+=.35)if(!walkable(layout,obstacles,p[0]+Math.sin(a)*r,p[2]+Math.cos(a)*r,playerRadius)){clear=false;break;}
  if(clear)return jump(p[0]+Math.sin(a)*8,p[2]+Math.cos(a)*8,a);
 }
 jump(p[0],p[2]+8,0);
}
function jump(x,z,angle=0){
  const obstacles=dynamicColliders(),people=nearbyPeople();let found=null;
  for(let r=0;r<9&&!found;r+=.5)for(let a=0;a<16&&!found;a++){
    const nx=x+Math.sin(a*Math.PI/8)*r,nz=z+Math.cos(a*Math.PI/8)*r;
    if(walkable(layout,obstacles,nx,nz,playerRadius)&&playerClear(nx,nz,people))found=[nx,nz];
  }
  if(!found)return toast('此位置周圍沒有足夠的落腳空間，請從鄰近街道檢查。');
  phoneCamera.targetYaw=null;phoneCamera.followUntil=0;phoneCamera.manualUntil=0;player.vx=player.vz=0;player.x=found[0];player.z=found[1];yaw=angle;hero.position.set(player.x,bridgeHeight(layout,player.x,player.z),player.z);hero.rotation.y=yaw;inspectOpen=false;setOverview(false);cameraUpdate(.016,true);
}
function selectAsset(id,instanceId){
  const item=instanceId?instances.get(instanceId):layout.instances.find(i=>i.asset===id);if(!item)return;
  const p=positionOf(item),d=sizeOf(item);selected=item.instance;
  selectedMarker.visible=true;selectedMarker.position.set(p[0],p[1]+d[1]/2,p[2]);selectedMarker.scale.set(d[0]+.3,d[1]+.3,d[2]+.3);
  const g=worldGroups.get(item.instance),front=g?new THREE.Vector3(0,0,-1).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())):new THREE.Vector3(-Math.sin(item.yaw||0),0,-Math.cos(item.yaw||0));
  const stand=Math.max(item.asset==='V01'||item.asset==='C15'?8:4,d[2]/2+3);$('asset-dialog').close();jump(p[0]+front.x*stand,p[2]+front.z*stand,Math.atan2(-front.x,-front.z)+Math.PI);
  toast(item.instance+' '+catalog.get(id).name+' · '+(item.heldBy?'持有者 '+item.heldBy+'／'+item.socket:item.role));
}
function assetTable(){
  const query=$('asset-search').value.trim().toLowerCase().replace(/([a-z]\d\d)·(\d\d)/,'$1-0$2');
  $('asset-table').replaceChildren();
  for(const a of layout.catalog){
    const matchingInstance=layout.instances.find(i=>i.asset===a.id&&i.instance.toLowerCase()===query);
    if(query&&!matchingInstance&&!`${a.id} ${a.stem} ${a.name}`.toLowerCase().includes(query))continue;
    const items=layout.instances.filter(i=>i.asset===a.id),zs=[...new Set(items.map(i=>layout.zones.find(z=>z.id===i.zone)?.name))];
    const tr=document.createElement('tr');
    for(const text of [a.id,a.name,String(items.length),zs.slice(0,2).join('、')+(zs.length>2?'等':'')]){const td=document.createElement('td');td.textContent=text;tr.append(td);}
    const holder=document.createElement('td');
    const owners=[...new Set(items.filter(i=>i.heldBy).map(i=>instances.get(i.heldBy).asset))];
    const users=[...new Set(items.filter(i=>i.usedBy).map(i=>instances.get(i.usedBy).asset))];
    const mounts=[...new Set(items.filter(i=>i.mountedOn).map(i=>instances.get(i.mountedOn).asset))];
    const placement=[];
    if(owners.length)placement.push(owners.join('、')+' 持有');
    if(users.length)placement.push(users.join('、')+' 使用');
    if(mounts.length)placement.push(mounts.slice(0,4).join('、')+(mounts.length>4?'等':'')+' 掛接');
    holder.textContent=placement.join('／')||(a.id==='C01'?'玩家':a.id.startsWith('C')?'人物':'固定／展品');tr.append(holder);
    const orientationItem=matchingInstance||items[0],firstGroup=worldGroups.get(orientationItem?.instance),axis=firstGroup?new THREE.Vector3(0,0,-1).applyQuaternion(firstGroup.getWorldQuaternion(new THREE.Quaternion())):null;
    const orientation=document.createElement('td');orientation.textContent='正面 -Z／背面 +Z；'+(matchingInstance?matchingInstance.instance+' 朝':'首件朝')+facing(axis?Math.atan2(-axis.x,-axis.z):orientationItem?.yaw||0);tr.append(orientation);
    const state=document.createElement('td');state.textContent=a.modelPresent?'已有模型':'待補模型';state.className=a.modelPresent?'state-ok':'state-missing';tr.append(state);
    const td=document.createElement('td'),button=document.createElement('button');button.textContent='定位';button.addEventListener('click',()=>selectAsset(a.id,matchingInstance?.instance));td.append(button);tr.append(td);$('asset-table').append(tr);
  }
}
function openAssets(){releaseDesktopLook();keys.clear();sprint=false;lastWPress=-Infinity;assetTable();$('asset-dialog').showModal();}
function updateQuest(){
  $('quest-status').textContent=endingComplete?'夜遊已畢 · 可繼續自由閒逛':alleyDiscovered?'最後見聞已記下，正在準備全詞回顧':`見聞 ${records.size}／5 · 下一處：${layout.zones.find(z=>z.id===activeObservation(records,endingComplete||alleyDiscovered))?.name||'完成'}`;
}
function nearestNPC(){
  const forward=[-Math.sin(yaw),-Math.cos(yaw)];
  return conversableItems.map(item=>{
    const p=positionOf(item),dx=p[0]-player.x,dz=p[2]-player.z,d=Math.hypot(dx,dz),dot=d? (dx*forward[0]+dz*forward[1])/d:1;
    return {item,d,dot,score:d+(1-dot)*.7};
  }).filter(q=>q.d<3.2&&q.dot>-.35).sort((a,b)=>a.score-b.score)[0]?.item;
}
function showRemark(id){
  $('hero-remark').textContent='辛棄疾：'+nextRemark(id,remarkCounts);$('hero-remark').hidden=false;
  clearTimeout(remarkTimer);remarkTimer=setTimeout(()=>$('hero-remark').hidden=true,7000);
}
function finishStudy(){
  if(!activeStory)return;const id=activeStory.zone;activeStory=null;document.body.classList.remove('moon-observation');if(moonStudyLook){yaw=moonStudyLook.yaw;pitch=moonStudyLook.pitch;moonStudyLook=null;}
  $('poem-audio').pause();$('story-dialog').close();showRemark(id);canvas.focus();
  lockDesktopLook();
}
let moonStudyLook=null;
function moonObservationView(){cameraUpdate(.016,true);const target=moon.position.clone();target.y-=12;camera.lookAt(target);camera.updateMatrixWorld(true);const v=moon.position.clone().project(camera);document.body.dataset.observationMoon=v.toArray().map(n=>n.toFixed(3)).join(',');}
function openStudy(zone){
  releaseDesktopLook();
  if(zone.id!==activeObservation(records,endingComplete||alleyDiscovered))return;
  if(zone.id==='alley'){
    const c16=layout.instances.find(i=>i.asset==='C16'),check=endingCheck(records,player,yaw,c16.position);
    if(check.reason==='materials')return toast(`尚有 ${5-records.size} 處見聞未記下；你仍可與居民交談。`);
    if(check.reason==='position')return toast('先走到幽巷南端的回首位置，再回身望向素衣女子。');
    if(check.reason==='turn')return toast(device==='desktop'?'請轉動鏡頭，回望素衣女子，再按 E。':'請在畫面上半部拖曳，回望素衣女子，再點「記下見聞」。');
    alleyDiscovered=true;
  }else recordObservation(records,zone.id);
  cancelGuide();activeStory=layout.story.find(s=>s.zone===zone.id);keys.clear();sprint=false;lastWPress=-Infinity;
  $('story-poem').textContent=studies[zone.id].poem;$('story-translation').textContent=studies[zone.id].translation;
  $('education-source').href=educationSource;$('poem-audio').src='./audio/'+zone.id+'.wav';$('audio-status').textContent='教育局粵語誦讀 · 僅播放本段詞句';$('poem-play').textContent='播放粵語讀音';
  if(zone.id==='moon'){moonStudyLook={yaw,pitch};document.body.classList.add('moon-observation');moonObservationView();}
  gameUI?.capture(zone.id,zone.name,studies[zone.id].poem,studies[zone.id].translation);
  if(finalStudyStartsReview(zone.id,records,alleyDiscovered)){activeStory=null;endingComplete=true;saveProgress();updateQuest();$('ending-revisit').hidden=false;void startEnding();return;}
  saveProgress();updateQuest();$('story-dialog').showModal();
}
function currentHint(item){
  const id=activeObservation(records,endingComplete||alleyDiscovered),zone=layout.zones.find(q=>q.id===id);if(!zone)return null;
  const p=positionOf(item),target=questPoint(zone),dx=target[0]-p[0],dz=target[2]-p[2];
  const direction=(Math.abs(dx)>5?(dx<0?'西':'東'):'')+(Math.abs(dz)>5?(dz<0?'北':'南'):'')||'附近';
  const crossing=p[2]*target[2]<0?'可先沿主街走過石橋，再往':'沿主街往';
  const routes={lantern:'燈市的花燈正亮，',avenue:'大街上有駿馬雕車經過，衣香也隨車而來，',dance:'魚龍舞場正在演出，還能聽見樂聲，',adornment:'簪花街有人結伴賞燈，頭飾映著燈光，',moon:'橋市的河面月影很清，',alley:'疏燈幽巷裡很安靜，'};
  return {id,name:zone.name,text:routes[id]+(Math.hypot(dx,dz)<8?'就在這附近，可以慢慢細看':crossing+direction+'方向走，便可找到那處景物')};
}
function renderChat(){
  const item=chatContext.item,g=worldGroups.get(item.instance),turn=chatTurns.get(item.instance)||0;
  player.vx=player.vz=0;const data=conversationTurn(item,item.zone,turn,null,{task:g.userData.task,moving:g.userData.moving,hint:currentHint(item)});chatTurns.set(item.instance,turn+1);
  chatContext.opening=data.text;$('npc-opening').hidden=true;$('npc-dialog').dataset.phase='choice';$('npc-text').textContent=data.text;$('npc-choices').replaceChildren();
  for(const choice of data.choices){
    const button=document.createElement('button');button.textContent=choice.text;
    button.addEventListener('click',()=>{
      $('npc-opening').hidden=false;$('npc-opening').textContent=chatContext.opening;$('player-reply').hidden=false;$('player-reply').textContent='辛棄疾：'+choice.text;
      $('npc-text').textContent=choice.response;$('npc-choices').replaceChildren();$('npc-dialog').dataset.phase='finished';
      const end=document.createElement('button');end.textContent='結束對話';end.addEventListener('click',closeChat);$('npc-choices').append(end);
    });$('npc-choices').append(button);
  }
}
function openChat(item){
  releaseDesktopLook();
  keys.clear();touchInput?.reset();approach=null;sprint=false;lastWPress=-Infinity;
  const g=worldGroups.get(item.instance);chatContext={item,rotation:g.quaternion.clone(),heroRotation:hero.quaternion.clone()};
  const p=positionOf(item);hero.rotation.y=Math.atan2(player.x-p[0],player.z-p[2]);
  const worldFacing=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(p[0]-player.x,p[2]-player.z));
  if(!['drive','picnic'].includes(item.behavior?.kind)&&!['dance','fishDance'].includes(item.motion?.kind))g.quaternion.copy(g.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldFacing));
  
  $('npc-name').textContent=npcName(item);
  $('player-reply').hidden=true;renderChat();gameUI?.capturePerson(item,npcName(item),chatContext.opening);document.body.classList.add('in-conversation');$('npc-dialog').showModal();
}
function closeChat(){
  if(!chatContext)return;worldGroups.get(chatContext.item.instance).quaternion.copy(chatContext.rotation);hero.quaternion.copy(chatContext.heroRotation);
  chatContext=null;$('npc-dialog').close();document.body.classList.remove('in-conversation');canvas.focus();
  lockDesktopLook();
}
function interact(){updateInspection();if(nearest)return openStudy(nearest);toast(device==='desktop'?'靠近漂浮感嘆號，按 E 記下見聞。':'靠近漂浮感嘆號，點「記下見聞」。');}
function talkNearby(){const npc=nearestNPC();if(npc)return openChat(npc);toast(device==='desktop'?'面向附近人物，按 T 交談。':'點選附近人物，便會走近交談。');}
$('story-close').addEventListener('click',finishStudy);
$('story-dialog').addEventListener('close',()=>{if(!$('story-dialog').open)finishStudy();});
$('npc-close').addEventListener('click',closeChat);
$('npc-dialog').addEventListener('close',()=>{if(!$('npc-dialog').open)closeChat();});
$('poem-audio').addEventListener('playing',()=>{$('audio-status').textContent='正在朗讀本段詞句';$('poem-play').textContent='停止播放';});
$('poem-audio').addEventListener('ended',()=>{$('audio-status').textContent='本段詞句朗讀完畢';$('poem-play').textContent='再次播放粵語讀音';});
$('poem-play').addEventListener('click',async()=>{
 const audio=$('poem-audio');if(!audio.paused){audio.pause();$('poem-play').textContent='播放粵語讀音';$('audio-status').textContent='已停止播放';return;}
 audio.currentTime=0;try{await audio.play();}catch{$('audio-status').textContent='錄音暫時無法載入，請再試一次。';}
});
const endingAudio=$('ending-audio');endingAudio.src='./audio/qingyuanyuanxi-cantonese.mp3';
let cinemaSubjects=null,cinemaPhase='',endingFromTitle=false,reviewStarting=false,reviewElapsed=0,filmMaidenSnapshot=null;
// QA-only timeline control gives reproducible visual checks without changing saves.
if(new URLSearchParams(location.search).has('qa')){
 const label=document.createElement('label'),input=document.createElement('input'),button=document.createElement('button');
 label.textContent='驗收秒數 ';input.type='number';input.min='0';input.max='51.8';input.step='.1';input.value='24.8';input.id='qa-review-time';input.setAttribute('aria-label','驗收秒數');input.style.width='80px';label.append(input);
 button.textContent='檢查鏡頭';button.onclick=()=>{endingAudio.pause();endingAudio.currentTime=THREE.MathUtils.clamp(Number(input.value)||0,0,51.8);$('ending-pause').textContent='繼續回顧';};$('ending-controls').append(label,button);
}

async function startEnding(){
 if(reviewStarting)return;reviewStarting=true;if(!endingActive){endingFromTitle=!started;reviewElapsed=elapsed;}releaseDesktopLook();touchInput?.reset();cancelGuide();showLoading('正在準備夜遊回顧',0);try{await formal.setWideView(true,(n,total)=>showLoading('正在準備夜遊回顧',n/total));hideLoading();}catch(error){failLoading();reviewStarting=false;return;}
 reviewStarting=false;gameUI?.hideTitle();$('ending-return').textContent=endingFromTitle?'返回主頁':'返回臨安閒逛';document.body.dataset.reviewOrigin=endingFromTitle?'title':'game';
 if(!filmMaidenSnapshot){filmMaidenSnapshot={state:structuredClone(maidenState),positions:maidens.map(i=>positionOf(i)),yaws:maidens.map(i=>worldGroups.get(i.instance).rotation.y),world:npcItems.map(i=>{const g=worldGroups.get(i.instance);return {id:i.instance,p:g.position.toArray(),q:g.quaternion.toArray(),traffic:g.userData.trafficState?structuredClone(g.userData.trafficState):null,task:g.userData.task,moving:g.userData.moving};}),walkers:walkers.map(a=>structuredClone(a.state)),vehicleDistance,vehicleSpeed,elapsed,dragonClock,actorClocks:new Map(actorClocks)};for(const key of Object.keys(maidenState))delete maidenState[key];Object.assign(maidenState,createMaidenState(),{x:41.3,z:27,stop:2,wait:100,narrow:false,narrowBlend:0});const positions=maidenPositions(maidenState);maidens.forEach((i,n)=>worldGroups.get(i.instance).position.set(positions[n][0],0,positions[n][1]));}
 $('poem-audio').pause();keys.clear();sprint=false;endingActive=true;endingFinished=false;cinemaPhase='';$('ending-overlay').dataset.visitedShots='';$('ending-overlay').dataset.fishSeen='';$('ending-overlay').dataset.moonSeen='false';overview=false;scene.fog=new THREE.Fog('#18324a',38,105);
 $('map-panel').hidden=true;document.body.classList.remove('map-mode','hide-ui');document.body.classList.add('in-ending');$('ending-overlay').hidden=false;$('hero-remark').hidden=true;selectedMarker.visible=false;
 const rig=worldGroups.get(layout.instances.find(i=>i.asset==='V01').instance),girls=maidens.map(positionOf);
 const avg=[girls.reduce((n,p)=>n+p[0],0)/4,girls.reduce((n,p)=>n+p[1],0)/4,girls.reduce((n,p)=>n+p[2],0)/4];
 cinemaSubjects={moon:moon.position.toArray(),tree:instances.get('N03-010').position,carriage:[rig.position.x,rig.position.y,rig.position.z],flute:positionOf(instances.get('C14-001')),ornaments:avg,maidens:avg,woman:positionOf(instances.get('C16-001'))};
 $('ending-result').hidden=true;$('ending-controls').hidden=false;$('ending-title').textContent='夜遊已畢 · 青玉案・元夕';$('ending-subtitle').textContent='辛棄疾';$('ending-pause').textContent='暫停回顧';$('ending-pause').focus();
 endingAudio.currentTime=0;endingAudio.play().catch(()=>{$('ending-pause').textContent='播放結尾';$('ending-audio-status').textContent='按「播放結尾」開始粵語誦讀。';});
}
function updateEnding(dt=.016){
 const time=endingAudio.currentTime,{shot,t,ease,curtain}=endingSample(time);
 // Captured subject positions keep every cut legible; only the selected actors continue moving.
 const wagon=worldGroups.get(layout.instances.find(i=>i.asset==='V01').instance);
 cinemaSubjects.moon=moon.position.toArray();cinemaSubjects.carriage=[wagon.position.x,wagon.position.y,wagon.position.z];
 cinemaSubjects.maidenYaw=steerYaw(cinemaSubjects.maidenYaw??maidenState.yaw,maidenState.yaw,dt,{rate:.35,damping:1.5,dead:.02});const girls=maidens.map(positionOf);cinemaSubjects.maidens=cinemaSubjects.ornaments=[girls.reduce((n,p)=>n+p[0],0)/4,girls.reduce((n,p)=>n+p[1],0)/4,girls.reduce((n,p)=>n+p[2],0)/4];
 const pose=shotPose(shot.id,ease,cinemaSubjects);camera.position.set(...pose.position);const target=new THREE.Vector3(...pose.target);
 ray.set(target,camera.position.clone().sub(target).normalize());let length=target.distanceTo(camera.position);
 for(const box of (['moon','dance'].includes(shot.id)?[]:cameraBoxes))if(ray.intersectBox(box,hit)){const d=target.distanceTo(hit);if(d>.8&&d<length)length=Math.max(1,d-.35);}
 camera.position.copy(ray.direction).multiplyScalar(length).add(target);camera.lookAt(target);
 camera.updateMatrixWorld(true);const mp=moon.position.clone().project(camera);document.body.dataset.cinemaMoon=mp.toArray().map(n=>n.toFixed(3)).join(',');
 const fish=layout.instances.filter(i=>i.asset==='L03'&&i.socket==='poleTop').map(i=>{const p=worldGroups.get(i.instance).localToWorld(new THREE.Vector3(0,.5,0)).project(camera);return {id:i.instance,ndc:p.toArray()};});document.body.dataset.cinemaFish=JSON.stringify(fish);if(shot.id==='moon'&&Math.abs(mp.x)<.8&&Math.abs(mp.y)<.8)$('ending-overlay').dataset.moonSeen='true';if(shot.id==='dance'){const seen=new Set(($('ending-overlay').dataset.fishSeen||'').split(',').filter(Boolean));for(const f of fish)if(Math.abs(f.ndc[0])<.95&&Math.abs(f.ndc[1])<.95&&f.ndc[2]>0&&f.ndc[2]<1)seen.add(f.id);$('ending-overlay').dataset.fishSeen=[...seen].join(',');}
 $('ending-curtain').style.opacity=curtain;$('ending-subtitle').textContent=shot.text;document.body.dataset.endingShot=shot.id;
 $('ending-progress').value=time/52.1142857;$('ending-time').textContent=Math.floor(time)+'／52 秒';
 if(shot.id!==cinemaPhase){const seen=($('ending-overlay').dataset.visitedShots||'').split(',').filter(Boolean);if(!seen.includes(shot.id))seen.push(shot.id);$('ending-overlay').dataset.visitedShots=seen.join(',');cinemaPhase=shot.id;$('ending-audio-status').textContent='粵語誦讀 · '+shot.kind;}
}
endingAudio.addEventListener('ended',()=>{endingFinished=true;$('ending-result').hidden=false;$('ending-controls').hidden=true;$('ending-title').textContent='夜遊已畢';$('ending-curtain').style.opacity=0;$('ending-subtitle').textContent='那人卻在、燈火闌珊處。';$('ending-replay').focus();});
endingAudio.addEventListener('error',()=>{if(endingActive){$('ending-pause').textContent='重試播放';$('ending-audio-status').textContent='錄音暫時無法載入，請按重試播放。';}});
$('ending-pause').addEventListener('click',()=>{if(endingAudio.paused){endingAudio.play().then(()=>$('ending-pause').textContent='暫停回顧').catch(()=>$('ending-audio-status').textContent='錄音暫時無法載入。');}else{endingAudio.pause();$('ending-pause').textContent='繼續回顧';}});
$('ending-replay').addEventListener('click',startEnding);$('ending-revisit').addEventListener('click',startEnding);
function leaveEnding(){if(filmMaidenSnapshot){for(const key of Object.keys(maidenState))delete maidenState[key];Object.assign(maidenState,filmMaidenSnapshot.state);maidens.forEach((i,n)=>{const g=worldGroups.get(i.instance);g.position.fromArray(filmMaidenSnapshot.positions[n]);g.rotation.y=filmMaidenSnapshot.yaws[n];});filmMaidenSnapshot.world.forEach(a=>{const g=worldGroups.get(a.id);g.position.fromArray(a.p);g.quaternion.fromArray(a.q);g.userData.trafficState=a.traffic;g.userData.task=a.task;g.userData.moving=a.moving;});walkers.forEach((a,n)=>{for(const k of Object.keys(a.state))delete a.state[k];Object.assign(a.state,filmMaidenSnapshot.walkers[n]);});vehicleDistance=filmMaidenSnapshot.vehicleDistance;vehicleSpeed=filmMaidenSnapshot.vehicleSpeed;elapsed=filmMaidenSnapshot.elapsed;dragonClock=filmMaidenSnapshot.dragonClock;actorClocks.clear();for(const [id,t] of filmMaidenSnapshot.actorClocks)actorClocks.set(id,t);formal.actors.forEach(a=>a.lastPosition=null);const restored=carriagePose(vehicleDistance),wagon=worldGroups.get('V01-001');wagon.position.set(restored.x,bridgeHeight(layout,restored.x,restored.z),restored.z);wagon.rotation.y=restored.yaw;filmMaidenSnapshot=null;}formal.setWideView(false);scene.fog=walkingFog;endingAudio.pause();endingActive=false;document.body.classList.remove('in-ending');$('ending-overlay').hidden=true;delete document.body.dataset.endingShot;if(endingFromTitle){elapsed=reviewElapsed;document.body.dataset.playing='false';gameUI.showTitle();}else{cameraUpdate(.016,true);canvas.focus();lockDesktopLook();}}
$('ending-return').addEventListener('click',leaveEnding);$('ending-leave').addEventListener('click',leaveEnding);
let nearest=null,approach=null,guide=null,guidePath=[],guideRepath=0,navFacing=null;
const routeGuide=createRouteGuide(scene,(x,z)=>bridgeHeight(layout,x,z));
function cancelGuide(){navFacing=null;guide=null;guidePath=[];if(approach?.kind==='quest-guide')approach=null;document.body.dataset.navigation='';}
function beginGuide(id){const zone=layout.zones.find(z=>z.id===id),item=id==='alley'&&alleyDiscovered?instances.get('C16-001'):questMarkers.find(i=>i.questZone===id);if(!zone||!item)return;guide=id;guidePath=[];guideRepath=0;navFacing=null;approach={item,kind:'quest-guide',path:null,cursor:0,repath:0,stuck:0};keys.clear();touchInput?.reset();sprint=false;toast('循金色箭頭前行。'+copy.takeover);}
function guideTarget(){if(!guide)return null;return guide==='alley'&&alleyDiscovered?positionOf(instances.get('C16-001')):questPoint(layout.zones.find(z=>z.id===guide));}
function guideDestination(id,p){if(id==='alley')return [59.1,alleyDiscovered?56.1:56.8];if(id==='avenue'){const horse=worldGroups.get('V01-001'),q=horse.rotation.y;return [p[0]+Math.cos(q)*2.6,p[2]-Math.sin(q)*2.6];}const dx=p[0]-player.x,dz=p[2]-player.z,d=Math.hypot(dx,dz)||1;return [p[0]-dx/d*2.6,p[2]-dz/d*2.6];}
function navigationBlocker(){const people=nearbyPeople(),boxes=dynamicColliders();return (x,z)=>!walkable(layout,boxes,x,z,playerRadius)||!playerClear(x,z,people);}
function updateGuide(dt){if(!guide){routeGuide.update([],player,false);return;}if(guide!==currentGoal({records,alleyDiscovered,endingComplete})){cancelGuide();return;}guideRepath-=dt;if(guideRepath<=0&&!approach){const p=guideTarget();guidePath=playerNavigator.path([player.x,player.z],guideDestination(guide,p));guideRepath=1.2;}routeGuide.update(guidePath,player,!inputBlocked());document.body.dataset.navigation=guide;document.body.dataset.navigationMode=approach?.kind==='quest-guide'?'automatic':'arrows';}

const playerNavigator=createNavigator(layout,playerRadius);
const inputBlocked=()=>!started||overview||endingActive||$('journal-dialog').open||$('settings-dialog').open||$('story-dialog').open||$('npc-dialog').open||$('welcome-dialog').open||$('asset-dialog').open||questUI?.isOpen();
const touchInput=device==='desktop'?null:bindTouchControls({canvas,pad:$('touch-pad'),knob:$('touch-knob'),mode:device,getYaw:()=>yaw,onReset:()=>{phoneCamera.targetYaw=null;phoneCamera.followUntil=0;},onLook:(dx,dy)=>{phoneCamera.manualUntil=elapsed+.8;phoneCamera.followUntil=0;phoneCamera.targetYaw=null;phoneCamera.nextPlan=0;const sensitivity=Number(document.body.dataset.lookSensitivity||1);yaw-=Math.max(-96,Math.min(96,dx))*.0020*sensitivity;pitch=THREE.MathUtils.clamp(pitch+Math.max(-96,Math.min(96,dy))*.0018*sensitivity,-1.35,1.35);},onTap:tapAt,blocked:inputBlocked});
if(device==='ipad')$('touch-pad').hidden=false;
$('touch-look').hidden=true;$('touch-look').onclick=()=>{const value=!touchInput.lookMode;touchInput.setLookMode(value);phoneCamera.followUntil=0;navFacing=null;$('touch-look').textContent=value?'行走':'環視';$('touch-look').setAttribute('aria-pressed',String(value));toast(value?'環視：單指上下左右拖曳，觀看四周。':'行走：單指拉近步行，拉遠跑步。');};
if(device!=='desktop'){
 $('inspection').querySelector('.eyebrow').textContent=copy.interact;document.querySelector('footer>p').textContent=copy.start;
 $('labels-button').setAttribute('aria-pressed','false');$('labels-button').textContent='標籤：關 L';$('orientation-button').setAttribute('aria-pressed','false');$('orientation-button').textContent='朝向：關 O';
 $('touch-hint').textContent=copy.start;
}

$('touch-observe').addEventListener('click',interact);$('touch-map').addEventListener('click',()=>questUI?.openMap());$('touch-tools').addEventListener('click',()=>document.body.classList.toggle('tools-open'));
$('touch-camera').addEventListener('click',()=>{yaw=hero.rotation.y;pitch=0;touchInput?.setLookMode(false);$('touch-look').textContent='環視';distance=6.4;phoneCamera.manualUntil=0;phoneCamera.followUntil=0;phoneCamera.targetYaw=null;phoneCamera.nextPlan=0;});
function tapAt(x,y){
 if(inputBlocked())return;
 // Pick against the whole visible character silhouette, rather than hidden proxy
 // meshes or a tiny point at the forehead. This also works for instanced models.
 let item=null,best=Infinity;
 for(const candidate of conversableItems){
  const p=positionOf(candidate),d=Math.hypot(p[0]-player.x,p[2]-player.z);if(d>18)continue;
  const h=sizeOf(candidate)[1],head=new THREE.Vector3(p[0],p[1]+h,p[2]).project(camera),feet=new THREE.Vector3(p[0],p[1]+.08,p[2]).project(camera);
  if(head.z<0||head.z>1||feet.z<0||feet.z>1)continue;
  const cx=(head.x*.5+.5)*innerWidth,top=(-head.y*.5+.5)*innerHeight,bottom=(-feet.y*.5+.5)*innerHeight,half=Math.max(16,(bottom-top)*.24);
  if(Math.abs(x-cx)>half||y<top-12||y>bottom+10)continue;
  const score=d+Math.abs(x-cx)/half*.3;if(score<best){best=score;item=candidate;}
 }
 if(!item)return;
 const p=item.asset==='Q01'?questPoint(layout.zones.find(z=>z.id===item.questZone)):positionOf(item);
 const origin=new THREE.Vector3(p[0],p[1]+sizeOf(item)[1]*.85,p[2]);ray.set(camera.position,origin.clone().sub(camera.position).normalize());const len=origin.distanceTo(camera.position);
 if(formal.occludes(camera.position,origin))return toast('請移到能看見對方的位置，再點選人物。');
 if(Math.hypot(p[0]-player.x,p[2]-player.z)<3.2){openChat(item);return;}
 approach={item,path:null,cursor:0,repath:0,stuck:0};keys.clear();touchInput?.reset();toast('走近'+npcName(item)+'交談。');
}
function approachVector(dt){
 if(!approach)return null;const a=approach,item=a.item,p=item.asset==='Q01'?questPoint(layout.zones.find(z=>z.id===item.questZone)):positionOf(item),dx=p[0]-player.x,dz=p[2]-player.z,d=Math.hypot(dx,dz),guided=a.kind==='quest-guide';
 const arrived=guided&&guide==='adornment'?d<5.8:guided&&guide==='alley'&&!alleyDiscovered?Math.hypot(player.x-59.1,player.z-56.8)<.25:d<(item.asset==='Q01'?3.3:2.65);
 if(arrived){const movingGoal=guided&&['avenue','adornment','dance','moon'].includes(guide);if(movingGoal){if(!a.reached){a.reached=true;toast(copy.arrive+' 導航會隨目標同行。');}if(d<(guide==='adornment'?5.6:2.8)){guidePath=[];return {forward:0,right:0};}}else{approach=null;navFacing=Math.atan2(-dx,-dz);if(guided){guidePath=[];guideRepath=2;toast(item.asset==='Q01'?copy.arrive:copy.talk);}else if(item.asset==='Q01')openStudy(layout.zones.find(z=>z.id===item.questZone));else openChat(item);return null;}}
 a.repath-=dt;
 if(!a.path?.length||a.repath<=0){const reach=item.asset==='Q01'?2.6:2.0,to=guided?guideDestination(guide,p):[p[0]-dx/d*reach,p[2]-dz/d*reach];const avoid=navigationBlocker();a.path=playerNavigator.path([player.x,player.z],to,avoid);if(a.path.length){const raw=[[player.x,player.z],...a.path],smooth=[raw[0]];let k=0;while(k<raw.length-1){let best=k+1;for(let n=k+2;n<Math.min(raw.length,k+9);n++){const a=raw[k],b=raw[n],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.2);let clear=true;for(let j=1;j<=steps;j++)if(avoid(a[0]+(b[0]-a[0])*j/steps,a[1]+(b[1]-a[1])*j/steps)){clear=false;break;}if(clear)best=n;else break;}smooth.push(raw[best]);k=best;}a.path=smooth;}a.cursor=0;a.repath=1.2;}
 while(a.cursor<a.path.length&&Math.hypot(a.path[a.cursor][0]-player.x,a.path[a.cursor][1]-player.z)<.25)a.cursor++;
 if(guided)guidePath=[[player.x,player.z],...a.path.slice(a.cursor)];
 if(a.cursor>=a.path.length){a.path=null;return null;}const q=a.path[a.cursor],vx=q[0]-player.x,vz=q[1]-player.z,n=Math.hypot(vx,vz)||1;
 if(a.path.length>1&&a.cursor===0&&Math.hypot(a.path[0][0]-player.x,a.path[0][1]-player.z)<.8)a.cursor=1;
 const old=a.lastPosition;if(old&&Math.hypot(player.x-old[0],player.z-old[1])<.004)a.stuck+=dt;else a.stuck=0;a.lastPosition=[player.x,player.z];if(a.stuck>.55){a.repath=0;a.stuck=0;}
 const heading=pathHeading(a.path,a.cursor,[player.x,player.z]);if(heading!==null)yaw=steerYaw(yaw,heading,dt,{rate:.75,damping:1.7,dead:.025});
 return {forward:(-Math.sin(yaw)*vx-Math.cos(yaw)*vz)/n,right:(Math.cos(yaw)*vx-Math.sin(yaw)*vz)/n};
}

function updateInspection(){
  const z=layout.zones.reduce((best,z)=>Math.hypot(player.x-z.center[0],player.z-z.center[1])<Math.hypot(player.x-best.center[0],player.z-best.center[1])?z:best);
  document.body.dataset.playerPosition=[player.x,hero.position.y,player.z].map(v=>v.toFixed(3)).join(',');document.body.dataset.heroYaw=hero.rotation.y.toFixed(3);document.body.dataset.cameraYaw=yaw.toFixed(3);document.body.dataset.carriageDistance=vehicleDistance.toFixed(3);document.body.dataset.carriageSpeed=vehicleSpeed.toFixed(3);$('district').textContent=z.name;$('coordinates').textContent=`X ${player.x.toFixed(1)} · Y ${bridgeHeight(layout,player.x,player.z).toFixed(1)} · Z ${player.z.toFixed(1)}`;
  const activeId=activeObservation(records,endingComplete||alleyDiscovered),activeZone=layout.zones.find(q=>q.id===activeId);
  const point=activeZone&&questPoint(activeZone);
  const next=point&&Math.hypot(player.x-point[0],player.z-point[2])<(activeId==='adornment'?6:3.5)?activeZone:null;
  if(next!==nearest){nearest=next;inspectOpen=false;}
  const npc=nearestNPC();$('touch-observe').hidden=!nearest;$('touch-observe').textContent='記下見聞';$('inspect-title').textContent=nearest?nearest.name+(device==='desktop'?' · E 記下見聞':' · 點選記下見聞'):npc?npcName(npc)+(device==='desktop'?' · T 交談':' · 點選人物交談'):'自由閒逛';
  $('inspect-poem').textContent=nearest?nearest.poem:(device==='desktop'?'按 M 查看全城地圖，按 J 查看主線行程。':'點右上角地圖查看全城，點書冊查看主線行程。');
  $('inspect-intent').hidden=!inspectOpen;$('inspect-behavior').hidden=!inspectOpen;
  if(nearest){$('inspect-intent').textContent=nearest.intent;$('inspect-behavior').textContent='規劃行為：'+nearest.behavior;}
}
const mapCanvas=$('minimap'),ctx=mapCanvas.getContext('2d');
function miniMap(){
  const w=mapCanvas.width,h=mapCanvas.height,depth=layout.bounds.z[1]-layout.bounds.z[0];
  const s=Math.min(w/(cityWidth+16),h/(depth+16)),cz=(layout.bounds.z[0]+layout.bounds.z[1])/2;
  const at=(x,z)=>[w/2+(x-cityCenterX)*s,h/2+(z-cz)*s];ctx.clearRect(0,0,w,h);ctx.fillStyle='#e8ece3';ctx.fillRect(0,0,w,h);
  const river=at(layout.bounds.x[0],-9);ctx.fillStyle='#adc4c2';ctx.fillRect(river[0],river[1],cityWidth*s,18*s);
  ctx.strokeStyle='#d3b584';ctx.lineWidth=2;ctx.setLineDash([7,6]);ctx.beginPath();
  for(const [i,z] of layout.zones.entries()){const p=at(...z.node);i===0?ctx.moveTo(...p):ctx.lineTo(...p);}ctx.stroke();ctx.setLineDash([]);
  for(const item of layout.instances){if(!'BS'.includes(item.asset[0]))continue;const [x,,z]=item.position,[sx,,sz]=sizeOf(item),p=at(x-sx/2,z-sz/2);ctx.fillStyle='#87958b';ctx.fillRect(p[0],p[1],sx*s,sz*s);}
  for(const b of layout.bridges){const p=at(b.x-3.4,-10);ctx.fillStyle='#d3d9c8';ctx.fillRect(p[0],p[1],6.8*s,20*s);}
  ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  layout.zones.filter(z=>z.id===activeObservation(records,endingComplete||alleyDiscovered)).forEach((z,i)=>{const q=questPoint(z),p=at(q[0],q[2]);ctx.beginPath();ctx.arc(...p,11,0,Math.PI*2);ctx.fillStyle=records.has(z.id)||z.id==='alley'&&endingComplete?'#536e60':'#9e742f';ctx.fill();ctx.fillStyle='#fff';ctx.fillText(records.has(z.id)||z.id==='alley'&&endingComplete?'✓':z.id==='alley'?'?':'!',...p);});
  const p=at(player.x,player.z);ctx.save();ctx.translate(...p);ctx.rotate(-yaw);ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.closePath();ctx.fillStyle='#fff';ctx.strokeStyle='#244e39';ctx.lineWidth=2;ctx.fill();ctx.stroke();ctx.restore();
}
$('map-button').addEventListener('click',()=>questUI?.openMap());$('close-map').addEventListener('click',()=>setOverview(false));$('assets-button').addEventListener('click',openAssets);
$('asset-search').addEventListener('input',assetTable);document.querySelector('.close-dialog').addEventListener('click',()=>$('asset-dialog').close());
function labelsToggle(){showLabels=!showLabels;$('labels-button').setAttribute('aria-pressed',showLabels);$('labels-button').textContent='標籤：'+(showLabels?'開 L':'關 L');}
function pauseToggle(){paused=!paused;$('pause-button').setAttribute('aria-pressed',paused);$('pause-button').textContent=paused?'恢復人流 P':'暫停人流 P';}
function orientationToggle(){showOrientation=!showOrientation;$('orientation-button').setAttribute('aria-pressed',showOrientation);$('orientation-button').textContent='朝向：'+(showOrientation?'開 O':'關 O');}
$('orientation-button').addEventListener('click',orientationToggle);
$('labels-button').addEventListener('click',labelsToggle);$('pause-button').addEventListener('click',pauseToggle);
layout.zones.forEach((z,i)=>{const b=document.createElement('button');b.append(document.createTextNode(`${i+1}　${z.name}`));const s=document.createElement('span');s.textContent='定位至觀察路段';b.append(s);b.addEventListener('click',()=>{jumpZone(z);toast('已定位：'+z.name+'。可沿街繼續漫遊。');});$('zone-buttons').append(b);});
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();keys.clear();if($('welcome-dialog').open)closeWelcome();else if(questUI?.close()){}else if($('settings-dialog').open)gameUI?.closeSettings();else if($('journal-dialog').open)$('journal-dialog').close();else if($('asset-dialog').open)$('asset-dialog').close();else if($('story-dialog').open)$('story-close').click();else if($('npc-dialog').open)closeChat();else if(overview)setOverview(false);else if(started&&!endingActive)gameUI?.openSettings();return;}
  if($('welcome-dialog').open||$('settings-dialog').open||$('journal-dialog').open||$('asset-dialog').open)return;
  if(e.code==='KeyJ'&&overview){setOverview(false);}if(e.code==='KeyJ'&&started&&!endingActive&&!$('story-dialog').open&&!$('npc-dialog').open){e.preventDefault();questUI?.openQuest();return;}if(e.code==='KeyM'&&overview){setOverview(false);return;}if(e.code==='KeyM'&&started&&!endingActive&&!$('story-dialog').open&&!$('npc-dialog').open){e.preventDefault();questUI?.openMap();return;}
  if(questUI?.isOpen()||$('journal-dialog').open||$('settings-dialog').open||endingActive||e.target.matches('input,textarea')||$('asset-dialog').open||$('story-dialog').open||$('npc-dialog').open)return;
  if(['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();
  if(e.code==='KeyW'&&!e.repeat&&started){const now=performance.now();sprint=now-lastWPress<=speeds.doubleTapMs;lastWPress=now;}
  keys.add(e.code);if(e.repeat)return;
  if(!started)return;
  if(e.code==='KeyI')openAssets();if(e.code==='KeyL')labelsToggle();if(e.code==='KeyP')pauseToggle();if(e.code==='KeyO')orientationToggle();
  if(e.code==='KeyH')document.body.classList.toggle('hide-ui');
  if(e.code==='KeyR'){jump(layout.spawn[0],layout.spawn[2],layout.spawnYaw);selectedMarker.visible=false;}
  if(e.code==='KeyE')interact();if(e.code==='KeyT')talkNearby();
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyW')sprint=false;});window.addEventListener('blur',()=>{keys.clear();drag=null;sprint=false;lastWPress=-Infinity;});
canvas.addEventListener('pointerdown',()=>{if(device==='desktop'&&started&&!overview&&!endingActive){canvas.focus();lockDesktopLook();}});
document.addEventListener('mousemove',e=>{if(device!=='desktop'||!started||overview||endingActive||$('welcome-dialog').open||$('asset-dialog').open||$('story-dialog').open||$('npc-dialog').open||$('journal-dialog').open||$('settings-dialog').open||questUI?.isOpen())return;if(document.pointerLockElement!==canvas&&e.target!==canvas)return;document.body.dataset.freeLookEvents=String(Number(document.body.dataset.freeLookEvents||0)+1);navFacing=null;const sensitivity=Number(document.body.dataset.lookSensitivity||1);yaw-=(e.movementX||0)*.0024*sensitivity;pitch=THREE.MathUtils.clamp(pitch+(e.movementY||0)*.0019*sensitivity,-1.35,1.35);});
canvas.addEventListener('wheel',e=>{e.preventDefault();if(endingActive)return;if(overview){overviewCamera.zoom=THREE.MathUtils.clamp(overviewCamera.zoom-e.deltaY*.001,.6,1.5);overviewCamera.updateProjectionMatrix();}else {camera.fov=THREE.MathUtils.clamp(camera.fov+e.deltaY*.012,52,78);camera.updateProjectionMatrix();};},{passive:false});
function resize(){
  const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  const h=160;Object.assign(overviewCamera,{left:-h*camera.aspect/2,right:h*camera.aspect/2,top:h/2,bottom:-h/2});
  overviewCamera.zoom=1;overviewCamera.updateProjectionMatrix();overviewCamera.updateMatrixWorld();
  const points=[];
  for(const x of layout.bounds.x)for(const z of layout.bounds.z)points.push(new THREE.Vector3(x,0,z).project(overviewCamera));
  for(const item of layout.instances.filter(i=>i.asset.startsWith('B'))){const [x,y,z]=item.position;points.push(new THREE.Vector3(x,y+sizeOf(item)[1],z).project(overviewCamera));}
  const maxX=Math.max(...points.map(p=>Math.abs(p.x))),maxY=Math.max(...points.map(p=>Math.abs(p.y)));
  overviewCamera.zoom=.93/Math.max(maxX,maxY);overviewCamera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();cameraUpdate(.016,true);
$('loading').textContent='正在準備全城畫面……';const warmTarget=new THREE.WebGLRenderTarget(32,32);renderer.setRenderTarget(warmTarget);sun.shadow.needsUpdate=true;renderer.render(scene,overviewCamera);renderer.setRenderTarget(null);warmTarget.dispose();

$('loading').hidden=true;$('catalog-count').textContent=`${catalog.size} 項模型已載入，全城共有 ${layout.instances.length} 個擺位實例。`;
$('stats').textContent=`${catalog.size} 項正式資產 · 全城自由漫遊`;
window.addEventListener('keydown',e=>{if(!new URLSearchParams(location.search).has('qa')&&!document.body.classList.contains('debug-ui'))return;if(endingActive||!started||$('welcome-dialog').open||questUI?.isOpen()||$('settings-dialog').open||$('journal-dialog').open||$('asset-dialog').open||$('story-dialog').open||$('npc-dialog').open||e.target.matches('input,textarea'))return;const n=Number(e.key);if(n>=1&&n<=6){const z=layout.zones[n-1];jumpZone(z);toast('已定位：'+z.name);}});

let gameUI=null,questUI=null;
const soundscape=await createSoundscape({layout,getPosition:positionOf});
function showWelcome(){releaseDesktopLook();keys.clear();touchInput?.reset();$('welcome-controls').textContent=copy.interact+' '+copy.menus;$('welcome-dialog').showModal();}
function closeWelcome(){$('welcome-dialog').close();canvas.focus();lockDesktopLook();}
$('welcome-begin').onclick=closeWelcome;$('welcome-dialog').addEventListener('cancel',e=>{e.preventDefault();closeWelcome();});
const SAVE_KEY='linan-full-city-progress-v1'+(new URLSearchParams(location.search).has('qa')?'-qa':'');
function progressData(){return {version:1,player:{x:player.x,z:player.z,yaw},records:[...records],alleyDiscovered,endingComplete,chatTurns:[...chatTurns],elapsed};}
function saveProgress(){if(!started)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(progressData()));}catch{}}
async function resumeProgress(){let saved;try{saved=JSON.parse(localStorage.getItem(SAVE_KEY));}catch{}if(!saved||saved.version!==1)return false;records.clear();for(const id of saved.records||[])if(observationIds.includes(id))records.add(id);alleyDiscovered=!!saved.alleyDiscovered;const pendingFinal=finalStudyStartsReview('alley',records,alleyDiscovered)&&!saved.endingComplete;endingComplete=!!saved.endingComplete||pendingFinal;elapsed=Number(saved.elapsed)||0;chatTurns.clear();for(const [k,v] of saved.chatTurns||[])chatTurns.set(k,v);jump(saved.player?.x??layout.spawn[0],saved.player?.z??layout.spawn[2],saved.player?.yaw??layout.spawnYaw);await start();updateQuest();$('ending-revisit').hidden=!endingComplete;if(pendingFinal){saveProgress();await startEnding();}return true;}
gameUI=bindGameUI({THREE,renderer,formal,layout,onAudioSettings:soundscape.setSettings,start:async()=>{cancelGuide();records.clear();alleyDiscovered=false;endingComplete=false;chatTurns.clear();elapsed=0;jump(layout.spawn[0],layout.spawn[2],layout.spawnYaw);await start();updateQuest();saveProgress();if(started)showWelcome();},resume:resumeProgress,save:saveProgress,review:startEnding,goHome:()=>{if(started)saveProgress();started=false;keys.clear();document.body.dataset.playing='false';gameUI.showTitle();},captureScene:()=>{renderer.render(scene,overview?overviewCamera:camera);return canvas.toDataURL('image/webp',.65);},getState:()=>({records,alleyDiscovered,endingComplete}),resumeLook:lockDesktopLook,releaseLook:()=>{releaseDesktopLook();keys.clear();sprint=false;touchInput?.reset();},showMap:()=>questUI?.openMap()});
document.body.dataset.ready='true';document.body.dataset.formalAssets='92';hideLoading();

questUI=bindQuestUI({layout,showMap:()=>setOverview(true),getState:()=>({records,alleyDiscovered,endingComplete,guide,path:guidePath,target:guideTarget()||(currentGoal({records,alleyDiscovered,endingComplete})?questPoint(layout.zones.find(z=>z.id===currentGoal({records,alleyDiscovered,endingComplete}))):null),player,yaw}),onNavigate:beginGuide,onCancel:cancelGuide,releaseLook:()=>{releaseDesktopLook();keys.clear();touchInput?.reset();},resumeLook:lockDesktopLook});
$('map-view-close').onclick=()=>setOverview(false);$('map-view-go').onclick=()=>{setOverview(false);const id=currentGoal({records,alleyDiscovered,endingComplete});if(id)beginGuide(id);};
$('book-button').onclick=()=>questUI.openQuest();$('map-hud-button').onclick=()=>questUI.openMap();

const overlapSeen=new Set();
const prototypesCount=()=>Number(document.body.dataset.loadedAssetTypes||0);
let perfWindow=performance.now(),perfFrames=0,perfWork=0,perfSamples=[];
let uiNext=0,mapNext=0,orientationNext=0;
let saveAt=0,shadowAt=0;
function frame(now){
  const workStart=performance.now();pathBudget=1;
  const dt=Math.min((now-lastTime)/1000,.05);lastTime=now;
  if(started)bridgeFlow.begin(npcItems.map(i=>{const p=positionOf(i);return {id:i.instance,x:p[0],z:p[2]};}),{player,vehicleDistance,vehicleSpeed});
  if(started&&document.body.dataset.loading!=='true'&&!questUI?.isOpen()&&!endingActive&&!$('journal-dialog').open&&!$('settings-dialog').open&&!$('asset-dialog').open&&!$('story-dialog').open&&!$('npc-dialog').open&&!$('welcome-dialog').open){if(!paused)elapsed+=dt;if(!overview)move(dt);const peopleAt=performance.now();if(!$('npc-dialog').open&&!$('story-dialog').open)animatePeople(dt);$('performance-status').dataset.peopleMs=(performance.now()-peopleAt).toFixed(2);cameraUpdate(dt);}
  if(chatContext)cameraUpdate(dt);
  if(endingActive){if(!endingAudio.paused&&!endingFinished){elapsed+=dt;const saved=paused;paused=false;animatePeople(dt);paused=saved;}updateEnding(dt);}
  if(selected){const item=instances.get(selected),p=positionOf(item),d=sizeOf(item);selectedMarker.position.set(p[0],p[1]+d[1]/2,p[2]);const g=worldGroups.get(item.instance);if(g)g.getWorldQuaternion(selectedMarker.quaternion);else selectedMarker.rotation.set(0,item.yaw||0,0);}
  updateQuestMarkers();if(started){updateGuide(dt);questUI?.update(now);}
  if(now>=uiNext){updateInspection();updateLabels();updateCallouts();uiNext=now+100;}
  if(now>=orientationNext){updateOrientation();orientationNext=now+66;}
  if(now>=mapNext&&!endingActive&&!overview){miniMap();mapNext=now+160;}
  updateFireworks(endingActive?endingAudio.currentTime-12.7:elapsed);dynamicBatches.update();
  const modalPaused=$('welcome-dialog').open||!!chatContext||$('story-dialog').open||$('journal-dialog').open||$('settings-dialog').open||questUI?.isOpen();
  if(started||endingActive)formal.update(dt,elapsed,{player,hero,running:sprint||touchInput?.state.run,paused:paused||modalPaused||overview,chat:chatContext?.item.instance,overview,camera:overview?overviewCamera:camera,vehicleSpeed,vehicleDistance,cinema:endingActive});
  if(activeStory?.zone==='moon')moonObservationView();
  if(started||endingActive){if(overview){const id=currentGoal({records,alleyDiscovered,endingComplete});cityMap.update({player,yaw,target:id?questPoint(layout.zones.find(z=>z.id===id)):null,name:id?layout.zones.find(z=>z.id===id).name:null},overviewCamera);renderer.render(cityMap.scene,overviewCamera);}else renderer.render(scene,camera);if(started&&!endingActive&&now>saveAt){saveProgress();saveAt=now+5000;}if(now>shadowAt){sun.position.set(player.x-18,35,player.z+18);sun.target.position.set(player.x,0,player.z);sun.target.updateMatrixWorld();sun.shadow.needsUpdate=true;shadowAt=now+1600;}}
  document.body.classList.toggle('ui-pointer',!started||inputBlocked());document.body.dataset.pointerHidden=String(device==='desktop'&&started&&!inputBlocked());
  soundscape.update(dt,{playing:started,cinema:endingActive,quiet:!!chatContext||$('story-dialog').open||$('welcome-dialog').open||$('journal-dialog').open||questUI?.isOpen()||overview,narrating:!$('poem-audio').paused,listener:camera.position.toArray(),yaw,vehicleSpeed,taskOf:item=>worldGroups.get(item.instance)?.userData.task||item.behavior?.task||'',speechAllowed:false});
  gameUI?.update(dt,started||endingActive,{district:$('district').textContent,inspect:$('inspect-title').textContent,records,alleyDiscovered,endingComplete});
  perfFrames++;const work=performance.now()-workStart;perfWork+=work;perfSamples.push(work);
  if(now-perfWindow>=1000){const sorted=perfSamples.toSorted((a,b)=>a-b),stats={fps:Math.round(perfFrames*1000/(now-perfWindow)),cpuMs:Number((perfWork/perfFrames).toFixed(1)),p95Ms:Number(sorted[Math.floor(sorted.length*.95)].toFixed(1)),drawCalls:renderer.info.render.calls,dynamicParts:dynamicBatches.partCount,dynamicBatches:dynamicBatches.batchCount,triangles:renderer.info.render.triangles,dpr:renderer.getPixelRatio(),textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,loadedAssets:prototypesCount(),mountedInstances:Number(document.body.dataset.mountedInstances||0)};$('performance-status').textContent=`${stats.fps} FPS · 每幀 ${stats.cpuMs} ms · 繪製 ${stats.drawCalls} 次`;for(const [k,v] of Object.entries(stats))$('performance-status').dataset[k]=v;const crowd=npcItems.map(i=>({id:i.instance,p:positionOf(i),r:npcRadius(i),task:worldGroups.get(i.instance).userData.task||i.behavior?.task}));$('performance-status').dataset.crowd=JSON.stringify(crowd);const touching=[];for(let a=0;a<crowd.length;a++)for(let b=a+1;b<crowd.length;b++)if(Math.abs(crowd[a].p[1]-crowd[b].p[1])<.6&&Math.hypot(crowd[a].p[0]-crowd[b].p[0],crowd[a].p[2]-crowd[b].p[2])<crowd[a].r+crowd[b].r-.025)touching.push([crowd[a].id,crowd[b].id]);$('performance-status').dataset.bridgeCounts=JSON.stringify(bridgeFlow.counts());$('performance-status').dataset.walkerProgress=JSON.stringify(walkers.map(a=>({id:a.item.instance,travel:+a.travel.toFixed(1),visits:a.visits,bridge:a.bridgeX})));$('performance-status').dataset.overlaps=JSON.stringify(touching);for(const pair of touching)overlapSeen.add(pair.join('|'));$('performance-status').dataset.overlapHistory=JSON.stringify([...overlapSeen]);if(parent!==window)parent.postMessage({type:'linan-preview',stats,device,player:document.body.dataset.playerPosition,cameraYaw:document.body.dataset.cameraYaw,cameraMode:document.body.dataset.cameraMode,cameraPitch:pitch,touchStrength:touchInput?.state.strength||0,touchRunning:touchInput?.state.run||false,touchRegion:document.body.dataset.touchRegion||'',touchPeakStrength:Number(document.body.dataset.touchPeakStrength||0),touchRunEvents:Number(document.body.dataset.touchRunEvents||0),touchWalkEvents:Number(document.body.dataset.touchWalkEvents||0),guide:guide||'',navigationMode:document.body.dataset.navigationMode,quest:document.body.dataset.activeQuest,overlaps:touching,carriageDistance:vehicleDistance,carriageSpeed:vehicleSpeed},location.origin);perfWindow=now;perfFrames=0;perfWork=0;perfSamples=[];}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);


