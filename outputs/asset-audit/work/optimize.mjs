import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,simplify,dedup,textureCompress} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
const root=process.argv[2],out=path.join(root,'outputs/asset-audit');
const layout=JSON.parse(await fs.readFile(path.join(root,'prototypes/linan-greybox/dist/layout.json')));
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);await MeshoptSimplifier.ready;
const count=d=>d.getRoot().listMeshes().reduce((s,m)=>s+m.listPrimitives().reduce((n,p)=>n+(p.getIndices()?.getCount()??p.getAttribute('POSITION').getCount())/3,0),0);
for(const a of layout.catalog.filter(a=>!process.env.ASSET_IDS || process.env.ASSET_IDS.split(',').includes(a.id))){
 const stem=a.stem,reportPath=path.join(out,'work/optimized',stem+'.json');try{await fs.access(reportPath);if(!process.env.FORCE)continue;}catch{}
 const auditPath=path.join(out,'work/raw',stem+'.json');let audit;
 for(let n=0;n<1500;n++){try{audit=JSON.parse(await fs.readFile(auditPath));break;}catch{await new Promise(r=>setTimeout(r,1000));}}
 if(!audit)throw new Error('Missing audit '+stem);
 const start=Date.now(),doc=await io.read(audit.source);
 // Native audit gives the source glTF floor centre. Canonical assets face -Z.
 const c=audit.groundCenterGLTF,s=audit.uniformScale,theta=audit.sourceYawToCanonical,sc=audit.rootScaleGLTF??[s,s,s];
 for(const scene of doc.getRoot().listScenes()){
  const pivot=doc.createNode(stem).setRotation([0,Math.sin(theta/2),0,Math.cos(theta/2)]).setScale(sc).setTranslation([-(Math.cos(theta)*c[0]*sc[0]+Math.sin(theta)*c[2]*sc[2]),-c[1]*sc[1],-(-Math.sin(theta)*c[0]*sc[0]+Math.cos(theta)*c[2]*sc[2])]);
  for(const child of scene.listChildren()){scene.removeChild(child);pivot.addChild(child);}
  scene.addChild(pivot);
  pivot.setExtras({assetId:a.id,frontAxis:'-Z',upAxis:'+Y',sourceSHA256:audit.sha256});
  const dims=audit.canonicalDimensionsXYZ;
  const sockets={ground:[0,0,0],front:[0,dims[1]/2,-dims[2]/2],back:[0,dims[1]/2,dims[2]/2]};
  if(a.id.startsWith('C'))Object.assign(sockets,{hand_r:[-dims[0]*.42,dims[1]*.46,0],hand_l:[dims[0]*.42,dims[1]*.46,0],head:[0,dims[1],0]});
  if(a.id.startsWith('L'))sockets.hang=[0,dims[1],0];
  if(['L09','L10','L11'].includes(a.id))Object.assign(sockets,{join_front:[0,dims[1]*.48,-dims[2]*.48],join_back:[0,dims[1]*.48,dims[2]*.48],pole:[0,0,0]});
  if(a.id==='V01')Object.assign(sockets,{driver:[0,dims[1]*.5,-dims[2]*.37],hitch:[0,dims[1]*.3,-dims[2]*.5]});
  if(a.id==='V03')sockets.harness=[0,dims[1]*.6,dims[2]*.28];
  // Socket empties are at canonical scene coordinates, not inside the scaled source pivot.
  for(const [name,xyz] of Object.entries(sockets))scene.addChild(doc.createNode(a.id+'__'+name).setTranslation(xyz).setExtras({socket:true,provisional:['hand_r','hand_l','join_front','join_back','driver','hitch','harness'].includes(name)}));
 }
 // Source specular is sometimes outside nominal range. Neutral dielectric shader in derivatives.
 for(const mat of doc.getRoot().listMaterials()){
  const spec=mat.getExtension('KHR_materials_specular');if(spec){spec.setSpecularColorFactor([1,1,1]);spec.setSpecularFactor(.45);}
  if(!['P05','P06','P07','P14'].includes(a.id))mat.setMetallicFactor(0);
  mat.setRoughnessFactor(Math.max(.65,mat.getRoughnessFactor()));
 }
 const sourceTriangles=count(doc),budget=audit.desktopTriangleTarget;
 await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,budget/sourceTriangles),error:.005,lockBorder:a.id==='E01'}),dedup());
 await doc.transform(textureCompress({encoder:sharp,resize:[2048,2048],slots:/baseColorTexture/,targetFormat:'jpeg',quality:92,chromaSubsampling:'4:4:4'}),textureCompress({encoder:sharp,resize:[2048,2048],slots:/normalTexture|metallicRoughnessTexture|occlusionTexture/,targetFormat:'png'}));
 const desktopTriangles=count(doc);await io.write(path.join(out,'desktop',stem+'.glb'),doc);
 await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,audit.mobileTriangleTarget/desktopTriangles),error:.012,lockBorder:a.id==='E01'}),textureCompress({encoder:sharp,resize:[1024,1024],slots:/baseColorTexture/,targetFormat:'jpeg',quality:88,chromaSubsampling:'4:4:4'}),textureCompress({encoder:sharp,resize:[1024,1024],slots:/normalTexture|metallicRoughnessTexture|occlusionTexture/,targetFormat:'png'}));
 const mobileTriangles=count(doc);await io.write(path.join(out,'mobile',stem+'.glb'),doc);
 const desktopBytes=(await fs.stat(path.join(out,'desktop',stem+'.glb'))).size,mobileBytes=(await fs.stat(path.join(out,'mobile',stem+'.glb'))).size;
 await fs.writeFile(reportPath,JSON.stringify({id:a.id,stem,sourceTriangles,desktopTriangles,mobileTriangles,desktopBytes,mobileBytes,desktopTarget:budget,mobileTarget:audit.mobileTriangleTarget,desktopBudgetStatus:desktopTriangles<=budget*1.1?'PASS':'FAIL',mobileBudgetStatus:mobileTriangles<=audit.mobileTriangleTarget*1.1?'PASS':'FAIL',errorToleranceDesktop:.005,errorToleranceMobile:.012,durationSeconds:(Date.now()-start)/1000},null,2));
 console.log('OPTIMIZED',a.id,desktopTriangles,mobileTriangles,Math.round(desktopBytes/1024)+'KB');
}
