import {carriagePose} from './navigation.js?v=20261101-45';
export function convoyCorridor(distance,speed){
 const points=[],reach=Math.max(10,speed*5.5+6);
 for(let d=-2;d<=reach;d+=.6)points.push(carriagePose(distance+d));points.lanes=[points.map(p=>({...p,x:p.x-Math.sin(p.yaw)*3.9,z:p.z-Math.cos(p.yaw)*3.9}))];const all=points.concat(...points.lanes);points.bounds={x0:Math.min(...all.map(p=>p.x)),x1:Math.max(...all.map(p=>p.x)),z0:Math.min(...all.map(p=>p.z)),z1:Math.max(...all.map(p=>p.z))};return points;
}
export function closestCorridor(x,z,points){
 const box=points.bounds;if(box&&(x<box.x0-4.5||x>box.x1+4.5||z<box.z0-4.5||z>box.z1+4.5))return {distance:Infinity};let best=null;
 for(const chain of [points,...(points.lanes||[])])for(let i=1;i<chain.length;i++){
  const a=chain[i-1],b=chain[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1))),px=a.x+dx*t,pz=a.z+dz*t,d=Math.hypot(x-px,z-pz);
  if(!best||d<best.distance)best={x:px,z:pz,yaw:Math.atan2(-dx,-dz),distance:d};
 }
 return best;
}
export function convoyReserved(fromX,fromZ,x,z,points){const a=closestCorridor(fromX,fromZ,points),b=closestCorridor(x,z,points);return b.distance<2.05&&b.distance<a.distance-.0001;}
// Pedestrians react about four seconds before the horse reaches them. On a
// bridge they use its safe side band, rather than attempting to cross a rail.
export function yieldToConvoy(state,{points,dt,layout,valid,seed=0,padding=0}){
 const close=closestCorridor(state.x,state.z,points);if(!close||close.distance>4.2+padding)return false;
 const nx=Math.cos(close.yaw),nz=-Math.sin(close.yaw),signed=(state.x-close.x)*nx+(state.z-close.z)*nz;
 if(Math.abs(signed)>3.3+padding)return false;
 const bridge=layout.bridges.find(b=>Math.abs(state.x-b.x)<3.6&&Math.abs(state.z)<13),clearance=bridge?bridge.walkHalfWidth-.57:3.6+padding;
 const side=Math.abs(signed)>.3?Math.sign(signed):state.trafficSide||(seed%2?1:-1);let goal=null;
 for(const sign of [side,-side]){
  for(const along of [0,.6,-.6,1.2,-1.2,2.0,-2.0,2.6,-2.6]){
   const x=close.x+nx*sign*clearance-Math.sin(close.yaw)*along,z=close.z+nz*sign*clearance-Math.cos(close.yaw)*along;
   if(closestCorridor(x,z,points).distance<=1.50)continue;
   const dx=x-state.x,dz=z-state.z,d=Math.hypot(dx,dz),step=Math.min(d,2.5*dt),nextX=state.x+dx/(d||1)*step,nextZ=state.z+dz/(d||1)*step;
   if(!valid(nextX,nextZ))continue;goal={x,z,sign};break;
  }
  if(goal)break;
 }
 if(!goal)return false;
 const dx=goal.x-state.x,dz=goal.z-state.z,d=Math.hypot(dx,dz),step=Math.min(d,2.5*dt);
 if(d>.025){const x=state.x+dx/d*step,z=state.z+dz/d*step;if(!valid(x,z))return false;state.x=x;state.z=z;state.yaw=Math.atan2(-dx,-dz);state.moving=true;}
 else state.moving=false;
 state.formationYaw=close.yaw;state.trafficSide=goal.sign;state.path=null;state.cursor=0;state.wait=Math.max(state.wait,.25);return true;
}
export function createCrowdGrid(items,position,radius){
 const buckets=new Map(),entries=new Map(),key=(x,z)=>Math.floor(x/2.5)+','+Math.floor(z/2.5);
 function update(item){let entry=entries.get(item.instance);if(entry){const old=buckets.get(entry.key),at=old.indexOf(entry);if(at>=0)old.splice(at,1);}const p=position(item);entry={item,x:p[0],z:p[2],radius:radius(item),key:key(p[0],p[2])};if(!buckets.has(entry.key))buckets.set(entry.key,[]);buckets.get(entry.key).push(entry);entries.set(item.instance,entry);}
 for(const item of items)update(item);
 function clear(x,z,r,ignore,fromX=x,fromZ=z){
  const gx=Math.floor(x/2.5),gz=Math.floor(z/2.5),dx=x-fromX,dz=z-fromZ,length=dx*dx+dz*dz;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const e of buckets.get((gx+a)+','+(gz+b))||[]){
   if(ignore.has(e.item.instance))continue;const t=Math.max(0,Math.min(1,((e.x-fromX)*dx+(e.z-fromZ)*dz)/(length||1))),gap=(fromX+dx*t-e.x)**2+(fromZ+dz*t-e.z)**2,limit=(r+e.radius+.025)**2,old=(fromX-e.x)**2+(fromZ-e.z)**2,next=(x-e.x)**2+(z-e.z)**2;
   if(gap<limit&&!(old<limit&&next>old+.00001))return false;
  }return true;
 }

 return {clear,update};
}
