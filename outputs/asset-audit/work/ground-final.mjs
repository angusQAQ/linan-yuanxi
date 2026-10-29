import {NodeIO,getBounds} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import fs from 'node:fs/promises';import path from 'node:path';
const root=process.argv[2],out=path.join(root,'outputs/asset-audit'),io=new NodeIO().registerExtensions(ALL_EXTENSIONS),report=[];
await fs.copyFile(path.join(out,'mobile/V01-carriage.glb'),path.join(out,'runtime/V01-carriage.glb'));
for(const level of ['desktop','mobile','runtime'])for(const name of (await fs.readdir(path.join(out,level))).filter(x=>x.endsWith('.glb'))){const file=path.join(out,level,name),doc=await io.read(file);let before=0,after=0;
 for(const scene of doc.getRoot().listScenes()){const bound=getBounds(scene);before=bound.min[1];if(Math.abs(before)>1e-7){for(const node of scene.listChildren()){const t=node.getTranslation();if(node.getName().endsWith('__ground'))continue;node.setTranslation([t[0],t[1]-before,t[2]]);}after=getBounds(scene).min[1];}else after=before;}
 await io.write(file+'.tmp.glb',doc);await fs.rename(file+'.tmp.glb',file);report.push({level,id:name.split('-')[0],before,after,status:Math.abs(after)<.0001?'PASS':'FAIL'});}
await fs.writeFile(path.join(out,'work/ground-final.json'),JSON.stringify(report,null,2));console.log('GROUNDED',report.length,report.filter(r=>r.status==='FAIL'));
