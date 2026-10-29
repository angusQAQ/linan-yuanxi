import {createNavigator,stepWalker,pedestrianBlocked} from './navigation.js?v=20261025-11';

export const maidenStops=[
 {point:[42,-25],task:'結伴挑選頭飾',wait:9},
 {point:[42,16],task:'東橋賞月看船',wait:8},
 {point:[20,40],task:'沿南街賞燈',wait:7},
 {point:[-41,24],task:'在燈市看小吃攤',wait:10},
 {point:[-41,-24],task:'在長街看攤販',wait:10},
 {point:[0,-39],task:'欣賞魚龍舞',wait:10},
 {point:[-2,16],task:'中央橋賞景',wait:8},
 {point:[42,32],task:'四人笑語閒談',wait:8},
];
export const maidenOffsets=[[-.65,-.8],[.65,-.8],[-.65,.8],[.65,.8]];
export function createMaidenNavigator(layout){return createNavigator(layout,1.4,{roadIds:['west','north','east','south','middle','northquay','southquay']});}
export function createMaidenState(){return {x:42,z:-25,yaw:0,speed:1.4,wait:4,path:null,cursor:0,stop:1,moving:false,lastStop:0};}
export function maidenPositions(state){
 const c=Math.cos(state.yaw||0),s=Math.sin(state.yaw||0);
 return maidenOffsets.map(([x,z])=>[state.x+x*c+z*s,state.z-x*s+z*c]);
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
 const result=stepWalker(state,dt,nav,maidenStops[state.stop],blocked);
 if(result==='arrived'){state.lastStop=state.stop;state.stop=(state.stop+1)%maidenStops.length;}
 return result;
}
