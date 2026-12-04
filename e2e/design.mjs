// bangkok3.html (4 Dec): the page has Amogh's prototype layout at 1366 x 768. Full-screen map, no left panel
// or header; the intro over the globe; the drawing tutorial bottom left; after a result the panel top right
// (360 px, seven rows with an i each, options, verdict), the toolbar top left, the caption bottom left and
// the review note bottom centre.
import { chromium } from 'playwright'
const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fails = 0
const ok = (c, name, extra = '') => { console.log(`${c ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`); if (!c) fails++ }
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.goto(`${BASE}/?debug`, { waitUntil: 'load', timeout: 60000 })
try {
  await page.waitForSelector('[data-intro]', { timeout: 15000 })
  const intro = await page.locator('[data-intro]').innerText()
  ok(/What can be built on a plot, and why\./.test(intro) && /Buildable Bangkok · 1\.0/.test(intro), 'intro: the prototype title and line')
  await page.getByRole('button', { name: 'Start in Bangkok' }).click()
  await page.waitForTimeout(1500)
  // 4 Dec 20:40: the caption shows when the flight lands, not as it leaves; Skip intro is on screen from the start.
  ok(await page.getByRole('button', { name: 'Skip intro' }).isVisible() && (await page.locator('[data-cap]').count()) === 0, 'tour: no caption while flying, Skip intro shown')
  await page.waitForSelector('[data-cap]', { timeout: 9000 })
  ok(/Stop 1 of 3/.test(await page.locator('[data-cap]').innerText().catch(() => '')), 'tour: "Stop 1 of 3" in the caption card')
  ok(await page.getByRole('button', { name: 'Skip intro' }).isVisible(), 'tour: a visible Skip intro button')
  // A click speeds the rest up three times (about 21 s left becomes about 7 s); it does not skip.
  const t0 = Date.now()
  await page.mouse.click(683, 400)
  await page.waitForTimeout(600)
  ok(await page.locator('[data-intro]').count() === 1, 'tour: a click does not skip the opening')
  await page.waitForSelector('[data-intro]', { state: 'detached', timeout: 20000 })
  ok(Date.now() - t0 < 15000, 'tour: a click speeds the rest up', `${Date.now() - t0} ms`)
} catch (e) { ok(false, 'intro plays and speeds up on a click', String(e).slice(0, 120)) }
await page.waitForFunction(() => window.__map && window.__map.loaded(), null, { timeout: 60000 })
ok(await page.locator('aside').count() === 0, 'no left panel')
ok(await page.locator('header').count() === 0, 'no header bar')
await page.waitForSelector('[data-tut]', { timeout: 8000 }).catch(() => {})
const tut = page.locator('[data-tut]')
ok(await tut.count() === 1 && /How to draw a plot/.test(await tut.innerText()), 'drawing tutorial card: "How to draw a plot"')
if (await tut.count()) {
  const b = await tut.boundingBox(); ok(Math.round(b.x) === 16 && Math.abs(b.y + b.height - (768 - 36)) <= 1 && Math.round(b.width) === 380 && (await page.locator('[data-cap]').count()) === 0, 'tutorial is the bottom-left card, alone (4 Dec 21:40)', JSON.stringify(b))
  await page.getByRole('button', { name: 'Got it' }).click()
}
ok(/Draw the plot|click each corner/i.test(await page.locator('[data-cap]').innerText().catch(() => '')), 'drawing caption in the caption card')
await page.keyboard.press('Escape') // a scripted example replaces the drawing in progress
await page.evaluate(() => window.__preset('soi35-12'))
await page.waitForFunction(() => /Design A/.test(document.querySelector('[data-panel]')?.textContent || ''), null, { timeout: 30000 }).catch(() => {})
await page.waitForTimeout(900) // the panel slides in (0.6 s)
const panel = page.locator('[data-panel]')
if (await panel.count()) {
  const b = await panel.boundingBox()
  ok(Math.round(b.x + b.width) === 1366 - 16 && Math.round(b.y) === 16 && Math.round(b.width) === 360, 'panel top right, 360 px', JSON.stringify(b))
  const rows = await page.locator('[data-panel] .row').allInnerTexts()
  ok(rows.length === 7 && /^Road setback/.test(rows[0]) && /^Parking/.test(rows[6]), 'seven rows, Road setback to Parking', rows.length)
  ok(await page.locator('[data-panel] .ib').count() === 7, 'an i on every row')
  ok(/Most floor area/.test(await panel.innerText()), 'options A and B')
  ok(await page.locator('#verdict').isVisible(), 'verdict shown')
  const head = await page.locator('#head').evaluate((e) => getComputedStyle(e).fontFamily)
  ok(/Newsreader/.test(head), 'panel head in Newsreader', head)
} else ok(false, 'panel present')
const bar = page.locator('[data-bar]')
if (await bar.count()) {
  const b = await bar.boundingBox(); ok(Math.round(b.x) === 16 && Math.round(b.y) === 16, 'toolbar top left', JSON.stringify(b))
  for (const t of ['Switch to the satellite photograph', 'Switch between 2D and 3D', 'Rotate left', 'Rotate right', 'Orbit around the building', 'Change the road side or width', 'Draw another plot'])
    ok(await page.locator(`[data-bar] [data-title="${t}"]`).count() === 1, `toolbar: "${t}"`)
} else ok(false, 'toolbar present')
const cap = page.locator('[data-cap]')
if (await cap.count()) { const b = await cap.boundingBox(); ok(Math.round(b.x) === 16 && Math.round(768 - b.y - b.height) === 36, 'caption bottom left', JSON.stringify(b)) } else ok(false, 'caption present')
// The banner is a setting (4 Dec); hidden from 21:20 (the open issues stay listed in Method and limits).
ok(await page.locator('#note').count() === 0, 'no review banner (hidden, 4 Dec 21:20)')
ok(await page.evaluate(() => getComputedStyle(document.body).backgroundColor) === 'rgb(22, 21, 18)', 'page background #161512')
const cols = await page.evaluate(() => [...new Set((window.__map.getSource('design-floors')?.serialize().data.features || []).map((f) => f.properties.color))])
ok(cols.includes('#ffffff') && cols.some((c) => /#(6fb9e6|8ccdf2)/.test(c)), 'floors: white slabs and glass', cols.join(','))
ok(errors.length === 0, 'no page errors', errors.join(' | ').slice(0, 200))
await browser.close()
console.log(fails ? `DESIGN FAILED: ${fails}` : 'DESIGN PASSED')
process.exit(fails ? 1 : 0)
