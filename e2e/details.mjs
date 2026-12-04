// Amogh (4 Dec, 19:34): in the Checks tab an opened check shows its working under the row, inside the panel, at
// 440, 768 and 1366 px wide; the panel is solid. Usage: node e2e/details.mjs <base> [screenshot-prefix]
import { chromium } from 'playwright'
import { openApp } from './open.mjs'

const base = process.argv[2] ?? 'http://localhost:4173'
const shot = process.argv[3]
const browser = await chromium.launch()
const fails = []
const ok = (c, what, extra = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${what}${extra ? `  (${extra})` : ''}`); if (!c) fails.push(what) }
for (const w of [440, 768, 1366]) {
  const page = await browser.newPage({ viewport: { width: w, height: 768 } })
  const errors = []; page.on('pageerror', (e) => errors.push(e.message))
  await openApp(page, base)
  const got = page.getByRole('button', { name: 'Got it' }); if (await got.count()) await got.click()
  await page.waitForFunction(() => window.__drawing.active(), null, { timeout: 10000 }).catch(() => {})
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.__preset('soi35-12'))
  await page.waitForSelector('[data-bar]', { timeout: 20000 })
  await page.waitForTimeout(3000)
  // From the result card (at 440 px the card covers the toolbar; see FUTURE-WORK).
  await page.getByRole('button', { name: 'All checks' }).click()
  await page.waitForSelector('[data-details]')
  ok(await page.getByRole('tab', { name: 'Checks' }).getAttribute('aria-selected') === 'true', `${w} px: All checks opens the Checks tab`)
  const card = page.locator('.ck-card[data-group="Shape"]')
  const chips = card.locator('.ck-chip')
  ok(await page.locator('.ck-card').count() === 3, `${w} px: three cards (Shape, Amount, Access)`)
  ok(/^\d+ of \d+ pass/.test(await card.locator('.ck-count').textContent() ?? ''), `${w} px: the card counts its passes`, await card.locator('.ck-count').textContent())
  const chip = page.locator('.ck-chip[data-rule="R-55-cl44"]')
  await chip.click(); await page.waitForTimeout(300)
  const panel = await page.locator('[data-details]').boundingBox()
  const work = await card.locator('.ck-work').boundingBox()
  const cb = await card.boundingBox()
  ok(!!panel && !!work && work.x >= panel.x - 0.5 && work.x + work.width <= panel.x + panel.width + 0.5, `${w} px: the working is inside the panel's width`, work && panel ? `working ${Math.round(work.x)}..${Math.round(work.x + work.width)}, panel ${Math.round(panel.x)}..${Math.round(panel.x + panel.width)}` : '')
  ok(!!panel && panel.x + panel.width <= w + 0.5 && panel.x >= -0.5, `${w} px: the panel is inside the window`)
  ok(!!work && !!cb && work.y > cb.y && work.y + work.height <= cb.y + cb.height + 0.5, `${w} px: the working opens under the card's chips, inside the card`)
  // 4 Dec 20:40: opening a check moves no card sideways; the cards stay one under the other, none overlapping.
  const boxes = await page.locator('.ck-card').evaluateAll((cs) => cs.map((c) => { const r = c.getBoundingClientRect(); return [r.x, r.y, r.width, r.height] }))
  ok(boxes.every((b) => Math.abs(b[0] - boxes[0][0]) < 1 && Math.abs(b[2] - boxes[0][2]) < 1) && boxes.every((b, i) => i === 0 || b[1] >= boxes[i - 1][1] + boxes[i - 1][3] - 0.5), `${w} px: with a check open, the cards stay aligned, one under the other`, JSON.stringify(boxes.map((b) => b.map(Math.round))))
  const clipped = await card.locator('.ck-work dd').evaluateAll((ds) => ds.filter((d) => d.scrollWidth > d.clientWidth + 1).length)
  ok(clipped === 0, `${w} px: no working line is clipped`, `${clipped} clipped`)
  const bg = await page.locator('[data-details]').evaluate((e) => getComputedStyle(e).backgroundColor)
  ok(/^rgb\(/.test(bg), `${w} px: the panel background is solid`, bg)
  const ic = await chips.first().locator('.ic').boundingBox()
  ok(!!ic && ic.width <= 16 && ic.height <= 20, `${w} px: the status mark is a small icon`, ic ? `${Math.round(ic.width)}x${Math.round(ic.height)}` : '')
  await page.getByRole('tab', { name: 'Rules', exact: true }).click(); await page.waitForTimeout(200)
  ok(await page.locator('.rule-card').count() > 5 && await page.locator('.rule-card .rc-tag').count() > 5, `${w} px: the Rules tab shows one card per rule with its clause`)
  await page.getByRole('tab', { name: 'Checks' }).click(); await page.waitForTimeout(200)
  ok(errors.length === 0, `${w} px: no page errors`, errors.join('; '))
  if (shot) await page.screenshot({ path: `${shot}-${w}.png` })
  // Choose this design (20:00): one screen at 1366 x 768, the figures equal the card's, for A and for B.
  if (w === 1366) {
    await page.getByRole('button', { name: 'Close' }).click()
    for (const id of ['A', 'B']) {
      const opt = page.getByRole('group', { name: 'Designs' }).getByRole('button').nth(id === 'A' ? 0 : 1)
      if (await opt.count()) { await opt.click(); await page.waitForTimeout(400) }
      const card = await page.locator('[data-panel] .row .v').allTextContents()
      await page.locator('[data-choose]').click(); await page.waitForSelector('[data-choose-sheet]')
      const sheet = await page.locator('[data-sheet-figures] dd').allTextContents()
      ok(JSON.stringify(sheet) === JSON.stringify(card), `Choose this design (${id}): the sheet's figures equal the card's`, `${sheet.join('|')} vs ${card.join('|')}`)
      ok(new RegExp(`^Design ${id}: `).test(await page.locator('#cs-title').textContent() ?? ''), `Choose this design (${id}): titled for design ${id}`)
      const fit = await page.locator('#choose-sheet .cs-paper').evaluate((e) => e.scrollHeight <= e.clientHeight + 1)
      ok(fit, `Choose this design (${id}): one screen, no scrolling at 1366 x 768`)
      if (shot) await page.screenshot({ path: `${shot}-sheet-${id}.png` })
      ok(await page.locator('[data-sheet-plan] svg [data-plan="building"] path').count() > 0, `Choose this design (${id}): the plan shows the building`)
      if (id === 'A') {
        const [jpg] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.getByRole('button', { name: 'Save as JPG' }).click()])
        const jp = await jpg.path(); const { readFileSync } = await import('node:fs'); const bytes = readFileSync(jp)
        ok(/\.jpg$/.test(jpg.suggestedFilename()) && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.length > 20000, 'Save as JPG: a JPEG file', `${jpg.suggestedFilename()} ${bytes.length} bytes`)
        const [csv] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.getByRole('button', { name: 'Coordinates (CSV)' }).click()])
        const txt = readFileSync(await csv.path(), 'utf8')
        ok(txt.startsWith('shape,floor,base_m,top_m,vertex,longitude,latitude') && /\nplot,,,,1,100\.5\d+,13\.7\d+/.test(txt), 'Coordinates (CSV): the plot corners in longitude, latitude', txt.split('\n').slice(0, 2).join(' | '))
        const [gj] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), page.getByRole('button', { name: 'GeoJSON' }).click()])
        ok(JSON.parse(readFileSync(await gj.path(), 'utf8')).features.length > 3, 'GeoJSON: plot, road side, footprint and floors')
      }
      await page.getByRole('button', { name: 'Back to the design' }).click(); await page.waitForTimeout(200)
      ok(await page.locator('[data-choose-sheet]').count() === 0, `Choose this design (${id}): Back closes the sheet`)
    }
  }
  await page.close()
}
await browser.close()
console.log(fails.length ? `DETAILS FAILED (${fails.length})` : 'DETAILS PASSED')
process.exit(fails.length ? 1 : 0)
