import {bridgeAt} from './crowd-routing.js?v=20261101-45';
import {stepWalker} from './navigation.js?v=20261101-45';

// Parties wait on the bank; only one member obtains the bridge token. Once
// everyone is on the opposite bank, the ordinary group formation resumes.
export function stepPartyCrossing({state,members,layout,bridgeX,targetZ,dt,position,place,nav,blocked,exitFormation,validExit}){
 let pass=state.bridgePass;
 if(!pass){
  if(state.z*targetZ>=0||Math.abs(state.z)>22||Math.abs(state.z)<14.5||Math.abs(state.x-bridgeX)>7)return false;
  const side=Math.sign(state.z),yaw=side>0?0:Math.PI;let anchor=null,poses=null;
  search:for(const z of [24,26,29,32])for(const dx of [0,1,-1,2,-2]){
   const candidate=[bridgeX===0?dx:bridgeX-Math.sign(bridgeX)*2.7+dx,-side*z],points=exitFormation(candidate,yaw);
   if(points.every((p,n)=>validExit(members[n],p))){anchor=candidate;poses=points;break search;}
   if(anchor)break;
  }
  if(!anchor){for(const item of members)place(item,null,null,false,'在岸邊等候空位');return true;}
  const order=members.map((item,n)=>({n,p:position(item)})).sort((a,b)=>Math.abs(a.p[2])-Math.abs(b.p[2])).map(a=>a.n);
  pass=state.bridgePass={bridgeX,anchor,poses,yaw,order,index:0,walker:null};state.path=null;
 }
 for(const item of members)place(item,null,null,false,'在岸邊等候同行者過橋');
 const index=pass.order[pass.index],item=members[index],p=position(item);
 pass.walker??={x:p[0],z:p[2],yaw:pass.yaw,speed:Math.max(1.45,state.speed),wait:0,path:null,cursor:0,stop:0,moving:false};
 const walker=pass.walker,guard=(x,z)=>blocked(item,[walker.x,walker.z],[x,z]);
 guard.point=(x,z)=>blocked(item,[x,z],[x,z],true);
 let result;
 if(walker.bridgeTransit||bridgeAt(layout,walker.x,walker.z)){
  walker.bridgeTransit=true;const direction=Math.cos(pass.yaw)>0?-1:1;
  if(advanceBridgeTransit(walker,pass.bridgeX,direction,dt,(from,to)=>!blocked(item,from,to,false,true))){walker.bridgeTransit=false;walker.path=null;}
  result='walking';
 }else result=stepWalker(walker,dt,nav(pass.bridgeX),{point:pass.poses[index],wait:0},guard);
 place(item,[walker.x,walker.z],walker.yaw,walker.moving,bridgeAt(layout,walker.x,walker.z)?'依次過橋':'前往岸邊會合');
 if(result==='arrived'){
  pass.index++;pass.walker=null;
  if(pass.index===members.length){state.x=pass.anchor[0];state.z=pass.anchor[1];state.yaw=pass.yaw;state.formationYaw=pass.yaw;state.narrow=false;state.narrowBlend=0;state.path=null;state.cursor=0;state.wait=.4;delete state.bridgePass;}
 }
 return true;
}

// Once admitted, clear the narrow deck continuously instead of replanning on
// integer navigation cells inside the vehicle's warning corridor.
export function advanceBridgeTransit(walker,bridgeX,direction,dt,clear){
 const lane=bridgeX+(direction<0?1.6:-1.6),step=walker.speed*dt;
 const x=walker.x+Math.max(-step,Math.min(step,lane-walker.x)),z=walker.z+direction*step;
 walker.moving=false;
 for(const p of [[x,z],[x,walker.z],[walker.x,z]]){
  if(Math.hypot(p[0]-walker.x,p[1]-walker.z)<.00001||!clear([walker.x,walker.z],p))continue;
  const dx=p[0]-walker.x,dz=p[1]-walker.z;walker.x=p[0];walker.z=p[1];walker.yaw=Math.atan2(-dx,-dz);walker.moving=true;break;
 }
 return direction*walker.z>13.3;
}
