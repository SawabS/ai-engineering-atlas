import asyncio
from playwright.async_api import async_playwright
URL="file://"+str(__import__("pathlib").Path(__file__).resolve().parents[1]/"legacy"/"index.html")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        for name,vp,mobile in [("m390",{"width":390,"height":844},True),("d1440",{"width":1440,"height":900},False)]:
            ctx=await b.new_context(viewport=vp,device_scale_factor=2,is_mobile=mobile,has_touch=mobile)
            pg=await ctx.new_page();pg.on("pageerror",lambda e:errs.append(str(e)))
            await pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith("file:") else r.abort())
            await pg.goto(URL+"#read-deployment");await pg.wait_for_timeout(800)
            await pg.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)");await pg.wait_for_timeout(1300)
            await pg.screenshot(path=f"c_{name}_read_end.png")
            g=await pg.evaluate("""()=>{const a=document.querySelector('#article .maker .gh');const r=a.getBoundingClientRect();return {href:a.href,txt:a.textContent,h:r.height,w:r.width,visibleTop:r.top,vh:innerHeight,svg:!!a.querySelector('svg')}}""")
            print(name,"reader",g)
            # table
            await pg.goto(URL+"#table");await pg.wait_for_timeout(800)
            await pg.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)");await pg.wait_for_timeout(1300)
            await pg.screenshot(path=f"c_{name}_table_end.png")
            print(name,"table p=",await pg.evaluate("document.querySelector('#fillwrap').style.getPropertyValue('--p')"))
            # graph: no fill
            await pg.goto(URL+"#graph");await pg.wait_for_timeout(900)
            print(name,"graph p=",await pg.evaluate("document.querySelector('#fillwrap').style.getPropertyValue('--p')"),await pg.evaluate("getComputedStyle(document.querySelector('#fillwrap')).opacity"))
            # about dialog
            await (pg.click("#infoBtn") if not mobile else pg.click("#moreBtn"));await pg.wait_for_timeout(300)
            if mobile: await pg.click("#aboutMi")
            await pg.wait_for_timeout(700)
            await pg.screenshot(path=f"c_{name}_about.png")
            await ctx.close()
        print("ERRS",errs);await b.close()
asyncio.run(main())
