from pathlib import Path
import subprocess,concurrent.futures,json,imageio_ffmpeg,urllib.request,urllib.error
R=Path(__file__).resolve().parents[3];root=R/'prototypes/linan-greybox/dist/full-city/audio/world';ff=imageio_ffmpeg.get_ffmpeg_exe()
files=list((root/'voices').glob('*.mp3'))+[root/n for n in ['river.mp3','market.mp3','carriage.mp3','xiao.mp3']]
def check(p):
 r=subprocess.run([ff,'-v','error','-i',str(p),'-f','null','-'],capture_output=True,text=True)
 return {'file':str(p.relative_to(root)),'ok':r.returncode==0,'bytes':p.stat().st_size,'error':r.stderr[:200]}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(check,files))
assert all(r['ok'] for r in results),[r for r in results if not r['ok']]
url='http://127.0.0.1:4184/full-city/audio/world/bgm-yuanxi.m4a';req=urllib.request.Request(url,headers={'Range':'bytes=0-1023'})
with urllib.request.urlopen(req) as r:status=r.status;data=r.read();content_range=r.headers['Content-Range']
with (root/'bgm-yuanxi.m4a').open('rb') as f:head=f.read(1024);f.seek(-512,2);tail=f.read()
assert status==206 and len(data)==1024 and data==head
with urllib.request.urlopen(urllib.request.Request(url,headers={'Range':'bytes=-512'})) as r:assert r.status==206 and r.read()==tail
try:urllib.request.urlopen(urllib.request.Request(url,headers={'Range':'bytes=999999999-'}));raise AssertionError('range')
except urllib.error.HTTPError as e:assert e.code==416
report={'decodedShortFiles':len(results),'decodeErrors':0,'shortAudioBytes':sum(r['bytes'] for r in results),'musicBytes':(root/'bgm-yuanxi.m4a').stat().st_size,'rangeStatus':status,'rangeContent':content_range,'rangeBytes':len(data),'suffixRangePass':True,'invalidRange416':True}
(R/'outputs/full-city-production/reports/audio-decode-range-v47.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
