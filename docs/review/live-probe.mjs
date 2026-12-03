// Run from a folder with playwright@1.65 installed: node live-probe.mjs <out.json>. Read-only: draws plots and reads the panel.
// Review pass 2 (read-only): drive https://assignment.amoghbajpai.com as a user would and record
// what the panel shows, so the same inputs can be re-run through the engine (docs/review/live-runs.json).
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const BASE = 'https://assignment.amoghbajpai.com'
const OUT = process.argv[2]
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
await page.goto(`${BASE}/?debug`, { waitUntil: 'load', timeout: 60000 })
await page.waitForFunction(() => window.__map && window.__map.loaded(), null, { timeout: 60000 })
await page.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('Design A'), null, { timeout: 30000 }).catch(() => {})
const M = [108150, 110637]
const ll = (c, x, y) => [c[0] + x / M[0], c[1] + y / M[1]]
const panel = async () => (await page.locator('aside').innerText())
const settle = async (ms = 4000) => { await page.waitForTimeout(ms) }
const summary = (t) => ({
  sentence: (t.match(/^(This plot[^\n]*|Nothing can be built[^\n]*)/m) || [])[1] ?? null,
  capacity: (t.match(/Capacity:[^\n]*/) || [])[0] ?? null,
  A: (t.match(/Design A\s+most floor area\s+([\d,]+)\s*m²\s+([^\n]*)/) || []).slice(1).join(' | ') || null,
  B: (t.match(/Design B\s+an alternative\s+([\d,]+)\s*m²\s+([^\n]*)/) || []).slice(1).join(' | ') || null,
  cardLines: [...t.matchAll(/(Passes every modelled rule[^\n]*|Checked with[^\n]*|Shown because[^\n]*)/g)].map((m) => m[0]),
  warnings: [...t.matchAll(/(The map shows a road along[^\n]*|[^\n]*runs through this plot[^\n]*|[^\n]*Zoom in to street level[^\n]*|[^\n]*confirmed by user[^\n]*)/g)].map((m) => m[0]),
  error: (t.match(/(No design[^\n]*|nothing buildable[^\n]*|Nothing can be built[^\n]*)/i) || [])[0] ?? null,
  heightRow: (t.match(/Height against road width\n([^\n]*)/) || [])[1] ?? null,
  width: null,
})
const ring = () => page.evaluate(() => { const d = window.__map.getSource('plot')?.serialize().data; const f = d?.features?.[0] ?? d; return f?.geometry?.coordinates?.[0] ?? null })
async function draw(name, center, corners, frontXY, width, zoom = 18) {
  const clr = page.getByRole('button', { name: 'Clear' })
  if (await clr.isEnabled().catch(() => false)) { await clr.click(); await page.waitForTimeout(800) }
  const btn = page.getByRole('button', { name: /^(Draw plot|New plot)$/ })
  await btn.click()
  await page.evaluate(([cc, z]) => window.__map.jumpTo({ center: cc, zoom: z, pitch: 0, bearing: 0 }), [center, zoom])
  await page.waitForTimeout(1500)
  const box = await page.locator('main canvas.maplibregl-canvas').boundingBox()
  const px = async (p) => { const q = await page.evaluate((p) => window.__map.project(p), p); return [box.x + q.x, box.y + q.y] }
  const lls = corners.map(([x, y]) => ll(center, x, y))
  for (const p of [...lls, lls[0]]) { const [x, y] = await px(p); await page.mouse.click(x, y); await page.waitForTimeout(250) }
  await page.waitForTimeout(1000)
  const before = await page.getByPlaceholder('e.g. 8').inputValue()
  { const [x, y] = await px(ll(center, ...frontXY)); await page.mouse.click(x, y); await page.waitForTimeout(800) }
  const prefilled = await page.getByPlaceholder('e.g. 8').inputValue()
  if (width !== null) await page.getByPlaceholder('e.g. 8').fill(String(width))
  await settle(6000)
  const t = await panel()
  return { name, center, corners, frontNear: ll(center, ...frontXY), width, widthBeforeFrontClick: before, widthPrefilledAfterFrontClick: prefilled, ring: await ring(), ...summary(t), panelHead: t.slice(0, 1600) }
}
const runs = []
try {
  for (const name of ['Soi 35, 8 m road', 'Soi 35, 12 m road', 'Soi 39, second road alongside', 'Blocked: 6 m lot']) {
    await page.getByRole('button', { name }).click(); await settle(9000)
    const t = await panel(); runs.push({ name: 'preset ' + name, ring: await ring(), ...summary(t), panelHead: t.slice(0, 1600) })
  }
  // Soi 39: answer "Not a public road", record, then load Soi 35 12 m and Soi 39 again
  await page.getByRole('button', { name: 'Soi 39, second road alongside' }).click(); await settle(8000)
  const np = page.getByRole('button', { name: 'Not a public road' })
  if (await np.count()) { await np.first().click(); await settle(5000) }
  { const t = await panel(); const tc = await page.locator('aside').evaluate((e) => e.textContent); runs.push({ name: 'Soi 39 after Not a public road', recordedInDom: (tc.match(/[^.;]*confirmed by user[^.;]*/g) || []), ...summary(t), panelHead: t.slice(0, 1600), checks: t.slice(t.indexOf('CHECKS'), t.indexOf('CHECKS') + 2500) }) }
  const demo = [100.5745, 13.7370]
  runs.push(await draw('odd angle 40x60 rotated 37 deg', demo, [[0, 0], [40, 0], [40, 60], [0, 60]].map(([x, y]) => { const a = 37 * Math.PI / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)] }), [16 * Math.cos(37 * Math.PI / 180), 16 * Math.sin(37 * Math.PI / 180)], 12))
  runs.push(await draw('L-shape 50x50 minus 25x25, road 10', demo, [[0, 0], [50, 0], [50, 25], [25, 25], [25, 50], [0, 50]], [25, 0], 10))
  runs.push(await draw('tiny 8x8, road 8', demo, [[0, 0], [8, 0], [8, 8], [0, 8]], [4, 0], 8))
  runs.push(await draw('huge 300x250, road 30', demo, [[0, 0], [300, 0], [300, 250], [0, 250]], [150, 0], 30, 16))
  runs.push(await draw('new plot without typing a width (left over?)', demo, [[0, 0], [40, 0], [40, 60], [0, 60]], [20, 0], null))
  // across Soi Phrom Sak (the soi north of the Soi 39 preset)
  runs.push(await draw('across Soi Phrom Sak', [100.57205, 13.73738], [[-20, -25], [20, -25], [20, 25], [-20, 25]], [-20, 0], 8))
  { const np2 = page.getByRole('button', { name: 'Not a public road' }); runs[runs.length - 1].notPublicButtons = await np2.count() }
  // clear and redraw the same plot
  await page.getByRole('button', { name: 'Clear' }).click(); await settle(2000)
  runs.push({ name: 'after Clear', ...summary(await panel()), panelHead: (await panel()).slice(0, 600) })
  runs.push(await draw('redraw rect 40x60 at demo after Clear, road 12', demo, [[0, 0], [40, 0], [40, 60], [0, 60]], [20, 0], 12))
  // mark a second road on the rear edge, width 6
  await page.getByRole('button', { name: 'Mark another road edge' }).click()
  { const box = await page.locator('main canvas.maplibregl-canvas').boundingBox(); const q = await page.evaluate((p) => window.__map.project(p), ll(demo, 20, 60)); await page.mouse.click(box.x + q.x, box.y + q.y) }
  await settle(2000)
  const before2 = summary(await panel())
  const rw = page.locator('input[id^="rw-"]')
  const nRw = await rw.count()
  if (nRw) { await rw.first().fill('6'); await settle(6000) }
  runs.push({ name: 'second road marked on rear edge (6 m)', rwInputs: nRw, beforeWidth: before2, ring: await ring(), ...summary(await panel()), panelHead: (await panel()).slice(0, 1600), sideRoads: await page.evaluate(() => window.__map.getSource('side-roads')?.serialize().data) })
} catch (e) { runs.push({ crash: String(e) }) }
writeFileSync(OUT, JSON.stringify({ when: new Date().toISOString(), errs, runs }, null, 1))
console.log(JSON.stringify(runs.map((r) => ({ name: r.name, sentence: r.sentence, A: r.A, B: r.B, err: r.error, warn: r.warnings, cards: r.cardLines, pre: r.widthPrefilledAfterFrontClick, crash: r.crash })), null, 1))
console.log('ERRS', errs.slice(0, 5))
await browser.close()
