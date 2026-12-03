const { chromium } = require('playwright-core')
const exe = require('os').homedir() + '/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'
;(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: false, args: ['--window-size=1366,900'] })
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  await p.goto(process.argv[2] + '/?debug', { waitUntil: 'load' })
  await p.waitForFunction(() => window.__map && document.querySelector('aside')?.textContent?.includes('Design A'), null, { timeout: 40000 })
  await p.waitForTimeout(9000) // the replay and the camera ease
  const r = await p.evaluate(() => new Promise((res) => {
    const m = window.__map, t0 = performance.now(); let n = 0, worst = 0, last = t0
    const tick = (t) => { n++; worst = Math.max(worst, t - last); last = t; m.setBearing(m.getBearing() + 0.6); if (t - t0 < 6000) requestAnimationFrame(tick); else res({ fps: n / ((t - t0) / 1000), worstFrameMs: worst, renderer: (() => { const g = m.getCanvas().getContext('webgl2'); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown' })() }) }
    requestAnimationFrame(tick)
  }))
  console.log(JSON.stringify(r))
  await b.close()
})()
