from pathlib import Path
import json,math
ROOT=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');out=ROOT/'prototypes/linan-greybox/dist/art-slice';instances=[]
def add(a,x,z,yaw=0,y=0,scale=1,role=None):
 i={'asset':a,'position':[x,y,z],'yaw':yaw,'scale':scale}
 if role:i['role']=role
 instances.append(i);return i
p=math.pi
for a,x,z,yaw in [('B01',-10,-2,-p/2),('B02',10,0,p/2),('B04',-10,-16,-p/2),('B03',10,-15,p/2),('B04',-10,14,-p/2),('B05',10,15,p/2),('B13',0,-32,0),('B11',18,-59,0),('B04',-18,-53,0),('B04',9,-52,0),('B04',-9,-56,0),('B12',-16,-36,0)]:add(a,x,z,yaw)
for a,x,z,yaw in [('S01',-5.9,5,-p/2),('S02',5.9,7,p/2),('S03',-5.9,-11,-p/2),('S06',5.9,-8,p/2)]:add(a,x,z,yaw)
for a,x,z,yaw,role in [('C02',-5.6,-2,-p/2,'燈匠'),('C17',-6.6,5,-p/2,'燈籠攤販'),('C18',6.6,7,p/2,'圓子攤販'),('C19',-6.6,-11,-p/2,'蒸餅攤販'),('C22',6.6,-8,p/2,'茶湯攤販'),('C07',-3,-1,-.8,'陪伴孩童賞燈的婦人'),('C05',-3.9,-1,-1.4,'賞燈男童'),('C06',-2.3,-.3,-1,'賞燈女童'),('C10',2.7,3,2.8,'閒逛市民'),('C11',3,-8,0,'賞月長者'),('C09',1,-13,1,'挑選燈籠的女子'),('C10',-1,-17,0,'過橋市民')]:add(a,x,z,yaw,role=role)
for a,x,z in [('N02',-6,18),('N02',6,18),('N03',-6,-7),('N02',6,-19),('N01',-11,-23),('N01',11,-23),('N01',-18,-41),('N02',-22,-50),('N02',22,-48)]:add(a,x,z)
for a,x,z in [('P01',-5.3,-2),('P02',-5.5,1),('P09',-5.5,2),('P10',5.3,-3),('N04',-5.4,-4.5),('N04',5.3,3)]:add(a,x,z,-p/2 if x<0 else p/2)
for j in range(8):
 x=-4.6 if j%2==0 else 4.6;z=14-j*4.3;add('L02' if j%3 else 'L01',x,z,y=3.1)
for j in range(5):add('L02',-5.9,-5+j*1.6,y=3.4)
for j in range(5):add('L01',5.7,-3+j*1.4,y=3.5)
for j in range(5):add('L03' if j==0 else 'L07' if j==1 else 'L06',-5.2,-4+j*1.2,y=2.4)
for x,z in [(-6,18),(6,18),(-6,-7),(6,-19)]:
 for j in range(4):add('L01' if j%2 else 'L02',x+math.sin(j*1.57)*1.4,z+math.cos(j*1.57)*1.4,y=3.2+(j%2)*.5)
for j in range(56):add('L08',-55+(j%9)*13+(j%3)*1.7,-90+(j//9)*12,y=22+(j*7%19),scale=.65+(j%4)*.13)
for j in range(12):add('L05',-30+j*5,-31+(j%3-1)*2,y=-.69,scale=1.3)
add('V04',-20,-32,-p/2,y=-.75)
add('L04',-4.6,7,y=.4,scale=1.5)
add('L03',-3.8,-.3,y=.8,scale=.65)
scene={'title':'燈市長街｜正式美術樣段','scope':'單一街段的模型、夜間燈光、第三人稱及人物綁骨測試；不是全城正式版本。','units':'metres; Y up; local -Z front','spawn':[0,0,10],'instances':instances,'camera':{'offset':[7,7,11],'fov':48},'version':'art-01'}
(out/'scene.json').write_text(json.dumps(scene,ensure_ascii=False,indent=2));print(len(instances),'instances')
