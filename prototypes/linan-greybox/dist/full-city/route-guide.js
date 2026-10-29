import * as T from 'three';
export function createRouteGuide(scene,height){
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([-.35,0,.27,0,0,-.32,.35,0,.27,.35,0,.27,0,0,.08,-.35,0,.27],3));geometry.computeVertexNormals();
 const arrows=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({color:'#ffdc7e',side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),96);arrows.frustumCulled=false;arrows.renderOrder=4;arrows.count=0;scene.add(arrows);const dummy=new T.Object3D();
 function update(path,player,visible){arrows.visible=visible;arrows.count=0;document.body.dataset.routeArrows='0';if(!visible||path.length<2)return;let remainder=0,travel=0,n=0;for(let i=1;i<path.length&&n<96;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.001)continue;for(let d=remainder;d<len;d+=1.45){travel+=1.45;const x=a[0]+dx*d/len,z=a[1]+dz*d/len;if(Math.hypot(x-player.x,z-player.z)<1.1)continue;if(travel>70)break;dummy.position.set(x,height(x,z)+.07,z);dummy.rotation.set(0,Math.atan2(-dx,-dz),0);dummy.scale.setScalar(1);dummy.updateMatrix();arrows.setMatrixAt(n++,dummy.matrix);}remainder=(remainder-len)%1.45;if(remainder<0)remainder+=1.45;if(travel>70)break;}arrows.count=n;arrows.instanceMatrix.needsUpdate=true;document.body.dataset.routeArrows=String(n);}
 return {update};
}
