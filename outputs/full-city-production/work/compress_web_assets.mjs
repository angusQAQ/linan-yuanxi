import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {meshopt,textureCompress,resample,prune,dedup} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import sharp from 'sharp';import fs from 'node:fs/promises';import path from 'node:path';
const root=process.argv[2],out=path.join(root,'outputs/full-city-production'),dist=path.join(root,'prototypes/linan-greybox/dist/full-city');
await fs.mkdir(path.join(out,'web-cache'),{recursive:true});await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const manifest=JSON.parse(await fs.readFile(path.join(dist,'assets.json'))),report=[];
const selected=process.argv.slice(3);for(const [id,asset] of Object.entries(manifest)){if(selected.length&&!selected.includes(id))continue;
 const audit=path.join(root,'outputs/asset-audit'),stem=asset.stem;const original=id.startsWith('C')?path.join(out,'rigged-final',stem+'.glb'):['V01','V03'].includes(id)?path.join(out,'models',stem+'-animated.glb'):path.join(audit,['N01','N02','N03'].includes(id)?'web-lod':id.startsWith('B')||['L09','L10','L11'].includes(id)?'mobile':'runtime',stem+'.glb');const doc=await io.read(original);let removed=0;
 // Finger guides have no skin weights. Keep them in the editable Blender source;
 // remove their channels and palette entries from the web derivative.
 const fingerNodes=doc.getRoot().listNodes().filter(n=>n.getName().startsWith('finger'));
 if(fingerNodes.length){
  const fingerSet=new Set(fingerNodes);
  for(const animation of doc.getRoot().listAnimations())for(const channel of animation.listChannels())if(fingerSet.has(channel.getTargetNode())){channel.dispose();removed++;}
  for(const skin of doc.getRoot().listSkins()){
   const joints=skin.listJoints(),keep=joints.map((n,i)=>!fingerSet.has(n)?i:-1).filter(i=>i>=0),remap=new Map(keep.map((old,n)=>[old,n]));
   const meshes=doc.getRoot().listNodes().filter(n=>n.getSkin()===skin).map(n=>n.getMesh()).filter(Boolean);
   for(const mesh of meshes)for(const primitive of mesh.listPrimitives())for(const slot of ['JOINTS_0','JOINTS_1']){
    const jointsA=primitive.getAttribute(slot),weights=primitive.getAttribute(slot.replace('JOINTS','WEIGHTS'));if(!jointsA)continue;
    const old=jointsA.getArray(),w=weights.getArray(),next=new old.constructor(old.length);
    for(let i=0;i<old.length;i++){if(!remap.has(old[i])&&w[i]>1e-7)throw Error(id+' has weighted finger guides');next[i]=remap.get(old[i])??0;}jointsA.setArray(next);
   }
   const ibm=skin.getInverseBindMatrices(),data=ibm.getArray(),next=new Float32Array(keep.length*16);keep.forEach((old,n)=>next.set(data.slice(old*16,old*16+16),n*16));
   skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setBuffer(ibm.getBuffer()).setArray(next));
   for(const joint of joints)if(fingerSet.has(joint))skin.removeJoint(joint);
  }
  for(const node of fingerNodes.reverse())node.dispose();
 }
 await doc.transform(resample(),dedup(),prune(),
  textureCompress({encoder:sharp,slots:/baseColorTexture|emissiveTexture/,targetFormat:'webp',resize:id==='C01'||['B01','B02','B03'].includes(id)?[1024,1024]:[768,768],quality:89,effort:60}),
  textureCompress({encoder:sharp,slots:/normalTexture|metallicRoughnessTexture|occlusionTexture/,targetFormat:'webp',resize:[512,512],lossless:true,effort:50}),
  meshopt({encoder:MeshoptEncoder,level:'medium'}));
 const output=path.join(out,'web-cache',id+'.glb');await io.write(output,doc);const check=await io.read(output);
 const bytes=(await fs.stat(output)).size,before=(await fs.stat(original)).size;
 report.push({id,bytes,before,removedGuideChannels:removed,skins:check.getRoot().listSkins().map(s=>s.listJoints().length),clips:check.getRoot().listAnimations().map(a=>a.getName()),source:original});
 let prior=[];try{prior=JSON.parse(await fs.readFile(path.join(out,'reports/web-compression.json')));}catch{}const merged=new Map(prior.map(r=>[r.id,r]));for(const r of report)merged.set(r.id,r);await fs.writeFile(path.join(out,'reports/web-compression.json'),JSON.stringify([...merged.values()],null,2));console.log('PACKED',id,before,bytes);
}
console.log('TOTAL',report.reduce((n,r)=>n+r.before,0),report.reduce((n,r)=>n+r.bytes,0));
