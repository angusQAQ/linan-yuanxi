import {createNavigator,stepWalker,pedestrianBlocked} from './navigation.js?v=20261101-45';

export const maidenStops=[
 {point:[41.3,-25],task:'結伴挑選頭飾',wait:7},
 {point:[41.3,27],task:'東街賞月看船',wait:6},
 {point:[20,40],task:'沿南街賞燈',wait:6},
 {point:[-41.3,37],task:'在燈市看小吃攤',wait:8},
 {point:[-41.3,-24],task:'在長街看攤販',wait:8},
 {point:[-18,-34],task:'在舞場旁欣賞魚龍舞',wait:7},
 {point:[15,-34],task:'沿北街賞燈',wait:6},
 {point:[41.3,-28],task:'四人笑語閒談',wait:7},
];
export const maidenOffsets=[[-.65,-.8],[.65,-.8],[-.65,.8],[.65,.8]];
export function createMaidenNavigator(layout){return createNavigator(layout,.58,{roadIds:['west','north','east','south','northquay','southquay'],pedestrian:true});}
export function createMaidenState(){return {x:41.3,z:-25,yaw:0,speed:1.4,wait:4,path:null,cursor:0,stop:1,moving:false,lastStop:0};}
export function maidenPositions(state){
 const blend=state.narrowBlend??(state.narrow?1:0),turn=Math.atan2(Math.sin((state.formationYaw??state.yaw)-state.yaw),Math.cos((state.formationYaw??state.yaw)-state.yaw));
 const angle=(state.yaw||0)+turn*blend,c=Math.cos(angle),s=Math.sin(angle),column=[[0,-2.4],[0,-.8],[0,.8],[0,2.4]];
 const offsets=maidenOffsets.map(([x,z],i)=>[x*(1-blend),z*(1-blend)+column[i][1]*blend]);
 return offsets.map(([x,z])=>[state.x+x*c+z*s,state.z-x*s+z*c]);
}
export function stepMaidens(state,dt,nav,current,look,speed,extraBlocked){
 // Sample a ring enclosing every formation orientation while avoiding the vehicle.
 const blocked=(x,z)=>{
  if(extraBlocked?.(x,z))return true;
  for(let n=0;n<8;n++){
   const a=n*Math.PI/4,ox=Math.cos(a)*1.05,oz=Math.sin(a)*1.05;
   if(pedestrianBlocked(current,look,speed,[state.x+ox,state.z+oz],x+ox,z+oz))return true;
  }
  return false;
 };
 blocked.point=extraBlocked?.point||blocked;
 const result=stepWalker(state,dt,nav,maidenStops[state.stop],blocked);
 if(result==='arrived'){state.lastStop=state.stop;state.stop=(state.stop+1)%maidenStops.length;}
 return result;
}
