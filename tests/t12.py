import asyncio
from playwright.async_api import async_playwright
URL="file://"+str(__import__("pathlib").Path(__file__).resolve().parents[1]/"legacy"/"index.html")
AUD="""()=>{const out=[];const els=[...document.querySelectorAll('a,button,input,[role=option]')].filter(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.opacity!=='0'&&cs.pointerEvents!=='none'&&r.bottom>0&&r.top<innerHeight&&!e.closest('[hidden],[aria-hidden=true]')&&!e.closest('p')});
 for(const e of els){const r=e.getBoundingClientRect();if(r.width<24||r.height<24)out.push((e.id||e.className||e.tagName)+':'+Math.round(r.width)+'x'+Math.round(r.height)+':'+(e.textContent||'').trim().slice(0,20))}return [els.length,out.slice(0,12)]}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        c=await b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,reduced_motion="reduce");pg=await c.new_page()
        pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith("file:") else r.abort())
        for h in ("#graph","#table","#read-llms"):
            await pg.goto(URL+h);await pg.wait_for_timeout(900);print(h,"undersized:",await pg.evaluate(AUD))
        await pg.evaluate("scrollTo(0,500)");await pg.wait_for_timeout(50);await pg.evaluate("scrollTo(0,2000)");await pg.wait_for_timeout(200)
        print("reduced: dock",await pg.evaluate("document.querySelector('.dock').className"),"fill",await pg.evaluate("document.querySelector('#fillwrap').style.getPropertyValue('--p')"))
        await pg.tap("#openSearch");await pg.wait_for_timeout(200);print("nav undersized:",await pg.evaluate(AUD))
        await pg.tap("#palDone");await pg.wait_for_timeout(200);print("closed",not await pg.evaluate("document.querySelector('#pal').open"))
        await c.close()
        # landscape phone
        c=await b.new_context(viewport={"width":844,"height":390},device_scale_factor=1,is_mobile=True,has_touch=True);pg=await c.new_page()
        await pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith("file:") else r.abort())
        await pg.goto(URL+"#graph");await pg.wait_for_timeout(1800);await pg.screenshot(path="ls_graph.png")
        await pg.goto(URL+"#read-rag");await pg.wait_for_timeout(700);await pg.evaluate("scrollTo(0,200)");await pg.wait_for_timeout(50);await pg.evaluate("scrollTo(0,1500)");await pg.wait_for_timeout(900);await pg.screenshot(path="ls_read.png")
        await pg.evaluate("__atlas.Pane.openFor(window.ATLAS.concepts[60],'read')");await pg.wait_for_timeout(700);await pg.screenshot(path="ls_pane.png")
        print("ERRS",errs);await b.close()
asyncio.run(main())
