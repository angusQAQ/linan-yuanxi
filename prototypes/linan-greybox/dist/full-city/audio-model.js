// World units are metres. A finite falloff makes a distant street truly quiet.
export function distanceGain(distance,near=2,far=16){if(distance<=near)return 1;if(distance>=far)return 0;const t=(distance-near)/(far-near);return (1-t*t*(3-2*t))**1.5;}
export function sourceMix(listener,position,yaw,near,far){const dx=position[0]-listener[0],dy=position[1]-listener[1],dz=position[2]-listener[2],distance=Math.hypot(dx,dy,dz);return {distance,gain:distanceGain(distance,near,far),pan:Math.max(-.9,Math.min(.9,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(3,Math.hypot(dx,dz))))};}
export function riverPoint(layout,listener){return [Math.max(layout.bounds.x[0],Math.min(layout.bounds.x[1],listener[0])),-.6,Math.max(layout.river.z[0],Math.min(layout.river.z[1],listener[2]))];}
export function voiceProfile(item){
 const id=item.asset;if(id==='C05')return 'boy';if(id==='C06')return 'girl';if(['C02','C11','C17'].includes(id))return 'elder_man';if(id==='C18')return 'elder_woman';if(['C04','C08','C09','C21'].includes(id))return 'young_woman';if(['C07','C22'].includes(id))return 'woman';return 'man';
}
// Keep the speaker's age and sex even when their activity changes.
export function chatterKeys(manifest,contextName,profile){
 const group=manifest.chats[contextName];
 return group?.[profile]||manifest.chats[profile==='boy'||profile==='girl'?'child':'street']?.[profile]||[];
}
export function chatterContext(item,task=''){
 if(item.socialGroup?.id==='four-maidens')return 'ornaments';
 const child=['C05','C06'].includes(item.asset);
 if(item.quayActivity)return 'river';
 if(child&&['parkPlay'].includes(item.motion?.kind))return 'child';
 function fromText(text){
  if(/放燈|河畔|河邊|沿河|月影/.test(text))return 'river';
  if(/小園|野餐|席|賞月/.test(text))return 'park';
  if(/魚龍|表演|演出|舞場/.test(text))return 'performance';
  if(/飲茶|喝茶|茶館/.test(text))return 'tea';
  if(/吃|品嘗|小吃|點心/.test(text))return 'food';
  if(/頭飾|簪花|雪柳/.test(text)&&voiceProfile(item).includes('woman'))return 'ornaments';
  return null;
 }
 const current=fromText(task);if(current)return current;
 if(task&&/行走|沿街|散步|閒逛|巡遊|閒談|避讓|過橋/.test(task))return child?'child':'street';
 return fromText(item.behavior?.task||'')||(item.behavior?.kind==='picnic'?'park':item.behavior?.kind==='watch'?'performance':item.behavior?.kind==='eat'?'food':child?'child':'street');
}
export function marketField(layout,listener,getPosition,people,places=null){
 let best={distance:Infinity,position:[...listener],gain:0};
 for(const item of (places||layout.instances.filter(i=>/^[SB]/.test(i.asset)&&(i.asset.startsWith('S')||['B01','B02','B03','B05','B06'].includes(i.asset))))){
  const p=item.position,d=Math.hypot(p[0]-listener[0],p[2]-listener[2]);if(d<best.distance)best={distance:d,position:[p[0],1.1,p[2]],gain:distanceGain(d,4,19)};
 }
 const close=people.map(item=>({item,p:getPosition(item)})).filter(({p})=>Math.hypot(p[0]-listener[0],p[2]-listener[2])<9);
 const crowd=close.reduce((n,{p})=>n+distanceGain(Math.hypot(p[0]-listener[0],p[2]-listener[2]),2,9),0);
 if(crowd>2){const gain=Math.min(.8,crowd*.11);if(gain>best.gain)best={distance:0,gain,position:[close.reduce((n,a)=>n+a.p[0],0)/close.length,1.1,close.reduce((n,a)=>n+a.p[2],0)/close.length]};}
 if(listener[0]>50&&listener[2]>44)return {...best,gain:0};return best;
}
export function finalStudyStartsReview(id,records,discovered){return id==='alley'&&discovered&&['lantern','avenue','dance','adornment','moon'].every(k=>records.has(k));}
