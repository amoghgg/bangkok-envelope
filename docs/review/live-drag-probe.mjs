// Review pass 3 (read-only, V1/V2): run from a folder with playwright installed: node live-drag-probe.mjs <out.json>
// Draws a 40K x 60K m plot (env SCALE=K, default 1), gives the front road 12 m, marks the rear edge as a 6 m road, then drags the whole
// plot 40K m east with the mouse (pointer steps, as a person drags) and records what the panel says the
// result relies on, before and after. Nothing is saved or sent; the page is closed at the end.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const BASE = 'https://assignment.amoghbajpai.com'
const OUT = process.argv[2]
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errs = []; page.on('pageerror', (e) => errs.push(e.message))
await page.goto(`${BASE}/?debug`, { waitUntil: 'load', timeout: 60000 })
await page.waitForFunction(() => window.__map && window.__map.loaded(), null, { timeout: 60000 })
await page.waitForTimeout(6000)
const M = [108150, 110637]
const ll = (c, x, y) => [c[0] + x / M[0], c[1] + y / M[1]]
const demo = [100.5745, 13.7370]
const K = Number(process.env.SCALE ?? 1) // plot and drag scaled by K so the plot fits the screen at higher zoom
const panel = () => page.locator('aside').innerText()
const ring = () => page.evaluate(() => { const d = window.__map.getSource('plot')?.serialize().data; const f = d?.features?.[0] ?? d; return f?.geometry?.coordinates?.[0] ?? null })
const relies = (t) => { const i = t.indexOf('Your answers'); return i < 0 ? null : t.slice(i, i + 400) }
const out = { when: new Date().toISOString(), errs }
try {
  await page.getByRole('button', { name: 'Clear' }).click().catch(() => {}); await page.waitForTimeout(800)
  await page.getByRole('button', { name: /^(Draw plot|New plot)$/ }).click()
  await page.evaluate(([c, z]) => window.__map.jumpTo({ center: c, zoom: z, pitch: 0, bearing: 0 }), [demo, Number(process.env.ZOOM ?? 18)])
  await page.waitForTimeout(1500)
  const box = await page.locator('main canvas.maplibregl-canvas').boundingBox()
  const px = async (p) => { const q = await page.evaluate((p) => window.__map.project(p), p); return [box.x + q.x, box.y + q.y] }
  for (const [x, y] of [[0, 0], [40, 0], [40, 60], [0, 60], [0, 0]]) { const [a, b] = await px(ll(demo, K * x, K * y)); await page.mouse.click(a, b); await page.waitForTimeout(250) }
  await page.waitForTimeout(1000)
  { const [a, b] = await px(ll(demo, K * 20, 0)); await page.mouse.click(a, b); await page.waitForTimeout(800) }
  await page.getByPlaceholder('e.g. 8').fill('12'); await page.waitForTimeout(3000)
  await page.getByRole('button', { name: 'Mark another road edge' }).click()
  { const [a, b] = await px(ll(demo, K * 20, K * 60)); await page.mouse.click(a, b); await page.waitForTimeout(1500) }
  await page.locator('input[id^="rw-"]').first().fill('6'); await page.waitForTimeout(6000)
  out.ringBefore = await ring()
  out.before = relies(await panel())
  out.widthBefore = await page.getByPlaceholder('e.g. 8').inputValue()
  // Drag the whole plot 40 m east, from its centre, in STEPS pointer steps (env ZOOM, STEPS).
  const [a0, b0] = await px(ll(demo, K * 20, K * 30)); const [a1, b1] = await px(ll(demo, K * 60, K * 30))
  await page.mouse.move(a0, b0); await page.mouse.down()
  await page.mouse.move(a1, b1, { steps: Number(process.env.STEPS ?? 60) }); await page.mouse.up()
  await page.waitForTimeout(7000)
  out.ringAfter = await ring()
  out.movedM = out.ringBefore && out.ringAfter ? (out.ringAfter[0][0] - out.ringBefore[0][0]) * M[0] : null
  out.after = relies(await panel())
  out.widthAfter = await page.getByPlaceholder('e.g. 8').inputValue()
  out.panelAfter = (await panel()).slice(0, 2500)
  await page.screenshot({ path: OUT.replace(/\.json$/, '.png') })
} catch (e) { out.crash = String(e) }
writeFileSync(OUT, JSON.stringify(out, null, 1))
console.log(JSON.stringify({ moved: out.movedM, before: out.before, after: out.after, wb: out.widthBefore, wa: out.widthAfter, crash: out.crash, errs }, null, 1))
await browser.close()
