// Preserve transform nodes and their attachments while drawing shared proxy parts together.
export function createDynamicBatches(THREE,scene,groups){
 const seen=new Set(),buckets=new Map();
 for(const root of groups.values())root.traverse(node=>{
  if(!node.isMesh||node.isInstancedMesh||seen.has(node)||node.material.transparent)return;
  seen.add(node);const key=node.geometry.uuid+'|'+node.material.uuid;
  if(!buckets.has(key))buckets.set(key,{geometry:node.geometry,material:node.material,entries:[]});
  buckets.get(key).entries.push(node);node.layers.set(1);
 });
 const batches=[...buckets.values()].map(b=>{
  const mesh=new THREE.InstancedMesh(b.geometry,b.material,b.entries.length);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);return {...b,mesh};
 });
 function update(){
  scene.updateMatrixWorld();
  for(const b of batches){
   let n=0;
   for(const node of b.entries){let visible=true;for(let p=node;p&&p!==scene;p=p.parent)if(!p.visible){visible=false;break;}if(!visible)continue;b.mesh.setMatrixAt(n++,node.matrixWorld);}
   b.mesh.count=n;b.mesh.instanceMatrix.needsUpdate=true;
  }
 }
 return {update,batchCount:batches.length,partCount:seen.size};
}
