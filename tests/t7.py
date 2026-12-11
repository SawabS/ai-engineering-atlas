import asyncio,sys
from playwright.async_api import async_playwright
URL="file://"+str(__import__("pathlib").Path(__file__).resolve().parents[1]/"legacy"/"index.html")
W=int(sys.argv[1]) if len(sys.argv)>1 else 390;H=int(sys.argv[2]) if len(sys.argv)>2 else 844
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        ctx=await b.new_context(viewport={"width":W,"height":H},device_scale_factor=2,is_mobile=True,has_touch=True)
        pg=await ctx.new_page();pg.on("pageerror",lambda e:errs.append("PE "+str(e)));pg.on("console",lambda m:m.type=="error" and "ERR_FAILED" not in m.text and errs.append(m.text))
        await pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith("file:") else r.abort())
        shots=[]
        async def snap(n):await pg.screenshot(path=f"n_{n}.png");shots.append(n)
        await pg.goto(URL+"#graph");await pg.wait_for_timeout(2200);await snap("graph")
        await pg.tap("#moreBtn");await pg.wait_for_timeout(500);await snap("menu")
        await pg.tap("#moreBtn");await pg.wait_for_timeout(300)
        await pg.evaluate("__atlas.Pane.openFor(window.ATLAS.concepts[30],'graph')");await pg.wait_for_timeout(900);await snap("gpane")
        await pg.goto(URL+"#table");await pg.wait_for_timeout(900);await snap("table")
        await pg.evaluate("scrollTo(0,300)");await pg.wait_for_timeout(200);await pg.evaluate("scrollTo(0,1600)");await pg.wait_for_timeout(1000);await snap("tablescr")
        await pg.goto(URL+"#read-agents");await pg.wait_for_timeout(900);await snap("read")
        await pg.evaluate("scrollTo(0,300)");await pg.wait_for_timeout(150);await pg.evaluate("scrollTo(0,3000)");await pg.wait_for_timeout(1100);await snap("readscr")
        await pg.tap("#openSearch");await pg.wait_for_timeout(900);await snap("nav")
        await pg.tap("#paltabs .swb[data-v=chap]");await pg.wait_for_timeout(600);await snap("navchap")
        print("ctx",await pg.evaluate("[document.querySelector('#ctxK').textContent,document.querySelector('#ctxS').textContent,document.querySelector('.dock').className]"))
        from PIL import Image
        ims=[Image.open(f"n_{n}.png").resize((W,H)) for n in shots]
        cols=5;rows=(len(ims)+cols-1)//cols
        o=Image.new("RGB",(cols*(W+10),rows*(H+10)),(30,30,30))
        for i,im in enumerate(ims):o.paste(im,((i%cols)*(W+10),(i//cols)*(H+10)))
        o.save(f"n_all_{W}.png");print("ERRS",errs);await b.close()
asyncio.run(main())
