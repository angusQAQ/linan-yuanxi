"""Offline age casting. Requires praat-parselmouth 0.4.7, numpy, scipy, imageio-ffmpeg.

Uses the tracked v47 recordings; no voice service, credentials, or runtime DSP.
Praat changes resonance and pitch separately while retaining tonal contours.
"""
import hashlib,json,subprocess
from pathlib import Path
import numpy as np
import parselmouth
from parselmouth.praat import call
from scipy.signal import butter,sosfiltfilt
import imageio_ffmpeg

R=Path(__file__).resolve().parents[3]
A=R/'prototypes/linan-greybox/dist/audio/world'
BASE='7999317'
MANIFEST='prototypes/linan-greybox/dist/audio/world/manifest.json'
base=json.loads(subprocess.check_output(['git','show',f'{BASE}:{MANIFEST}'],cwd=R))
manifest=json.loads(json.dumps(base))
FF=imageio_ffmpeg.get_ffmpeg_exe()
DEST=A/'voices-v48';DEST.mkdir(exist_ok=True)
CAST={
 'elder_man':dict(formant=.94,median=122,pace=1.035,roughness=.085,air=.025,warmth=.20,description='沉厚、略帶氣聲與沙啞，從容而清楚'),
 'elder_woman':dict(formant=.95,median=185,pace=1.035,roughness=.075,air=.030,warmth=.14,description='較低沉、溫厚，略帶氣聲與沙啞'),
 'boy':dict(formant=1.18,median=285,pace=.98,roughness=0,air=0,warmth=0,description='輕亮稚嫩，保留男童身分與語句節奏'),
 'girl':dict(formant=1.12,median=320,pace=.98,roughness=0,air=0,warmth=0,description='清亮稚嫩，語調活潑而清楚'),
}
for profile,spec in CAST.items():manifest['profiles'][profile]['ageProcessing']={'method':'Praat PSOLA and voiced-only texture',**spec}
# Every activity has the same age/sex cast. No child or elder falls back to an adult.
for context,group in manifest['chats'].items():
 profiles=list(manifest['profiles']) if context not in ('child','ornaments') else ['boy','girl'] if context=='child' else ['woman','young_woman','elder_woman']
 texts=[base['lines'][key]['text'] for key in next(iter(base['chats'][context].values()))]
 for profile in profiles:
  if profile in group:continue
  group[profile]=[]
  for n,text in enumerate(texts,1):
   key=f'chat-{context}-{profile}-{n}';group[profile].append(key)
   manifest['lines'][key]={'text':text,'profile':profile,'file':f'voices-v48/{key}.mp3','kind':'chat'}


def read_audio(path):
 raw=subprocess.check_output([FF,'-v','error','-i',str(path),'-ac','1','-ar','24000','-f','f64le','-'])
 return np.frombuffer(raw,dtype='<f8').copy()


def pitch_values(sound):
 p=sound.to_pitch_ac(time_step=.01,pitch_floor=65,pitch_ceiling=650)
 f=p.selected_array['frequency'];return p,f


def source_key(key,line):
 if key in base['lines']:return key
 adult='man' if line['profile']=='boy' else 'woman'
 return next(k for k,v in base['lines'].items() if v['text']==line['text'] and v['profile']==adult)


def render(key,line):
 spec=CAST[line['profile']];source=source_key(key,line);x=read_audio(A/base['lines'][source]['file']);sound=parselmouth.Sound(x,sampling_frequency=24000)
 pitch,f0=pitch_values(sound);voiced=f0[f0>0];assert len(voiced)>10,key
 # The relative pitch contour stays intact (range factor 1); no randomized tones.
 shaped=call([sound,pitch],'Change gender',spec['formant'],spec['median'],1.0,spec['pace'])
 y=shaped.values[0].copy();sr=int(shaped.sampling_frequency)
 if spec['roughness']:
  py,pf=pitch_values(shaped);times=np.arange(len(y))/sr
  gate=np.interp(times,py.xs(),(pf>0).astype(float),left=0,right=0)
  gate=np.convolve(gate,np.ones(241)/241,mode='same')
  freq=np.interp(times,py.xs(),np.where(pf>0,pf,spec['median']))
  phase=np.cumsum(freq)*2*np.pi/sr
  # Quiet subharmonic pulse irregularity and breath texture only under voiced speech.
  envelope=np.sqrt(np.convolve(y*y,np.ones(481)/481,mode='same')+1e-10)
  rng=np.random.default_rng(int(hashlib.sha256(key.encode()).hexdigest()[:8],16))
  noise=sosfiltfilt(butter(2,[650,5200],fs=sr,btype='bandpass',output='sos'),rng.normal(size=len(y)))
  noise/=max(float(np.std(noise)),1e-8)
  y*=1+spec['roughness']*gate*(.75*np.sin(phase*.5)+.25*np.sin(2*np.pi*4.7*times))
  y+=spec['air']*noise*envelope*gate
  low=sosfiltfilt(butter(2,1900,fs=sr,output='sos'),y)
  y=(1-spec['warmth'])*y+spec['warmth']*low
 y-=np.mean(y)
 # Match active-speech loudness to the original, then leave true-peak headroom.
 original_rms=np.sqrt(np.mean(x*x));rms=np.sqrt(np.mean(y*y));y*=original_rms/max(rms,1e-8)
 y*=min(1,.84/max(float(np.max(np.abs(y))),1e-8))
 fade=min(240,len(y)//10);y[:fade]*=np.linspace(0,1,fade);y[-fade:]*=np.linspace(1,0,fade)
 dest=DEST/(key+'.mp3')
 proc=subprocess.run([FF,'-v','error','-y','-f','f64le','-ar',str(sr),'-ac','1','-i','-','-ar','24000','-c:a','libmp3lame','-b:a','48k',str(dest)],input=y.astype('<f8').tobytes(),capture_output=True);assert proc.returncode==0,proc.stderr
 final=read_audio(dest);_,out_f0=pitch_values(parselmouth.Sound(final,sampling_frequency=24000));out_voiced=out_f0[out_f0>0]
 assert np.isfinite(final).all() and np.max(np.abs(final))<.95
 duration=len(final)/24000;assert .9<len(final)/len(x)<1.1
 line['file']=str(dest.relative_to(A));line['audioRevision']=48
 return dict(key=key,profile=line['profile'],source=source,sourceMedianHz=round(float(np.median(voiced)),1),medianHz=round(float(np.median(out_voiced)),1),seconds=round(duration,3),peak=round(float(np.max(np.abs(final))),4),bytes=dest.stat().st_size,sha256=hashlib.sha256(dest.read_bytes()).hexdigest())

if __name__=='__main__':
 report=[]
 for key,line in manifest['lines'].items():
  if line['profile'] in CAST:
   report.append(render(key,line));print(f"{len(report)} {key} {report[-1]['medianHz']} Hz",flush=True)
 manifest['version']=48
 # Install the manifest only after every new file is ready.
 (A/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 summary={'version':48,'method':'Praat PSOLA independent formant and pitch + voiced-only elder texture','baseCommit':BASE,'changedClips':len(report),'totalReferencedClips':len(manifest['lines']),'casting':CAST,'clips':report}
 (R/'outputs/full-city-production/reports/age-voices-v48.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
 print('AGE_VOICES_READY',flush=True)
