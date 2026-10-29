export function sizeOf(item){
  if(item.size)return item.size;
  const id=item.asset;
  if(id.startsWith('C'))return [0.7,['C05','C06'].includes(id)?1.22:1.8,.6];
  if(id.startsWith('L'))return [.55,.8,.55];
  if(id.startsWith('N'))return [4,6,4];
  if(id.startsWith('P'))return [.6,.7,.6];
  return [1,1,1];
}
export function bridgeHeight(layout,x,z){
  const bridge=layout.bridges.find(b=>Math.abs(x-b.x)<=b.halfWidth&&Math.abs(z)<=b.halfLength+1.25);
  if(!bridge)return 0;
  if(layout.bridgeProfile){const profile=layout.bridgeProfile,idx=Math.max(0,Math.min(profile.length-2,Math.floor((z-profile[0][0])/(profile[1][0]-profile[0][0])))),a=profile[idx],b=profile[idx+1],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));return a[1]*(1-t)+b[1]*t;}
  return bridge.rise*Math.cos(Math.PI*z/(bridge.halfLength*2))**2;
}
export function colliderFor(item){
  if(item.heldBy || item.collidable===false)return [];
  const [x,,z]=item.position,[rawW,h,rawD]=sizeOf(item),a=item.asset;
  const cos=Math.abs(Math.cos(item.yaw||0)),sin=Math.abs(Math.sin(item.yaw||0));
  const w=cos*rawW+sin*rawD,d=sin*rawW+cos*rawD;
  const box=(cx,cz,sx,sz,top=h)=>({x:cx,z:cz,h:top,w:sx,d:sz,instance:item.instance,asset:a});
  if(a==='B09'||a==='B10')return [-1,1].map(s=>box(x+s*w*.38,z,w*.24,d));
  if(a==='B13')return [-1,1].map(side=>box(x+side*2.55,z,.65,22,4.1));
  if(a==='C01')return [];
  if(a.startsWith('N'))return a==='N05'?[]:[box(x,z,.75,.75,h)];
  if(a.startsWith('C')||a.startsWith('L')||a==='B08'&&item.collidable===false)return [];
  if(item.collidable===true||a.startsWith('B')||a.startsWith('S'))return [box(x,z,w,d)];
  return [];
}
export function baseWalkable(layout,x,z,r=.34){
  const b=layout.bounds;
  if(x<b.x[0]+r||x>b.x[1]-r||z<b.z[0]+r||z>b.z[1]-r)return false;
  if(z>-9-r&&z<9+r){
    if(!layout.bridges.some(b=>Math.abs(x-b.x)<(b.walkHalfWidth??b.halfWidth)-r-.08))return false;
  }
  return true;
}
const colliderIndices=new WeakMap();
function localColliders(colliders,x,z,r){
 let index=colliderIndices.get(colliders);
 if(!index){index=new Map();for(const box of colliders){for(let a=Math.floor((box.x-box.w/2)/8);a<=Math.floor((box.x+box.w/2)/8);a++)for(let b=Math.floor((box.z-box.d/2)/8);b<=Math.floor((box.z+box.d/2)/8);b++){const key=a+','+b;if(!index.has(key))index.set(key,[]);index.get(key).push(box);}}colliderIndices.set(colliders,index);}
 const out=new Set();for(let a=Math.floor((x-r)/8);a<=Math.floor((x+r)/8);a++)for(let b=Math.floor((z-r)/8);b<=Math.floor((z+r)/8);b++)for(const box of index.get(a+','+b)||[])out.add(box);return out;
}
export function walkable(layout,colliders,x,z,r=.34,ignore){
  if(!baseWalkable(layout,x,z,r))return false;
  for(const b of localColliders(colliders,x,z,r))if(b.instance!==ignore&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)return false;return true;
}
