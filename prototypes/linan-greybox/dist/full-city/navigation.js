import {bridgeLanePath} from './crowd-routing.js?v=20261101-45';
import {colliderFor,walkable} from './spatial.js?v=20261101-45';

export const speeds={npc:1.45,child:1.25,carriage:2.8,walk:3.6,run:7.6,doubleTapMs:320};
export const cityStops=[
 {point:[-46,35],task:'在燈市賞燈',wait:8},{point:[-60,48],task:'逛南城小街',wait:9},
 {point:[-46,-24],task:'在西街飲茶',wait:8},{point:[-61,-48],task:'散步看街景',wait:8},
 {point:[0,-32],task:'觀看魚龍舞',wait:10},{point:[-20,-50],task:'在舞場外看花燈',wait:9},
 {point:[46,-26],task:'挑選頭飾',wait:10},{point:[53,-49],task:'塔下小園賞月',wait:12},
 {point:[42,32],task:'在東街看攤販',wait:9},{point:[61,29],task:'逛東城小街',wait:8},
 {point:[-14,40],task:'與街坊閒談',wait:10},{point:[22,51],task:'沿南城賞燈',wait:8},
];

function blockedSegment(from,to,avoid){
 if(!avoid)return false;
 const steps=Math.max(1,Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/.25));
 for(let i=1;i<=steps;i++){const t=i/steps;if(avoid(from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t))return true;}
 return false;
}

class Heap{
 constructor(){this.a=[];}
 push(v){const a=this.a;a.push(v);let i=a.length-1;while(i){const p=(i-1)>>1;if(a[p][1]<=v[1])break;a[i]=a[p];i=p;}a[i]=v;}
 pop(){const a=this.a,top=a[0],v=a.pop();if(a.length){let i=0;while(i*2+1<a.length){let j=i*2+1;if(j+1<a.length&&a[j+1][1]<a[j][1])j++;if(a[j][1]>=v[1])break;a[i]=a[j];i=j;}a[i]=v;}return top;}
}
export function createNavigator(layout,radius=.33,options={}){
 const obstacles=layout.instances.filter(i=>!i.motion&&!i.mountedOn&&!i.heldBy).flatMap(colliderFor);
 const x0=layout.bounds.x[0],z0=layout.bounds.z[0],width=layout.bounds.x[1]-x0+1,height=layout.bounds.z[1]-z0+1;
 const cells=new Uint8Array(width*height),cost=new Float32Array(cells.length);
 const key=(x,z)=>(z-z0)*width+x-x0;
 const coords=k=>[k%width+x0,Math.floor(k/width)+z0];
 for(let z=z0;z<z0+height;z++)for(let x=x0;x<x0+width;x++){
  const k=key(x,z);cells[k]=walkable(layout,obstacles,x,z,radius)?1:0;cost[k]=3;
  if(options.pedestrian&&x>50&&z>44)cells[k]=0;
  if(options.pedestrian&&Math.abs(z)<20.05){const b=layout.bridges.find(b=>Math.abs(x-b.x)<b.walkHalfWidth);if(b&&(Math.abs(x-b.x)<.9||options.bridgeX!==undefined&&b.x!==options.bridgeX))cells[k]=0;}
  if(options.roadIds&&!layout.roads.some(road=>options.roadIds.includes(road.id)&&x>=Math.min(road.a[0],road.b[0])-road.width/2+radius&&x<=Math.max(road.a[0],road.b[0])+road.width/2-radius&&z>=Math.min(road.a[1],road.b[1])-road.width/2+radius&&z<=Math.max(road.a[1],road.b[1])+road.width/2-radius))cells[k]=0;
  for(const road of layout.roads){
   const [ax,az]=road.a,[bx,bz]=road.b;
   if(x>=Math.min(ax,bx)-road.width/2&&x<=Math.max(ax,bx)+road.width/2&&z>=Math.min(az,bz)-road.width/2&&z<=Math.max(az,bz)+road.width/2)cost[k]=1;
  }
  if(options.pedestrian&&Math.abs(z)>10&&Math.abs(z)<18)cost[k]+=4;
  // Prefer walking bands beside the vehicle lane, while still allowing crossings.
  if(Math.abs(x+44)<1.8||Math.abs(x-44)<1.8||Math.abs(z+34)<1.8||Math.abs(z-40)<1.8)cost[k]+=1.8;
 }
 function nearest(p,avoid,checkSegment=true){
  const x=Math.round(p[0]),z=Math.round(p[1]);
  for(let r=0;r<=8;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   if(Math.abs(dx)!==r&&Math.abs(dz)!==r)continue;
   const nx=x+dx,nz=z+dz;if(nx<x0||nz<z0||nx>=x0+width||nz>=z0+height)continue;
   if(cells[key(nx,nz)]&&!avoid?.(nx,nz)&&(!checkSegment||!blockedSegment(p,[nx,nz],avoid)))return key(nx,nz);
  }
  return null;
 }
 function path(from,to,avoid){
  avoid=avoid?.point||avoid;
  // A path query checks the same quarter-grid points from adjacent edges repeatedly.
  const predicate=avoid,checks=new Map(),lane=to[1]<from[1]?1:-1;if(predicate)avoid=(x,z)=>{
   // Test the same fractional bridge lane that the returned route will use.
   // Testing the integer grid at ±1 m falsely blocks the safe ±1.6 m lane.
   if(options.pedestrian&&Math.abs(z)<20.05){const b=layout.bridges.find(b=>Math.abs(x-b.x)<b.walkHalfWidth+.35);if(b)x=b.x+lane*1.6;}

   // Far-away pedestrians move before arrival; use the static road graph there,
   // then replan locally when someone actually obstructs the next steps.
   if((x-from[0])**2+(z-from[1])**2>36&&(x-to[0])**2+(z-to[1])**2>6.25)return false;
   const k=Math.round(x*4)+','+Math.round(z*4);if(!checks.has(k))checks.set(k,predicate(x,z));return checks.get(k);
  };
  const start=nearest(from,avoid),goal=nearest(to,avoid,false);if(start===null||goal===null)return [];
  const g=new Float64Array(cells.length);g.fill(Infinity);g[start]=0;
  const parent=new Int32Array(cells.length),closed=new Uint8Array(cells.length);parent.fill(-1);const open=new Heap();open.push([start,0]);
  while(open.a.length){
   const [k]=open.pop();if(closed[k])continue;closed[k]=1;if(k===goal)break;const [x,z]=coords(k);
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,nz=z+dz;if(nx<x0||nz<z0||nx>=x0+width||nz>=z0+height)continue;
    const next=key(nx,nz);if(!cells[next]||blockedSegment([x,z],[nx,nz],avoid))continue;
    const score=g[k]+cost[next];if(score>=g[next])continue;
    g[next]=score;parent[next]=k;open.push([next,score+Math.abs(nx-to[0])+Math.abs(nz-to[1])]);
   }
  }
  if(start!==goal&&parent[goal]===-1)return [];
  const out=[];for(let k=goal;k!==-1;k=parent[k]){out.push(coords(k));if(k===start)break;}
  const ordered=out.reverse();return options.pedestrian?bridgeLanePath(layout,ordered,from,to):ordered;
 }
 return {path,obstacles};
}

const loop=[];
function line(x,z){loop.push([x,z]);}
function arc(cx,cz,start){for(let i=1;i<=16;i++){const a=start+i*Math.PI/32;line(cx+Math.cos(a)*6,cz+Math.sin(a)*6);}}
line(-44,34);line(-44,-28);arc(-38,-28,Math.PI);line(38,-34);arc(38,-28,Math.PI*1.5);
line(44,34);arc(38,34,0);line(-38,40);arc(-38,34,Math.PI/2);
export const carriageLoop=loop;
export const carriageLoopLength=loop.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-loop[i][0],p[1]-loop[i][1]),0);
export function carriagePose(distance){
 let d=((distance%carriageLoopLength)+carriageLoopLength)%carriageLoopLength;
 for(let i=1;i<loop.length;i++){
  const a=loop[i-1],b=loop[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(d<=len)return {x:a[0]+dx*d/len,z:a[1]+dz*d/len,yaw:Math.atan2(-dx,-dz)};d-=len;
 }
 return {x:-44,z:34,yaw:0};
}
export function carriageContains(pose,x,z,r=.36){
 const dx=x-pose.x,dz=z-pose.z,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
 const lx=dx*c-dz*s,lz=dx*s+dz*c;
 return Math.abs(lx)<.91+r&&lz> -4.35-r&&lz<1.8+r;
}
function clearance(pose,x,z){
 const dx=x-pose.x,dz=z-pose.z,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
 const lx=dx*c-dz*s,lz=dx*s+dz*c;
 return Math.max(Math.abs(lx)-.91,-4.35-lz,lz-1.8);
}
export function pedestrianBlocked(current,look,speed,from,x,z,family=false){
 if((Math.abs(x-current.x)>9||Math.abs(z-current.z)>9)&&(Math.abs(x-look.x)>9||Math.abs(z-look.z)>9))return false;
 const offsets=family?[[0,0],[.8,.15],[-.7,.25]]:[[0,0]];
 const oldGap=Math.min(...offsets.map(([ox,oz])=>clearance(current,from[0]+ox,from[1]+oz)));
 const newGap=Math.min(...offsets.map(([ox,oz])=>clearance(current,x+ox,z+oz)));
 // Someone already inside the comfort buffer can step away from the stopped vehicle.
 // A pedestrian already in the comfort buffer must be able to step sideways:
 // a rectangle's signed clearance stays constant until its corner is cleared.
 if(oldGap<.72&&newGap>=oldGap-1e-5&&newGap>.34)return false;
 if(newGap<.62)return true;
 return speed>.2&&offsets.some(([ox,oz])=>carriageSwept(current,look,x+ox,z+oz,.62));
}
export function carriageSwept(from,to,x,z,r=.36){
 const delta=Math.atan2(Math.sin(to.yaw-from.yaw),Math.cos(to.yaw-from.yaw));
 for(let i=0;i<=5;i++){const t=i/5;if(carriageContains({x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t,yaw:from.yaw+delta*t},x,z,r))return true;}
 return false;
}
export function stepTraffic(distance,speed,dt,people){
 const current=carriagePose(distance),nextSpeed=Math.min(speeds.carriage,speed+dt*1.6);
 const reach=nextSpeed*dt+.12,ahead=Array.from({length:4},(_,n)=>carriagePose(distance+reach*n/3));
 const waiting=people.some(p=>ahead.some(pose=>carriageContains(pose,p[0],p[1],(p[2]??.48)+.04)));
 if(waiting){
  // Keep priority with a short, safe slow approach while a pedestrian clears
  // the comfort buffer; retain a hard guard for actual occupied space.
  const slow=Math.min(nextSpeed,.45),next=carriagePose(distance+slow*dt);
  if(!people.some(p=>carriageContains(next,p[0],p[1],(p[2]??.48)+.01)))return {distance:distance+slow*dt,speed:slow,waiting:false};
  return {distance,speed:0,waiting:true};
 }
 return {distance:distance+nextSpeed*dt,speed:nextSpeed,waiting:false};
}
export function stepWalker(state,dt,nav,stop,blocked){
 if(state.repathWait>0){state.repathWait=Math.max(0,state.repathWait-dt);state.moving=false;return 'yield';}
 if(state.wait>0){state.wait=Math.max(0,state.wait-dt);state.moving=false;return 'waiting';}
 if(!state.path?.length){state.path=nav.path([state.x,state.z],stop.point,blocked);state.cursor=0;if(!state.path.length){state.repathWait=.18+(state.stop%3)*.04;state.moving=false;return 'yield';}}
 while(state.cursor<state.path.length&&Math.hypot(state.path[state.cursor][0]-state.x,state.path[state.cursor][1]-state.z)<.10)state.cursor++;
 if(state.cursor>=state.path.length){state.path=null;state.wait=stop.wait;state.moving=false;return 'arrived';}
 const p=state.path[state.cursor],dx=p[0]-state.x,dz=p[1]-state.z,len=Math.hypot(dx,dz),step=Math.min(len,state.speed*dt);
 const x=state.x+dx/len*step,z=state.z+dz/len*step;
 if(blocked?.(x,z)){
  state.moving=false;state.blockedTime=(state.blockedTime||0)+dt;
  if(state.blockedTime>.45){state.path=null;state.cursor=0;state.blockedTime=.13;}
  // Take small collision-tested yielding steps around another pedestrian. The
  // common side preference avoids two opposing walkers mirroring each other.
  if(state.blockedTime>.12)for(const angle of [-.6,.6,-1.05,1.05,-1.48,1.48]){
   const c=Math.cos(angle),s=Math.sin(angle),vx=(dx*c+dz*s)/len,vz=(dz*c-dx*s)/len,nx=state.x+vx*step,nz=state.z+vz*step;
   if(!blocked(nx,nz)){state.x=nx;state.z=nz;state.yaw=Math.atan2(-vx,-vz);state.moving=true;return 'walking';}
  }
  if(state.blockedTime>.7){state.path=nav.path([state.x,state.z],stop.point,blocked);state.cursor=0;state.blockedTime=0;}
  return 'yield';
 }
 state.blockedTime=0;
 state.x=x;state.z=z;state.yaw=Math.atan2(-dx,-dz);state.moving=true;return 'walking';
}
