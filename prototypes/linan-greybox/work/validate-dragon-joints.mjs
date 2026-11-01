import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from '../dist/full-city/vendor/three.module.js';
import {dragonPose} from '../dist/full-city/dragon.js';
const dir=new URL('../dist/full-city/',import.meta.url),source=fs.readFileSync(new URL('dragon-joints.js',dir),'utf8').replace("from 'three'","from '"+new URL('vendor/three.module.js',dir).href+"'");
const {createDragonJoints}=await import('data:text/javascript,'+encodeURIComponent(source));
const layout=JSON.parse(fs.readFileSync(new URL('layout.json',dir))),parts=layout.instances.filter(i=>i.assembly).sort((a,b)=>a.assembly.index-b.assembly.index),scene=new T.Scene(),groups=new Map(),owners=[];
for(const [n,item] of parts.entries()){const parent=new T.Group(),root=new T.Group();scene.add(parent);parent.add(root);root.position.fromArray(item.localOffset);if(!n)root.position.y+=1.05;groups.set(item.instance,root);owners.push(parent);}
const joints=createDragonJoints({scene,parts,groups,texture:new T.Texture()}),mounted=new Map(parts.map(i=>[i.instance,{}])),buffers=joints.links.map(l=>l.geometry.attributes.position.array);let minArea=Infinity,maxSocketError=0,samples=0;const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
for(let time=0;time<=120;time+=.25){
 const poses=dragonPose(time);owners.forEach((o,i)=>{o.position.fromArray(poses[i].dancer);o.rotation.y=poses[i].yaw;});scene.updateMatrixWorld(true);joints.update(mounted);samples++;
 for(const [li,link] of joints.links.entries()){
  const g=link.geometry,p=g.attributes.position,normal=g.attributes.normal,index=g.index.array;assert.equal(p.array,buffers[li],'reuse vertex buffer');assert(link.mesh.visible);assert(p.array.every(Number.isFinite));assert(normal.array.every(Number.isFinite));
  const around=24;for(const [row,endpoint] of [[0,link.curve.v0],[p.count/(around+1)-1,link.curve.v3]]){const centre=new T.Vector3();for(let j=0;j<around;j++)centre.add(a.fromBufferAttribute(p,row*(around+1)+j));centre.divideScalar(around);maxSocketError=Math.max(maxSocketError,centre.distanceTo(endpoint));}
  for(let k=0;k<index.length;k+=3){a.fromBufferAttribute(p,index[k]);b.fromBufferAttribute(p,index[k+1]);c.fromBufferAttribute(p,index[k+2]);minArea=Math.min(minArea,n.crossVectors(b.sub(a),c.sub(a)).length()/2);}
 }
}
assert(maxSocketError<1e-5);assert(minArea>1e-8);
if(process.env.EXPORT_DRAGON)fs.writeFileSync(process.env.EXPORT_DRAGON,JSON.stringify({parts:parts.map((item,i)=>({asset:item.asset,position:groups.get(item.instance).getWorldPosition(new T.Vector3()).toArray(),yaw:owners[i].rotation.y})),links:joints.links.map(l=>({name:l.mesh.name,position:[...l.geometry.attributes.position.array],uv:[...l.geometry.attributes.uv.array],index:[...l.geometry.index.array]}))}));
mounted.delete(parts[1].instance);joints.update(mounted);assert(!joints.links[0].mesh.visible&&!joints.links[1].mesh.visible,'streamed-out parts hide adjoining connectors');
const report={seconds:120,poseSamples:samples,links:joints.links.length,triangles:joints.links.reduce((n,l)=>n+l.geometry.index.count/3,0),vertices:joints.links.reduce((n,l)=>n+l.geometry.attributes.position.count,0),geometryBuffersReused:true,finitePositionsAndNormals:true,minTriangleArea:minArea,maxSocketErrorMetres:maxSocketError,streamingVisibilityPass:true};
console.log(JSON.stringify(report,null,2));fs.writeFileSync('outputs/full-city-production/reports/dragon-joints-v46.json',JSON.stringify(report,null,2)+'\n');
