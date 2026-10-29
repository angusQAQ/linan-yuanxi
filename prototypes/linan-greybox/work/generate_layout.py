"""Build the review blockout from the model asset inventory."""
import csv
import json
import math
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]
PROJECT = BASE.parents[1]
ASSETS = PROJECT / 'outputs/model-assets'
with (ASSETS / '3D模型清單.csv').open(encoding='utf-8-sig', newline='') as fp:
    rows = list(csv.reader(fp))[1:]
catalog = []
for category, stem, name, filename in rows:
    catalog.append({'id': stem.split('-')[0], 'stem': stem, 'name': name,
                    'category': category, 'modelPresent': (ASSETS / filename).is_file()})
by_id = {a['id']: a for a in catalog}
by_id['C16']['name'] = '那人（素衣女子）'
bounds={'x':[-77,77],'z':[-69,70]}
for a in catalog:
    a['frontAxis']='-Z'
    a['upAxis']='+Y'
    a['orientationNote']='灰盒採局部 -Z 為正面、+Y 向上；正式模型匯入前另校正原始軸向。'
zones = [
    {'id': 'lantern', 'name': '入城燈市', 'center': [-44, 34], 'node': [-44, 35], 'view': [-44, 46], 'yaw': 0,
     'poem': '東風夜放花千樹，更吹落、星如雨。', 'intent': '抬頭看花燈與煙花，再近看製燈老人及六種攤位；街心留出通行與停看空間。', 'behavior': '製燈、挑燈、攤販交談；人流從城門緩緩入市。'},
    {'id': 'avenue', 'name': '車馬長街', 'center': [-44, -29], 'node': [-44, -26], 'view': [-44, -16], 'yaw': 0,
     'poem': '寶馬雕車香滿路。', 'intent': '車行走內側、人行停在路旁。站在街邊觀察車馬經過，檢查讓行距離。', 'behavior': '馬車沿全城環線巡遊並讓行；市民沿街往返不同活動位置。'},
    {'id': 'dance', 'name': '魚龍舞場', 'center': [0, -42], 'node': [0, -41], 'view': [0, -31], 'yaw': 0,
     'poem': '鳳簫聲動，玉壺光轉，一夜魚龍舞。', 'intent': '魚龍是人持彩燈。龍舞兩側有持魚燈的表演者，樂臺上有鼓手、吹奏者與舞者；兔子燈在旁邊路面供人圍觀。', 'behavior': '舞臺嘉賓持續演出；魚燈與龍舞在同一表演區活動；觀眾留在展示點外，馬車沿南側通道讓行。'},
    {'id': 'adornment', 'name': '簪花街巷', 'center': [44, -29], 'node': [44, -29], 'view': [44, -18], 'yaw': 0,
     'poem': '蛾兒雪柳黃金縷，笑語盈盈暗香去。', 'intent': '女子結伴遊賞、挑選頭飾。雪柳在此是頭飾意象，不安排雪景；商店與人流錯開。', 'behavior': '仕女結伴緩行，簪花女攤販在店前招呼；不設追逐或限時任務。'},
    {'id': 'moon', 'name': '月下橋市', 'center': [24, 17], 'node': [29, 16], 'view': [29, 24], 'yaw': 0,
     'poem': '玉壺光轉。', 'intent': '玉壺在本遊戲指明月；抬頭看月、俯看月光沿橋面移動。這裡是繁華轉入安靜的緩衝區。', 'behavior': '月光位移以加速示意呈現時間推移；茶客小坐、長者停望、船隻緩移。'},
    {'id': 'alley', 'name': '闌珊幽巷', 'center': [55, 51], 'node': [56, 61], 'view': [56, 62], 'yaw': 0,
     'poem': '眾裡尋他千百度；驀然回首，那人卻在，燈火闌珊處。', 'intent': '走過轉角後，在回首點轉身，望向偏離主街的素衣女子 C16。疏燈、窄巷與空白形成繁靜對照。', 'behavior': '回首記下最後詞句後，走近 C16 完成三句閒聊，才開始全詞粵語誦讀與景觀回顧。'},
]
instances = []
counters = {}

def add(asset, x, z, *, y=0, yaw=0, size=None, zone=None, role='', collidable=None, motion=None):
    assert asset in by_id, asset
    counters[asset] = counters.get(asset, 0) + 1
    if zone is None:
        zone = min(zones, key=lambda q: (q['center'][0]-x)**2+(q['center'][1]-z)**2)['id']
    item = {'instance': f'{asset}-{counters[asset]:03d}', 'asset': asset,
            'position': [round(x, 3), round(y, 3), round(z, 3)], 'yaw': yaw,
            'zone': zone, 'role': role or by_id[asset]['name']}
    if size: item['size'] = size
    if collidable is not None: item['collidable'] = collidable
    if motion: item['motion'] = motion
    instances.append(item)
    return item

roads = [
    {'id': 'west', 'a': [-44, 60], 'b': [-44, -55], 'width': 10},
    {'id': 'north', 'a': [-44, -42], 'b': [44, -42], 'width': 20},
    {'id': 'east', 'a': [44, -42], 'b': [44, 52], 'width': 10},
    {'id': 'south', 'a': [-44, 40], 'b': [44, 40], 'width': 8},
    {'id': 'middle', 'a': [0, -42], 'b': [0, 40], 'width': 8},
    {'id': 'southquay', 'a': [-70, 15], 'b': [70, 15], 'width': 6},
    {'id': 'northquay', 'a': [-70, -15], 'b': [70, -15], 'width': 6},
    {'id': 'entry', 'a': [-60, 63], 'b': [-44, 63], 'width': 8},
    {'id': 'entrylink', 'a': [-44, 63], 'b': [-44, 52], 'width': 8},
    {'id': 'alleycorner', 'a': [44, 49], 'b': [56, 49], 'width': 4},
    {'id': 'alleylane', 'a': [56, 49], 'b': [56, 64], 'width': 4},
    {'id': 'northmarket', 'a': [-55,-56], 'b': [-32,-56], 'width': 4},
    {'id': 'gardenentry', 'a': [44,-42], 'b': [53,-42], 'width': 3},
    {'id': 'gardenpath', 'a': [53,-42], 'b': [53,-54], 'width': 2.2},
]
bridges = [{'x': x, 'halfWidth': 3.4, 'halfLength':11, 'rise':2.2} for x in [-44,0,44]]
for road in roads:
    ax, az = road['a']; bx, bz = road['b']
    length = math.hypot(bx-ax, bz-az)
    steps = max(1, math.ceil(length/5))
    for i in range(steps):
        t = (i+.5)/steps
        x,z = ax+(bx-ax)*t, az+(bz-az)*t
        if abs(z)<9.1: continue
        sx,sz = ([road['width'], length/steps+.04] if ax==bx else [length/steps+.04,road['width']])
        if ax==bx:
            low,high=z-sz/2,z+sz/2
            if low<11 and high> -11:
                if z>=0:low=max(low,11)
                else:high=min(high,-11)
                if high<=low:continue
                z=(low+high)/2;sz=high-low
        road_yaw=math.atan2(-(bx-ax),-(bz-az))
        item=add('E01',x,z,y=.01,yaw=road_yaw,size=[sx,.04,sz] if ax==bx else [sz,.04,sx],collidable=False,role='可通行青石道路；地面紋理長向沿街鋪設')
        item['roadId']=road['id']
        item['surfaceDirection']=math.atan2(-(bx-ax),-(bz-az))
    # Curbs only on wider streets, with gaps at junctions.
    if road['id'] in ['west','east']:
        for z in [-54,-49,-34,-24,24,30,55]:
            for side in [-1,1]: add('E02',ax+side*(road['width']/2+.18),z,size=[.25,.15,3],collidable=False)

# City perimeter and passage markers, represented by inventory wall/gate assets.
add('E01',23,18,y=.01,size=[36,.04,10],collidable=False,role='月下橋市鋪石廣場；與草地基底分層，不延入河流')
def wall_run(start,end,fixed,horizontal=True):
    count=math.ceil((end-start)/8)
    for i in range(count):
        length=(end-start)/count;center=start+(i+.5)*length
        add('E07',center if horizontal else fixed,fixed if horizontal else center,
            size=[length,4.8,1.4] if horizontal else [1.4,4.8,length],collidable=True,role='收窄後的城界佔位牆；貼近街坊邊緣')
wall_run(-76,76,-68)
wall_run(-76,-67,69);wall_run(-53,76,69)
for x in [-76,76]:
    wall_run(-68,-10.3,x,False);wall_run(10.3,69,x,False)
add('B10',-60,69,yaw=math.pi,size=[14,9,4],role='城門正面朝城外南方；門洞可通行')
add('B09',-44,51,yaw=math.pi,size=[11,6,2.2],role='燈市牌樓正面朝南方來客；門洞可通行')
add('C01',-60,64,role='玩家出生點；面向燈市入口連接路')
for x in [-44,0,44]:
    add('B13',x,0,size=[6.8,2.6,22],role='石拱橋；寬 6.8 米、長 22 米、拱頂高 2.2 米；灰盒分段方塊佔位')
    for z in [-10.5,10.5]: add('E03',x,z,size=[6.8,.12,2],collidable=False,role='橋頭階差預留')
    for side in [-1,1]:
        rail=add('E06',x+side*3.25,0,size=[.22,1.1,22],collidable=True);rail['bridge']=x
bank_intervals=[];cursor=bounds['x'][0]
for bridge in bridges:
    bank_intervals.append((cursor,bridge['x']-bridge['halfWidth']))
    cursor=bridge['x']+bridge['halfWidth']
bank_intervals.append((cursor,bounds['x'][1]))
for z in [-9.2,9.2]:
    for low,high in bank_intervals:
        count=math.ceil((high-low)/8)
        for n in range(count):
            a=low+(high-low)*n/count;b=low+(high-low)*(n+1)/count
            center=(a+b)/2
            add('E04',center,z,y=-2.1,yaw=math.pi if z<0 else 0,size=[b-a,2.1,.65],collidable=False,role='連續河岸石牆；端點接至石橋側緣，牆頂齊岸面')
            add('E05',center,z+(-.7 if z<0 else .7),yaw=math.pi if z<0 else 0,size=[b-a-.08,1.0,.18],collidable=True)

def road_facing(x,z):
    candidates=[]
    for road in roads:
        ax,az=road['a'];bx,bz=road['b'];dx,dz=bx-ax,bz-az
        t=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
        px,pz=ax+t*dx,az+t*dz
        candidates.append(((x-px)**2+(z-pz)**2,px,pz))
    _,px,pz=min(candidates)
    return round(math.atan2(x-px,z-pz)/(math.pi/2))*(math.pi/2)

def house(asset,x,z,yaw=None,size=None,role=''):
    if yaw is None: yaw=road_facing(x,z)
    item=add(asset,x,z,yaw=yaw,size=size or [8,7.8,7],collidable=True,role=role)
    sx,sy,sz=item['size']
    roof=add('E09',x,z,y=sy,yaw=yaw,size=[sx+.7,.7,sz+.7],collidable=False,role='對應建築屋頂模組')
    roof['building']=item['instance']
    # Windows and walls are embedded inside the owning building footprint.
    add('E08',x-math.sin(yaw)*(sz/2+.04),z-math.cos(yaw)*(sz/2+.04),y=2.0,yaw=yaw,size=[sx*.65,1.8,.1],collidable=False)
    return item

house('B01',-62,32,yaw=-math.pi/2,size=[10,7.6,8],role='燈具店朝向燈市步行街')
house('B02',-61,-32,yaw=-math.pi/2,size=[11,10,11],role='兩層茶肆及停坐區')
house('B03',62,-28,yaw=math.pi/2,size=[10,7.5,9],role='簪花店朝向仕女步行帶')
for x,z in [(-63,18),(-62,46),(-28,22),(-27,35),(-28,55),(-61,-51),(-27,-28),(-27,-53),
             (-18,-61),(18,-61),(29,-53),(63,-62),(28,-26),(65,-11),(-20,26),(16,30),(28,29),(-16,56),(14,57),(-63,59)]:
    if (x,z)==(-27,35):z=34
    house('B04',x,z)
# Fill the two vacant blocks between the dance square and the north quay.
for x in [-14,14]:
    house('B04',x,-24,yaw=0,size=[12,8.6,12],role='魚龍舞場前方街坊建築；店門朝北面舞場，南側接河岸步道')
house('B04',0,-63,yaw=math.pi,size=[12,6.6,5],role='樂臺後方街坊建築；填補北城牆內側空地，入口朝向樂臺後巷')
for x,z,dim in [(36,57,[8,5.6,9]),(47.5,59,[9,5.8,7]),(65,42,[8,5.8,8]),(65,59,[8,5.6,10]),(49.8,43.5,[6,5.4,7])]:
    house('B05',x,z,size=dim,role='幽巷轉角遮擋；保留四米巷道')
stage=add('B08',0,-54,yaw=math.pi,size=[16,1.0,6],collidable=True,role='鼓手、吹奏者及兩位舞者在一米高樂臺演出；正面朝南面的舞場')
add('B11',65,-48,yaw=math.pi,size=[8,24,8],collidable=True,role='參考全景圖東北岸的樓塔；入口朝南，全城可辨識的方向標')
add('B12',25,23,size=[8,5.5,7],role='河畔停看與教學詮釋位置')
kiosk=add('B06',-28,-21,yaw=math.pi,size=[4,3.5,3],collidable=True,role='瓦頂點心攤亭；有攤販、炊餅與點心貨盤，正面朝南側河岸步道')
add('B07',61,20,size=[4,3.2,3],collidable=True,role='空布篷攤架；正面朝北側河岸步道')

# Six stocked stalls and their matching vendors, indexed exactly as the inventory.
stalls=[(-51,24),(-37,24),(-51,36),(-37,36),(-51,46),(-37,46),
        (-51,-21),(-37,-21),(-51,-27),(-37,-27),(-51,-43),(-37,-43),
        (37,-21),(51,-21),(37,-49),(51,-36),(37,28),(51,28)]
for i,(x,z) in enumerate(stalls):
    kind=i%6+1
    road_x=-44 if x<0 else 44
    yaw=-math.pi/2 if x<road_x else math.pi/2
    stall=add(f'S{kind:02d}',x,z,yaw=yaw,size=[3.8,3.4,2.8],collidable=True,role='沿路設攤；正面朝步行街，中央保留通道')
    # Counter is on local -Z, vendor on local +Z (behind it).
    vx,vz=x+math.sin(yaw)*.65,z+math.cos(yaw)*.65
    vendor=add(f'C{kind+16:02d}',vx,vz,yaw=yaw,role='站在對應攤位櫃後，面向街道顧客')
    vendor['stall']=stall['instance'];stall['vendor']=vendor['instance']
    tray=add('P17',x-math.sin(yaw)*.7,z-math.cos(yaw)*.7,y=1.18,yaw=yaw,size=[1.7,.2,.55],collidable=False,role='朝向街道的攤面商品貨盤')
    tray['usedBy']=vendor['instance']
    add('E10',x,z,y=2.7,yaw=yaw,size=[4,.18,3.1],collidable=False)
for n,(x,z) in enumerate([(8,22),(14,22),(35,22),(35,30)]):
    kind=[2,4,6,1][n];yaw=0 if z==22 else math.pi
    stall=add(f'S{kind:02d}',x,z,yaw=yaw,size=[3.8,3.4,2.8],collidable=True,role='月下橋市沿街攤位；避開亭子、河岸及橋頭')
    vendor=add(f'C{kind+16:02d}',x,z+math.cos(yaw)*.65,yaw=yaw,role='橋市攤販在櫃後招呼賞月與購物的人們')
    vendor['stall']=stall['instance'];stall['vendor']=vendor['instance']
    tray=add('P17',x,z-math.cos(yaw)*.7,y=1.18,yaw=yaw,size=[1.7,.2,.55],collidable=False,role='橋市攤面貨盤');tray['usedBy']=vendor['instance']
market_stalls=[]
for x,kind,cry in [(-52,2,'熱騰騰的圓子，來嚐一碗！'),(-44,4,'新出爐的炊餅，趁熱嚐！'),(-36,5,'蜜餞糖食，挑一份吧！')]:
    stall=add(f'S{kind:02d}',x,-60.5,yaw=math.pi,size=[3.8,3.4,2.8],collidable=True,zone='avenue',role='B04-006 與 B04-008 之間的叫賣攤位；面向新增石路')
    vendor=add(f'C{kind+16:02d}',x,-61.15,yaw=math.pi,zone='avenue',role='街坊間叫賣攤販；揮手招呼與展示貨品')
    vendor.update({'stall':stall['instance'],'callout':cry});stall['vendor']=vendor['instance'];market_stalls.append(stall['instance'])
    tray=add('P17',x,-59.8,y=1.18,yaw=math.pi,size=[1.7,.2,.55],collidable=False,role='叫賣攤位上售賣的食品貨盤');tray['usedBy']=vendor['instance']
kiosk_vendor=add('C20',-28,-21.75,yaw=math.pi,role='B06 點心攤販在櫃後招呼顧客與售賣炊餅')
kiosk_vendor.update({'stall':kiosk['instance'],'callout':'炊餅與點心，來看看吧！'});kiosk['vendor']=kiosk_vendor['instance']
for n,x in enumerate([-29.2,-28,-26.8]):
    tray=add('P17',x,-20.4,y=1.2,yaw=math.pi,size=[.9,.18,.62],collidable=False,role='B06 櫃面商品：'+['炊餅','圓子','蜜餞'][n])
    tray.update({'usedBy':kiosk_vendor['instance'],'goods':['cakes','riceballs','sweets'][n]})
for asset,x in [('P05',-29.5),('P06',-26.5)]:
    prop=add(asset,x,-20.5,y=1.2,size=[.25,.25,.25],collidable=False,role='B06 櫃面茶具');prop['usedBy']=kiosk_vendor['instance']
for asset,x,z in [('C02',-57,30),('C03',-53,-25),('C04',57,-28),('C05',-48,31),('C06',-47,29),('C07',-49,33),
                  ('C11',31,22),('C13',-5,-55),('C14',5,-54),('C16',59.1,54)]:
    actor=add(asset,x,z,y=1 if asset in ['C13','C14'] else 0,role=('素衣女子；偏離主街、在回首後可見' if asset=='C16' else '樂臺演出嘉賓' if asset in ['C13','C14'] else '主要人物佔位'))
    if asset in ['C13','C14']:actor['stagePerformance']={'stage':stage['instance'],'kind':'drum' if asset=='C13' else 'flute','anchor':actor['position'][:]}
for asset,x,phase in [('C08',-1.8,0),('C09',1.8,1.4)]:
    actor=add(asset,x,-54,y=1,yaw=math.pi,role='魚龍舞樂臺表演嘉賓；原地踏步與揮袖舞蹈')
    actor['stagePerformance']={'stage':stage['instance'],'kind':'dance','anchor':actor['position'][:],'phase':phase}
for asset,x,z,path in [
    ('C08',42,-33,[[42,-35],[42,-24]]),('C09',46,-32,[[46,-34],[46,-23]]),
    ('C10',-40,-34,[[-40,-39],[-40,-20]]),
]: add(asset,x,z,motion={'kind':'walk','path':path,'speed':.45},role='可重看的慢速路人路徑')
for i in range(8):
    x,z=-9.45+i*2.7,-42
    add('C12',x,z,role='持桿舞龍者；依頭、六節身體、尾的次序共同前進',motion={'kind':'dance','index':i,'count':8})
    add('P16',x,z,y=1.25,size=[.12,2.4,.12],collidable=False,motion={'kind':'dance','index':i,'count':8})
    part=add('L10' if i not in [0,7] else ('L09' if i==0 else 'L11'),x,z,y=3.35,size=[1.05,1,2.7],motion={'kind':'dance','index':i,'count':8})
    part['assembly']={'id':'festival-dragon','index':i,'front':[0,.5,-1.35],'rear':[0,.5,1.35],'jointRadius':.48,'overlap':.12}
for asset,x,z in [('C05',-6,-34),('C06',7,-34),('C07',-13,-39),('C08',13,-39),('C09',48,-18),('C10',-50,-18),('C11',17,19)]:
    add(asset,x,z,role='觀眾或漫遊市民')
for x,z in [(-41,46),(-47,20),(-40,-49),(-48,-39),(-34,-42),(34,-42),(41,-20),(46,22),(-7,18),(7,35)]:
    add('C10',x,z,role='環城人流佔位')

# Extra strolling pairs occupy side walking bands; bridges and the final alley stay quiet.
for n,(x,z) in enumerate([(x,z) for x in [-46,-42,42,46] for z in [-38,-29,-19,20,32,44]]):
    asset=['C07','C08','C09','C10','C11','C05','C06'][n%7]
    add(asset,x,z,motion={'kind':'walk','path':[[x,z-1.5],[x,z+1.5]],'speed':.30+.03*(n%3)},role='街道兩旁緩行的人流；避開橋頭與幽巷')
for n,(x,z) in enumerate([(x,z) for x in [-30,-20,20,30] for z in [-44,-40,38,42]]):
    add(['C07','C08','C09','C10'][n%4],x,z,motion={'kind':'walk','path':[[x-1,z],[x+1,z]],'speed':.32},role='沿橫街步行的人流；中央舞場保留觀賞空間')
girl_group=[]
for n,(asset,ox,oz,color) in enumerate([('C08',-.65,-.8,'#b2a5b5'),('C09',.65,-.8,'#bca6a6'),('C08',-.65,.8,'#a7b3ac'),('C09',.65,.8,'#aaaebc')]):
    person=add(asset,42+ox,-25+oz,role='四位姑娘結伴遊城：看攤、賞景與笑語盈盈')
    person['socialGroup']={'id':'four-maidens','index':n,'offset':[ox,oz],'color':color};girl_group.append(person)

# Related workshop props share a coherent location rather than an isolated asset zoo.
for asset,x,z,y,dim in [
    ('P01',-56.5,32,.0,[1.1,1.0,2.4]),('P02',-57.3,34,0,[.7,2.4,1.4]),('P03',-56.5,32,1.1,[.55,.6,.55]),('P04',-56.5,32.6,1.1,[.3,.45,.3]),
    ('P05',-54,-25,1.0,[.38,.45,.4]),('P06',-53.4,-25,1.0,[.25,.2,.25]),('P07',-54,-27,0,[.65,.9,.65]),
    ('P08',-56,30,0,[.5,.6,.5]),('P09',-57,36,0,[.9,.9,.9]),('P10',21,19,0,[2,.55,.7]),
    ('P11',-5,-53.8,1.0,[1.2,1.1,1.2]),('P12',5,-54,2.45,[.8,.09,.09]),('P13',42,-31,1.15,[.35,.45,.1]),
    ('P14',57,-28,1.15,[.6,.15,.5]),('P15',-55,28,2,[.7,1.4,.15])]:
    add(asset,x,z,y=y,size=dim,collidable=asset in ['P01','P02','P07','P09','P10'],role='放在對應店鋪、人物或表演位置')
for i in range(7):
    add(f'L{i+1:02d}',-55+(i%3)*.65,33+(i//3)*.8,y=2.3+(i%2)*.4,size=[.5,.7,.5],role='燈具店展品')
for x in [-49,-39]:
    for z in [19,29,39,47]: add('L01',x,z,y=3.7,size=[.55,.75,.55],role='燈市密集燈點')
for ix,x in enumerate(range(-88,89,16)):
    for iz,z in enumerate(range(-77,78,22)):
        add('L08',x,z,y=30+(ix*7+iz*5)%25,size=[.7,1,.7],collidable=False,motion={'kind':'sky','phase':ix+iz},role='高空天燈；均勻分散於城內外夜空，高度 30–54 米，不掛在樹上')
for x,z in [(-43,-18),(43,-18),(43,19),(29,17),(44,43),(55,51)]:
    add('L02',x,z,y=3.0,size=[.5,.8,.5],role='由橋市至幽巷逐漸疏落的燈點')
add('L03',-8,-47,y=3.0,size=[.65,1.0,1.8],role='表演用魚燈')
add('N01',-60,12,size=[4,5.8,4],collidable=True)
for x,z in [(-19,12),(17,12),(66,12),(-19,-13),(20,-14)]: add('N01',x,z,size=[4,5.8,4],collidable=True)
for x,z in [(-70,40),(-71,-30),(-20,-65),(23,-65),(72,-40),(71,38),(-24,61)]:add('N02',x,z,size=[4.5,7,4.5],collidable=True)
add('N03',18,50,size=[4.5,5.5,4.5],collidable=True)
for x,z in [(-56,-40),(55,-24),(31,24),(61,51)]:add('N04',x,z,size=[1.3,1.3,1.3],collidable=True)
add('N05',61,45,y=2,size=[.5,3,2],collidable=False,role='幽巷牆面藤蔓佔位')
add('E11',18,9.5,y=-.1,size=[10,.2,3],collidable=False,role='親水木棧橋；不延伸入不可行走水面')
# A literary Song-style garden, inspired by Menglianglu's pavilions and planting.
garden={'name':'塔下小園','bounds':{'x':[48,60],'z':[-63,-42]},'entry':[53,-42],
        'note':'參考《夢粱錄》所述亭臺花木與遊園生活；元夕席地賞月、飲食及童戲為遊戲情境設計，並非某座宋代園林的測繪復原。'}
garden_pavilion=add('B12',56,-57,size=[5.4,4.2,4.4],yaw=math.pi,role='塔下小園的賞月亭；朝向園中席地休憩區')
garden['pavilion']=garden_pavilion['instance']
for x,z,yaw in [(58,-54.1,math.pi),(49.5,-56,-math.pi/2)]:
    add('P10',x,z,yaw=yaw,size=[2.2,.55,.65],collidable=True,role='塔下小園木長凳；讓遊人休息賞月')
add('N03',50,-61,size=[3.3,4.8,3.3],collidable=True,role='塔下小園花木；留出賞月亭視線')
add('N02',58,-46,size=[3.8,6,3.8],collidable=True,role='塔下小園掛燈喬木；供孩童在附近玩燈')
for x,z in [(49.4,-43.6),(59,-53.3)]:add('N04',x,z,size=[.9,1.0,.9],collidable=True,role='小園入口與亭旁盆栽灌木')
for x,z,w in [(50,-50,3.2),(57.4,-50.5,3.4)]:
    add('P18',x,z,y=.016,size=[w,.025,3.2],collidable=False,role='塔下小園地席；獨立編織葦席，茶具與食盤另置')
picnickers=[]
for asset,x,z,tx,tz in [('C07',49.3,-49.2,50,-50),('C10',50.8,-49.2,50,-50),('C11',50,-51.2,50,-50),
                       ('C08',56.5,-50.6,57.4,-50.5),('C10',58.4,-49.7,57.4,-50.5)]:
    person=add(asset,x,z,yaw=math.atan2(x-tx,z-tz),role='塔下小園席地休憩；賞月、閒談與吃點心')
    person['parkActivity']={'kind':'picnic','garden':'pagoda-garden'};picnickers.append(person)
for n,(x,z) in enumerate([(50,-50),(57.4,-50.5)]):
    tray=add('P17',x,z,y=.05,size=[.72,.12,.55],collidable=False,role='地席上的點心與食品盤');tray['usedBy']=picnickers[n*3]['instance']
    pot=add('P05',x+.4,z+.3,y=.04,size=[.28,.3,.28],collidable=False,role='小園休憩地席上的茶壺');pot['usedBy']=picnickers[n*3]['instance']
park_children=[]
for asset,x,z,phase in [('C05',55,-46.5,0),('C06',50.1,-45,2),('C05',57,-43.8,4)]:
    child=add(asset,x+.65*math.cos(phase),z+.45*math.sin(phase),motion={'kind':'parkPlay','anchor':[x,0,z],'phase':phase},role='塔下小園孩童提燈玩耍；在家人附近小步移動')
    child['parkActivity']={'kind':'play','garden':'pagoda-garden'};park_children.append(child)
# An open gathering lawn south of the pagoda, outside its doorway and the garden path.
garden['gatheringLawn']={'x':[61,71],'z':[-42,-35]}
for asset,x,z,yaw,activity in [('C07',62,-38,-math.pi/2,'chat'),('C10',63.5,-38,math.pi/2,'chat'),
                              ('C11',66,-41,0,'moon'),('C08',68,-39,0,'moon'),('C07',69.5,-35.5,0,'family')]:
    person=add(asset,x,z,yaw=yaw,role='塔旁草坪活動：'+{'chat':'停步閒談','moon':'賞月看燈','family':'陪伴孩童玩燈'}[activity])
    person['parkActivity']={'kind':activity,'garden':'pagoda-garden'}
for asset,x,z,phase in [('C06',65,-36,1),('C05',69,-37,3)]:
    child=add(asset,x+.65*math.cos(phase),z+.45*math.sin(phase),motion={'kind':'parkPlay','anchor':[x,0,z],'phase':phase},role='塔旁草坪孩童提燈玩耍；不佔用樓塔入口')
    child['parkActivity']={'kind':'play','garden':'pagoda-garden'};park_children.append(child)
wagon=add('V01',-44,34,size=[2.3,2.7,3.1],motion={'kind':'carriage'},collidable=True,role='馬車根節點；局部 -Z 為車頭，挽馬在前；沿全城環線行駛並讓行')
def carriage_part(asset,offset,size,role):
    part=add(asset,wagon['position'][0]+offset[0],wagon['position'][2]+offset[2],y=offset[1],size=size,collidable=False,role=role)
    part.update({'mountedOn':wagon['instance'],'socket':'coachSeat' if asset=='C15' else 'harness' if asset=='V03' else 'axle',
                 'localOffset':offset,'assemblyId':'horse-carriage','frontAxis':'-Z'})
    return part
carriage_part('V03',[0,0,-3.7],[1.0,1.7,2.5],'挽馬在馬車前方，由車轅與挽具連接；馬頭朝行進方向')
for side in [-1,1]:
    wheel=carriage_part('V02',[side*1.25,.55,.5],[1.1,1.1,.3],'車輪位於車廂左右，輪面朝外，固定在共同車軸')
    wheel['localYaw']=-side*math.pi/2
carriage_part('C15',[0,1.05,-.85],[.7,1.8,.6],'馬伕坐在車廂前座，面向挽馬，雙手控韁')
for asset,x,lane,speed,dim in [('V04',23,-1.4,1.25,[2.6,1.85,8]),('V05',-34,2.4,1.0,[1.5,1,4])]:
    add(asset,x,lane,y=-.65,yaw=-math.pi/2,size=dim,motion={'kind':'boat','from':-126,'to':126,'phase':x+126,'speed':speed,'lane':lane,'waterY':-.65},role='順流向東行駛，穿過三座橋底，駛出城外後在上游刷新；不往返倒退')

# Willow rows flank the river; bridge mouths remain clear.
def plant_clear(x,z,r=2.3):
    if -51<z<-36 and -30<x<19:return False
    if 47<x<61 and -64<z<-41:return False
    for q in instances:
        qx,_,qz=q['position']
        if q['asset'].startswith('N') and math.hypot(x-qx,z-qz)<4.2:return False
        if q['asset'].startswith(('B','S')):
            w,_,d=q.get('size',[1,1,1]);c=abs(math.cos(q['yaw']));s=abs(math.sin(q['yaw']))
            if abs(x-qx)<(w*c+d*s)/2+r and abs(z-qz)<(d*c+w*s)/2+r:return False
    return True
for z in [-11.8,11.8]:
    for x in [-73,-61,-29,-17,16,28,60,73]:
        if plant_clear(x,z,1.6):add('N01',x,z,size=[4,5.8,4],collidable=True,role='沿河岸排列的垂柳；橋口保留通道')
added=0
for x in [-71,71,-32,32,-14,14,-58,58]:
    for z in [-64,64,-58,58,-46,44,-30,30,-20,20]:
        if added<26 and plant_clear(x,z):
            add('N02',x,z,size=[4.5,7,4.5],collidable=True,role='街道兩側與城界空隙的掛燈喬木');added+=1
for x,z in [(-12,26),(12,28),(22,-64),(-14,58)]:
    if plant_clear(x,z):add('N03',x,z,size=[4.5,5.5,4.5],collidable=True,role='供賞燈停留的花樹')
# Fill remaining plots with trees, keeping roads, activities and buildings clear.
def infill_clear(x,z):
    if abs(z)<15 or not (bounds['x'][0]+3<x<bounds['x'][1]-3 and bounds['z'][0]+3<z<bounds['z'][1]-3):return False
    if not plant_clear(x,z,1.8):return False
    if 60<x<73 and -44<z<-33:return False
    for road in roads:
        ax,az=road['a'];bx,bz=road['b'];dx,dz=bx-ax,bz-az
        t=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
        if math.hypot(x-ax-t*dx,z-az-t*dz)<road['width']/2+1.8:return False
    for q in instances:
        qx,_,qz=q['position']
        if q['asset'].startswith('C') and math.hypot(x-qx,z-qz)<2.3:return False
        if q['asset'].startswith('N') and math.hypot(x-qx,z-qz)<5:return False
    return True
infill_candidates=[(-33,-21),(-33,-27),(-55,-21),(-54,-48),(-35,-47),(-52,-65),(-44,-65),(-36,-65),(-54,-42)]
infill_candidates += [(x,z) for z in range(-64,66,7) for x in range(-69,74,7)]
infill_trees=[]
for x,z in infill_candidates:
    if infill_clear(x,z):
        tree=add('N03' if len(infill_trees)%5==4 else 'N02',x,z,size=[3.6,5.5 if len(infill_trees)%5==4 else 6.4,3.6],collidable=True,role='空地補植花木；避開街道、攤位門面、車行環線與活動空間')
        infill_trees.append(tree['instance'])
light_types=['L01','L02','L06','L07']
for n,tree in enumerate([i for i in instances if i['asset'] in ['N02','N03']]):
    tx,_,tz=tree['position'];th=tree['size'][1]
    for k in range(5):
        a=k*math.tau/5;offset=[math.cos(a)*1.5,th*.68+(k%2)*.35,math.sin(a)*1.5]
        lamp=add(light_types[(n+k)%len(light_types)],tx+offset[0],tz+offset[2],y=offset[1],size=[.45,.62,.45],collidable=False,role='樹冠枝頭花燈；有繫掛點，不自由懸浮')
        lamp['mountedOn']=tree['instance'];lamp['localOffset']=offset;lamp['socket']='treeBranch'
# Floating lotus lamps stay outside bridge and boat corridors.
for x in [-68,-61,-31,-23,-15,13,21,29,59,68,75]:
    for z in [-6.3,6.3]:
        add('L05',x,z,y=-.53,size=[.72,.36,.72],collidable=False,role='河面蓮花燈；避開橋洞與中央船道')
plinth=add('P09',-24,-42,zone='dance',size=[3.4,.45,2.7],collidable=True,role='魚龍舞場旁路面的兔子燈展示臺；使用木箱資產，不佔馬車通道')
rabbit=add('L04',-24,-42,zone='dance',y=.45,size=[2.6,2.2,2.1],collidable=False,role='魚龍舞場附近路面的兔子燈展示；立在木箱臺上供人圍觀')
rabbit['supportedBy']=plinth['instance']
for asset,x,z in [('C07',-27.4,-39.5),('C05',-25.7,-38.5),('C06',-22.6,-38.5),('C10',-20.9,-40),('C08',-21,-44.7),('C11',-26.5,-45)]:
    viewer=add(asset,x,z,zone='dance',yaw=math.atan2(x+24,z+42),role='停步圍觀兔子燈；面向路面展示，留出賞燈與環城通道')
    viewer['watchTarget']=rabbit['instance']

# Shop lanterns have explicit architectural attachment points.
for building in [q for q in instances if q['asset'] in ['B01','B02','B03','B04','B06','B07'] or q['asset'].startswith('S')]:
    bx,_,bz=building['position'];w,h,d=building['size'];yaw=building['yaw']
    columns=[-.38,.38] if building['asset'].startswith('S') or building['asset'] in ['B06','B07'] else [-.4,-.2,.2,.4]
    for k,column in enumerate(columns):
        offset=[column*w,min(2.6,h-.9)+(k%2)*.18,-d/2-.26]
        wx=bx+offset[0]*math.cos(yaw)+offset[2]*math.sin(yaw)
        wz=bz-offset[0]*math.sin(yaw)+offset[2]*math.cos(yaw)
        lamp=add('L01' if k%2==0 else 'L02',wx,wz,y=offset[1],yaw=yaw,size=[.45,.68,.45],collidable=False,role='店門兩側與簷下密集繫掛的花燈；固定於門面支架')
        lamp.update({'mountedOn':building['instance'],'socket':'shopEave','localOffset':offset})

# Quay-side activities, at rail gaps rather than inside the river.
for n,(x,z) in enumerate([(-24,10.8),(24,10.8),(56,-10.8)]):
    person=add('C07' if n%2==0 else 'C10',x,z,yaw=0 if z>0 else math.pi,role='在岸邊放蓮花燈；站在護欄開口處')
    person['quayActivity']='releaseLotus'
    lamp=add('L05',x,8.1 if z>0 else -8.1,y=-.53,size=[.62,.30,.62],collidable=False,motion={'kind':'lotus','side':1 if z>0 else -1,'phase':n*7},role='由岸邊人物放出的蓮花燈')
    lamp['releasedBy']=person['instance']
for x,z in [(34,12),(34,-12),(-12,-12),(12,18)]:
    for n in [0,1]:
        q=add('C10' if n==0 else 'C07',x+n*1.3,z,yaw=-math.pi/2 if n==0 else math.pi/2,role='河岸停步聊天；不佔用橋口與店面')
        q['quayActivity']='chat'

# Handheld props have explicit owners and sockets; display copies remain on furniture.
def first(asset): return next(i for i in instances if i['asset']==asset)
def attach(item, owner, socket, offset, purpose):
    item['heldBy']=owner['instance']
    item['socket']=socket
    item['localOffset']=offset
    item['role']=purpose
    item.pop('motion',None)
    item['collidable']=False
    item['zone']=owner['zone']
    item['position']=[owner['position'][0]+offset[0],owner['position'][1]+offset[1],owner['position'][2]+offset[2]]
    return item

dancers=[i for i in instances if i['asset']=='C12']
poles=[i for i in instances if i['asset']=='P16']
for pole,dancer in zip(poles,dancers):
    attach(pole,dancer,'rightHand',[.34,.88,-.18],'舞龍者 C12 右手持竹桿；頂端承托魚龍燈')
    pole['size']=[.10,2.65,.10]
    lantern=next(i for i in instances if i.get('motion',{}).get('kind')=='dance' and i['asset'] in ['L09','L10','L11'] and i['motion']['index']==dancer['motion']['index'])
    attach(lantern,dancer,'poleTop',[.34,3.35,-.18],'竹桿頂端的龍燈；前接點朝龍頭，後接點朝龍尾，接點共用且套環重疊')
attach(first('P12'),first('C14'),'bothHandsAtMouth',[.0,1.44,-.33],'C14 吹笛者雙手持竹笛，靠近口部')
attach(first('P13'),first('C08'),'rightHand',[.34,.85,-.20],'C08 淡紫衣仕女右手持團扇；隨人物一起移動')
attach(first('P08'),first('C07'),'leftHand',[-.35,.62,-.1],'C07 青衣婦人左手提籃')
attach(first('P14'),first('C04'),'rightHand',[.32,.92,-.25],'C04 簪花女攤販手持頭飾，示範挑選')
attach(first('P05'),first('C03'),'rightHand',[.34,.90,-.25],'C03 茶攤攤販右手持茶壺；斟茶動作預留')
attach(first('P06'),first('C11'),'rightHand',[.32,.92,-.23],'C11 長者手持茶盞，位於月下橋市')
for person in girl_group:
    ornament=add('P14',*person['position'][::2],size=[.48,.15,.20],collidable=False,role='結伴姑娘的蛾兒、雪柳與金縷頭飾意象；並非雪景')
    ornament.update({'mountedOn':person['instance'],'socket':'hairOrnament','localOffset':[0,1.78,0]})
# Separate inventory examples represent the child's lanterns and the fish bearer.
boy=first('C05'); girl=first('C06')
attach(add('L04',boy['position'][0],boy['position'][2],size=[.36,.32,.34]),boy,'rightHand',[.25,.10,-.10],'C05 男童提兔子燈；未來提把接至右手')
attach(add('L06',girl['position'][0],girl['position'][2],size=[.32,.32,.30]),girl,'rightHand',[.25,.10,-.10],'C06 女童提花星燈；未來提把接至右手')
for n,child in enumerate(park_children):
    lamp=add(['L04','L06','L03'][n%3],child['position'][0],child['position'][2],size=[.32,.34,.34])
    attach(lamp,child,'rightHand',[.26,.18,-.15],'小園孩童手持花燈；隨孩子在地席附近玩耍，不懸浮')
for person in picnickers:
    cup=add('P06',person['position'][0],person['position'][2],size=[.16,.12,.16])
    attach(cup,person,'seatedLeftHand',[-.30,.73,-.18],'席地休憩者左手持茶盞，右手取食')
for n,x in enumerate([-15,15]):
    phase=n*math.pi
    fish_bearer=add('C12',x+1.0*math.cos(phase),-45.6,yaw=math.pi if n==0 else 0,role='龍舞側翼的魚燈表演者；持桿踏步，與龍舞保持間隔',motion={'kind':'fishDance','anchor':[x,0,-45.6],'phase':phase})
    fish_pole=add('P16',x,-45.6,size=[.10,2.4,.10])
    attach(fish_pole,fish_bearer,'rightHand',[.34,.88,-.18],'龍舞附近的魚燈表演者手持竹桿')
    fish=next(i for i in instances if i['asset']=='L03' and i['role']=='表演用魚燈') if n==0 else add('L03',x,-45.6,size=[.65,1,1.8])
    attach(fish,fish_bearer,'poleTop',[.34,3.2,-.18],'魚形彩燈固定於表演者竹桿頂端，隨舞者在龍舞兩側移動')
for asset,owner_id in [('P01','C02'),('P02','C02'),('P03','C02'),('P04','C02'),('P11','C13')]:
    first(asset)['usedBy']=first(owner_id)['instance']
for item in [i for i in instances if i['asset']=='P17']:
    vendor=min((i for i in instances if i['asset'] in [f'C{n}' for n in range(17,23)]),key=lambda i:(i['position'][0]-item['position'][0])**2+(i['position'][2]-item['position'][2])**2)
    item.setdefault('usedBy',vendor['instance'])

# Role-based blockout schedules: these are visible pose and movement tests, not final animation rigs.
for q in instances:
    if not q['asset'].startswith('C') or q['asset']=='C01':continue
    a=q['asset']
    if a in [f'C{n}' for n in range(17,23)]:task='招呼客人';behavior='vendor'
    elif a=='C02':task='製作花燈';behavior='craft'
    elif a=='C03':task='斟茶待客';behavior='vendor'
    elif a=='C04':task='介紹頭飾';behavior='vendor'
    elif a=='C12':task='持桿表演';behavior='perform'
    elif a=='C13':task='擊鼓伴奏';behavior='drum'
    elif a=='C14':task='持 P12 吹奏';behavior='flute'
    elif a=='C16':task='靜立賞月';behavior='quiet'
    elif '兔子燈' in q['role']:task='圍觀兔子燈';behavior='watch'
    elif '觀眾' in q['role']:task='圍觀看表演';behavior='watch'
    elif q.get('motion',{}).get('kind')=='walk':task='閒逛／停看';behavior='stroll'
    else:task='賞燈閒談';behavior='chat'
    q['behavior']={'kind':behavior,'task':task,'phase':len(q['instance'])+int(q['instance'][-3:])*.7}
    if q.get('stagePerformance',{}).get('kind')=='dance':q['behavior']={'kind':'stageDance','task':'樂臺踏步揮袖演出','phase':q['stagePerformance']['phase']}
    if q.get('parkActivity'):
        activity=q['parkActivity']['kind'];kind={'picnic':'picnic','play':'play','chat':'gardenChat','moon':'moonGaze','family':'gardenChat'}[activity]
        q['behavior']={'kind':kind,'task':{'picnic':'席地賞月吃點心','play':'提燈玩耍','chat':'草坪閒談','moon':'塔旁賞月','family':'陪伴孩童玩燈'}[activity],'phase':int(q['instance'][-3:])*.7}
    if q.get('callout'):q['behavior']={'kind':'hawker','task':'沿街叫賣與展示貨品','phase':int(q['instance'][-3:])*.7}
    if q.get('socialGroup'):q['behavior']={'kind':'maidenGroup','task':'四人同行賞燈、看攤與交談','phase':q['socialGroup']['index']*1.3}
    if q.get('quayActivity'):q['behavior']={'kind':q['quayActivity'],'task':'在岸邊放蓮花燈' if q['quayActivity']=='releaseLotus' else '河邊聊天','phase':int(q['instance'][-3:])*.7}
for q in [i for i in instances if i['asset']=='C10' and i.get('motion')][:3]:
    q['behavior']={'kind':'eat','task':'閒逛／停下吃點心','phase':int(q['instance'][-3:])}
    snack=add('P17',q['position'][0],q['position'][2],size=[.22,.09,.22],role='市民手持的小點心盤；重用貨盤資產')
    attach(snack,q,'leftHand',[-.30,1.02,-.26],'街坊男子手持點心盤；停步時以另一手取食')
for a,offset in [('C07',[0,0]),('C05',[.8,.15]),('C06',[-.7,.25])]:
    q=first(a);q['motion']={'kind':'family','path':[[-46,29],[-46,35]],'speed':.33,'offset':offset}
    q['behavior']={'kind':'family','task':'陪伴小孩賞燈' if a=='C07' else '跟隨家長賞燈','phase':0}
# Turn static observers toward the spectacle or their shop's customer side.
for q in instances:
    if q.get('behavior',{}).get('kind')=='watch' and q['zone']=='dance':
        x,_,z=q['position'];target=next((i for i in instances if i['instance']==q.get('watchTarget')),None)
        q['yaw']=math.atan2(x-target['position'][0],z-target['position'][2]) if target else math.atan2(x,z+42)
first('C13')['yaw']=math.pi;first('C14')['yaw']=math.pi
for q in instances:
    if q['asset']=='C15':q['behavior']={'kind':'drive','task':'坐在車前座控韁','phase':0}

# Initial assembly transforms agree with the runtime, so the placement sheet is reliable.
points=[[0,0]]
for n in range(8):
    yaw=math.pi/2+.34*math.sin(n*.62);x,z=points[-1]
    points.append([x+math.sin(yaw)*2.7,z+math.cos(yaw)*2.7])
cx=(points[0][0]+points[-1][0])/2;cz=(min(p[1] for p in points)+max(p[1] for p in points))/2
points=[[x-cx,z-cz-42] for x,z in points]
for n,dancer in enumerate(dancers):
    a,b=points[n:n+2];yaw=math.atan2(b[0]-a[0],b[1]-a[1])
    x,z=(a[0]+b[0])/2,(a[1]+b[1])/2
    dancer['position']=[x-(.34*math.cos(yaw)-.18*math.sin(yaw)),0,z-(-.34*math.sin(yaw)-.18*math.cos(yaw))]
    dancer['yaw']=yaw
mother=first('C07')
for a in ['C05','C06']:
    child=first(a);ox,oz=child['motion']['offset']
    child['position']=[mother['position'][0]+ox,0,mother['position'][2]+oz]
    child['yaw']=mother['yaw']
lookup={q['instance']:q for q in instances}
resolved=set()
def resolve_pose(q):
    if q['instance'] in resolved:return
    owner=lookup.get(q.get('heldBy') or q.get('mountedOn'))
    if owner:
        resolve_pose(owner);x,y,z=owner['position'];ox,oy,oz=q['localOffset'];yaw=owner['yaw']
        q['position']=[x+ox*math.cos(yaw)+oz*math.sin(yaw),y+oy,z-ox*math.sin(yaw)+oz*math.cos(yaw)]
        q['yaw']=yaw+q.get('localYaw',0)
    q['position']=[round(v,6) for v in q['position']]
    resolved.add(q['instance'])
for q in instances:resolve_pose(q)

# Ground is deliberately not assigned a non-existent grass model.
surfaces=[{'id':'ground-north','name':'北城草地基底｜待 Blender 製作','position':[0,.10,-39],'size':[154,.04,60],'yaw':0,'kind':'ground'},
          {'id':'ground-south','name':'南城草地基底｜待 Blender 製作','position':[0,.10,39.5],'size':[154,.04,61],'yaw':0,'kind':'ground'},
          {'id':'river-water','name':'河流水面佔位｜待 Blender 製作','position':[12,-.4,0],'yaw':math.pi/2,'kind':'water'}]
surfaces.append({'id':'pagoda-garden','name':'塔下小園｜席地賞月、童戲提燈','position':[55,1.2,-50],'kind':'garden','yaw':0})
backdrops=[{'id':'backdrop-north','position':[0,8,-99],'size':[212,28,.1],'yaw':math.pi,'name':'北側遠城、樓閣與山影'},
           {'id':'backdrop-south','position':[0,8,100],'size':[212,24,.1],'yaw':0,'name':'南側城外街屋與樹影'},
           {'id':'backdrop-west','position':[-108,8,0],'size':[200,24,.1],'yaw':-math.pi/2,'name':'西側城外市井、河道延伸'},
           {'id':'backdrop-east','position':[108,8,0],'size':[200,28,.1],'yaw':math.pi/2,'name':'東側遠城、樓閣與水岸'}]
for backdrop in backdrops:surfaces.append({**backdrop,'name':backdrop['name']+'｜Blender 背景貼圖預留','kind':'backdrop'})
for road in roads:
    ax,az=road['a'];bx,bz=road['b']
    # One legible label per road rather than one label per tile.
    surfaces.append({'id':'road-'+road['id'],'name':'E01 青石道路｜沿街鋪設','position':[(ax+bx)/2,.14,(az+bz)/2 if abs((az+bz)/2)>10 else 24],
                     'yaw':math.atan2(-(bx-ax),-(bz-az)),'kind':'road'})
for zone in zones:
    marker=add('Q01',zone['node'][0],zone['node'][1],y=3.3,size=[.32,1.1,.24],collidable=False,motion={'kind':'questMarker'},role='僅當前見聞可見的漂浮感嘆號；按 E 記錄後消失')
    marker['questZone']=zone['id']
for item in instances:
    item['frontAxis']='-Z'
    if item['asset'] in ['B01','B02','B03','B04','B05','B06','B07','B08','B09','B10','B11'] or item['asset'].startswith('S'):
        item['frontPurpose']='店面／入口朝向' if item['asset']!='B11' else '樓塔入口朝向'

missing=set(by_id)-{i['asset'] for i in instances}
assert not missing, sorted(missing)
story=[
 {'zone':'lantern','speaker':'製燈老人','character':'C02','title':'燈火如花','text':'竹篾紮得穩，燈才能掛得高。你看，滿街的燈，像不像開了一城的花？','note':'觀察密集花燈與遠處煙花，理解「花千樹」「星如雨」的比喻。'},
 {'zone':'avenue','speaker':'馬車車伕','character':'C15','title':'車馬與衣香','text':'請先讓到街旁，車馬很快便過。今夜路上盡是赴燈市的人。','note':'觀察車馬往來與路人讓行；「香」在這裡按衣鬢之香理解。'},
 {'zone':'dance','speaker':'吹笛表演者','character':'C14','title':'魚龍與樂聲','text':'一盞魚燈要有人托，一條龍燈更要眾人同心。站遠些，看他們轉過來。','note':'魚形、龍形彩燈由表演者持桿舞動。本輪由 C14 持 P12 呈現「鳳簫聲動」，先檢查持奏位置與舞隊的關係。「鳳簫」另有排簫或簫的注釋。'},
 {'zone':'adornment','speaker':'簪花女攤販','character':'C04','title':'笑語與頭飾','text':'這些是元夕簪戴的頭飾。雪柳是飾物，可不是飄下來的雪。你看，那幾位姑娘正結伴賞燈呢。','note':'將頭飾、結伴遊賞與笑語連起來看；樸素的那人會與這裡形成對照。'},
 {'zone':'moon','speaker':'白髮長者','character':'C11','title':'月光與心事','text':'你看，天上的明月，光已慢慢移過橋面。玉壺光轉，夜便這樣深了。街上還有樂聲，你卻像有心事。','reflection':'眼前固然繁華，山河未復的牽掛，卻不容易放下。','note':'本遊戲以「玉壺」喻明月；「光轉」呈現月光位置轉變、時間推移。灰盒的月光移動經過加速，並非天文模擬。內心獨白為教學創作，作品主旨具有多種解讀。'},
 {'zone':'alley','speaker':'那人','character':'C16','title':'燈火闌珊處','text':'人多的地方很熱鬧，這裡也有月光。慢些看，或許能看見別的。','note':'素衣女子是本遊戲採用的人物設定。觀察她的安靜、疏燈與先前繁華的對比；不將人物身分當作史實。'},
]
for entry in story:entry['characterInstance']=first(entry['character'])['instance']
layout={'schemaVersion':1,'title':'元夕・臨安｜灰盒擺位原型','scope':'只驗證地面、資產擺位、第三人稱鏡頭、動線及最小主線交互；不是完成版遊戲。',
    'historicalScope':'臨安元夕的文學意境縮景，非古城測繪復原；那人為素衣女子的遊戲詮釋。',
    'referencePlan':{'image':'expected-panorama.png','authority':'使用者確認最新整城全景為全城基準，燈市與燈店近景補充細節。','anchors':['西南城門與燈市','北側車馬長街','北中央魚龍舞場與樂臺','東北樓塔','東側簪花街巷','橫向河道與三橋','南岸橋市與河畔亭','東南幽巷與素衣女子'],'measurementNote':'全景為有遮擋的透視概念圖，尺寸與被遮擋數量不能直接量測；現有米制尺寸為灰盒校準值，尚待目視對照確認。'},
    'units':'metres; x east, y up, z south','bounds':bounds,
    'river':{'z':[-9,9],'waterY':-.65},'spawn':[-60,0,64],'spawnYaw':-math.pi/2,
    'bridges':bridges,'roads':roads,'zones':zones,'catalog':catalog,'instances':instances,'surfaces':surfaces,'story':story,
    'garden':garden,'marketStalls':market_stalls,'infillTrees':infill_trees,'stockedKiosks':[kiosk['instance']],
    'socialGroups':[{'id':'four-maidens','members':[q['instance'] for q in girl_group],'route':'全城主要道路與橋樑；停看攤位、賞月與交談','radius':1.4,'scent':'淡薄香氣灰盒示意；不等同香氣的唯一詞義解釋'}],
    'orientation':{'front':'-Z','back':'+Z','up':'+Y','note':'所有箭頭指正面；藍點標背面。標記為灰盒標準，正式 GLB 必須經軸向校正後才能套用。'},
    'environment':{'backdrops':backdrops,'sky':{'mode':'night','stars':180,'background':'#172a43','production':'後續使用 Blender 製作星空與薄雲背景；天燈採 L08 獨立實例，保留緩慢漂浮。'},
                   'grass':{'tool':'Blender 免費散佈插件；具體插件於正式環境階段確認','mask':'grass-scatter-mask.png','bounds':bounds,'excludeAssets':['E01','B01–B13','S01–S06','P18'],'excludeRiver':True,'note':'只在可種植地面散佈；扣除道路、河流、橋面、建築基座、攤位、地席及城牆。灰盒只標示與輸出遮罩，不套正式草地。'},
                   'moon':{'name':'玉壺＝明月','position':[55,35,-150],'timeScaleNote':'月光移動為加速示意；沒有白玉燈或漏壺實體資產。'},
                   'fireworks':{'name':'星如雨｜煙花視效佔位','positions':[[-50,39,-95],[0,45,-105],[48,41,-100]],'note':'僅以球體標記煙花綻放範圍，與 L08 天燈分開；正式視效待確認後製作。'}},
    'sources':[{'title':'香港教育局《青玉案・元夕》','url':'https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/recommended-passages/KS4_17c.pdf'},
    {'title':'辛棄疾《青玉案》原詞','url':'https://zh.wikisource.org/zh-hant/青玉案_(辛棄疾)'},
    {'title':'《夢粱錄》卷十九・園囿','url':'https://zh.wikisource.org/zh-hant/夢粱錄/卷19'}]}
(BASE/'dist/layout.json').write_text(json.dumps(layout,ensure_ascii=False,indent=2)+'\n')
with (BASE/'手持與使用配對.csv').open('w',encoding='utf-8-sig',newline='') as fp:
    writer=csv.writer(fp);writer.writerow(['道具實例','道具名稱','人物實例','人物名稱','方式','接點','用途'])
    for item in instances:
        owner_id=item.get('heldBy') or item.get('usedBy') or item.get('mountedOn')
        if owner_id:
            owner=next(i for i in instances if i['instance']==owner_id)
            writer.writerow([item['instance'],by_id[item['asset']]['name'],owner_id,by_id[owner['asset']]['name'],'隨身手持／承托' if item.get('heldBy') else '固定掛接／乘坐' if item.get('mountedOn') else '固定放置，由人物使用',item.get('socket',''),item['role']])
with (BASE/'擺位朝向清單.csv').open('w',encoding='utf-8-sig',newline='') as fp:
    writer=csv.writer(fp)
    writer.writerow(['實例','資產編號','名稱','街區','X（東）','Y（上）','Z（南）','正面朝向','朝向角度（度）','正面軸','背面軸','持有者／掛接物','接點','行為／用途'])
    for q in instances:
        direction=['北','西','南','東'][round(q['yaw']/(math.pi/2))%4]
        writer.writerow([q['instance'],q['asset'],by_id[q['asset']]['name'],q['zone'],*q['position'],direction,round(math.degrees(q['yaw']),2),'-Z','+Z',q.get('heldBy') or q.get('mountedOn') or q.get('usedBy',''),q.get('socket',''),q.get('behavior',{}).get('task',q['role'])])
print(json.dumps({'assets':len(catalog),'placedAssets':len(counters),'instances':len(instances),'modelsPresent':sum(a['modelPresent'] for a in catalog)},ensure_ascii=False))
