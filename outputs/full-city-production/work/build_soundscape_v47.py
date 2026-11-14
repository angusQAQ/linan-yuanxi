"""Prepare self-contained web audio; no speech service is needed while playing."""
import asyncio,json,subprocess,os,hashlib
from pathlib import Path
import edge_tts,imageio_ffmpeg
R=Path(__file__).resolve().parents[3];A=R/'prototypes/linan-greybox/dist/full-city/audio/world';A.mkdir(parents=True,exist_ok=True);(A/'voices').mkdir(exist_ok=True)
FF=imageio_ffmpeg.get_ffmpeg_exe()
profiles={
 'man':dict(voice='zh-HK-WanLungNeural',rate='+0%',pitch='+0Hz',gender='男',age='成年'),
 'elder_man':dict(voice='zh-HK-WanLungNeural',rate='-13%',pitch='-10Hz',gender='男',age='長者'),
 'woman':dict(voice='zh-HK-HiuMaanNeural',rate='-2%',pitch='-2Hz',gender='女',age='成年'),
 'young_woman':dict(voice='zh-HK-HiuGaaiNeural',rate='+3%',pitch='+3Hz',gender='女',age='青年'),
 'elder_woman':dict(voice='zh-HK-HiuMaanNeural',rate='-15%',pitch='-9Hz',gender='女',age='長者'),
 'boy':dict(voice='zh-HK-WanLungNeural',rate='+12%',pitch='+25Hz',gender='男',age='孩童'),
 'girl':dict(voice='zh-HK-HiuGaaiNeural',rate='+10%',pitch='+16Hz',gender='女',age='孩童'),
}
vendors={
 'C02':('elder_man',['花燈新製，竹骨紮得牢，請慢慢挑選。','魚燈兔燈，各有巧思，帶一盞回家賞玩。','紙薄燈明，願這一盞花燈照得長久。']),
 'C03':('man',['熱茶新沏，賞燈走累了，請坐下歇息。','茶香正好，喝一碗暖茶，再去看燈。','橋邊有座，請來飲茶賞月。']),
 'C04':('young_woman',['蛾兒雪柳，新製頭飾，請細細挑選。','簪花映著燈光，正好相伴賞燈。','金縷簪花，各有樣式，請來看看。']),
 'C17':('elder_man',['魚燈兔燈，新製花燈，請來挑選。','花燈明亮，提一盞同遊元夕。','彩繪花燈，竹骨精巧，請慢慢看。']),
 'C18':('elder_woman',['熱圓子剛煮好，軟糯香甜，請來嘗一碗。','元夕吃圓子，暖身又暖心。','圓子熱湯正好，賞燈之前先暖暖身。']),
 'C19':('man',['蒸包出籠，皮鬆餡香，請趁熱品嘗。','熱包子新蒸好，賞燈走累了，來嘗一個。','蒸籠正冒熱氣，請來選一份點心。']),
 'C20':('man',['炊餅新出爐，香氣正濃，請來品嘗。','熱炊餅，剛剛做好，帶一份沿街賞燈。','炊餅鬆軟，趁熱吃最合適。']),
 'C21':('young_woman',['酸甜蜜餞，果香清甜，請來挑選。','蜜餞新備，帶一小包，與同行的人分嘗。','果脯蜜餞，各有滋味，請慢慢選。']),
 'C22':('woman',['茶湯新煮，香甜暖胃，請來喝一碗。','夜風微涼，喝碗茶湯再去賞燈。','熱茶湯已備好，請在燈下稍坐。']),
}
contexts={
 'street':['今夜花燈如此明亮，連小巷也熱鬧起來了。','難得元夕佳節，不妨沿街慢慢走一走。'],
 'performance':['那邊的魚龍舞又開始了，燈影隨著樂聲起伏。','看那龍首轉過來了，持燈的人配合得真好。'],
 'tea':['這碗茶還暖著，坐下賞燈，倒也從容。','走過幾條長街，正好在這裡歇一歇。'],
 'park':['月色這樣明亮，席上坐一會兒，慢慢品嘗點心。','孩子提著小燈走來走去，今夜真是歡喜。'],
 'river':['河上的蓮花燈漂過來了，水裡也映著燈影。','橋邊風輕，站在這裡賞月，倒十分清靜。'],
 'ornaments':['你髮上的雪柳映著燈光，真是清雅。','我們再往前看看，聽說橋邊也有許多花燈。'],
 'food':['這份點心仍然溫熱，香氣很濃。','前面還有幾家小攤，待會兒一起去看看。'],
 'child':['快看，那盞兔子燈的耳朵真長。','我還想看看魚燈，等會兒一起過去吧。'],
}
lines={};merchantGroups={};chats={}
for asset,(profile,texts) in vendors.items():
 merchantGroups[asset]=[]
 for n,text in enumerate(texts):
  key=f'vendor-{asset.lower()}-{n+1}';lines[key]={'text':text,'profile':profile,'file':f'voices/{key}.mp3','kind':'vendor'};merchantGroups[asset].append(key)
for context,texts in contexts.items():
 chats[context]={}
 use=['man','elder_man','woman','young_woman'] if context!='child' else ['boy','girl']
 if context in ['park','performance']:use+=['boy','girl']
 if context=='ornaments':use=['young_woman','woman']
 for profile in use:
  chats[context][profile]=[]
  for n,text in enumerate(texts):
   key=f'chat-{context}-{profile}-{n+1}';lines[key]={'text':text,'profile':profile,'file':f'voices/{key}.mp3','kind':'chat'};chats[context][profile].append(key)
manifest={'version':47,'locale':'zh-HK','profiles':profiles,'vendors':merchantGroups,'chats':chats,'lines':lines,'loops':{'market':'market.mp3','river':'river.mp3','carriage':'carriage.mp3','flute':'xiao.mp3'},'music':'bgm-yuanxi.m4a'}
(A/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')

def ff(args):subprocess.run([FF,'-hide_banner','-loglevel','error','-y',*args],check=True)
def encode_loop(source,name,start,length):
 # A short constant-power overlap removes discontinuities at the loop boundary.
 ff(['-ss',str(start),'-i',source,'-t',str(length),'-ac','1','-ar','24000','-af','highpass=f=55,alimiter=limit=0.85','-c:a','pcm_f32le','/tmp/linan-loop.wav'])
 import numpy as np,wave
 raw=subprocess.check_output([FF,'-v','error','-i','/tmp/linan-loop.wav','-f','f32le','-ac','1','-ar','24000','-'])
 x=np.frombuffer(raw,dtype='<f4').copy();n=min(12000,len(x)//8);t=np.linspace(0,1,n);x[-n:]=x[-n:]*(1-t)+x[:n]*t;x=x[n:];peak=np.max(np.abs(x));x=x/max(peak,.01)*.75
 out=subprocess.Popen([FF,'-v','error','-y','-f','f32le','-ar','24000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k',str(A/name)],stdin=subprocess.PIPE);out.communicate(x.astype('<f4').tobytes());assert out.returncode==0

def media():
 music=Path('/Users/anguschen/Desktop/【1時間作業用】中華風な街の曲『絢爛華麗』【街・中華風・壮大】.mp3')
 if not (A/'bgm-yuanxi.m4a').exists():ff(['-i',str(music),'-vn','-c:a','aac','-b:a','80k','-movflags','+faststart',str(A/'bgm-yuanxi.m4a')])
 for source,name,start,length in [('/tmp/linan-swale.ogg','river.mp3',2,24),('/tmp/linan-horse-cart.mp3','carriage.mp3',10,8),('/tmp/linan-market.mp3','market.mp3',40,24),('/tmp/linan-xiao.mp3','xiao.mp3',5,42)]:
  if not (A/name).exists():encode_loop(source,name,start,length)
 print('Background music and four loops ready',flush=True)

async def voices():
 sem=asyncio.Semaphore(3);done=0
 async def one(key,item):
  nonlocal done
  dest=A/item['file']
  if dest.exists() and dest.stat().st_size>1000:return
  profile=profiles[item['profile']]
  async with sem:
   for attempt in range(3):
    try:
     tmp=Path('/tmp')/(key+'-raw.mp3')
     await edge_tts.Communicate(item['text'],profile['voice'],rate=profile['rate'],pitch=profile['pitch']).save(str(tmp))
     ff(['-i',str(tmp),'-ac','1','-ar','24000','-af','silenceremove=start_periods=1:start_threshold=-48dB,afade=t=in:d=0.025,alimiter=limit=0.85','-c:a','libmp3lame','-b:a','48k',str(dest)])
     done+=1;print(f'Voice {done}/{len(lines)}: {key}',flush=True);break
    except Exception as e:
     if attempt==2:raise RuntimeError(f'{key}: {type(e).__name__}') from None
     await asyncio.sleep(2*(attempt+1))
 await asyncio.gather(*(one(key,item) for key,item in lines.items()))

async def main():
 await asyncio.gather(asyncio.to_thread(media),voices())
 report={'voiceClips':len(lines),'vendorTypes':len(vendors),'vendorCoverage':merchantGroups,'files':{str(p.relative_to(A)):p.stat().st_size for p in sorted(A.rglob('*')) if p.is_file()}}
 (R/'outputs/full-city-production/reports/audio-assets-v47.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print('AUDIO_ASSETS_COMPLETE',flush=True)
if __name__=='__main__':asyncio.run(main())
