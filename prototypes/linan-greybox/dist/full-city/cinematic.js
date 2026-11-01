// Boundaries fall in the pauses of the EDB Cantonese reading (52.114 seconds).
export const endingShots=[
 {id:'city',start:0,end:7.8,text:'青玉案・元夕　辛棄疾',kind:'遠景'},
 {id:'tree',start:7.8,end:12.7,text:'東風夜放花千樹，',kind:'緩推'},
 {id:'stars',start:12.7,end:17.3,text:'更吹落、星如雨。',kind:'仰移'},
 {id:'carriage',start:17.3,end:21.2,text:'寶馬雕車香滿路。',kind:'側向跟拍'},
 {id:'flute',start:21.2,end:23.8,text:'鳳簫聲動，',kind:'中景'},
 {id:'moon',start:23.8,end:26.6,text:'玉壺光轉，',kind:'月色仰望'},
 {id:'dance',start:26.6,end:30.8,text:'一夜魚龍舞。',kind:'橫移'},
 {id:'ornaments',start:30.8,end:34.8,text:'蛾兒雪柳黃金縷，',kind:'中近景'},
 {id:'maidens',start:34.8,end:38.6,text:'笑語盈盈暗香去。',kind:'跟拍'},
 {id:'crowd',start:38.6,end:42.7,text:'眾裏尋他千百度；',kind:'遠景'},
 {id:'turn',start:42.7,end:45.2,text:'驀然迴首，',kind:'轉向揭示'},
 {id:'woman',start:45.2,end:52.1143,text:'那人卻在、燈火闌珊處。',kind:'緩推停留'},
];
export function endingSample(time){
 const index=Math.max(0,endingShots.findLastIndex(s=>time>=s.start)),shot=endingShots[index];
 const t=Math.max(0,Math.min(1,(time-shot.start)/(shot.end-shot.start)));
 // A brief fade through black conceals spatial cuts; the voice continues across them.
 const edge=.22,fadeIn=index?Math.max(0,1-(time-shot.start)/edge):0;
 const fadeOut=index<endingShots.length-1?Math.max(0,1-(shot.end-time)/edge):0;
 return {shot,index,t,ease:t*t*(3-2*t),curtain:Math.min(1,Math.max(fadeIn,fadeOut))};
}
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
export function shotPose(id,t,subjects){
 const p=subjects[id]||[0,0,0],add=(x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
 const shots={
  city:[[-44,5.8,44],[-44,4.8,36],[-44,1.8,25],[-44,1.8,16]],
  tree:[add(9,9,15),add(6,7,11),add(0,3,0),add(0,4.3,0)],
  stars:[[ -48,13,44],[-43,20,37],[-44,29,7],[-37,39,-8]],
  carriage:[add(9,5,7),add(9,4,2),add(0,1.1,0),add(0,1.1,0)],
  flute:[add(4,2.5,6),add(3.4,2.3,5),add(0,1.2,0),add(0,1.3,0)],
  moon:[[44,2.3,17],[44,3.0,15],subjects.moon||[55,35,-150],subjects.moon||[55,35,-150]],
  dance:[[-11,5.7,-34],[11,5.7,-34],[-12,3.9,-44.3],[12,3.9,-44.3]],
  ornaments:[add(4.8,3.8,5.5),add(4,3.2,4.8),add(0,1.1,0),add(0,1.35,0)],
  maidens:[add(0,1.8,0),add(0,1.8,0),add(0,1.2,0),add(0,1.25,0)],
  crowd:[[-44,13,43],[-42,11,31],[-44,1,20],[-44,1,11]],
  turn:[[55.5,3.3,59],[55.5,3.3,59],[51,1.5,53],[59.1,1.2,54]],
  woman:[add(-3.7,2.7,5),add(-2.7,2.4,3.6),add(0,1.1,0),add(0,1.2,0)],
 };
 if(id==='maidens'||id==='ornaments'){const yaw=subjects.maidenYaw||0,forward=[-Math.sin(yaw),-Math.cos(yaw)],side=[Math.cos(yaw),-Math.sin(yaw)],range=id==='maidens'?4.4:3.5;return {position:[p[0]+forward[0]*range+side[0]*1.2,p[1]+1.8,p[2]+forward[1]*range+side[1]*1.2],target:[p[0],p[1]+1.25,p[2]]};}
 const [a,b,c,d]=shots[id];return {position:mix(a,b,t),target:mix(c,d,t)};
}
