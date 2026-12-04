// BLOCKER (Amogh, 4 Dec): every route to the drawing map ends, after a closed plot, in the road card; and a
// closed shape the page does not know about (the BLOCKER state, forced) is adopted. Usage: node e2e/routes.mjs <base>
import { chromium } from 'playwright'

const base = process.argv[2] ?? 'http://localhost:4173'
const browser = await chromium.launch()
const fails = []
const ok = (cond, what) => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${what}`); if (!cond) fails.push(what) }
const CORNERS = [[520, 300], [760, 300], [760, 480], [520, 480]]

async function fresh(seen) {
  const ctx = await browser.newContext({ viewport: { width: 1190, height: 770 } })
  if (seen) await ctx.addInitScript(() => localStorage.setItem('envelope.drawTutorialSeen', '1'))
  const page = await ctx.newPage()
  await page.goto(`${base}/?debug`, { waitUntil: 'load', timeout: 60000 })
  return page
}
const mapReady = (page) => page.waitForFunction(() => window.__map && window.__map.loaded() && window.__drawing, null, { timeout: 60000 })
const gone = (page, ms) => page.waitForSelector('[data-intro]', { state: 'detached', timeout: ms })
async function drawPlot(page) {
  await page.waitForFunction(() => window.__drawing.active() || !!document.querySelector('[data-tut]'), null, { timeout: 10000 })
  const got = page.getByRole('button', { name: 'Got it' })
  if (await got.count()) await got.click()
  await page.waitForFunction(() => window.__drawing.active(), null, { timeout: 10000 })
  for (const [x, y] of [...CORNERS, CORNERS[0]]) { await page.mouse.click(x, y); await page.waitForTimeout(250) }
}
const roadCard = async (page) => page.locator('#rw').isVisible({ timeout: 4000 }).catch(() => false) || (await page.waitForSelector('#rw', { timeout: 4000 }).then(() => true).catch(() => false))
const noPlotYetWithShape = (page) => page.evaluate(() => /No plot yet/.test(document.querySelector('[data-cap]')?.textContent ?? '') && !!window.__store.getState().plotRing === false)

const routes = {
  'full opening': async (p) => { await p.getByRole('button', { name: 'Start in Bangkok' }).click(); await gone(p, 40000) },
  'sped-up opening (two quick clicks)': async (p) => { await p.getByRole('button', { name: 'Start in Bangkok' }).click(); await p.waitForTimeout(800); await p.mouse.click(600, 400); await p.mouse.click(610, 400); await gone(p, 20000) },
  'Esc skip': async (p) => { await p.getByRole('button', { name: 'Start in Bangkok' }).click(); await p.waitForTimeout(600); await p.keyboard.press('Escape'); await gone(p, 5000) },
  'Skip intro button': async (p) => { await p.getByRole('button', { name: 'Start in Bangkok' }).click(); await p.getByRole('button', { name: 'Skip intro' }).click({ timeout: 8000 }); await gone(p, 5000) },
}
for (const [name, go] of Object.entries(routes)) {
  for (const seen of [false, true]) {
    const p = await fresh(seen)
    await go(p); await mapReady(p); await drawPlot(p)
    ok(await roadCard(p), `${name}${seen ? ' (tutorial seen)' : ''}: closed plot -> road card`)
    await p.context().close()
  }
}

// New plot (toolbar, from a result) and Redraw the plot (road card).
{
  const p = await fresh(true)
  await p.getByRole('button', { name: 'Start in Bangkok' }).click(); await p.keyboard.press('Escape'); await gone(p, 5000); await mapReady(p)
  // The drawing guide shows every time drawing starts (4 Dec, 16:10): Got it, then drawing.
  await p.waitForFunction(() => window.__drawing.active() || !!document.querySelector('[data-tut]'), null, { timeout: 10000 })
  if (await p.getByRole('button', { name: 'Got it' }).count()) await p.getByRole('button', { name: 'Got it' }).click()
  await p.waitForFunction(() => window.__drawing.active(), null, { timeout: 10000 })
  await p.keyboard.press('Escape'); await p.waitForTimeout(300)
  await p.evaluate(() => window.__preset('soi35-8')); await p.waitForSelector('[data-bar]', { timeout: 15000 })
  await p.locator('[data-bar] [data-title=\"Draw another plot\"]').click()
  await drawPlot(p)
  ok(await roadCard(p), 'New plot: closed plot -> road card')
  await p.getByRole('button', { name: 'Redraw the plot' }).click()
  await drawPlot(p)
  ok(await roadCard(p), 'Redraw the plot: closed plot -> road card')

  // The BLOCKER state, forced: no plot in the page, a closed shape on the map. The guard must adopt it.
  await p.context().close()
}
{
  const p = await fresh(true)
  await p.getByRole('button', { name: 'Start in Bangkok' }).click(); await p.keyboard.press('Escape'); await gone(p, 5000); await mapReady(p)
  // The drawing guide shows every time drawing starts (4 Dec, 16:10): Got it, then drawing.
  await p.waitForFunction(() => window.__drawing.active() || !!document.querySelector('[data-tut]'), null, { timeout: 10000 })
  if (await p.getByRole('button', { name: 'Got it' }).count()) await p.getByRole('button', { name: 'Got it' }).click()
  await p.waitForFunction(() => window.__drawing.active(), null, { timeout: 10000 })
  await p.keyboard.press('Escape'); await p.waitForTimeout(600)
  ok(await p.evaluate(() => !window.__store.getState().plotRing && !window.__drawing.active()), 'forced orphan shape: starts with no plot and no drawing')
  const ring = await p.evaluate((c) => c.map(([x, y]) => { const l = window.__map.unproject([x, y]); return [+l.lng.toFixed(7), +l.lat.toFixed(7)] }), CORNERS)
  await p.evaluate((r) => window.__drawing.orphan(r), ring)
  await p.waitForTimeout(1200)
  ok(await roadCard(p), 'forced orphan shape: adopted, road card open')
  ok(!(await noPlotYetWithShape(p)), 'forced orphan shape: the page never says "No plot yet" with a plot on the map')
  await p.context().close()
}
await browser.close()
console.log(fails.length ? `ROUTES FAILED (${fails.length})` : 'ROUTES PASSED')
process.exit(fails.length ? 1 : 0)
