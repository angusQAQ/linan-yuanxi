from PIL import Image,ImageDraw
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1];layout=json.load(open(root.parents[1]/'prototypes/linan-greybox/dist/layout.json'))
complete=[a for a in layout['catalog'] if (root/'work'/f"{a['stem']}-render.json").exists()]
for start in range(0,len(complete),8):
 group=complete[start:start+8]
 if len(group)<8 and len(complete)<92:continue
 sheet=Image.new('RGB',(1024,len(group)*284),(30,35,42));draw=ImageDraw.Draw(sheet)
 for row,a in enumerate(group):
  for col,view in enumerate(['front','right','back','left']):
   im=Image.open(root/'renders'/f"{a['stem']}-canonical-{view}.png").convert('RGB');sheet.paste(im,(col*256,row*284+28));draw.text((col*256+5,row*284+7),a['id']+' '+view,fill=(245,230,198))
 sheet.save(root/'renders'/f'contact-{start//8+1:02}.jpg',quality=90)
print('Contact sheets',len(complete))
