// Design step 2 (4 Dec): drawing and dragging must be precise. Browser test at 1366 x 768, at two zoom levels.
//   node e2e/drawing.mjs <base url>
// Distances are screen pixels. Each check prints PASS or FAIL; the script exits 1 on any FAIL.
import { chromium } from 'playwright'

const BASE = (process.argv[2] ?? 'http://localhost:4173').replace(/\/$/, '')
const ZOOMS = [17.5, 19]
const fails = []
const check = (name, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); if (!ok) fails.push(name) }

const browser = await chromium.launch()
for (const Z of ZOOMS) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(`${BASE}/?debug`, { waitUntil: 'load', timeout: 60000 })
  await page.waitForFunction(() => window.__map && window.__map.loaded() && window.__drawing, null, { timeout: 60000 })
  const skip = page.getByRole('button', { name: 'Skip', exact: true })
  if (await skip.count()) { await skip.click(); await page.waitForSelector('[data-intro]', { state: 'detached', timeout: 10000 }) }
  await page.waitForTimeout(1500)

  const box = await page.locator('.map .maplibregl-canvas').first().boundingBox()
  const c = { x: box.x + box.width / 2, y: box.y + box.height / 2 + 40 }
  const P = { p1: [c.x - 150, c.y - 100], p2: [c.x + 150, c.y - 100], p3: [c.x + 150, c.y + 100] }
  const click = async ([x, y]) => { await page.mouse.click(x, y); await page.waitForTimeout(220) }
  const points = () => page.evaluate(() => window.__drawing.points())
  const drawing = () => page.evaluate(() => window.__drawing.active())
  const ring = () => page.evaluate(() => window.__store.getState().plotRing)
  const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
  const startDrawing = async () => {
    await page.getByRole('button', { name: 'Draw your own plot' }).click()
    await page.waitForTimeout(700)
    const got = page.getByRole('button', { name: 'Got it' })
    if (await got.count()) await got.click()
    await page.evaluate((z) => window.__map.jumpTo({ zoom: z, pitch: 0, bearing: 0 }), Z)
    await page.waitForTimeout(600)
  }
  const tag = `zoom ${Z}`

  // 1. A click 30 px from the first point adds a point and does not close; 8 px away closes.
  await startDrawing()
  for (const p of [P.p1, P.p2, P.p3]) await click(p)
  await click([P.p1[0], P.p1[1] + 30])
  check(`${tag}: a click 30 px from the first point adds a point`, (await points()) === 4 && (await drawing()), `points ${await points()}, drawing ${await drawing()}`)
  await click([P.p1[0] + 5, P.p1[1] + 6])
  const closed = await ring()
  check(`${tag}: a click 8 px from the first point closes the plot`, !(await drawing()) && Array.isArray(closed) && closed.length === 4, `drawing ${await drawing()}, ring ${closed?.length}`)

  // 2. A press 30 px from a corner (outside the plot) does not grab it. Design step 3: closing opens the road
  // card, which frames the plot beside it, so wait for the camera and find the corner where it now is.
  await page.waitForFunction(() => !window.__map.isMoving(), null, { timeout: 5000 }).catch(() => {})
  const before = JSON.stringify(await ring())
  const q2 = await page.evaluate((r) => { const c = r.map((p) => window.__map.project(p)); const k = c.reduce((b, p, i) => (p.x > c[b].x ? i : b), 0); const b = window.__map.getCanvas().getBoundingClientRect(); return [c[k].x + b.left, c[k].y + b.top] }, await ring())
  await page.mouse.move(q2[0] + 30, q2[1]); await page.mouse.down(); await page.mouse.move(q2[0] + 60, q2[1] + 30, { steps: 8 }); await page.mouse.up()
  await page.waitForTimeout(500)
  check(`${tag}: a press 30 px from a corner does not grab it`, JSON.stringify(await ring()) === before)

  // 3. One corner drag, slow and with pauses, is one undo step.
  await page.evaluate((z) => window.__map.jumpTo({ zoom: z, pitch: 0, bearing: 0 }), Z)
  await page.waitForTimeout(400)
  const r0 = await ring()
  const [cx, cy] = await page.evaluate((p) => { const q = window.__map.project(p); const r = window.__map.getCanvas().getBoundingClientRect(); return [q.x + r.left, q.y + r.top] }, r0[1])
  await page.mouse.move(cx + 3, cy + 3); await page.mouse.down()
  for (let i = 1; i <= 4; i++) { await page.mouse.move(cx + 3 + 10 * i, cy + 3 + 6 * i, { steps: 4 }); await page.waitForTimeout(900) }
  await page.mouse.up(); await page.waitForTimeout(600)
  const r1 = await ring()
  check(`${tag}: a press within 10 px of a corner grabs it`, JSON.stringify(r1) !== JSON.stringify(r0))
  await page.keyboard.press(`${mod}+z`); await page.waitForTimeout(500)
  check(`${tag}: one corner drag is one undo step`, JSON.stringify(await ring()) === JSON.stringify(r0))

  // 4. Backspace, undo and redo while drawing; Esc cancels.
  await startDrawing()
  for (const p of [P.p1, P.p2, P.p3]) await click(p)
  await page.keyboard.press('Backspace'); await page.waitForTimeout(200)
  check(`${tag}: Backspace removes the last point`, (await points()) === 2, `points ${await points()}`)
  await page.keyboard.press(`${mod}+z`); await page.waitForTimeout(200)
  check(`${tag}: undo while drawing removes the last point`, (await points()) === 1, `points ${await points()}`)
  await page.keyboard.press(`${mod}+Shift+z`); await page.waitForTimeout(200)
  check(`${tag}: redo while drawing puts the point back`, (await points()) === 2, `points ${await points()}`)
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  check(`${tag}: Esc cancels the drawing`, !(await drawing()))

  // 5. Undo after closing reopens the plot at its last point; redo closes it again.
  await startDrawing()
  for (const p of [P.p1, P.p2, P.p3]) await click(p)
  await page.keyboard.press('Enter'); await page.waitForTimeout(400)
  check(`${tag}: Enter closes the plot`, !(await drawing()) && (await ring())?.length === 3)
  await page.keyboard.press(`${mod}+z`); await page.waitForTimeout(400)
  check(`${tag}: undo after closing reopens the plot at its last point`, (await drawing()) && (await points()) === 3 && (await ring()) === null, `drawing ${await drawing()}, points ${await points()}`)
  await page.keyboard.press(`${mod}+Shift+z`); await page.waitForTimeout(400)
  check(`${tag}: redo closes it again`, !(await drawing()) && (await ring())?.length === 3)

  // 6. A plot whose sides would cross is refused with a plain message, and the point is not added.
  await startDrawing()
  for (const p of [P.p1, P.p2, P.p3]) await click(p)
  await click([c.x, c.y - 200])
  const msg = await page.locator('[data-draw-message]').textContent().catch(() => '')
  check(`${tag}: a point that would make sides cross is refused`, (await points()) === 3 && /cross/i.test(msg ?? ''), `points ${await points()}, message "${msg}"`)

  // 7. Double-click closes (three points or more).
  await page.keyboard.press('Escape'); await page.waitForTimeout(300)
  await startDrawing()
  for (const p of [P.p1, P.p2]) await click(p)
  await page.mouse.dblclick(P.p3[0], P.p3[1]); await page.waitForTimeout(500)
  check(`${tag}: double-click closes with the point it lands on`, !(await drawing()) && (await ring())?.length === 3, `drawing ${await drawing()}, ring ${(await ring())?.length}`)

  check(`${tag}: no page errors`, errors.length === 0, errors.join(' | '))
  await ctx.close()
}

// The tutorial card blocks drawing until it is dismissed (first time only).
{
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const page = await ctx.newPage()
  await page.goto(`${BASE}/?debug`, { waitUntil: 'load', timeout: 60000 })
  await page.waitForFunction(() => window.__map && window.__map.loaded() && window.__drawing, null, { timeout: 60000 })
  const skip = page.getByRole('button', { name: 'Skip', exact: true })
  if (await skip.count()) { await skip.click(); await page.waitForSelector('[data-intro]', { state: 'detached', timeout: 10000 }) }
  await page.getByRole('button', { name: 'Draw your own plot' }).click(); await page.waitForTimeout(700)
  const card = page.getByRole('dialog', { name: /how to draw/i })
  check('first time: the tutorial card is shown', (await card.count()) > 0)
  const box = await page.locator('.map .maplibregl-canvas').first().boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2 + 120).catch(() => {}); await page.waitForTimeout(300)
  check('first time: no point is added until "Got it"', (await page.evaluate(() => window.__drawing.points())) === 0)
  const got = page.getByRole('button', { name: 'Got it' })
  if (await got.count()) await got.click()
  await page.getByRole('button', { name: 'Draw your own plot' }).click().catch(() => {}); await page.waitForTimeout(500)
  check('second time: no tutorial card', (await card.count()) === 0)
  await ctx.close()
}

await browser.close()
console.log(fails.length ? `DRAWING FAILED: ${fails.length}` : 'DRAWING PASSED')
process.exit(fails.length ? 1 : 0)
