// Review pass 4 (read-only): V1/V2 and the new features, driven as a user would.
// Run from a folder with playwright installed: node live-probe-4.mjs <base-url> <out.json>
// The base URL is production or a local `vite preview`; the build commit is read
// from <meta name="build-commit"> and recorded.
// Nothing is saved or sent; each scenario uses a fresh page.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const [BASE, OUT] = process.argv.slice(2)
const M = [108150, 110637]
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const results = { base: BASE, when: new Date().toISOString(), commit: null, scenarios: [] }
{ const b = await browser.newPage(); await b.goto(BASE, { timeout: 60000 }); results.commit = await b.$eval('meta[name="build-commit"]', (m) => m.content).catch(() => null); await b.close() }

async function open(url = `${BASE}/?debug`) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await ctx.newPage()
  const errs = []; page.on('pageerror', (e) => errs.push(e.message))
  await page.goto(url, { waitUntil: 'load', timeout: 60000 })
  await page.waitForFunction(() => window.__map && window.__map.loaded(), null, { timeout: 60000 }).catch(() => {})
  await page.waitForTimeout(8000)
  return { page, ctx, errs }
}
const T = (page) => page.locator('aside').innerText()
const ringOf = (page) => page.evaluate(() => { const d = window.__map.getSource('plot')?.serialize().data; const f = d?.features?.[0] ?? d; return f?.geometry?.coordinates?.[0]?.slice(0, -1) ?? null })
async function state(page) {
  const t = await T(page)
  const i = t.indexOf('Your answers this result relies on')
  const answers = i < 0 ? [] : t.slice(i).split('\n').slice(1).filter((l) => /\(your answer\)/.test(l))
  return {
    sentence: (t.match(/^(This plot[^\n]*|Nothing can be built[^\n]*|No design[^\n]*)/m) || [])[1] ?? null,
    answers,
    widthBox: await page.locator('#road-width').inputValue().catch(() => null),
    widthPrompt: (t.match(/[^\n]*still[^\n]*wide\?[^\n]*/) || [])[0] ?? null,
    warnings: [...t.matchAll(/[^\n]*The map shows a road[^\n]*/g)].map((m) => m[0]),
    designA: (t.match(/Design A[\s\S]{0,80}?([\d,]+) m²/) || [])[1] ?? null,
    verdictA: (t.match(/(Passes every modelled rule\.|No rule fails;[^.]*\.|\d+ checks? fails?[^.]*\.)/) || [])[1] ?? null,
    frontage: (t.match(/Road frontage:[^\n]*/) || [])[0] ?? null,
    url: page.url(),
    widthButtons: await page.$$eval('button', (bs) => bs.map((b) => b.textContent.trim()).filter((t) => /^(Yes|Change)/.test(t))),
  }
}
async function px(page, ll) { const box = await page.locator('main canvas.maplibregl-canvas').boundingBox(); const q = await page.evaluate((p) => window.__map.project(p), ll); return [box.x + q.x, box.y + q.y] }
const centroid = (r) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length]
const shift = (ll, dx, dy) => [ll[0] + dx / M[0], ll[1] + dy / M[1]]
async function frame(page, at, zoom) { await page.evaluate(([c, z]) => window.__map.jumpTo({ center: c, zoom: z, pitch: 0, bearing: 0 }), [at, zoom]); await page.waitForTimeout(2500) }
async function drag(page, from, dx, dy, steps) {
  const [a0, b0] = await px(page, from); const [a1, b1] = await px(page, shift(from, dx, dy))
  await page.mouse.move(a0, b0); await page.mouse.down(); await page.mouse.move(a1, b1, { steps }); await page.mouse.up()
  await page.waitForTimeout(8000)
}
const moved = (r0, r1) => r0 && r1 && r0.length !== r1.length ? `corner count ${r0.length} -> ${r1.length}` : r0 && r1 ? r0.map((p, i) => Math.hypot((r1[i][0] - p[0]) * M[0], (r1[i][1] - p[1]) * M[1]).toFixed(1)) : null

/** Soi 39 example with one answer: "Not a public road" for the mapped north road. The example's 8 m width
 *  stays. (Marking a further side was dropped: on 2c5aafd the click after "Mark another road edge" was
 *  taken as a new front side, so the setup no longer matched its description.) */
async function soi39(page) {
  await page.getByRole('button', { name: 'Soi 39, second road alongside' }).click(); await page.waitForTimeout(10000)
  await page.getByRole('button', { name: 'Not a public road' }).first().click(); await page.waitForTimeout(7000)
  return ringOf(page)
}

async function scenario(name, fn) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return
  const { page, ctx, errs } = await open()
  const rec = { name }
  try { await fn(page, rec) } catch (e) { rec.crash = String(e).slice(0, 400) }
  rec.errs = errs
  results.scenarios.push(rec)
  writeFileSync(OUT, JSON.stringify(results, null, 1)) // saved after every scenario
  console.log(JSON.stringify(rec, null, 1).slice(0, 2500))
  await ctx.close()
}

await scenario('slow drag: Soi 39 plot dragged 20 m east at zoom 20 in 400 pointer steps', async (page, rec) => {
  const r0 = await soi39(page); rec.before = await state(page)
  await frame(page, centroid(r0), 20); await drag(page, centroid(r0), 20, 0, 400)
  rec.cornersMovedM = moved(r0, await ringOf(page)); rec.after = await state(page)
  const yes = page.getByRole('button', { name: /^Yes/ })
  if (await yes.count()) { await yes.first().click(); await page.waitForTimeout(8000); rec.afterYes = await state(page) }
})
await scenario('fast drag: Soi 39 plot dragged 20 m east at zoom 18 in 3 pointer steps', async (page, rec) => {
  const r0 = await soi39(page); rec.before = await state(page)
  await frame(page, centroid(r0), 18); await drag(page, centroid(r0), 20, 0, 3)
  rec.cornersMovedM = moved(r0, await ringOf(page)); rec.after = await state(page)
})
await scenario('drag onto another street: Soi 39 plot dragged 70 m north, over Soi Phrom Sak', async (page, rec) => {
  const r0 = await soi39(page); rec.before = await state(page)
  await frame(page, shift(centroid(r0), 0, 35), 18); await drag(page, centroid(r0), 0, 70, 30)
  rec.cornersMovedM = moved(r0, await ringOf(page)); rec.after = await state(page)
})
await scenario('nudge: Soi 39 plot dragged 0.5 m east at zoom 21', async (page, rec) => {
  const r0 = await soi39(page); rec.before = await state(page)
  await frame(page, centroid(r0), 21); await drag(page, centroid(r0), 0.5, 0, 20)
  rec.cornersMovedM = moved(r0, await ringOf(page)); rec.after = await state(page)
})
await scenario('undo and redo after a drag: Undo button, Redo button, then Ctrl+Z / Cmd+Z, then the browser Back button', async (page, rec) => {
  const r0 = await soi39(page); rec.before = await state(page)
  await frame(page, centroid(r0), 19); await drag(page, centroid(r0), 15, 0, 20)
  rec.afterDrag = await state(page); rec.dragMovedM = moved(r0, await ringOf(page))
  await page.getByRole('button', { name: 'Undo', exact: true }).click(); await page.waitForTimeout(8000)
  rec.afterUndo = await state(page); rec.undoMovedFromStartM = moved(r0, await ringOf(page))
  await page.getByRole('button', { name: 'Redo', exact: true }).click(); await page.waitForTimeout(8000)
  rec.afterRedo = await state(page); rec.redoMovedFromStartM = moved(r0, await ringOf(page))
  await page.locator('main canvas.maplibregl-canvas').click({ position: { x: 5, y: 5 } }).catch(() => {})
  await page.keyboard.press('Control+z'); await page.waitForTimeout(3000)
  await page.keyboard.press('Meta+z'); await page.waitForTimeout(6000)
  rec.afterUndoKeys = await state(page); rec.undoKeysMovedFromStartM = moved(r0, await ringOf(page))
  const back = await page.goBack({ timeout: 15000 }).catch((e) => String(e).slice(0, 120))
  await page.waitForTimeout(6000)
  rec.goBack = typeof back === 'string' ? back : back ? back.url() : 'no history entry'
  rec.afterBack = await state(page).catch((e) => String(e).slice(0, 120))
})
await scenario('undo depth: Undo pressed until the plot is back where it started after one 14 m drag', async (page, rec) => {
  const r0 = await soi39(page); rec.before = await state(page)
  await frame(page, centroid(r0), 19); await drag(page, centroid(r0), 15, 0, 20)
  rec.steps = []
  for (let i = 1; i <= 6; i++) {
    const u = page.getByRole('button', { name: 'Undo', exact: true })
    if (await u.isDisabled()) { rec.steps.push({ i, undo: 'disabled' }); break }
    await u.click(); await page.waitForTimeout(6000)
    const st = await state(page)
    rec.steps.push({ i, fromStartM: moved(r0, await ringOf(page)), answers: st.answers, prompt: st.widthPrompt, redoEnabled: !(await page.getByRole('button', { name: 'Redo', exact: true }).isDisabled()) })
  }
})
await scenario('redo without a drag: Use set to Office, Undo, then Redo', async (page, rec) => {
  await soi39(page); rec.before = await state(page)
  await page.getByRole('button', { name: 'Office', exact: true }).click(); await page.waitForTimeout(8000)
  rec.afterOffice = (await state(page)).url
  await page.getByRole('button', { name: 'Undo', exact: true }).click(); await page.waitForTimeout(8000)
  rec.afterUndoUrl = (await state(page)).url
  rec.redoEnabledAfterUndo = !(await page.getByRole('button', { name: 'Redo', exact: true }).isDisabled())
  if (rec.redoEnabledAfterUndo) { await page.getByRole('button', { name: 'Redo', exact: true }).click(); await page.waitForTimeout(8000); rec.afterRedoUrl = (await state(page)).url }
})
await scenario('copied link before any drag: answers given, URL opened in a new window', async (page, rec) => {
  const r0 = await soi39(page); rec.before = await state(page)
  const url = page.url(); rec.copiedUrl = url
  const { page: p2, ctx } = await open(url)
  rec.reopened = await state(p2); rec.reopenedRingMatchesM = moved(r0, await ringOf(p2))
  await ctx.close()
})
await scenario('copied link: the URL after drawing, answering and dragging, opened in a new window', async (page, rec) => {
  const r0 = await soi39(page)
  await frame(page, centroid(r0), 19); await drag(page, centroid(r0), 15, 0, 20)
  rec.before = await state(page)
  const url = page.url(); rec.copiedUrl = url
  const { page: p2, ctx } = await open(url)
  rec.reopened = await state(p2); rec.reopenedRingMatchesM = moved(await ringOf(page), await ringOf(p2))
  await ctx.close()
})
await scenario('copied link of a drawn plot before a width is entered', async (page, rec) => {
  const c = [100.5745, 13.7370]
  await page.getByRole('button', { name: 'Draw your own plot' }).click(); await page.waitForTimeout(800)
  await frame(page, shift(c, 20, 20), 19)
  const pts = [[0, 0], [40, 0], [40, 40], [0, 40]].map(([x, y]) => shift(c, x, y))
  for (const p of [...pts, pts[0]]) { const [a, b] = await px(page, p); await page.mouse.click(a, b); await page.waitForTimeout(300) }
  await page.waitForTimeout(3000)
  rec.before = await state(page); rec.ring = await ringOf(page)
  const url = page.url(); rec.copiedUrl = url
  const { page: p2, ctx } = await open(url)
  rec.reopened = await state(p2); rec.reopenedRing = await ringOf(p2)
  await ctx.close()
})
await scenario('reshape only non-road corners: pentagon, front south 12 m, east marked 6 m, apex moved 5 m north', async (page, rec) => {
  const c = [100.5745, 13.7370]
  await page.getByRole('button', { name: 'Draw your own plot' }).click(); await page.waitForTimeout(800)
  await frame(page, shift(c, 20, 25), 19)
  const pts = [[0, 0], [40, 0], [40, 40], [20, 55], [0, 40]].map(([x, y]) => shift(c, x, y))
  for (const p of [...pts, pts[0]]) { const [a, b] = await px(page, p); await page.mouse.click(a, b); await page.waitForTimeout(300) }
  await page.waitForTimeout(1500)
  { const [a, b] = await px(page, shift(c, 20, 0)); await page.mouse.click(a, b); await page.waitForTimeout(800) }
  await page.locator('#road-width').fill('12'); await page.waitForTimeout(4000)
  await page.getByRole('button', { name: 'Mark another road edge' }).click()
  { const [a, b] = await px(page, shift(c, 40, 20)); await page.mouse.click(a, b); await page.waitForTimeout(1500) }
  const rw = page.locator('input[id^="rw-"]'); if (await rw.count()) { await rw.first().fill('6'); await page.waitForTimeout(7000) }
  rec.before = await state(page); const r0 = await ringOf(page)
  await drag(page, shift(c, 20, 55), 0, 5, 20)
  rec.cornersMovedM = moved(r0, await ringOf(page)); rec.after = await state(page)
})
await scenario('header "Draw your own plot" after Soi 39 with answers', async (page, rec) => {
  await soi39(page); rec.before = await state(page)
  await page.getByRole('button', { name: 'Draw your own plot' }).click(); await page.waitForTimeout(3000)
  rec.afterClick = await state(page)
  rec.mode = await page.evaluate(() => document.querySelector('main')?.getAttribute('data-mode') ?? null)
})
await scenario('"Mark as road" on the Soi 39 warning: width prompt, before and after a width', async (page, rec) => {
  await page.getByRole('button', { name: 'Soi 39, second road alongside' }).click(); await page.waitForTimeout(9000)
  await page.getByRole('button', { name: 'Mark as road' }).first().click(); await page.waitForTimeout(4000)
  rec.focused = await page.evaluate(() => { const e = document.activeElement; return e ? `${e.tagName}#${e.id} ${e.getAttribute('aria-label') ?? ''}` : null })
  rec.noWidth = await state(page)
  rec.heightRowNoWidth = ((await T(page)).match(/Height against road width[^\n]*\n[^\n]*/) || [])[0] ?? null
  const rw = page.locator('input[id^="rw-"]'); rec.widthInputs = await rw.count()
  if (rec.widthInputs) { await rw.first().fill('6'); await page.waitForTimeout(8000) }
  rec.withWidth = await state(page)
  rec.heightRowWithWidth = ((await T(page)).match(/Height against road width[^\n]*\n[^\n]*/) || [])[0] ?? null
})
writeFileSync(OUT, JSON.stringify(results, null, 1))
await browser.close()
