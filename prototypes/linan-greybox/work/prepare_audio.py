"""Extract phrase-only clips at quiet boundaries in the EDB recording.
Authoring dependency: soundfile. The game uses native HTML audio only.
"""
from pathlib import Path
import json
import soundfile as sf
root=Path(__file__).resolve().parents[1]
x,rate=sf.read(root/'dist/audio/qingyuanyuanxi-cantonese.mp3')
segments={'lantern':(7.8,17.3),'avenue':(17.3,21.2),'dance':(21.2,30.8),'adornment':(30.8,38.6),'moon':(23.8,26.6),'alley':(38.6,50.5)}
for key,(start,end) in segments.items():
 sf.write(root/f'dist/audio/{key}.wav',x[round(start*rate):round(end*rate)],rate,subtype='PCM_16')
manifest={'source':'https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/recommended-passages/ks4_17c_c.mp3','duration':len(x)/rate,'sampleRate':rate,'method':'依誦讀內容對齊，並在相鄰句之間的靜音處裁切；未改變語速或音高。','segments':{k:{'start':s,'end':e,'file':k+'.wav'} for k,(s,e) in segments.items()}}
(root/'dist/audio/manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
print(json.dumps(manifest,ensure_ascii=False))
