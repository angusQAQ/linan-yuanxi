"""Create a portable local HTML review artifact without a server or upload."""
from pathlib import Path
import base64
import json
import re

base=Path(__file__).resolve().parents[1]
dist=base/'dist'
def source(path):
    return re.sub(r'\?v=[A-Za-z0-9-]+','',path.read_text())
def module_uri(text):
    return 'data:text/javascript;base64,'+base64.b64encode(text.encode()).decode()
core=source(dist/'vendor/three.core.js')
three=source(dist/'vendor/three.module.js').replace('./three.core.js','three-core')
imports={'three-core':module_uri(core),'three':module_uri(three),
         'spatial-module':module_uri(source(dist/'spatial.js')),
         'story-module':module_uri(source(dist/'story.js')),
         'dragon-module':module_uri(source(dist/'dragon.js')),
         'performances-module':module_uri(source(dist/'performances.js')),
         'navigation-module':module_uri(source(dist/'navigation.js').replace("'./spatial.js'","'spatial-module'")),
         'learning-module':module_uri(source(dist/'learning.js')),
         'conversations-module':module_uri(source(dist/'conversations.js')),
         'dynamic-batches-module':module_uri(source(dist/'dynamic-batches.js')),
         'quest-targets-module':module_uri(source(dist/'quest-targets.js')),
         'follow-camera-module':module_uri(source(dist/'follow-camera.js')),
         'touch-controls-module':module_uri(source(dist/'touch-controls.js')),
         'cinematic-module':module_uri(source(dist/'cinematic.js')),
         'avoidance-module':module_uri(source(dist/'avoidance.js')),
         'boats-module':module_uri(source(dist/'boats.js')),
         'maidens-module':module_uri(source(dist/'maidens.js').replace("'./navigation.js'","'navigation-module'"))}
app=source(dist/'app.js').replace("'./spatial.js'","'spatial-module'").replace("'./story.js'","'story-module'").replace("'./dragon.js'","'dragon-module'").replace("'./navigation.js'","'navigation-module'")
app=app.replace("'./performances.js'","'performances-module'")
app=app.replace("'./maidens.js'","'maidens-module'")
for name in ['learning','conversations','boats','cinematic','avoidance','dynamic-batches','quest-targets','touch-controls','follow-camera']:app=app.replace("'./"+name+".js'","'"+name+"-module'")
for audio in (dist/'audio').glob('*'):
    if audio.suffix in ['.wav','.mp3']:
        mime='audio/wav' if audio.suffix=='.wav' else 'audio/mpeg'
        uri='data:'+mime+';base64,'+base64.b64encode(audio.read_bytes()).decode()
        app=app.replace("'./audio/"+audio.name+"'",repr(uri))
# Dynamic study clip paths use the same embedded dictionary.
audio_map={p.stem:'data:audio/wav;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (dist/'audio').glob('*.wav')}
app=app.replace("'./audio/'+zone.id+'.wav'",json.dumps(audio_map)+"[zone.id]")
layout=json.dumps(json.loads(source(dist/'layout.json')),ensure_ascii=False,separators=(',',':'))
app,count=re.subn(r"const layout=await fetch\([^\n]+\n",lambda _: 'const layout='+layout+';\n',app)
assert count==1
html=source(dist/'index.html')
html=html.replace('<link rel="stylesheet" href="./style.css">','<style>'+source(dist/'style.css')+'</style>')
html,count=re.subn(r'<script type="importmap">.*?</script>',lambda _: '<script type="importmap">'+json.dumps({'imports':imports})+'</script>',html,flags=re.S)
assert count==1
html=html.replace('<script type="module" src="./app.js"></script>','<script type="module">\n'+app+'\n</script>')
html=html.replace('href="./compare.html"','href="./dist/compare.html"')
html=html.replace('href="./expected-panorama.png"','href="./reference/expected-panorama.png"')
out=base/'灰盒原型.html'
out.write_text(html)
print(json.dumps({'file':str(out),'bytes':out.stat().st_size,'selfContainedRuntime':True},ensure_ascii=False))
