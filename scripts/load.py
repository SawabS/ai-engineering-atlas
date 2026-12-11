import csv,json,sys
import pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'data/content'))
from common import ALL
import c01_03,c04_05,c06_09,c10_more
rows=list(csv.DictReader(open(ROOT/'data/research/ai_engineering_concepts.csv')))
names=[r['concept'] for r in rows]
mine=[c['name'] for c in ALL]
print(len(names),len(mine))
print('missing',[n for n in names if n not in mine]); print('extra',[n for n in mine if n not in names])
bad=[(c['name'],r) for c in ALL for r in c['related'] if r not in names]
print('badrel',bad)
for c in ALL:
  for f in ('summary','body'):
    if '—' in c[f] or '–' in c[f]: print('dash',c['name'])
urls=sorted({s['u'] for c in ALL for s in c['sources']})
print('urls',len(urls))
json.dump(ALL,open(ROOT/'data/research/concepts.json','w'))
open(ROOT/'data/research/urls.txt','w').write('\n'.join(urls))
