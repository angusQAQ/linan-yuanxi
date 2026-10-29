// Block-and-sphere animation previews; these do not load production GLB rigs.
export function fishDancePose(time,anchor,phase=0){
  const t=time*.7+phase;
  return {position:[anchor[0]+Math.cos(t),anchor[1],anchor[2]+Math.sin(t)*.6],
    yaw:Math.atan2(Math.sin(t),-.6*Math.cos(t)),step:Math.sin(time*5+phase)*.18};
}
export function stageDancePose(time,anchor,phase=0){
  const t=time*2+phase;
  return {position:[anchor[0]+Math.sin(t)*.24,anchor[1],anchor[2]+Math.sin(t*.5)*.12],
    body:[Math.sin(t)*.035,Math.sin(t*.5)*.08,Math.sin(t)*.06],
    armL:[-.45+Math.sin(t)*.28,0,.8+Math.sin(t*.5)*.3],
    armR:[-.45+Math.sin(t+Math.PI)*.28,0,-.8-Math.sin(t*.5)*.3],
    step:Math.sin(t)*.23};
}
export function parkPlayPose(time,anchor,phase=0){
  const t=time*.65+phase;
  return {position:[anchor[0]+Math.cos(t)*.65,anchor[1],anchor[2]+Math.sin(t)*.45],
    yaw:Math.atan2(.65*Math.sin(t),-.45*Math.cos(t))};
}
