import { chromium } from './renderer/node_modules/@playwright/test/index.mjs'
const b = await chromium.launch({ args: ['--enable-gpu', '--use-gl=angle', '--use-angle=gl'] })
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
await p.goto('http://127.0.0.1:4180/'); await p.waitForFunction(() => window.__bench?.ready()); await p.waitForTimeout(800)
await p.screenshot({ path: process.argv[2] })
console.log(await p.evaluate(() => window.__bench.nodes().length))
await b.close()
