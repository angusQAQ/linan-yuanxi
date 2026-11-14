import fs from 'node:fs';
import assert from 'node:assert/strict';
import {distanceGain,sourceMix,riverPoint,voiceProfile,chatterContext,marketField,finalStudyStartsReview} from '../dist/full-city/audio-model.js';
const root=new URL('../dist/full-city/',import.meta.url),layout=JSON.parse(fs.readFileSync(new URL('layout.json',root))),manifest=JSON.parse(fs.readFileSync(new URL('audio/world/manifest.json',root)));
let previous=1;for(let d=0;d<=40;d+=.1){const gain=distanceGain(d,2,16);assert(gain>=0&&gain<=previous+1e-12);previous=gain;}assert.equal(distanceGain(17),0);assert.equal(distanceGain(1),1);
assert(sourceMix([0,1.6,0],[5,1.6,-2],0,2,16).pan>0);assert(sourceMix([0,1.6,0],[-5,1.6,-2],0,2,16).pan<0);
assert(sourceMix([0,1.6,0],[5,1.6,-2],Math.PI,2,16).pan<0);
const riverNear=sourceMix([20,1.6,11],riverPoint(layout,[20,1.6,11]),0,3,22).gain,riverFar=sourceMix([20,1.6,48],riverPoint(layout,[20,1.6,48]),0,3,22).gain;assert(riverNear>.95);assert.equal(riverFar,0);
const allVendors=layout.instances.filter(i=>['vendor','hawker','craft'].includes(i.behavior?.kind)),unmapped=allVendors.filter(i=>!manifest.vendors[i.asset]);assert.deepEqual(unmapped,[]);
for(const item of allVendors){const lines=manifest.vendors[item.asset];assert.equal(lines.length,3);for(const key of lines){const line=manifest.lines[key];assert.equal(line.profile,voiceProfile(item));assert(fs.existsSync(new URL('audio/world/'+line.file,root)));}}
for(const line of Object.values(manifest.lines)){assert(!/[嘅喺唔哋咗冇啲嚟佢畀噉]|灯|汤|声|饼|圆|馅/.test(line.text));assert(manifest.profiles[line.profile].voice.startsWith('zh-HK-'));}
assert.equal(chatterContext({asset:'C10',behavior:{kind:'watch'}},'觀看魚龍舞'),'performance');assert.equal(chatterContext({asset:'C10',behavior:{kind:'watch',task:'欣賞表演'}},'在西街飲茶'),'tea');assert.equal(chatterContext({asset:'C07',quayActivity:'chat'},'河畔閒聊'),'river');assert.equal(chatterContext({asset:'C08',socialGroup:{id:'four-maidens'}},''),'ornaments');
assert.equal(marketField(layout,[59,1.6,55],i=>i.position,layout.instances.filter(i=>i.asset==='C10')).gain,0);
const records=new Set(['lantern','avenue','dance','adornment','moon']);assert(finalStudyStartsReview('alley',records,true));assert(!finalStudyStartsReview('alley',new Set(['lantern']),true));assert(!finalStudyStartsReview('moon',records,true));assert(!finalStudyStartsReview('alley',records,false));
const report={falloffSamples:401,nearRiverGain:riverNear,farRiverGain:riverFar,panTracksViewDirection:true,vendors:allVendors.length,vendorTypes:Object.keys(manifest.vendors).length,vendorLinesPerType:3,unmappedVendors:unmapped.length,voiceClips:Object.keys(manifest.lines).length,allVoicesHongKongCantonese:true,traditionalWrittenScripts:true,contextChecks:['performance','river','ornaments'],quietDistrictSilent:true,finalObservationTriggersReviewWithoutConversation:true};
console.log(JSON.stringify(report,null,2));fs.writeFileSync('outputs/full-city-production/reports/soundscape-logic-v47.json',JSON.stringify(report,null,2)+'\n');
