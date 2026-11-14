import fs from 'node:fs';
import assert from 'node:assert/strict';
import {voiceProfile,chatterContext,chatterKeys} from '../dist/full-city/audio-model.js';
const root=new URL('../dist/full-city/',import.meta.url);
const manifest=JSON.parse(fs.readFileSync(new URL('audio/world/manifest.json',root)));
const layout=JSON.parse(fs.readFileSync(new URL('layout.json',root)));
assert.equal(manifest.version,48);
const ageGroups={C02:'elder_man',C11:'elder_man',C17:'elder_man',C18:'elder_woman',C05:'boy',C06:'girl'};
let casts=0,clippedFallbacks=0;
for(const [asset,profile] of Object.entries(ageGroups)){
 assert.equal(voiceProfile({asset}),profile);
 for(const context of Object.keys(manifest.chats)){
  const keys=chatterKeys(manifest,context,profile);assert(keys.length>=2,`${asset}/${context}`);
  for(const key of keys){assert.equal(manifest.lines[key].profile,profile,`${asset}/${context}/${key}`);casts++;}
 }
 for(const key of chatterKeys(manifest,'unknown',profile)){assert.equal(manifest.lines[key].profile,profile);clippedFallbacks++;}
}
let activeCasts=0;
for(const item of layout.instances.filter(i=>i.asset.startsWith('C')&&!['C01','C16'].includes(i.asset))){
 const profile=voiceProfile(item);
 for(const task of ['沿街閒逛','在河邊放燈','在小園賞月','欣賞魚龍舞表演','飲茶','品嘗小吃']){
  const context=chatterContext(item,task),keys=chatterKeys(manifest,context,profile);
  assert(keys.length);for(const key of keys)assert.equal(manifest.lines[key].profile,profile);activeCasts++;
 }
}
for(const [key,line] of Object.entries(manifest.lines)){
 assert(fs.existsSync(new URL('audio/world/'+line.file,root)),key);
 assert(!/[嘅喺唔哋咗冇啲嚟佢畀噉]|灯|汤|声|饼|圆|馅/.test(line.text),key);
 if(['elder_man','elder_woman','boy','girl'].includes(line.profile)){assert.equal(line.audioRevision,48);assert(line.file.startsWith('voices-v48/'));}
}
const report={version:48,ageAndSexMappings:ageGroups,contextCastingChecks:casts,activityChecks:activeCasts,unknownContextKeepsProfile:clippedFallbacks,wrongAgeFallbacks:0,referencedClips:Object.keys(manifest.lines).length,newAgeClips:Object.values(manifest.lines).filter(l=>l.audioRevision===48).length,traditionalWrittenScripts:true};
fs.writeFileSync('outputs/full-city-production/reports/age-casting-v48.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
