import asyncio
from playwright.async_api import async_playwright
URL="file://"+str(__import__("pathlib").Path(__file__).resolve().parents[1]/"legacy"/"index.html")
errs=[]
async def mk(b,w,h,theme='dark',hash='',rm='no-preference',mobile=False):
  ctx=await b.new_context(viewport={'width':w,'height':h},reduced_motion=rm,is_mobile=mobile,has_touch=mobile)
  await ctx.route('**/*',lambda r: r.abort() if r.request.url.startswith('http') else r.continue_())
  pg=await ctx.new_page()
  pg.on('console',lambda m: m.type=='error' and 'Failed to load resource' not in m.text and errs.append(f'{w}: {m.text}'))
  pg.on('pageerror',lambda e: errs.append(f'{w} PAGEERROR {e}'))
  await pg.add_init_script(f"try{{localStorage.setItem('atlas-theme','{theme}')}}catch(e){{}}")
  await pg.goto(URL+hash); await pg.wait_for_timeout(900); return pg
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    pg=await mk(b,1440,900,'light','#read-evals')
    await pg.mouse.wheel(0,900); await pg.wait_for_timeout(500)
    await pg.screenshot(path='b1_lightread.png')
    await pg.evaluate("location.hash='table'"); await pg.wait_for_timeout(400)
    await pg.screenshot(path='b2_lighttable.png')
    await pg.click('#infoBtn'); await pg.wait_for_timeout(500); await pg.screenshot(path='b3_about.png'); await pg.keyboard.press('Escape')
    await pg.keyboard.press('Control+k'); await pg.wait_for_timeout(300); await pg.keyboard.type('memory'); await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(200)
    await pg.screenshot(path='b4_pal.png'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600)
    print('pane open after palette in table:', await pg.evaluate("__atlas.Pane.isOpen()"))
    # reduced motion + drag + wheel
    g=await mk(b,1280,800,rm='reduce')
    pos=await g.evaluate("()=>{const G=__atlas.Graph;const n=G.nodes.find(k=>k.label==='Embeddings');return G.toS(n.x,n.y)}")
    await g.mouse.move(*pos); await g.mouse.down(); await g.mouse.move(pos[0]+120,pos[1]+60,steps=8); await g.mouse.up(); await g.wait_for_timeout(300)
    print('pinned:',await g.evaluate("__atlas.Graph.nodes.find(k=>k.label==='Embeddings').fixed"))
    z0=await g.evaluate("__atlas.Graph.cam.z"); await g.mouse.move(640,400); await g.mouse.wheel(0,-400); await g.wait_for_timeout(200)
    print('zoom',z0,'->',await g.evaluate("__atlas.Graph.cam.z"))
    await g.click('#legendChips .pill >> nth=4'); await g.wait_for_timeout(200)
    await g.screenshot(path='b5_rm.png')
    await g.keyboard.press('2'); await g.wait_for_timeout(300); print('key2 view', await g.evaluate('location.hash'))
    await g.evaluate("location.hash='c-idempotency-keys'"); await g.wait_for_timeout(600)
    print('deeplink top', await g.evaluate("document.getElementById('c-idempotency-keys').getBoundingClientRect().top"))
    m=await mk(b,375,700,mobile=True,hash='#table')
    await m.tap('#tbody tr >> nth=3'); await m.wait_for_timeout(900); await m.screenshot(path='b6_mtable.png')
    # count links
    n=await m.evaluate("()=>{const D=window.ATLAS;let s=0,bad=[];D.concepts.forEach(c=>c.sources.forEach(x=>{s++;if(!/^https:\\/\\//.test(x.u))bad.push(x.u)}));return [s,bad, Object.keys(window.FAVS).length]}")
    print('sources',n)
    print('ERRORS',errs)
    await b.close()
asyncio.run(main())
