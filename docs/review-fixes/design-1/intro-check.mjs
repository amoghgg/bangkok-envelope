// Intro check at 1366x768: shots at each stop, frame times during the descent, skip, link and reduced motion.
import { chromium } from '/Users/amoghbajpai/Projects/gm-assignment/node_modules/playwright-core/index.mjs'
const url = process.argv[2], tag = process.argv[3] ?? 'local'
const b = await chromium.launch({ channel: 'chrome' })
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } })
const p = await ctx.newPage()
const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200)))
await p.goto(url, { waitUntil: 'networkidle' })
await p.waitForTimeout(2500)
await p.screenshot({ path: `${tag}-0-globe.png` })
const on = await p.$('[data-intro]'); console.log('intro shown on first load:', !!on)
// frame timing during the descent
await p.evaluate(() => { window.__ft = []; let l = performance.now(); const f = (t) => { window.__ft.push(t - l); l = t; if (window.__ft.length < 2000) requestAnimationFrame(f) }; requestAnimationFrame(f) })
await p.getByRole('button', { name: 'Start in Bangkok', exact: true }).click()
const t0 = Date.now()
for (const [ms, name] of [[4300, 'city'], [8600, 'district'], [12500, 'street'], [15300, 'fade']]) { await p.waitForTimeout(ms - (Date.now() - t0)); await p.screenshot({ path: `${tag}-${name}.png` }) }
await p.waitForTimeout(4500)
await p.screenshot({ path: `${tag}-after.png` })
const ft = await p.evaluate(() => window.__ft.slice(5))
const s = [...ft].sort((a, b) => a - b), pct = (q) => s[Math.floor(q * (s.length - 1))]
console.log(`frames ${ft.length}: median ${pct(.5).toFixed(1)} ms, p95 ${pct(.95).toFixed(1)} ms, worst ${s[s.length-1].toFixed(1)} ms, over 50 ms: ${ft.filter(x => x > 50).length}`)
console.log('intro gone after descent:', !(await p.$('[data-intro]')))
// skip: reload, start, click after 1 s
const p2 = await ctx.newPage(); await p2.goto(url, { waitUntil: 'networkidle' }); await p2.waitForTimeout(1500)
await p2.getByRole('button', { name: 'Start in Bangkok', exact: true }).click(); await p2.waitForTimeout(1000)
await p2.mouse.click(700, 400); await p2.waitForTimeout(600)
console.log('click skips to the end:', !(await p2.$('[data-intro]')))
// link with a plot opens straight on the plot
const p3 = await ctx.newPage(); await p3.goto(url, { waitUntil: 'networkidle' }); await p3.waitForTimeout(1200)
await p3.getByRole('button', { name: 'Skip' }).click(); await p3.waitForTimeout(800)
await p3.getByRole('button', { name: 'Soi 35, 12 m road' }).click(); await p3.waitForTimeout(3000)
const link = p3.url(); console.log('link has plot:', /#v\d+=/.test(link))
const p4 = await ctx.newPage(); await p4.goto(link, { waitUntil: 'networkidle' }); await p4.waitForTimeout(1500)
console.log('link opens without the globe:', !(await p4.$('[data-intro]')))
// reduced motion
const rctx = await b.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
const p5 = await rctx.newPage(); await p5.goto(url, { waitUntil: 'networkidle' }); await p5.waitForTimeout(1500)
console.log('reduced motion opens on the street, no globe:', !(await p5.$('[data-intro]')))
console.log(errs.length ? 'PAGE ERRORS ' + errs.join(' | ') : 'no page errors')
await b.close()
