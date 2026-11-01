import * as T from 'three';

// Metre-sized masonry, shared by every road tile and bridge approach. The
// existing albedo supplies stone grain; the shader supplies clear mortar joints.
export function stoneRoadMaterial(map){
 const material=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.055,color:'#c3b39b',roughness:.98});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vStoneCoord;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStoneCoord=position.xz;');
  shader.fragmentShader='varying vec2 vStoneCoord;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float row=floor(vStoneCoord.y/.43);
   vec2 stoneUV=vec2((vStoneCoord.x+mod(row,2.)*.36)/.72,vStoneCoord.y/.43);
   vec2 edge=min(fract(stoneUV),1.-fract(stoneUV))*vec2(.72,.43);
   float joint=1.-smoothstep(.010,.027,min(edge.x,edge.y));
   float grain=fract(sin(dot(floor(stoneUV),vec2(127.1,311.7)))*43758.5453);
   diffuseColor.rgb*=.86+grain*.28;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.091,.074),joint*.80);
  `);
 };
 material.customProgramCacheKey=()=> 'linan-stone-joints-v41';return material;
}
