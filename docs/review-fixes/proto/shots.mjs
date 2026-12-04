// Screenshots of the prototype layout at 1366 x 768: intro, tour, tutorial, drawing, road card, build steps, result, an i.
import { chromium } from 'playwright'
const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, ''), OUT = process.argv[3] || '.'
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` })
await p.goto(`${BASE}/?debug`); await p.waitForSelector('[data-intro]'); await p.waitForTimeout(3000); await shot('1-intro')
await p.getByRole('button', { name: 'Start in Bangkok' }).click(); await p.waitForTimeout(9000); await shot('2-tour-stop2')
await p.mouse.click(683, 400); await p.waitForSelector('[data-tut]', { timeout: 15000 }); await p.waitForTimeout(2500); await shot('3-tutorial')
await p.getByRole('button', { name: 'Got it' }).click(); await p.waitForTimeout(800)
const box = await p.locator('main canvas.maplibregl-canvas').boundingBox()
const c = [100.57014, 13.7357], M = [108150, 110637], ll = (x, y) => [c[0] + x / M[0], c[1] + y / M[1]]
await p.evaluate(() => window.__map.jumpTo({ center: [100.57014, 13.7357], zoom: 18.3, pitch: 0, bearing: 0 })); await p.waitForTimeout(1500)
const px = async (q) => { const r = await p.evaluate((q) => window.__map.project(q), q); return [box.x + r.x, box.y + r.y] }
const corners = [ll(-25, -20), ll(25, -20), ll(25, 25), ll(-25, 25)]
for (const q of corners.slice(0, 3)) { const [x, y] = await px(q); await p.mouse.click(x, y); await p.waitForTimeout(300) }
{ const [x, y] = await px(corners[3]); await p.mouse.move(x, y); await p.waitForTimeout(400) }
await shot('4-drawing')
for (const q of [corners[3], corners[0]]) { const [x, y] = await px(q); await p.mouse.click(x, y); await p.waitForTimeout(400) }
await p.waitForSelector('[data-road-card]', { timeout: 10000 }); await p.waitForTimeout(1500)
await p.locator('[data-road-card] .rw-picks button', { hasText: /^12$/ }).click(); await p.waitForTimeout(400); await shot('5-road-card')
await p.getByRole('button', { name: 'Use this road' }).click(); await p.waitForSelector('[data-build-card]', { timeout: 30000 }); await p.waitForTimeout(2200); await shot('6-step1')
for (const k of [2, 3, 4, 5]) { await p.getByRole('button', { name: /Begin|Next/ }).click(); await p.waitForTimeout(k === 2 ? 2400 : 1800); await shot(`7-step${k}`) }
await p.getByRole('button', { name: /Next/ }).click(); await p.waitForTimeout(6000); await shot('7-step6')
await p.getByRole('button', { name: /Next/ }).click(); await p.waitForTimeout(3500); await shot('8-result')
await p.locator('[data-panel] .ib').nth(2).click(); await p.waitForTimeout(2600); await shot('9-i-height')
await p.waitForTimeout(6000)
await p.locator('[data-bar] [title="Switch to the satellite photograph"]').click(); await p.waitForTimeout(2000); await shot('10-satellite')
await b.close()
