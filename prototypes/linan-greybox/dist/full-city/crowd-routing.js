import {walkable} from './spatial.js?v=20261101-45';

// Keep the centre of each bridge open for the player and the carriage. Walkers
// use separate directional bands, with admission counted per person, not party.
export function bridgeAt(layout,x,z,reach=12.8){
 return Math.abs(z)<reach?layout.bridges.find(b=>Math.abs(x-b.x)<b.walkHalfWidth+.35):null;
}
export function bridgeLanePath(layout,path,from,to){
 const side=to[1]<from[1]?1:-1;
 return path.map(([x,z])=>{const b=bridgeAt(layout,x,z,20.05);return b?[b.x+side*1.60,z]:[x,z];});
}
export function pedestrianBandClear(layout,x,z){const b=bridgeAt(layout,x,z,20);return !b||Math.abs(x-b.x)>=(b.x===0?1.05:1.53);}
export function pedestrianStepClear(layout,fromX,fromZ,x,z){
 if(pedestrianBandClear(layout,x,z))return true;
 if(pedestrianBandClear(layout,fromX,fromZ))return false;
 const b=bridgeAt(layout,x,z,20);
 return !!b&&(Math.abs(x-b.x)>Math.abs(fromX-b.x)+.00001||Math.abs(z)>Math.abs(fromZ)+.00001);
}
export function createBridgeFlow(layout){
 let people=[],claims=new Map(),reserved=new Set(),vehicle=null;
 function vehicleReservations(distance,reach){const out=new Set();for(let d=-7;d<=reach;d+=2){const p=carriagePosition(distance+d);for(const b of layout.bridges)if(Math.abs(p.x-b.x)<1.5&&Math.abs(p.z)<17)out.add(b.x);}return out;}
 let carriagePosition=()=>({x:999,z:999});
 return {
  setCarriagePath(fn){carriagePosition=fn;},
  begin(next,context={}){people=next;claims=new Map();vehicle=context.vehicleDistance===undefined?null:carriagePosition(context.vehicleDistance);reserved=context.vehicleDistance===undefined?new Set():vehicleReservations(context.vehicleDistance,72);},
  allows(ids,from,to){
   if(Math.hypot(to[0]-from[0],to[1]-from[1])>.6)return true;
   const b=bridgeAt(layout,...to);if(!b||bridgeAt(layout,...from)?.x===b.x)return true;
   if(ids.length!==1||reserved.has(b.x))return false;
   if(people.some(p=>!ids.includes(p.id)&&bridgeAt(layout,p.x,p.z)?.x===b.x))return false;
   if([...claims].some(([id,x])=>x===b.x&&!ids.includes(id)))return false;
   claims.set(ids[0],b.x);return true;
  },

  vehicleCanEnter(from,to){const b=bridgeAt(layout,to.x,to.z);return !b||bridgeAt(layout,from.x,from.z)?.x===b.x||!people.some(p=>bridgeAt(layout,p.x,p.z)?.x===b.x);},
  counts(){return layout.bridges.map(b=>({x:b.x,count:people.filter(p=>bridgeAt(layout,p.x,p.z)?.x===b.x).length+(vehicle&&bridgeAt(layout,vehicle.x,vehicle.z)?.x===b.x?1:0)}));}
 };
}

export function distributedStops(layout,obstacles,bases,seed,occupied=[]){
 const reserved=[];
 return bases.map((base,index)=>{
  let point=null;
  // Unique shop-front slots prevent dozens of people trying to occupy one goal.
  for(let n=0;n<128;n++){
   const a=(seed*2.399963+index*.73+n*2.399963),r=1.4+n*.065;
   const x=base.point[0]+Math.cos(a)*r,z=base.point[1]+Math.sin(a)*r;
   const vehicleLane=Math.abs(x+44)<1.8||Math.abs(x-44)<1.8||Math.abs(z+34)<1.8||Math.abs(z-40)<1.8;
   if(vehicleLane||bridgeAt(layout,x,z,16)||!walkable(layout,obstacles,x,z,.51))continue;
   if(occupied.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.08)||reserved.some(p=>Math.hypot(p[0]-x,p[1]-z)<1.08))continue;
   point=[x,z];break;
  }
  point??=base.point.slice();reserved.push(point);
  return {...base,point,wait:Math.min(base.wait,4)+(seed%3)*.6};
 });
}
