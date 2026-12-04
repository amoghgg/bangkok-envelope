// Browser smoke test (ruling 2, 3 Dec; bangkok3.html layout, 4 Dec). Usage: node e2e/smoke.mjs <base-url>
// Loads the page past the opening, opens the first example, and fails on any page or console error, when no
// design is drawn, or when the panel has no figures. Soi 39 must still flag its second road on the map.
import { chromium } from 'playwright'
import { openApp } from './open.mjs'

const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const problems = []
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    // A protected Vercel deployment URL lets the test in with the automation bypass secret.
    extraHTTPHeaders: bypass && /vercel\.app/.test(BASE) ? { 'x-vercel-protection-bypass': bypass, 'x-vercel-set-bypass-cookie': 'true' } : {},
  })
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console error: ${m.text()}`) })
  const sep = BASE.includes('?') ? '&' : '?'
  await openApp(page, BASE, `/${sep}debug`)
  if (!(await page.locator('[data-tut], [data-tools]').count())) problems.push('after the opening, neither the tutorial nor the drawing bar is shown')
  const got = page.getByRole('button', { name: 'Got it' }); if (await got.count()) await got.click()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => typeof window.__preset === 'function', null, { timeout: 10000 })
  await page.evaluate(() => window.__preset('soi35-8'))
  try { await page.waitForFunction(() => /Design A/.test(document.querySelector('[data-panel]')?.textContent || ''), null, { timeout: 30000 }) } catch { problems.push('no result: "Design A" never appeared in the panel') }
  try { await page.waitForFunction(() => (window.__map.getSource('design-floors')?.serialize().data.features || []).length > 0, null, { timeout: 30000 }) } catch {}
  const n = await page.evaluate(() => (window.__map.getSource('design-floors')?.serialize().data.features || []).length)
  if (n === 0) problems.push('no design drawn on the map (design-floors is empty)')
  const rows = await page.locator('[data-panel] .row .v').allInnerTexts()
  if (rows.length !== 7 || rows.some((v) => !v)) problems.push(`panel rows missing (${rows.length})`)
  if (!/m²/.test(rows[4] ?? '')) problems.push(`floor area row is empty ("${rows[4]}")`)
  // When the result is missing, say what the page was showing (CI has no screen to look at).
  if (problems.length) problems.push(`page state: ${JSON.stringify(await page.evaluate(() => { const s = window.__store.getState(); return { drawing: window.__drawing.active(), plot: !!s.plotRing, width: s.frontWidth, output: !!s.output, designs: s.output?.designs.length, hidden: s.designsHidden, message: s.message, cap: document.querySelector('[data-cap]')?.textContent?.slice(0, 80), tutorial: !!document.querySelector('[data-tut]'), road: !!document.querySelector('#rw'), panel: document.querySelector('#panel')?.className, bar: !!document.querySelector('[data-bar]'), build: !!document.querySelector('[data-build-card]'), intro: !!document.querySelector('[data-intro]') } }))}`)
  if (await page.locator('#warn').count()) problems.push(`the opening example shows a warning: ${(await page.locator('#warn').innerText()).slice(0, 120)}`)
  // Ruling (3 Dec): Soi 39 flags the road along its second side (Soi Phrom Sak); it is drawn dashed on the map.
  await page.evaluate(() => window.__preset('soi39-alongside'))
  try { await page.waitForFunction(() => (window.__map.getSource('side-roads')?.serialize().data.features || []).some((f) => f.properties.kind === 'flagged'), null, { timeout: 20000 }) }
  catch { problems.push('Soi 39 (second road alongside) opened without its flagged road edge') }
  const build = await page.evaluate(() => document.querySelector('meta[name="build-commit"]')?.getAttribute('content') || 'unknown')
  console.log(`smoke: ${BASE} build ${build.slice(0, 12)}; result on open; ${n} floor features drawn`)
} catch (e) {
  problems.push(`smoke test crashed: ${e.message}`)
} finally {
  await browser.close()
}
if (problems.length) { console.log('SMOKE FAILED\n' + problems.map((p) => '  - ' + p).join('\n')); process.exit(1) }
console.log('SMOKE PASSED')
