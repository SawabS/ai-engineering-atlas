"""Inline data/concepts_final.json and data/favs.json into src/template.html -> index.html."""
import json,sys,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'data/content'))
from meta import CATS
C=json.load(open(ROOT/'data/concepts_final.json'))
F=json.load(open(ROOT/'data/favs.json'))
data={'cats':CATS,'concepts':[{k:c[k] for k in ('cat','name','level','summary','body','sources','related')} for c in C]}
js=('window.ATLAS='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';window.FAVS='+json.dumps(F,separators=(',',':'))+';').replace('</','<\\/')
t=(ROOT/'src/template.html').read_text(encoding='utf-8')
assert '/*__DATA__*/' in t
out=t.replace('/*__DATA__*/',js)
(ROOT/'index.html').write_text(out,encoding='utf-8')
print(len(out)//1024,'KB ->',ROOT/'index.html')
