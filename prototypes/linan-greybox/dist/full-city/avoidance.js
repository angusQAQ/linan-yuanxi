export const playerRadius=.42;
export function npcRadius(item){return item.parkActivity?.kind==='picnic'?.56:['C05','C06'].includes(item.asset)?.31:.48;}
export function segmentGap(ax,az,bx,bz,x,z){
 const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(ax+dx*t-x,az+dz*t-z);
}
export function personClear(from,to,player,radius){return segmentGap(...from,...to,player.x,player.z)>=radius+playerRadius+.025;}
export function playerClear(x,z,people){return people.every(p=>Math.hypot(x-p.x,z-p.z)>=playerRadius+p.radius+.025);}
// A party crossing in single file needs continuous space between its members.
// Bystanders step out before becoming trapped between two companions.
export function giveGroupRoom(state,positions,dt,valid){
 const nearest=positions.map(([x,z])=>({x,z,d:Math.hypot(state.x-x,state.z-z)})).sort((a,b)=>a.d-b.d)[0];
 if(!nearest||nearest.d>1.65)return false;
 const dx=state.x-nearest.x,dz=state.z-nearest.z,angle=Math.atan2(dz,dx);
 for(const direction of [angle,angle+.55,angle-.55,angle+1.05,angle-1.05,0,Math.PI/2,Math.PI,-Math.PI/2]){
  const vx=Math.cos(direction),vz=Math.sin(direction),x=state.x+vx*dt*1.8,z=state.z+vz*dt*1.8;
  if(!valid(x,z)||positions.some(p=>Math.hypot(x-p[0],z-p[1])<Math.min(nearest.d,.99)-.001))continue;
  state.x=x;state.z=z;state.yaw=Math.atan2(-vx,-vz);state.moving=true;state.path=null;state.cursor=0;return true;
 }
 return false;
}
// Predict closest approach using intended player movement, even when a contact guard has stopped it.
export function sidestep(state,player,radius,dt,valid,seed=0){
 const vx=player.vx||0,vz=player.vz||0,speed=Math.hypot(vx,vz);if(speed<.15)return false;
 const rx=state.x-player.x,rz=state.z-player.z;if(Math.hypot(rx,rz)>radius+3.4)return false;
 const nx=state.moving?-Math.sin(state.yaw)*state.speed:0,nz=state.moving?-Math.cos(state.yaw)*state.speed:0;
 const dx=vx-nx,dz=vz-nz,t=Math.max(0,Math.min(.72,(rx*dx+rz*dz)/(dx*dx+dz*dz||1)));
 if(Math.hypot(rx-dx*t,rz-dz*t)>radius+playerRadius+.4)return false;
 const px=-vz/speed,pz=vx/speed,side=state.yieldSide||(Math.abs(rx*px+rz*pz)>.1?Math.sign(rx*px+rz*pz):seed%2?1:-1);
 for(const sign of [side,-side]){
  const x=state.x+px*sign*1.9*dt,z=state.z+pz*sign*1.9*dt;
  if(!valid(x,z)||!personClear([state.x,state.z],[x,z],player,radius))continue;
  state.x=x;state.z=z;state.yaw=Math.atan2(-px*sign,-pz*sign);state.yieldSide=sign;state.moving=true;state.path=null;state.cursor=0;return true;
 }
 return false;
}
