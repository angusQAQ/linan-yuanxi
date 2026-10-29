// Local -Z is the front; consecutive parts share the same world-space socket.
export function dragonPose(time=0,count=8,length=2.7){
  const points=[[0,3.85,0]];
  for(let i=0;i<count;i++){
    const yaw=Math.PI/2+.34*Math.sin(time*.24+i*.62);
    const p=points.at(-1);points.push([p[0]+Math.sin(yaw)*length,p[1],p[2]+Math.cos(yaw)*length]);
  }
  const cx=(points[0][0]+points.at(-1)[0])/2;
  const cz=(Math.min(...points.map(p=>p[2]))+Math.max(...points.map(p=>p[2])))/2;
  for(const p of points){p[0]-=cx;p[2]+=-42-cz;}
  return points.slice(0,-1).map((front,i)=>{
    const rear=points[i+1],yaw=Math.atan2(rear[0]-front[0],rear[2]-front[2]);
    const center=front.map((v,j)=>(v+rear[j])/2);
    const ox=.34*Math.cos(yaw)-.18*Math.sin(yaw),oz=-.34*Math.sin(yaw)-.18*Math.cos(yaw);
    return {index:i,front,rear,center,yaw,dancer:[center[0]-ox,0,center[2]-oz]};
  });
}
export function facing(yaw=0){
  const names=['北','西','南','東'];
  return names[((Math.round(yaw/(Math.PI/2))%4)+4)%4];
}
