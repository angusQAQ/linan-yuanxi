import * as T from 'three';

// A loft follows both real model sockets. Geometry buffers are reused each
// frame; no four-frame lag, new TubeGeometry allocation, or opaque cover rings.
export function createDragonLoft(segments=28,around=24,uvStart=0,uvLength=1){
 const geometry=new T.BufferGeometry(),positions=new Float32Array((segments+1)*(around+1)*3),uvs=new Float32Array((segments+1)*(around+1)*2),indices=[];
 for(let i=0;i<=segments;i++)for(let j=0;j<=around;j++){const k=i*(around+1)+j;uvs[k*2]=uvStart+uvLength*i/segments;uvs[k*2+1]=j/around;}
 for(let i=0;i<segments;i++)for(let j=0;j<around;j++){const a=i*(around+1)+j,b=a+around+1;indices.push(a,a+1,b+1,a,b+1,b);}
 geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geometry.setAttribute('uv',new T.BufferAttribute(uvs,2));geometry.setIndex(indices);
 const point=new T.Vector3(),tangent=new T.Vector3(),previous=new T.Vector3(),normal=new T.Vector3(),binormal=new T.Vector3(),rotation=new T.Quaternion();
 function update(curve,right,startRadius,endRadius,bulge=[0,0]){
  curve.getTangent(0,tangent).normalize();normal.copy(right).addScaledVector(tangent,-right.dot(tangent)).normalize();previous.copy(tangent);
  for(let i=0;i<=segments;i++){
   const t=i/segments;curve.getPoint(t,point);curve.getTangent(t,tangent).normalize();if(i){rotation.setFromUnitVectors(previous,tangent);normal.applyQuaternion(rotation).normalize();}binormal.crossVectors(tangent,normal).normalize();previous.copy(tangent);
   const blend=t*t*(3-2*t),crown=Math.sin(Math.PI*t)**2,rx=T.MathUtils.lerp(startRadius[0],endRadius[0],blend)+bulge[0]*crown,ry=T.MathUtils.lerp(startRadius[1],endRadius[1],blend)+bulge[1]*crown;
   for(let j=0;j<=around;j++){const a=j/around*Math.PI*2,c=Math.cos(a)*rx,s=Math.sin(a)*ry,k=(i*(around+1)+j)*3;positions[k]=point.x+normal.x*c+binormal.x*s;positions[k+1]=point.y+normal.y*c+binormal.y*s;positions[k+2]=point.z+normal.z*c+binormal.z*s;}
  }
  geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
 }
 return {geometry,update};
}

export function createDragonJoints({scene,parts,groups,texture}){
 const material=new T.MeshStandardMaterial({map:texture,color:'#ffffff',emissive:'#ffb35b',emissiveMap:texture,emissiveIntensity:1.2,roughness:.9});
 const specs=[{a:0,b:1,neck:true},...Array.from({length:6},(_,i)=>({a:i+1,b:i+2,neck:false}))];
 const links=specs.map(spec=>{const loft=createDragonLoft(spec.neck?32:8,24,spec.neck?.04:.12,spec.neck?.40:.12),mesh=new T.Mesh(loft.geometry,material);mesh.name=spec.neck?'龍首連續布頸':'龍節連續布面';mesh.receiveShadow=true;mesh.visible=false;scene.add(mesh);return {...spec,...loft,mesh,curve:new T.CubicBezierCurve3(),lastA:new T.Matrix4(),lastB:new T.Matrix4(),initialized:false};});
 const p=new T.Vector3(),q=new T.Vector3(),axisA=new T.Vector3(),axisB=new T.Vector3(),right=new T.Vector3(),quaternion=new T.Quaternion();
 function update(mounted){
  for(const link of links){
   const a=groups.get(parts[link.a].instance),b=groups.get(parts[link.b].instance);link.mesh.visible=mounted.has(parts[link.a].instance)&&mounted.has(parts[link.b].instance);if(!link.mesh.visible)continue;a.updateWorldMatrix(true,false);b.updateWorldMatrix(true,false);if(link.initialized&&link.lastA.equals(a.matrixWorld)&&link.lastB.equals(b.matrixWorld))continue;link.lastA.copy(a.matrixWorld);link.lastB.copy(b.matrixWorld);link.initialized=true;
   a.getWorldQuaternion(quaternion);axisA.set(0,0,1).applyQuaternion(quaternion);right.set(1,0,0).applyQuaternion(quaternion);b.getWorldQuaternion(quaternion);axisB.set(0,0,1).applyQuaternion(quaternion);
   p.copy(a.localToWorld(new T.Vector3(link.neck?0:.015,link.neck?.10:.585,link.neck?.27:1.16)));q.copy(b.localToWorld(new T.Vector3(.011,.584,-1.16)));
   const c=link.curve;c.v0.copy(p);c.v3.copy(q);
   if(link.neck){c.v1.copy(p).add(new T.Vector3(0,-.65,0));c.v2.copy(q).addScaledVector(axisB,-.65);}
   else {const handle=Math.max(.08,p.distanceTo(q)*.32);c.v1.copy(p).addScaledVector(axisA,handle);c.v2.copy(q).addScaledVector(axisB,-handle);}
   const tail=parts[link.b].asset==='L11';link.update(c,right,link.neck?[.215,.215]:[.37,.395],tail?[.30,.29]:link.neck?[.425,.45]:[.37,.395],link.neck?[0,0]:tail?[.10,.14]:[.085,.095]);
  }
 }
 return {update,links};
}
