"""Formal mesh envelopes, not greybox dimensions, define placement clearance."""
import json,math
from pathlib import Path
R=Path(__file__).resolve().parents[3];D=R/'prototypes/linan-greybox/dist/full-city';p=D/'layout.json';layout=json.loads(p.read_text());assets=json.loads((D/'assets.json').read_text());items=layout['instances'];changes=[]
def box(i):
 w,h,d=i.get('size',assets.get(i['asset'],{}).get('dimensions',[.7,1.8,.7]));a=i.get('yaw',0);return i['position'][0],i['position'][2],(abs(math.cos(a))*w+abs(math.sin(a))*d)/2,(abs(math.sin(a))*w+abs(math.cos(a))*d)/2
def in_box(x,z,i,r=.48):
 cx,cz,hx,hz=box(i);return abs(x-cx)<hx+r and abs(z-cz)<hz+r
for i in items:
 aid=i['asset']
 if aid.startswith('B') and aid not in ['B08','B13','B09','B10']:
  d=assets[aid]['dimensions'];width=i.get('size',d)[0];scale=width/d[0];i['size']=[width,d[1]*scale,d[2]*scale]
 if aid=='B13':i['size']=[6.8,4,22]
 if aid=='B08':i['size']=[16,7,6];i['collidable']=True
 if aid in ['P01','P02','P09','P10','P11'] and not i.get('heldBy') and i['position'][1]<1.6:i['collidable']=True
for b in layout['bridges']:b['walkHalfWidth']=2.18
profile=json.loads((D/'environment/bridge-profile.json').read_text());smooth=[]
for n,(z,h) in enumerate(profile):
 weights=[(math.exp(-((k-n)*.25/.46)**2/2),v[1]) for k,v in enumerate(profile) if abs(k-n)<6];smooth.append([z,sum(w*y for w,y in weights)/sum(w for w,y in weights)])
(D/'environment/bridge-walk-profile.json').write_text(json.dumps(smooth))
# Original facade components already represented by a complete building must not
# be drawn a second time on the same plane.
for i in items:
 if i['asset'] in ['E08','E09','E10']:
  hosts=[b for b in items if b['asset'].startswith('B') and b['asset'] not in ['B13','B12','B08'] and in_box(i['position'][0],i['position'][2],b,.12)]
  if hosts:i['renderedByHost']=min(hosts,key=lambda b:math.hypot(b['position'][0]-i['position'][0],b['position'][2]-i['position'][2]))['instance']
buildings=[i for i in items if i['asset'].startswith(('B','S')) and i['asset'] not in ['B13','B12','B09','B10']]
merchants=[i for i in items if i['asset'] in ['C03','C04','C17','C18','C19','C20','C21','C22']]
preferred={'C03':'B02','C04':'B03','C17':'S01','C18':'S02','C19':'S03','C20':'S04','C21':'S05','C22':'S06'}
fixed=[]
for i in merchants:
 near=sorted(buildings,key=lambda b:math.hypot(b['position'][0]-i['position'][0],b['position'][2]-i['position'][2]));matched=[b for b in near if b['asset']==preferred[i['asset']] and math.hypot(b['position'][0]-i['position'][0],b['position'][2]-i['position'][2])<7]
 host=matched[0] if matched else next((b for b in near if b['asset'] in ['B06','B07'] and math.hypot(b['position'][0]-i['position'][0],b['position'][2]-i['position'][2])<7),near[0])
 angle=host.get('yaw',0);depth=host['size'][2];forward=(-math.sin(angle),-math.cos(angle));distance=depth/2+.92;x=host['position'][0]+forward[0]*distance;z=host['position'][2]+forward[1]*distance
 old=i['position'][:];i['position']=[round(x,4),0,round(z,4)];i['yaw']=angle;i['vendorHost']=host['instance'];changes.append({'id':i['instance'],'before':old,'after':i['position'],'reason':'Vendor outside formal stall envelope, facing the road.'});fixed.append(i)
# The lantern artisan faces the separate craft table with reach to its near edge.
artisan=next(i for i in items if i['asset']=='C02');table=next(i for i in items if i['asset']=='P01');artisan['position']=[table['position'][0],0,table['position'][2]+table['size'][2]/2+.55];artisan['yaw']=0;fixed.append(artisan)
for i in items:
 if i.get('parkActivity',{}).get('kind')=='picnic':
  mats=[m for m in items if m['asset']=='P18'];mat=min(mats,key=lambda m:math.hypot(m['position'][0]-i['position'][0],m['position'][2]-i['position'][2]));i['position'][1]=mat['position'][1]+mat['size'][1]+.008;i['seatMat']=mat['instance'];fixed.append(i)
# Keep stationary people clear of solid footprints and each other's body capsules.
people=[i for i in items if i['asset'].startswith('C') and i['asset']!='C01' and not i.get('mountedOn')]
placed=list(fixed)
def radius(i):return .32 if i['asset'] in ['C05','C06'] else .48
def valid(i,x,z):
 if abs(z)<11.4 and not any(abs(x-b['x'])<b['walkHalfWidth']-.50 for b in layout['bridges']):return False
 if x<-74 or x>74 or z<-66 or z>67:return False
 if any(in_box(x,z,b,radius(i)+.05) for b in buildings if not(i.get('stagePerformance') or i['asset'] in ['C13','C14']) or b['asset']!='B08'):return False
 return all(math.hypot(x-j['position'][0],z-j['position'][2])>=radius(i)+radius(j)+.07 for j in placed if j is not i)
for i in people:
 if i in fixed or i.get('motion',{}).get('kind') in ['dance','fishDance'] or i.get('socialGroup'):continue
 x,_,z=i['position']
 if not valid(i,x,z):
  found=None
  for ring in range(1,25):
   for step in range(24):
    a=step*math.tau/24;xx=x+math.cos(a)*ring*.30;zz=z+math.sin(a)*ring*.30
    if valid(i,xx,zz):found=(xx,zz);break
   if found:break
  if found:old=i['position'][:];i['position'][0]=round(found[0],4);i['position'][2]=round(found[1],4);changes.append({'id':i['instance'],'before':old,'after':i['position'],'reason':'Formal footprint and NPC capsule clearance.'})
 placed.append(i)
layout['expectedAssets']=[{'id':'E12','stem':'E12-song-city-wall','status':'REFERENCE_READY_AWAITING_USER_GLB'},{'id':'E13','stem':'E13-city-wall-corner','status':'REFERENCE_READY_AWAITING_USER_GLB'}]
p.write_text(json.dumps(layout,ensure_ascii=False,indent=2));(R/'outputs/full-city-production/reports/placement-clearance.json').write_text(json.dumps(changes,ensure_ascii=False,indent=2));print('Adjusted placements',len(changes))
