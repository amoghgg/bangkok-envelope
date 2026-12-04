// Amogh (4 Dec, live 2f0567f): the building type switches at once, both ways, any number of times, before and after
// a road side is picked, and from the toolbar's Road button; the result uses the last choice; How to draw reopens
// the tutorial. Usage: node e2e/use-toggle.mjs <base>
import { chromium } from 'playwright'
import { openApp } from './open.mjs'

const base = process.argv[2] ?? 'http://localhost:4173'
const browser = await chromium.launch()
const fails = []
const ok = (c, what, extra = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${extra ? `  (${extra})` : ''}`); if (!c) fails.push(what) }
const page = await browser.newPage({ viewport: { width: 1190, height: 770 } })
await openApp(page, base)
const got = page.getByRole('button', { name: 'Got it' }); if (await got.count()) await got.click()
await page.waitForFunction(() => window.__drawing.active(), null, { timeout: 10000 })

// How to draw: reopens the tutorial during a drawing; Got it closes it and the drawing goes on.
await page.getByRole('button', { name: 'How to draw' }).click()
ok(await page.locator('[data-tut]').count() === 1, 'How to draw reopens the tutorial')
await page.getByRole('button', { name: 'Got it' }).click()
ok(await page.locator('[data-tut]').count() === 0 && await page.evaluate(() => window.__drawing.active()), 'Got it closes it; still drawing')

// A plot east of Soi Sukhumvit 35, away from the road.
const C = [[640, 300], [820, 300], [820, 470], [640, 470]]
for (const [x, y] of [...C, C[0]]) { await page.mouse.click(x, y); await page.waitForTimeout(250) }
await page.waitForSelector('#rw', { timeout: 8000 })
const noRoad = await page.locator('[data-no-road]').count()
console.log(`     (no road detected: ${noRoad ? 'yes, the sentence is shown' : 'no, a road was found'})`)

const office = page.getByRole('button', { name: 'Office', exact: true })
const condo = page.getByRole('button', { name: 'Condominium', exact: true })
const flat = page.getByLabel('Average flat size in square metres')
async function toggle(when) {
  for (const [b, name, u] of [[office, 'Office', 'office'], [condo, 'Condominium', 'condo'], [office, 'Office', 'office']]) {
    await b.click(); await page.waitForTimeout(150)
    const pressed = await b.getAttribute('aria-pressed'), other = await (b === office ? condo : office).getAttribute('aria-pressed')
    const st = await page.evaluate(() => window.__store.getState().use)
    ok(pressed === 'true' && other === 'false' && st === u, `${when}: ${name} pressed at once`, `pressed ${pressed}, other ${other}, state ${st}`)
    ok((await flat.count()) === (u === 'condo' ? 1 : 0), `${when}: flat size ${u === 'condo' ? 'shown' : 'hidden'} for ${name}`)
  }
}
await toggle('before a side is picked')
// Pick the west side, 30% along (not its midpoint handle), and a 10 m road.
await page.mouse.click(640, 300 + 0.3 * 170); await page.waitForTimeout(400)
await page.getByRole('button', { name: '10', exact: true }).click()
ok(await office.getAttribute('aria-pressed') === 'true', 'picking a side and a width does not change the type')
await toggle('after the side and width')
const before = await page.evaluate(() => window.__store.getState().output?.requestId ?? 0)
await page.getByRole('button', { name: 'Use this road' }).click()
await page.waitForFunction((r) => { const o = window.__store.getState().output; return o && o.requestId !== r && o.designs.length >= 0 && window.__store.getState().status !== 'computing' }, before, { timeout: 30000 }).catch(() => {})
ok(await page.evaluate(() => window.__store.getState().use) === 'office', 'the result is worked out for the last choice (Office)')

// From the toolbar's Road button, once a result stands.
await page.evaluate(() => window.__preset('soi35-8')); await page.waitForSelector('[data-bar]', { timeout: 20000 })
await page.locator('[data-bar] [data-title=\"Change the road side or width\"]').click(); await page.waitForSelector('#rw')
await toggle('from the toolbar Road button')
await condo.click(); await page.waitForTimeout(150)
ok(await condo.getAttribute('aria-pressed') === 'true', 'from the toolbar: back to Condominium')

await browser.close()
console.log(fails.length ? `USE TOGGLE FAILED (${fails.length})` : 'USE TOGGLE PASSED')
process.exit(fails.length ? 1 : 0)
