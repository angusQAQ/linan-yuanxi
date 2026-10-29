"""Export a deterministic Blender scatter mask from the actual graybox footprints."""
import json
import math
import shutil
from pathlib import Path
from PIL import Image, ImageDraw

base=Path(__file__).resolve().parents[1]
layout=json.loads((base/'dist/layout.json').read_text())
bounds=layout['bounds'];x0,x1=bounds['x'];z0,z1=bounds['z'];ppm=10
image=Image.new('L',(int((x1-x0)*ppm),int((z1-z0)*ppm)),255)
draw=ImageDraw.Draw(image)
def polygon(x,z,w,d,yaw=0):
    c,s=math.cos(yaw),math.sin(yaw)
    return [((x+ox*c+oz*s-x0)*ppm,(z-ox*s+oz*c-z0)*ppm) for ox,oz in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]]
draw.rectangle([0,(-9-z0)*ppm,image.width,(9-z0)*ppm],fill=0)
excluded=[]
for item in layout['instances']:
    asset=item['asset']
    if asset=='E01' or asset.startswith(('B','S')) or asset in ['P18','P09','P10','E07']:
        w,_,d=item.get('size',[1,1,1]);x,_,z=item['position'];pad=.08 if asset=='E01' else .12
        draw.polygon(polygon(x,z,w+pad*2,d+pad*2,item['yaw']),fill=0);excluded.append(item['instance'])
    elif asset=='N04':
        x,_,z=item['position'];draw.ellipse([(x-x0-.6)*ppm,(z-z0-.6)*ppm,(x-x0+.6)*ppm,(z-z0+.6)*ppm],fill=0)
out=base/'environment';out.mkdir(exist_ok=True)
image.save(out/'grass-scatter-mask.png');shutil.copy2(out/'grass-scatter-mask.png',base/'dist/grass-scatter-mask.png')
spec={'units':'metres','imageSize':list(image.size),'pixelsPerMetre':ppm,'mapping':'左上角為西北，圖片向右為 +X（東），向下為 +Z（南）；Blender 為 Z-up，匯出前需與遊戲 Y-up 軸向校準。',
      'bounds':bounds,'white':'允許草地散佈','black':'道路、水面、橋面、建築與攤位基座、地席或其他排除範圍','excludedInstances':excluded,'grass':layout['environment']['grass'],
      'backdrops':layout['environment']['backdrops'],'sky':layout['environment']['sky'],'scope':'製作範圍及遮罩；已生成四張城外風景貼圖；尚未建立 Blender 材質、正式草地或天空材質。'}
(out/'blender-environment-spec.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2))
print(json.dumps({'mask':str(out/'grass-scatter-mask.png'),'imageSize':list(image.size),'excludedFootprints':len(excluded)},ensure_ascii=False))
