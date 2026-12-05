const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
export function steerYaw(current,target,dt,{rate=.7,damping=2.2,dead=.035}={}){const diff=delta(target,current);if(Math.abs(diff)<dead)return current;const amount=diff*(1-Math.exp(-dt*damping));return current+Math.max(-rate*dt,Math.min(rate*dt,amount));}
export function followPhoneYaw(current,target,dt,running=false){return steerYaw(current,target,dt,{rate:running?1.2:1.05,damping:5,dead:.012});}
export function phoneFollowTarget(basisYaw,forward,right){const length=Math.hypot(forward,right);return length<.001||forward/length<-.12?null:basisYaw-Math.atan2(right,forward);}
export function pathHeading(path,cursor,position,distance=3.8){
 let origin=position,left=distance,target=path[cursor];if(!target)return null;
 for(let i=cursor;i<path.length;i++){const p=path[i],d=Math.hypot(p[0]-origin[0],p[1]-origin[1]);if(d>=left){const t=left/d;target=[origin[0]+(p[0]-origin[0])*t,origin[1]+(p[1]-origin[1])*t];break;}left-=d;origin=p;target=p;}
 return Math.atan2(-(target[0]-position[0]),-(target[1]-position[1]));
}
