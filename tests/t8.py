import asyncio
from playwright.async_api import async_playwright
URL="file://"+str(__import__("pathlib").Path(__file__).resolve().parents[1]/"legacy"/"index.html")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();errs=[]
        async def mk(w,h,mob):
            c=await b.new_context(viewport={"width":w,"height":h},device_scale_factor=1,is_mobile=mob,has_touch=mob);pg=await c.new_page()
            pg.on("pageerror",lambda e:errs.append("PE "+str(e)));pg.on("console",lambda m:m.type=="error" and "ERR_FAILED" not in m.text and errs.append(m.text))
            await pg.route("**/*",lambda r:r.continue_() if r.request.url.startswith("file:") else r.abort());return c,pg
        c,pg=await mk(1440,900,False)
        await pg.goto(URL+"#graph");await pg.wait_for_timeout(2000);await pg.screenshot(path="d_graph.png")
        await pg.goto(URL+"#read-rag");await pg.wait_for_timeout(800);await pg.evaluate("scrollTo(0,2200)");await pg.wait_for_timeout(1000);await pg.screenshot(path="d_read.png")
        await pg.click("#openSearch");await pg.wait_for_timeout(600);await pg.screenshot(path="d_nav.png")
        print("desktop focus",await pg.evaluate("document.activeElement.id"))
        await pg.keyboard.type("bm25");await pg.wait_for_timeout(300);await pg.keyboard.press("Enter");await pg.wait_for_timeout(900)
        print("after pick",await pg.evaluate("[location.hash,Math.round(scrollY)]"))
        await pg.keyboard.press("Control+k");await pg.wait_for_timeout(400);await pg.keyboard.press("Escape");await pg.wait_for_timeout(300)
        print("pal open after esc",await pg.evaluate("document.querySelector('#pal').open"))
        print("desktop more/dock visible",await pg.evaluate("[getComputedStyle(document.querySelector('#moreBtn')).display,getComputedStyle(document.querySelector('.dock')).display,getComputedStyle(document.querySelector('#themeBtn')).display]"))
        await pg.goto(URL+"#table");await pg.wait_for_timeout(800);await pg.screenshot(path="d_table.png");await c.close()
        # tablet
        c,pg=await mk(820,1180,True)
        await pg.goto(URL+"#graph");await pg.wait_for_timeout(2000);await pg.screenshot(path="tb_graph.png")
        await pg.goto(URL+"#read-security");await pg.wait_for_timeout(800);await pg.screenshot(path="tb_read.png");await c.close()
        # phone light + interactions
        c,pg=await mk(390,844,True)
        await pg.goto(URL+"#graph");await pg.wait_for_timeout(1500)
        await pg.tap("#moreBtn");await pg.wait_for_timeout(300);await pg.tap("#themeMi");await pg.wait_for_timeout(1200)
        print("theme",await pg.evaluate("[document.documentElement.dataset.theme,document.querySelector('#themeVal').textContent,document.querySelector('#moreMenu').hidden,document.querySelector('#themeBtn').dataset.now]"))
        await pg.screenshot(path="l_graph.png")
        await pg.tap("#moreBtn");await pg.wait_for_timeout(300);await pg.tap("#introMi");await pg.wait_for_timeout(700);await pg.screenshot(path="l_intro.png")
        await pg.tap("#introClose");await pg.wait_for_timeout(400)
        # legend chip toggle
        await pg.tap("#legendChips .pill >> nth=1");await pg.wait_for_timeout(500)
        print("legend pressed",await pg.evaluate("document.querySelectorAll('#legendChips .pill')[1].getAttribute('aria-pressed')"))
        await pg.goto(URL+"#read-evals");await pg.wait_for_timeout(800)
        for y in (400,1400,2600,3800):
            await pg.evaluate(f"scrollTo(0,{y})");await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(900);await pg.screenshot(path="l_read.png")
        print("dock",await pg.evaluate("document.querySelector('.dock').className"))
        await pg.tap(".dock .btn[aria-pressed=true]");await pg.wait_for_timeout(700)
        print("dock after tap",await pg.evaluate("[document.querySelector('.dock').className,location.hash]"))
        await pg.tap("#openSearch");await pg.wait_for_timeout(800)
        print("phone focus",await pg.evaluate("document.activeElement.className||document.activeElement.id"))
        cur=await pg.evaluate("document.querySelector('.pr.cur b')?.textContent");print("current",cur)
        await pg.tap(".pr >> nth=20");await pg.wait_for_timeout(1300)
        print("after nav pick",await pg.evaluate("[location.hash,document.querySelector('#pal').open,document.querySelector('#ctxS').textContent]"))
        await pg.screenshot(path="l_after.png")
        # chapter switch via navigator
        await pg.tap("#openSearch");await pg.wait_for_timeout(700);await pg.tap("#paltabs .swb[data-v=chap]");await pg.wait_for_timeout(400);await pg.tap(".pr >> nth=0");await pg.wait_for_timeout(1200)
        print("chapter",await pg.evaluate("[location.hash,document.querySelector('#ctxK').textContent,Math.round(scrollY)]"))
        # drag-to-dismiss
        await pg.tap("#openSearch");await pg.wait_for_timeout(700)
        g=await pg.evaluate("(()=>{const r=document.querySelector('#palgrab').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
        await pg.mouse.move(*g);await pg.mouse.down();
        for i in range(1,12):await pg.mouse.move(g[0],g[1]+i*30);await pg.wait_for_timeout(16)
        await pg.mouse.up();await pg.wait_for_timeout(700)
        print("dismissed",not await pg.evaluate("document.querySelector('#pal').open"))
        # table
        await pg.goto(URL+"#table");await pg.wait_for_timeout(800);await pg.screenshot(path="l_table.png")
        await c.close()
        print("ERRS",errs);await b.close()
asyncio.run(main())
