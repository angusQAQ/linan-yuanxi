// All observation and map distances use the same moving world-space target.
export function observationTarget(id,{position,maidens,horse,lanternTree,dragon,moon,woman,flute}){
 if(id==='avenue')return {point:[horse[0],horse[1]+2.7,horse[2]],owner:'V03',name:'駿馬'};
 if(id==='adornment')return {point:[maidens.reduce((n,p)=>n+p[0],0)/maidens.length,Math.max(...maidens.map(p=>p[1]))+3.1,maidens.reduce((n,p)=>n+p[2],0)/maidens.length],owner:'four-maidens',name:'四位同行女子'};
 if(id==='dance')return {point:[dragon[0],dragon[1]+2,dragon[2]],owner:'L09',name:'龍頭'};
 if(id==='lantern')return {point:[lanternTree[0],lanternTree[1]+6.8,lanternTree[2]],owner:'N03-010',name:'花燈樹'};
 if(id==='moon')return {point:[moon[0],moon[1]+4,moon[2]],owner:'moon-watch',name:'賞月處'};
 return {point:[woman[0],woman[1]+3.1,woman[2]],owner:'C16',name:'素衣女子'};
}
