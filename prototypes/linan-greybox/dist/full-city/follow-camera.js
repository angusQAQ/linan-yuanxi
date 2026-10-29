export const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
// Slab test against expanded boxes gives the camera a physical margin, not a single thin ray.
export function cameraClearance(from,to,boxes,radius=.24){
 const vector=to.map((v,i)=>v-from[i]),length=Math.hypot(...vector);let closest=1;
 for(const b of boxes){
  let enter=0,exit=1,hit=true;
  for(let n=0;n<3;n++){
   const lo=b.min[n]-radius,hi=b.max[n]+radius,d=vector[n];
   if(Math.abs(d)<1e-8){if(from[n]<lo||from[n]>hi){hit=false;break;}continue;}
   let a=(lo-from[n])/d,z=(hi-from[n])/d;if(a>z)[a,z]=[z,a];enter=Math.max(enter,a);exit=Math.min(exit,z);if(enter>exit){hit=false;break;}
  }
  if(hit&&exit>=0&&enter<=1)closest=Math.min(closest,Math.max(0,enter));
 }
 return closest>=1?length:Math.max(0,length*closest-.12);
}
export function keepCameraClear(focus,position,boxes){
 const delta=position.map((v,i)=>v-focus[i]),length=Math.hypot(...delta)||1,allowed=Math.min(length,cameraClearance(focus,position,boxes));
 return delta.map((v,i)=>focus[i]+v*allowed/length);
}
export function planFollowCamera(focus,yaw,distance,pitch,boxes,previousYaw=yaw){
 let best=null;
 for(const offset of [0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4,Math.PI]){
  const angle=yaw+offset,position=[focus[0]+Math.sin(angle)*Math.cos(pitch)*distance,focus[1]+Math.sin(pitch)*distance,focus[2]+Math.cos(angle)*Math.cos(pitch)*distance];
  const free=cameraClearance(focus,position,boxes),score=free-Math.abs(offset)*.85-Math.abs(angleDelta(angle,previousYaw))*.22;
  if(!best||score>best.score)best={position:keepCameraClear(focus,position,boxes),yaw:angle,free,score,mode:Math.abs(offset)<.1?'follow':'orbit'};
 }
 if(best.free<2.6){
  const above=[focus[0],focus[1]+7.2,focus[2]+.15],free=cameraClearance(focus,above,boxes);
  if(free>best.free+1)best={position:keepCameraClear(focus,above,boxes),yaw:previousYaw,free,score:free,mode:'raised'};
 }
 return best;
}
