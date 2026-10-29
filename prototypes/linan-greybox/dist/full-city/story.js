export const observationIds=['lantern','avenue','dance','adornment','moon'];
export function activeObservation(records,complete=false){return observationIds.find(id=>!records.has(id))||(complete?null:'alley');}
export function recordObservation(records,id){if(observationIds.includes(id)&&id===activeObservation(records))records.add(id);return records.size;}
export function endingCheck(records,player,yaw,target){
  if(observationIds.some(id=>!records.has(id)))return {ok:false,reason:'materials'};
  if(player.z<55.6||Math.hypot(player.x-target[0],player.z-target[2])>11)return {ok:false,reason:'position'};
  const angle=Math.atan2(player.x-target[0],player.z-target[2]);
  const delta=Math.atan2(Math.sin(yaw-angle),Math.cos(yaw-angle));
  if(Math.abs(delta)>Math.PI*.30)return {ok:false,reason:'turn'};
  return {ok:true,reason:'ready'};
}
