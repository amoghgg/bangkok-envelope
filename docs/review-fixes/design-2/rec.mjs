// Drawing a five-sided plot and dragging one corner, 1366 x 768, with a recording.
import { chromium } from '/Users/amoghbajpai/Projects/gm-assignment/node_modules/playwright-core/index.mjs'
const url = process.argv[2]
const b = await chromium.launch({ channel: 'chrome' })
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, recordVideo: { dir: '.', size: { width: 1366, height: 768 } } })
const p = await ctx.newPage()
await p.goto(url + '?debug'); await p.waitForFunction(() => window.__map && window.__map.loaded() && window.__drawing)
await p.getByRole('button', { name: 'Skip', exact: true }).click(); await p.waitForTimeout(1500)
await p.getByRole('button', { name: 'Draw your own plot' }).click(); await p.waitForTimeout(1600)
await p.screenshot({ path: '1-tutorial.png' })
await p.getByRole('button', { name: 'Got it' }).click(); await p.waitForTimeout(1200)
const box = await p.locator('.map .maplibregl-canvas').first().boundingBox(); const c = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
const pts = [[-170, -90], [120, -140], [200, 40], [40, 160], [-160, 110]].map(([x, y]) => [c.x + x, c.y + y])
for (let i = 0; i < pts.length; i++) {
  await p.mouse.move(pts[i][0], pts[i][1], { steps: 18 }); await p.waitForTimeout(250); await p.mouse.click(pts[i][0], pts[i][1]); await p.waitForTimeout(350)
  if (i === 2) { await p.mouse.move(pts[3][0] - 40, pts[3][1] - 30, { steps: 10 }); await p.waitForTimeout(300); await p.screenshot({ path: '2-drawing-side-and-area.png' }) }
}
await p.mouse.move(pts[0][0] + 6, pts[0][1] + 5, { steps: 20 }); await p.waitForTimeout(500)
await p.screenshot({ path: '3-first-point-in-range.png' })
await p.mouse.click(pts[0][0] + 6, pts[0][1] + 5); await p.waitForTimeout(2500)
await p.screenshot({ path: '4-closed.png' })
const r = await p.evaluate(() => window.__store.getState().plotRing)
const [cx, cy] = await p.evaluate((q) => { const s = window.__map.project(q); const rr = window.__map.getCanvas().getBoundingClientRect(); return [s.x + rr.left, s.y + rr.top] }, r[2])
await p.mouse.move(cx + 3, cy + 2, { steps: 10 }); await p.waitForTimeout(400); await p.mouse.down()
await p.mouse.move(cx + 60, cy + 40, { steps: 30 }); await p.waitForTimeout(400)
await p.screenshot({ path: '5-dragging-corner.png' })
await p.mouse.up(); await p.waitForTimeout(3000)
console.log('ring moved by the drag:', JSON.stringify(await p.evaluate(() => window.__store.getState().plotRing)) !== JSON.stringify(r))
await p.screenshot({ path: '6-after-drag.png' })
const v = p.video(); await ctx.close(); await v.saveAs('drawing-five-sides.webm'); await b.close()
console.log('done')
