import {stoneRoadMaterial} from './stone-road.js?v=20261101-45';
import * as T from 'three';
import {GLTFLoader} from './GLTFLoader.js';
import {MeshoptDecoder} from './utils/meshopt_decoder.module.js';
import {clone as cloneSkinned} from './utils/SkeletonUtils.js';
import {chooseActorClip,clipSpeed} from './actor-actions.js?v=20261101-45';
import {bridgeHeight} from './spatial.js?v=20261101-45';

export async function buildFormalWorld({scene,layout,groups,renderer,device,onProgress}){
 const assets=await fetch('./assets.json?v=20261101-45').then(r=>r.json()),manager=new T.LoadingManager(),loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
 const prototypes=new Map(),seatedPrototypes=new Map(),actors=[],attachments=[],staticEntries=[],dynamicEntries=[],batchMeshes=[],mounted=new Map(),pendingAssets=new Map();
 const heldOwners=new Set(layout.instances.filter(i=>i.heldBy).map(i=>i.heldBy));
 const isPhone=device==='iphone',range=isPhone?48:device==='ipad'?64:90,loadRadius=isPhone?32:device==='ipad'?38:44,unloadRadius=loadRadius+18;
 const titleIds=['C07','C05','C10','C08','C06','V04','L08'],pinned=new Set(titleIds);let wallPreview,loaded=0;const fetched=new Set();
 const omitted=new Set(['E01','E09','C01']);
 const renderable=i=>!i.renderedByHost&&!omitted.has(i.asset)&&!(i.asset==='E06'&&i.bridge!==undefined)&&!(i.asset==='V02'&&i.mountedOn);
 const itemKey=i=>i.asset==='E07'?'wall':i.asset+(i.behavior?.kind==='picnic'?'-seated':'');
 function setup(root,id){root.traverse(o=>{
  if(!o.isMesh)return;
  const old=o.material,options={map:old.map,normalMap:id.startsWith('C')?null:old.normalMap,roughnessMap:old.roughnessMap,
   metalnessMap:old.metalnessMap,aoMap:id.startsWith('C')?null:old.aoMap,color:old.color,roughness:old.roughness,metalness:0,side:old.side,vertexColors:old.vertexColors};
  o.material=new T.MeshStandardMaterial(options);o.frustumCulled=!o.isSkinnedMesh;o.castShadow=/^[BSV]/.test(id);o.receiveShadow=!id.startsWith('C');if(id.startsWith('C')){o.material.emissive.copy(old.color);o.material.emissiveMap=old.map;o.material.emissiveIntensity=.22;o.material.roughness=.95;}
  if(id.startsWith('L')){o.material.emissive.set('#ffb35b');o.material.emissiveMap=old.map;o.material.emissiveIntensity=id==='L08'?1.9:1.2;}
  if(id==='Q01'){o.material.emissive.set('#b47a1d');o.material.emissiveIntensity=.4;}
 });}

 async function ensureAsset(key){
  if(key==='wall'&&wallPreview||key.endsWith('-seated')&&seatedPrototypes.has(key.slice(0,3))||prototypes.has(key))return;
  if(pendingAssets.has(key))return pendingAssets.get(key);
  const task=(async()=>{const id=key.slice(0,3),url=key==='wall'?'./environment/city-wall-preview.glb':key.endsWith('-seated')?'./models/'+key+'.glb':assets[key].url;
   // GLB content revisions are independent of UI/code cache revisions.
   const gltf=await loader.loadAsync(url+'?v='+(assets[id]?.revision||'20261025-40'));setup(gltf.scene,id);
   if(key==='wall')wallPreview=gltf;else if(key.endsWith('-seated')){gltf.animations[0].name=id+'_SitPicnic';seatedPrototypes.set(id,gltf);}else prototypes.set(key,gltf);
   loaded++;fetched.add(key);document.body.dataset.assetFetchHistory=JSON.stringify([...fetched]);document.body.dataset.loadedAssetTypes=String(prototypes.size+seatedPrototypes.size);return gltf;
  })();pendingAssets.set(key,task);try{return await task;}finally{pendingAssets.delete(key);}
 }
 let bootReady;const bootDone=new Promise(r=>bootReady=r);manager.onLoad=()=>bootReady();manager.itemStart('__boot__');
 for(let n=0;n<titleIds.length;n++){await ensureAsset(titleIds[n]);onProgress?.(n+1,titleIds.length+2);}
 function rootFor(item){let root=groups.get(item.instance);if(!root){root=new T.Group();root.position.fromArray(item.position);root.rotation.y=item.yaw||0;root.userData.instance=item.instance;groups.set(item.instance,root);scene.add(root);}return root;}
 function model(id,seated=false){return cloneSkinned((seated?seatedPrototypes:prototypes).get(id).scene);}
 function applyScale(object,item){
  const d=assets[item.asset].dimensions,s=item.size,id=item.asset;
  if(id.startsWith('C')||id.startsWith('B')||id.startsWith('N')){if(s){const factor=s[0]/d[0];object.scale.setScalar(factor);if(id.startsWith('N'))object.scale.setScalar(s[1]/d[1]);}}
  else if(s)object.scale.set(s[0]/d[0],s[1]/d[1],s[2]/d[2]);
  if(id==='B08')object.scale.set(1,.55,6/d[2]);
  if(id==='B13')object.scale.set(1,1,1);
  if(id==='P01'){object.scale.setScalar(1);object.rotation.y=Math.PI/2;}
  if(id==='V01'||id==='V03')object.scale.setScalar(1);
  if(id==='V04'||id==='V05')object.scale.set(1,1,1);
  if(id==='L09')object.scale.setScalar(1);
  if(id==='L10'||id==='L11')object.scale.setScalar(1);
 }
 function mount(item){
  const root=rootFor(item),id=item.asset;
  if(!renderable(item)||mounted.has(item.instance))return;
  let object=id==='E07'?wallPreview.scene.clone(true):model(id,item.behavior?.kind==='picnic');applyScale(object,item);if(id==='E07')object.scale.set(item.size[0]/8,1,1);if(['E04','E05'].includes(id)&&item.size){object=new T.Group();const width=item.size[0],count=Math.ceil(width/assets[id].dimensions[0]),part=width/count;for(let k=0;k<count;k++){const unit=model(id);unit.scale.set(part/assets[id].dimensions[0],item.size[1]/assets[id].dimensions[1],item.size[2]/assets[id].dimensions[2]);unit.position.x=-width/2+(k+.5)*part;object.add(unit);}}root.add(object);root.userData.model=object;object.userData.asset=id;
  if(id==='L09')root.position.y=(item.localOffset?.[1]??item.position[1])+1.05;
  if(id==='C15')root.position.set(0,.03,-.28);
  if(id==='V03')root.position.z=-3.0;
  if(id==='E11')object.position.y=-4.7; // The pier deck, not its pile tips, is at quay height.
  if(id==='L05'&&item.motion?.kind!=='lotus')object.position.y=-.12;
  if(id==='V04'||id==='V05')object.position.y=-.35;
  if(id.startsWith('C')||id==='V01'||id==='V03'){
   const mixer=new T.AnimationMixer(object),actions=new Map();
   for(const clip of (item.behavior?.kind==='picnic'?seatedPrototypes:prototypes).get(id).animations)actions.set(clip.name.replace(id+'_',''),mixer.clipAction(clip));
   const entry={item,root,object,mixer,actions,clip:'',previous:new T.Vector3(),lastPosition:null,pending:0,time:0,held:heldOwners.has(item.instance),heldTypes:layout.instances.filter(i=>i.heldBy===item.instance).map(i=>i.asset)};
   actors.push(entry);root.userData.actor=entry;switchClip(entry,id==='V03'?'HorseIdle':id==='V01'?'WheelRoll':chooseActorClip(item,{held:entry.held}));
   const action=actions.get(entry.clip);if(action)action.time=(actors.length*.417)%action.getClip().duration;
   if(id.startsWith('C')){const hand=object.getObjectByName('handR');if(hand){const food=new T.Mesh(new T.SphereGeometry(.05,8,6),new T.MeshStandardMaterial({color:'#efd6ad',roughness:1}));hand.add(food);food.position.set(0,.035,0);food.visible=false;entry.food=food;}}
  }else{
   const dynamic=!!item.motion||!!item.heldBy||!!item.mountedOn||id==='Q01';
   object.updateMatrixWorld(true);object.traverse(mesh=>{if(mesh.isMesh)(dynamic?dynamicEntries:staticEntries).push({mesh,root,item});});
  }
  mounted.set(item.instance,{item,root,object});
 }
 function switchClip(actor,name){
  if(actor.clip===name)return;const next=actor.actions.get(name)||actor.actions.get('Idle');if(!next)return;
  const previous=actor.actions.get(actor.clip);next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
  if(previous)previous.crossFadeTo(next,.22,false);actor.clip=name;
 }
 function bindHands(){
 for(const item of layout.instances.filter(i=>i.heldBy||i.socket==='hairOrnament')){
  const owner=groups.get(item.heldBy||item.mountedOn),prop=groups.get(item.instance),actor=owner?.userData.actor;
  if(!mounted.has(item.instance)||!actor||!prop||item.assembly||item.socket==='poleTop')continue;
  if(item.socket==='hairOrnament'){const head=actor.object.getObjectByName('head');if(!head)continue;actor.mixer.update(0);scene.updateMatrixWorld(true);const anchor=new T.Group();head.add(anchor);const point=owner.localToWorld(new T.Vector3(...item.localOffset));anchor.position.copy(head.worldToLocal(point));anchor.quaternion.copy(head.getWorldQuaternion(new T.Quaternion()).invert().multiply(owner.getWorldQuaternion(new T.Quaternion())));prop.position.set(0,0,0);prop.rotation.set(0,0,.18);anchor.add(prop);attachments.push({item,anchor,hand:head,kind:'head'});continue;}
  const left=/left/i.test(item.socket||''),suffix=left?'L':'R';const hand=actor.object.getObjectByName('hand'+suffix)||actor.object.getObjectByName('hand.'+suffix);if(!hand)continue;
  actor.mixer.update(0);scene.updateMatrixWorld(true);const anchor=new T.Group();hand.add(anchor);anchor.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert().multiply(owner.getWorldQuaternion(new T.Quaternion())));anchor.name='socket_'+item.instance;
  const d=assets[item.asset].dimensions,s=item.size,scale=prop.userData.model?.scale;
  const h=d[1]*(scale?.y??1);
  if(item.asset.startsWith('L')){anchor.position.set(0,.035,0);prop.position.set(0,-h,0);}
  else if(item.asset==='P12'){prop.position.set(.14,0,0);}
  else if(item.asset==='P16')prop.position.set(0,.88-assets[actor.item.asset].dimensions[1]*.59,0);
  else if(item.asset==='P13')prop.position.set(0,0,0);
  else prop.position.set(0,-Math.min(h,.12),0);
  prop.rotation.set(0,item.localYaw||0,0);anchor.add(prop);attachments.push({item,anchor,hand});
 }
 }
 function batch(entries,dynamic){
  const buckets=new Map();for(const entry of entries){const {mesh,root,item}=entry;if(mesh.isSkinnedMesh)continue;
   const cell=dynamic?'moving':Math.floor(item.position[0]/22)+','+Math.floor(item.position[2]/22);
   const key=item.asset+'|'+mesh.geometry.uuid+'|'+cell;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(entry);
  }
  for(const list of buckets.values()){
   const first=list[0].mesh,inst=new T.InstancedMesh(first.geometry,first.material,list.length);
   inst.castShadow=first.castShadow;inst.receiveShadow=true;inst.frustumCulled=!dynamic;if(dynamic)inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
   list.forEach((e,i)=>{inst.setMatrixAt(i,e.mesh.matrixWorld);e.mesh.layers.set(1);});inst.computeBoundingSphere();scene.add(inst);
   batchMeshes.push({mesh:inst,list,dynamic});
  }
 }
 const road=await buildRoad(scene,layout,manager),environment=await buildEnvironment(scene,layout,device,manager);
 // Lanterns have physical timber supports; moving/handheld lanterns use their owners.
 const supportMaterial=new T.MeshStandardMaterial({color:'#422d1e',roughness:1});const beamGeo=new T.CylinderGeometry(1,1,1,5),supportTransforms=[];
 function support(a,b,r){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),delta=bb.clone().sub(aa);supportTransforms.push(new T.Matrix4().compose(aa.add(bb).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize()),new T.Vector3(r,delta.length(),r)));}
 for(const item of layout.instances.filter(i=>['L01','L02','L06','L07'].includes(i.asset)&&!i.heldBy&&!i.mountedOn)){
  const p=item.position,h=item.size?.[1]||assets[item.asset].dimensions[1],top=p[1]+h;
  const closest=layout.instances.filter(i=>/^[BN]/.test(i.asset)).sort((a,b)=>Math.hypot(a.position[0]-p[0],a.position[2]-p[2])-Math.hypot(b.position[0]-p[0],b.position[2]-p[2]))[0];
  const dx=closest?Math.sign(closest.position[0]-p[0])||1:1,anchor=[p[0]+dx*.75,top+.13,p[2]];
  support([p[0],top,p[2]],anchor,.012);support([anchor[0],.01,anchor[2]],anchor,.037);
 }
 const supports=new T.InstancedMesh(beamGeo,supportMaterial,supportTransforms.length);supportTransforms.forEach((m,i)=>supports.setMatrixAt(i,m));supports.computeBoundingSphere();scene.add(supports);
 // Connected shafts and reins follow the cart, including pitch differences over bridges.
 const wagon=groups.get('V01-001'),shafts=[],reins=[];
 function connector(r){const mesh=new T.Mesh(new T.CylinderGeometry(r,r,1,6),supportMaterial);wagon.add(mesh);return mesh;}
 for(let i=0;i<2;i++){shafts.push(connector(.025));reins.push(connector(.014));}
 function stretch(o,a,b){const d=b.clone().sub(a);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());o.scale.set(1,d.length(),1);}
 // Cloth overlap sleeves cover generated dragon end profiles throughout articulation.
 const dragonParts=layout.instances.filter(i=>i.assembly).sort((a,b)=>a.assembly.index-b.assembly.index),cuffs=[];
 const cloth=new T.MeshStandardMaterial({color:'#a62d13',roughness:.9});
 for(let n=0;n<6;n++){const sleeve=new T.Mesh(new T.SphereGeometry(.46,12,8),cloth);sleeve.scale.set(1,1,.48);scene.add(sleeve);cuffs.push(sleeve);}
 const neck=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:'#edb45d',emissive:'#d77e28',emissiveIntensity:.35,roughness:.9}));scene.add(neck);let neckFrame=0;
 const lights=Array.from({length:isPhone?3:5},()=>{const l=new T.PointLight('#ffb15c',20,11,2);scene.add(l);return l;});
 const glowPositions=layout.instances.filter(i=>['L01','L02'].includes(i.asset)&&!i.heldBy&&!i.motion).map(i=>i.position);
 let lightTimer=0;

 const faceFill=new T.PointLight('#ffe6c4',3.5,7,2);scene.add(faceFill);
 manager.itemEnd('__boot__');await bootDone;onProgress?.(titleIds.length+2,titleIds.length+2);
 function detachHands(){for(const a of attachments){const prop=groups.get(a.item.instance),owner=groups.get(a.item.heldBy||a.item.mountedOn);owner.add(prop);prop.position.fromArray(a.item.localOffset);prop.rotation.set(0,a.item.localYaw||0,0);a.anchor.removeFromParent();}attachments.length=0;}
 function unmount(entry){
  const actor=entry.root.userData.actor;if(actor){actor.mixer.stopAllAction();actor.mixer.uncacheRoot(actor.object);actors.splice(actors.indexOf(actor),1);delete entry.root.userData.actor;actor.food?.geometry.dispose();actor.food?.material.dispose();}
  entry.object.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});entry.object.removeFromParent();delete entry.root.userData.model;
  for(const list of [staticEntries,dynamicEntries])for(let n=list.length-1;n>=0;n--)if(list[n].item===entry.item)list.splice(n,1);
  mounted.delete(entry.item.instance);
 }
 function rebuildBatches(){for(const b of batchMeshes){b.mesh.removeFromParent();b.mesh.dispose();}batchMeshes.length=0;scene.updateMatrixWorld(true);batch(staticEntries,false);batch(dynamicEntries,true);}
 function disposePrototype(gltf){const materials=new Set(),geometries=new Set(),textures=new Set();gltf.scene.traverse(o=>{if(!o.isMesh)return;geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const t of textures){t.dispose();t.source?.data?.close?.();}for(const m of materials)m.dispose();for(const g of geometries)g.dispose();}
 function releaseUnused(){const used=new Set([...mounted.values()].map(e=>itemKey(e.item)));for(const [key,gltf] of prototypes)if(!pinned.has(key)&&!used.has(key)){disposePrototype(gltf);prototypes.delete(key);}for(const [id,gltf] of seatedPrototypes)if(!used.has(id+'-seated')){disposePrototype(gltf);seatedPrototypes.delete(id);}}
 const worldPosition=new T.Vector3();function position(item){const g=groups.get(item.instance);g.getWorldPosition(worldPosition);return [worldPosition.x,worldPosition.z];}
 let job=null,lastCentre=null,nextPlan=0,wide=false,lastAll=false,lastState=null;const readyCache=new Map();
 function wantedAt(x,z,all=false){const wanted=new Set();for(const item of layout.instances){if(!renderable(item))continue;const [px,pz]=position(item),r=Math.max(...(item.size||[1,1,1]))*.5;const global=item.asset==='L08'||item.asset==='E07'||item.asset==='B11'||item.asset==='Q01';if(all||global||Math.hypot(px-x,pz-z)<loadRadius+Math.min(r,12))wanted.add(item.instance);}
  let more=true;while(more){more=false;for(const item of layout.instances){const parent=item.heldBy||item.mountedOn;if(parent&&(wanted.has(parent)||wanted.has(item.instance))){for(const id of [parent,item.instance])if(!wanted.has(id)&&renderable(layout.instances.find(i=>i.instance===id))){wanted.add(id);more=true;}}}}
  return wanted;
 }
 async function ensureAround(x,z,{all=wide,onProgress:progress}={}){
  if(job){await job;return ensureAround(x,z,{all,onProgress:progress});}
  const desired=wantedAt(x,z,all),keys=[...new Set(layout.instances.filter(i=>desired.has(i.instance)).map(itemKey))];let done=0;
  job=(async()=>{
   for(let n=0;n<keys.length;n+=2)await Promise.all(keys.slice(n,n+2).map(async key=>{await ensureAsset(key);progress?.(++done,keys.length+1);}));
   const changed=[...desired].some(id=>!mounted.has(id))||[...mounted.values()].some(e=>{const [px,pz]=position(e.item);return !desired.has(e.item.instance)&&!all&&Math.hypot(px-x,pz-z)>unloadRadius;});if(!changed){lastCentre={x,z};lastAll=all;return;}
   let count=0;
   for(const item of layout.instances)if(desired.has(item.instance)&&!mounted.has(item.instance)){mount(item);if(++count%64===0)await new Promise(requestAnimationFrame);}
   detachHands();
   for(const entry of [...mounted.values()]){const [px,pz]=position(entry.item);if(!desired.has(entry.item.instance)&&!all&&Math.hypot(px-x,pz-z)>unloadRadius)unmount(entry);}
   bindHands();rebuildBatches();releaseUnused();readyCache.clear();lastCentre={x,z};lastAll=all;document.body.dataset.mountedInstances=String(mounted.size);document.body.dataset.loadedAssetTypes=String(prototypes.size+seatedPrototypes.size);document.body.dataset.streamCentre=x.toFixed(1)+','+z.toFixed(1);progress?.(keys.length+1,keys.length+1);
  })();document.body.dataset.streaming='true';try{await job;}catch(error){document.body.dataset.streamError=error.message;console.error(error);throw error;}finally{job=null;document.body.dataset.streaming='false';}
 }
 function streamTick(state){lastState=state;if(!job&&(performance.now()>nextPlan)){nextPlan=performance.now()+1600;const x=state.player.x,z=state.player.z;if(!wide||!lastAll)ensureAround(x,z).catch(()=>{});}}
 function canEnter(x,z){const key=Math.floor(x/5)+','+Math.floor(z/5);if(readyCache.has(key))return readyCache.get(key);const okay=layout.instances.every(i=>{if(!renderable(i)||!['B','S','N'].includes(i.asset[0]))return true;const [px,pz]=position(i);return Math.hypot(px-x,pz-z)>13||mounted.has(i.instance);});readyCache.set(key,okay);return okay;}
 async function setWideView(value,progress){wide=value;if(value)await ensureAround(lastState?.player.x??layout.spawn[0],lastState?.player.z??layout.spawn[2],{all:true,onProgress:progress});else {lastCentre=null;lastAll=false;}}
 const p=new T.Vector3(),q=new T.Vector3(),forward=new T.Vector3(),matrix=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere();
 function update(dt,time,state){
  streamTick(state);lightTimer-=dt;scene.updateMatrixWorld();state.camera.updateMatrixWorld();frustum.setFromProjectionMatrix(matrix.multiplyMatrices(state.camera.projectionMatrix,state.camera.matrixWorldInverse));
  for(const actor of actors){
   const {root,object,item}=actor;root.getWorldPosition(p);const d=Math.hypot(p.x-state.camera.position.x,p.z-state.camera.position.z);sphere.center.copy(p).add(new T.Vector3(0,1,0));sphere.radius=item.asset.startsWith('V')?4:2;
   const visible=item.asset==='C01'||d<(state.cinema?120:range)&&frustum.intersectsSphere(sphere);object.visible=visible;
   let speed=actor.lastPosition?p.distanceTo(actor.lastPosition)/Math.max(dt,.001):0;
   actor.lastPosition??=p.clone();actor.lastPosition.copy(p);actor.pending+=dt;
   if(!visible)continue;
   object.traverse(o=>{if(o.isMesh){o.castShadow=!item.asset.startsWith('C')&&d<24;if(o.morphTargetDictionary?.KneelingRobe!==undefined){const n=o.morphTargetDictionary.KneelingRobe;o.morphTargetInfluences[n]=T.MathUtils.damp(o.morphTargetInfluences[n]||0,actor.clip==='SitPicnic'?1:0,18,dt);}}});
   if(item.asset==='V01'){
    actor.mixer.setTime(state.vehicleDistance/(Math.PI*2*.455)*32/24);
   }else if(item.asset==='V03'){
    switchClip(actor,state.vehicleSpeed>.08?'HorseWalk':'HorseIdle');actor.actions.get(actor.clip)?.setEffectiveTimeScale(Math.max(.4,state.vehicleSpeed/1.8));
    actor.mixer.update(state.paused?0:actor.pending);
   }else{
    if(state.paused)speed=0;let clip=chooseActorClip(item,{speed,running:item.asset==='C01'&&state.running,talking:state.chat===item.instance||state.chat&&item.asset==='C01',held:actor.held,task:root.userData.task||''});if(speed<.12&&actor.heldTypes.includes('P06')&&item.behavior?.kind!=='picnic'&&!state.chat)clip='Drink';
    switchClip(actor,clip);actor.actions.get(actor.clip)?.setEffectiveTimeScale(clipSpeed(clip,speed,{height:assets[item.asset].dimensions[1]*object.scale.y,duration:actor.actions.get(actor.clip)?.getClip().duration}));
    if(d<22||actor.pending>.08)actor.mixer.update(state.paused&&!(state.chat===item.instance||state.chat&&item.asset==='C01')?0:actor.pending);else continue;
   }
   
   if(state.chat===item.instance&&item.asset!=='C01'){const head=object.getObjectByName('head');if(head){const targetYaw=Math.atan2(p.x-state.player.x,p.z-state.player.z),front=new T.Vector3(0,0,-1).applyQuaternion(root.getWorldQuaternion(new T.Quaternion())),baseYaw=Math.atan2(-front.x,-front.z),delta=Math.atan2(Math.sin(targetYaw-baseYaw),Math.cos(targetYaw-baseYaw));head.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),T.MathUtils.clamp(delta,-.65,.65)));}}
   if(item.socialGroup?.id==='four-maidens'&&actor.clip==='Walk'){const head=object.getObjectByName('head'),fore=object.getObjectByName('forearmR');if(head)head.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.sin(time*.85+item.socialGroup.index)*.12));if(fore)fore.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.max(0,Math.sin(time*1.15+item.socialGroup.index))*.10));}
   if(actor.food)actor.food.visible=['Eat','SitPicnic','SellFood'].includes(actor.clip);
   actor.pending=0;
  }
  scene.updateMatrixWorld();
  for(const attachment of attachments){if(attachment.kind==='head')continue;if(attachment.item.asset.startsWith('L')){const prop=groups.get(attachment.item.instance),parent=prop.parent,h=assets[attachment.item.asset].dimensions[1]*prop.userData.model.scale.y;attachment.hand.getWorldPosition(p);p.y+=.025-h;prop.position.copy(parent.worldToLocal(p));const owner=groups.get(attachment.item.heldBy);prop.quaternion.copy(parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(owner.getWorldQuaternion(new T.Quaternion())));prop.updateWorldMatrix(false,true);continue;}if(!['P12','P16'].includes(attachment.item.asset))continue;const owner=groups.get(attachment.item.heldBy),actor=owner.userData.actor,left=actor.object.getObjectByName('handL'),right=actor.object.getObjectByName('handR'),prop=groups.get(attachment.item.instance);if(!left||!right)continue;left.getWorldPosition(p);right.getWorldPosition(q);const worldQ=new T.Quaternion();if(attachment.item.asset==='P12'){const axis=p.clone().sub(q).normalize();worldQ.setFromUnitVectors(new T.Vector3(1,0,0),axis);p.add(q).multiplyScalar(.5);}else{const carried=layout.instances.find(i=>i.heldBy===attachment.item.heldBy&&['L03','L09','L10','L11'].includes(i.asset));const tip=carried?groups.get(carried.instance).localToWorld(new T.Vector3(0,carried.asset==='L09'?.03:carried.asset==='L03'?assets.L03.dimensions[1]*.4:.06,carried.asset==='L09'?.28:0)):p;const up=tip.clone().sub(q).normalize();if(carried){const targetHeight=q.distanceTo(tip)+.18;prop.userData.model.scale.y=targetHeight/assets.P16.dimensions[1];}worldQ.setFromUnitVectors(new T.Vector3(0,1,0),up);p.copy(q).addScaledVector(up,-.18);}const parent=prop.parent;prop.position.copy(parent.worldToLocal(p));prop.quaternion.copy(parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldQ));prop.updateWorldMatrix(false,true);}
  for(const b of batchMeshes){
   if(!b.dynamic){const centre=b.mesh.boundingSphere?.center;b.mesh.visible=state.overview||state.cinema||!centre||Math.hypot(centre.x-state.camera.position.x,centre.z-state.camera.position.z)<range+b.mesh.boundingSphere.radius;continue;}
   let n=0;for(const e of b.list){let visible=true;for(let parent=e.mesh;parent&&parent!==scene;parent=parent.parent)if(!parent.visible){visible=false;break;}if(!visible)continue;if(!e.mesh.geometry.boundingSphere)e.mesh.geometry.computeBoundingSphere();sphere.copy(e.mesh.geometry.boundingSphere).applyMatrix4(e.mesh.matrixWorld);if(!frustum.intersectsSphere(sphere))continue;b.mesh.setMatrixAt(n++,e.mesh.matrixWorld);}b.mesh.count=n;b.mesh.instanceMatrix.needsUpdate=true;
  }
  const horse=groups.get('V03-001'),lift=horse.position.y;
  for(let n=0;n<2;n++){const s=n?1:-1;stretch(shafts[n],new T.Vector3(s*.30,.59,-2.55),new T.Vector3(s*.30,.80+lift,-2.90));const driver=groups.get('C15-001')?.userData.actor,palm=driver?.object.getObjectByName(n?'handL':'handR');const hand=palm?palm.localToWorld(new T.Vector3(0,.045,0)):wagon.localToWorld(new T.Vector3(s*.20,1.18,-.65));const start=wagon.worldToLocal(hand);stretch(reins[n],start,new T.Vector3(s*.18,1.33+lift,-3.80));}
  const dragonVisible=mounted.has(dragonParts[0]?.instance)&&mounted.has(dragonParts[1]?.instance);neck.visible=dragonVisible;for(const cuff of cuffs)cuff.visible=dragonVisible;for(const o of [...shafts,...reins])o.visible=mounted.has('V01-001');
  for(let n=0;n<cuffs.length&&dragonVisible;n++){
   const a=groups.get(dragonParts[n+1].instance),b=groups.get(dragonParts[n+2].instance);
   a.getWorldPosition(p);b.getWorldPosition(q);const dir=q.clone().sub(p).normalize();
   cuffs[n].position.copy(p).add(q).multiplyScalar(.5);cuffs[n].position.y+=.6;
   cuffs[n].quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir);
  }
  if(dragonVisible&&neckFrame++%4===0){
   const head=groups.get(dragonParts[0].instance),body=groups.get(dragonParts[1].instance);
   const start=head.localToWorld(new T.Vector3(0,.025,.28)),end=body.localToWorld(new T.Vector3(.011,.584,-1.348));
   const direction=end.clone().sub(start);direction.y=0;direction.normalize();
   const path=new T.CubicBezierCurve3(start,start.clone().add(new T.Vector3(0,-.58,0)),end.clone().addScaledVector(direction,-.58),end);
   neck.geometry.dispose();neck.geometry=new T.TubeGeometry(path,28,1,12,false);
   const attr=neck.geometry.attributes.position;for(let n=0;n<=28;n++){const t=n/28,c=path.getPointAt(t),r=.235+.225*t;for(let j=0;j<=12;j++){const index=n*13+j,v=new T.Vector3().fromBufferAttribute(attr,index).sub(c).multiplyScalar(r).add(c);attr.setXYZ(index,v.x,v.y,v.z);}}neck.geometry.computeVertexNormals();

  }
  if(lightTimer<=0){glowPositions.sort((a,b)=>Math.hypot(a[0]-state.camera.position.x,a[2]-state.camera.position.z)-Math.hypot(b[0]-state.camera.position.x,b[2]-state.camera.position.z));const chosen=[];for(const p of glowPositions){if(chosen.every(q=>Math.hypot(p[0]-q[0],p[2]-q[2])>7))chosen.push(p);if(chosen.length===lights.length)break;}for(let i=0;i<lights.length;i++){lights[i].visible=!!chosen[i];if(chosen[i])lights[i].position.fromArray(chosen[i]).add(new T.Vector3(0,.4,0));}lightTimer=.7;}
  faceFill.position.copy(state.camera.position).add(new T.Vector3(0,.12,0));environment.update(time,state);road.update?.(time);
  document.body.dataset.animationClip=actors.find(a=>a.item.asset==='C01')?.clip||'';
  document.body.dataset.animatedActors=actors.filter(a=>a.object.visible).length;
 }
 function occludes(from,to){const delta=to.clone().sub(from),distance=delta.length();const ray=new T.Raycaster(from,delta.normalize(),.08,Math.max(.08,distance-.25));return ray.intersectObjects(batchMeshes.filter(b=>!b.dynamic&&/^[BS]/.test(b.list[0].item.asset)).map(b=>b.mesh),false).length>0;}
 return {update,prototypes,actors,assets,attachments,batches:batchMeshes,environment,ensureAround,canEnter,setWideView,occludes};
}

async function buildRoad(scene,layout,manager){
 const map=new T.TextureLoader(manager).load('./environment/road-albedo.png');map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(.4,.4);map.anisotropy=4;
 const geo=new T.BufferGeometry(),positions=[],uv=[],seen=new Set();
 for(const r of layout.roads){const x0=Math.min(r.a[0],r.b[0])-r.width/2,x1=Math.max(r.a[0],r.b[0])+r.width/2,z0=Math.min(r.a[1],r.b[1])-r.width/2,z1=Math.max(r.a[1],r.b[1])+r.width/2;
  for(let x=Math.ceil(x0);x<x1;x++)for(let z=Math.ceil(z0);z<z1;z++){
   if(z>-10&&z<10)continue;const key=x+','+z;if(seen.has(key))continue;seen.add(key);
   for(const [dx,dz] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){positions.push(x+dx,.016,z+dz);uv.push(x+dx,z+dz);}
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 // Short stone wedges join the bridge's first tread to street level.
 for(const bridge of layout.bridges)for(const side of [-1,1]){
  const p=[],u=[],w=2.17;for(let n=0;n<5;n++){const z0=side*(11+n*.25),z1=side*(11+(n+1)*.25),h0=bridgeHeight(layout,bridge.x,z0)+.012,h1=bridgeHeight(layout,bridge.x,z1)+.012;
   const corners=[[-w,h0,z0],[w,h0,z0],[w,h1,z1],[-w,h1,z1]];for(const k of (side>0?[0,2,1,0,3,2]:[0,1,2,0,2,3])){const c=corners[k];p.push(bridge.x+c[0],c[1],c[2]);u.push(bridge.x+c[0],c[2]);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();const m=new T.Mesh(g,stoneRoadMaterial(map));scene.add(m);
 }
 const mat=stoneRoadMaterial(map);const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;scene.add(mesh);return mesh;
}

async function buildEnvironment(scene,layout,device,manager){
 const earth=new T.MeshStandardMaterial({color:'#263e2b',roughness:1});
 for(const [lo,hi] of [[layout.bounds.z[0],-9],[9,layout.bounds.z[1]]]){const m=new T.Mesh(new T.BoxGeometry(154,.3,hi-lo),earth);m.position.set(0,-.17,(lo+hi)/2);m.receiveShadow=true;scene.add(m);}
 const waterMaterial=new T.MeshStandardMaterial({color:'#183d48',roughness:.22,metalness:.65});
 const water=new T.Mesh(new T.PlaneGeometry(260,18,100,14),waterMaterial);water.rotation.x=-Math.PI/2;water.position.y=-.7;scene.add(water);
 let waterShader;waterMaterial.onBeforeCompile=shader=>{shader.uniforms.nightTime={value:0};shader.vertexShader='uniform float nightTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=sin(position.x*1.6+nightTime*.8)*.023+cos(position.y*2.4+nightTime*.55)*.018;');waterShader=shader;};
 const loader=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder),grass=await loader.loadAsync('./environment/grass-tuft.glb'),scatter=await fetch('./environment/grass-scatter.json?v=20261101-45').then(r=>r.json());
 let source;grass.scene.updateMatrixWorld(true);grass.scene.traverse(o=>{if(o.isMesh)source=o;});const geometry=source.geometry.clone().applyMatrix4(source.matrixWorld),grassMat=new T.MeshStandardMaterial({color:'#4b6841',roughness:1,side:T.DoubleSide});
 let grassShader;grassMat.onBeforeCompile=shader=>{shader.uniforms.nightTime={value:0};shader.vertexShader='uniform float nightTime;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(nightTime*1.1+instanceMatrix[3].x*.4+instanceMatrix[3].z*.3)*position.y*.16;');grassShader=shader;};
 const cells=new Map();for(const v of scatter){const key=Math.floor(v[0]/12)+','+Math.floor(v[2]/12);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(v);}
 const tufts=[],dummy=new T.Object3D();for(const list of cells.values()){const count=device==='iphone'?Math.ceil(list.length*.65):list.length,m=new T.InstancedMesh(geometry,grassMat,count);for(let i=0;i<count;i++){const v=list[Math.floor(i*list.length/count)];dummy.position.fromArray(v);dummy.rotation.y=i*2.3999;dummy.scale.setScalar(.7+(i%7)*.10);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}m.computeBoundingSphere();scene.add(m);tufts.push(m);}
 const textureLoader=new T.TextureLoader(manager);const backdrops=[];const skyTexture=textureLoader.load('./environment/linan-night-sky.png');skyTexture.colorSpace=T.SRGBColorSpace;const skyMaterial=new T.ShaderMaterial({uniforms:{stars:{value:skyTexture}},vertexShader:'varying vec2 vSky;varying vec3 vDirection;void main(){vSky=uv;vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform sampler2D stars;varying vec2 vSky;varying vec3 vDirection;void main(){float up=normalize(vDirection).y;vec3 horizon=vec3(.009,.029,.046),zenith=vec3(.003,.011,.023);vec3 sky=mix(horizon,zenith,smoothstep(0.0,.85,up));vec3 tex=texture2D(stars,vSky).rgb;float light=max(max(tex.r,tex.g),tex.b);sky+=tex*smoothstep(.035,.22,light)*1.5;gl_FragColor=vec4(sky,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',side:T.BackSide,depthWrite:false,depthTest:false});const dome=new T.Mesh(new T.SphereGeometry(245,48,24),skyMaterial);dome.renderOrder=-100;scene.add(dome);
 for(const [side,pos,yaw] of [['north',[0,23,-115],0],['south',[0,23,115],Math.PI],['east',[120,23,0],-Math.PI/2],['west',[-120,23,0],Math.PI/2]]){
  const texture=textureLoader.load('./environment/city-'+side+'-night.png');texture.colorSpace=T.SRGBColorSpace;
  const backdropMaterial=new T.MeshBasicMaterial({map:texture,color:'#8499ab',fog:false,transparent:true,depthWrite:false});backdropMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.0-smoothstep(.62,.96,vMapUv.y);\n#include <opaque_fragment>');};const mesh=new T.Mesh(new T.PlaneGeometry(260,64),backdropMaterial);mesh.position.fromArray(pos);mesh.rotation.y=yaw;scene.add(mesh);backdrops.push(mesh);
 }
 // Broken warm streaks reflect the riverside lights without a costly planar render pass.
 const streakGeometry=new T.PlaneGeometry(1,1),streakMat=new T.MeshBasicMaterial({color:'#eca959',transparent:true,opacity:.24,blending:T.AdditiveBlending,depthWrite:false});
 const reflections=new T.InstancedMesh(streakGeometry,streakMat,480);reflections.frustumCulled=false;scene.add(reflections);const matrix=new T.Matrix4();
 function update(time,state){
  dome.position.copy(state.camera.position);
  if(waterShader)waterShader.uniforms.nightTime.value=time;if(grassShader)grassShader.uniforms.nightTime.value=time;
  for(const mesh of tufts){const p=mesh.boundingSphere.center;mesh.visible=state.overview||Math.hypot(p.x-state.camera.position.x,p.z-state.camera.position.z)<(device==='iphone'?32:52);}
  for(let i=0;i<480;i++){const x=-74+(i%30)*5.0,z=-8.3+Math.floor(i/30)*1.05;dummy.position.set(x+Math.sin(time*.5+i)*.25,-.64,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(.18+Math.sin(i*4.21)**2*.65,.04+Math.sin(time+i)**2*.09,1);dummy.updateMatrix();reflections.setMatrixAt(i,dummy.matrix);}reflections.instanceMatrix.needsUpdate=true;
 }
 return {update,water,tufts,backdrops,scatterCount:scatter.length};
}
