export function findPath(start,end,isWalkable){
 const step=1.25,min=-48,size=78;
 const toCell=p=>[Math.round((p.x-min)/step),Math.round((p.z-min)/step)];
 const point=(x,z)=>({x:min+x*step,z:min+z*step});
 const key=(x,z)=>z*size+x;
 const valid=(x,z)=>x>=0&&z>=0&&x<size&&z<size&&isWalkable(min+x*step,min+z*step,.4);
 function nearest(cell){if(valid(...cell))return cell;for(let r=1;r<=8;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.abs(dx)!==r&&Math.abs(dz)!==r)continue;const c=[cell[0]+dx,cell[1]+dz];if(valid(...c))return c;}return null;}
 const a=nearest(toCell(start)),b=nearest(toCell(end));if(!a||!b)return null;
 const open=[{x:a[0],z:a[1],f:0}],came=new Map(),g=new Map([[key(...a),0]]),closed=new Set();let loops=0;
 while(open.length&&loops++<7000){let best=0;for(let i=1;i<open.length;i++)if(open[i].f<open[best].f)best=i;const n=open.splice(best,1)[0],nk=key(n.x,n.z);if(closed.has(nk))continue;if(n.x===b[0]&&n.z===b[1]){const path=[point(n.x,n.z)];let k=nk;while(came.has(k)){k=came.get(k);path.push(point(k%size,Math.floor(k/size)));}path.reverse();return path.slice(1);}
 closed.add(nk);for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){const x=n.x+dx,z=n.z+dz;if(!valid(x,z)||closed.has(key(x,z)))continue;if(dx&&dz&&(!valid(n.x+dx,n.z)||!valid(n.x,n.z+dz)))continue;const ng=g.get(nk)+Math.hypot(dx,dz),kk=key(x,z);if(ng>=(g.get(kk)??Infinity))continue;g.set(kk,ng);came.set(kk,nk);open.push({x,z,f:ng+Math.hypot(b[0]-x,b[1]-z)});}}
 return null;
}
