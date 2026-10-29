// The same mapping is used by the game and the animation acceptance gallery.
export const behaviourClips={craft:'Craft',vendor:'SellFood',hawker:'SellFood',drive:'Drive',
 drum:'Drum',flute:'PlayFlute',perform:'DragonDance',stageDance:'StageDance',
 picnic:'SitPicnic',releaseLotus:'ReleaseLotus',gardenChat:'Chat',chat:'Chat',
 maidenGroup:'Chat',moonGaze:'Watch',quiet:'Idle',watch:'Watch',eat:'Eat',
 play:'HoldLantern',family:'HoldLantern',stroll:'Idle'};
export function chooseActorClip(item,{speed=0,running=false,talking=false,held=false,task=''}={}){
 if(item.behavior?.kind==='picnic')return 'SitPicnic';
 if(talking&&['dance','fishDance'].includes(item.motion?.kind))return 'DragonDance';
 if(talking)return item.behavior?.kind==='picnic'?'SitPicnic':item.behavior?.kind==='drive'?'Drive':'Chat';
 if(item.asset==='C01')return speed>.08?(running?'Run':'Walk'):'Idle';
 if(item.behavior?.kind==='drive')return 'Drive';
 if(['dance','fishDance'].includes(item.motion?.kind))return 'DragonDance';
 if(speed>.12)return held?'CarryWalk':speed>3.2?'Run':'Walk';
 if(/吃|品嚐|點心|圓子/.test(task))return 'Eat';
 if(/飲茶|喝茶/.test(task))return 'Drink';
 if(item.asset==='C03'||item.asset==='C22')return 'PourTea';
 if(item.asset==='C04'||item.asset==='C17')return 'Craft';
 return behaviourClips[item.behavior?.kind]||(held?'HoldLantern':'Idle');
}
export function clipSpeed(clip,speed,{height,duration}={}){
 if(['Walk','CarryWalk','Run'].includes(clip)&&height>0&&duration>0){const running=clip==='Run',stride=(running?.52:.38)*height,stance=running?.40:.62,nominal=stride/(stance*duration);return Math.max(.35,Math.min(3,speed/nominal));}
 if(clip==='Run')return Math.max(.65,Math.min(1.7,speed/4.6));
 if(clip==='Walk'||clip==='CarryWalk')return Math.max(.5,Math.min(2.25,speed/1.65));
 return 1;
}
