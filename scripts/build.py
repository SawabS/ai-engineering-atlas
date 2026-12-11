"""Build outputs from data/.

1. data/categories.json: chapter meta from data/content/meta.py, read by the Vite app (src/data/load.ts).
2. legacy/index.html (only with --legacy): the v1 single-file app, legacy/template.html with the data inlined.
   v1 is kept as it shipped (244 concepts, served at /legacy/), so a normal run leaves it alone.
"""
import json,sys,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'data/content'))
from meta import CATS
C=json.load(open(ROOT/'data/concepts_final.json'))
F=json.load(open(ROOT/'data/favs.json'))
(ROOT/'data/categories.json').write_text(json.dumps(CATS,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
print(len(CATS),'categories ->',ROOT/'data/categories.json')
if '--legacy' not in sys.argv:
    sys.exit(0)
data={'cats':CATS,'concepts':[{k:c[k] for k in ('cat','name','level','summary','body','sources','related')} for c in C]}
js=('window.ATLAS='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';window.FAVS='+json.dumps(F,separators=(',',':'))+';').replace('</','<\\/')
t=(ROOT/'legacy/template.html').read_text(encoding='utf-8')
assert '/*__DATA__*/' in t
out=t.replace('/*__DATA__*/',js)
(ROOT/'legacy').mkdir(exist_ok=True)
(ROOT/'legacy/index.html').write_text(out,encoding='utf-8')
print(len(out)//1024,'KB ->',ROOT/'legacy/index.html')
