// Browser smoke test (ruling 2, 3 Dec). Usage: node e2e/smoke.mjs <base-url>
// Loads the page, gets a first result, and fails on any page error or console
// error, when no design is drawn, or when the panel is empty.
import { chromium } from 'playwright'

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
  await page.goto(`${BASE}/${sep}debug`, { waitUntil: 'load', timeout: 60000 })
  await page.waitForFunction(() => window.__map && window.__map.loaded(), null, { timeout: 60000 })
  // Design step 1: the globe opening covers the page on first load; a reader skips it, so the smoke does too.
  const skip = page.getByRole('button', { name: 'Skip', exact: true })
  if (await skip.count()) { await skip.click(); await page.waitForSelector('[data-intro]', { state: 'detached', timeout: 10000 }) }

  const designDrawn = () => page.evaluate(() => {
    const src = window.__map.getSource('design-floors')
    return src ? (src.serialize().data.features || []).length : 0
  })
  const designShown = async () => (await page.locator('aside').innerText()).includes('Design A')

  // A preset may load on open (block 7). If no result arrives, draw a plot as a user would.
  let opened = false
  try { await page.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('Design A'), null, { timeout: 8000 }); opened = true } catch {}
  if (!opened) {
    const c = [100.5745, 13.7370], M = [108150, 110637]
    const ll = (x, y) => [c[0] + x / M[0], c[1] + y / M[1]]
    const corners = [ll(-20, 0), ll(20, 0), ll(20, 60), ll(-20, 60)]
    await page.getByRole('button', { name: /Draw plot|New plot/ }).click()
    // Design step 2: the first drawing shows a tutorial card; drawing starts once it is dismissed.
    const got = page.getByRole('button', { name: 'Got it' })
    if (await got.count()) await got.click()
    await page.evaluate((cc) => window.__map.jumpTo({ center: cc, zoom: 18, pitch: 0, bearing: 0 }), ll(0, 30))
    await page.waitForTimeout(1500)
    const box = await page.locator('main canvas.maplibregl-canvas').boundingBox()
    const px = async (p) => { const q = await page.evaluate((p) => window.__map.project(p), p); return [box.x + q.x, box.y + q.y] }
    for (const p of [...corners, corners[0]]) { const [x, y] = await px(p); await page.mouse.click(x, y); await page.waitForTimeout(250) }
    await page.waitForTimeout(800)
    { const [x, y] = await px(ll(0, 0)); await page.mouse.click(x, y); await page.waitForTimeout(500) }
    await page.getByPlaceholder('e.g. 8').fill('12')
  }
  try { await page.waitForFunction(() => document.querySelector('aside')?.textContent?.includes('Design A'), null, { timeout: 30000 }) } catch { problems.push('no result: "Design A" never appeared in the panel') }
  // The steps replay on preset load (moment 1); the design is drawn once they finish.
  try { await page.waitForFunction(() => (window.__map.getSource('design-floors')?.serialize().data.features || []).length > 0, null, { timeout: 30000 }) } catch {}
  if (!(await designShown())) problems.push('panel shows no design')
  const n = await designDrawn()
  if (n === 0) problems.push('no design drawn on the map (design-floors is empty)')
  const panel = (await page.locator('aside').innerText()).trim()
  if (panel.length < 200 || !/FAR alone would allow/.test(panel)) problems.push(`panel is empty or has no FAR line (${panel.length} chars)`)
  // Pillar 3: the example that opens shows no road warning (fd46439 opened blocked by one).
  if (/runs through this plot|Zoom in to street level|until you mark it as a road/.test(panel)) problems.push('the opening example shows a road warning')
  // Ruling (3 Dec): Soi 39 opens showing the road warning for Soi Phrom Sak, after another example.
  const soi39 = page.getByRole('button', { name: /second road alongside/ })
  if (opened && (await soi39.count())) {
    await soi39.click()
    try { await page.waitForFunction(() => /The map shows a road along/.test(document.querySelector('aside')?.textContent || ''), null, { timeout: 20000 }) }
    catch { problems.push('Soi 39 (second road alongside) opened without its road warning') }
  }
  const build = (panel.match(/Production build: commit (\S+)/) || [])[1] || 'unknown'
  console.log(`smoke: ${BASE} build ${build}; ${opened ? 'result on open' : 'plot drawn'}; ${n} floor features drawn`)
} catch (e) {
  problems.push(`smoke test crashed: ${e.message}`)
} finally {
  await browser.close()
}
if (problems.length) { console.log('SMOKE FAILED\n' + problems.map((p) => '  - ' + p).join('\n')); process.exit(1) }
console.log('SMOKE PASSED')
