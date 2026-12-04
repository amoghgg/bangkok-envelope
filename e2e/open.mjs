// bangkok3.html layout (4 Dec): shared steps for the browser tests. Open the page past the opening (the globe:
// "Start in Bangkok", then Esc skips the tour; a click only speeds it up), and start a new plot the way a reader does.
export async function openApp(page, base, path = '/?debug') {
  await page.goto(`${base}${path}`, { waitUntil: 'load', timeout: 60000 })
  const start = page.getByRole('button', { name: 'Start in Bangkok' })
  if (await start.count().catch(() => 0)) {
    await start.click(); await page.waitForTimeout(600)
    await page.keyboard.press('Escape')
    await page.waitForSelector('[data-intro]', { state: 'detached', timeout: 15000 })
  }
  await page.waitForFunction(() => window.__map && window.__map.loaded() && window.__drawing, null, { timeout: 60000 })
  await page.waitForTimeout(900)
}

/** Start drawing a new plot: the tutorial's "Got it" the first time, else the toolbar's "Draw another plot",
 *  "New plot" or the road card's "Redraw the plot". */
export async function newPlot(page) {
  const got = page.getByRole('button', { name: 'Got it' })
  if (await got.count()) { await got.click(); await page.waitForTimeout(300); return }
  if (await page.evaluate(() => window.__drawing.active())) return
  for (const name of ['Draw another plot', 'New plot', 'Redraw the plot']) {
    const b = page.getByRole('button', { name, exact: true })
    if (await b.count() && await b.first().isVisible()) { await b.first().click(); break }
  }
  // From a 3D result the view flattens first (0.9 s), then the drawing starts.
  await page.waitForFunction(() => window.__drawing.active() || !!document.querySelector('[data-tut]'), null, { timeout: 5000 }).catch(() => {})
  await page.waitForTimeout(200)
  if (await got.count()) { await got.click(); await page.waitForTimeout(300) }
}
