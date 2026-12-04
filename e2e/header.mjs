// Header truncation (folded into the design work): every example title is shown in full at 1280, 1366 and 1440 px.
import { chromium } from 'playwright'
const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '')
const browser = await chromium.launch()
let fails = 0
const ok = (cond, name, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`); if (!cond) fails++ }
for (const w of [1280, 1366, 1440]) {
  const page = await browser.newPage({ viewport: { width: w, height: 768 } })
  await page.goto(`${BASE}/#v1=x`); await page.waitForSelector('[aria-label=Examples] button')
  await page.waitForTimeout(800)
  const r = await page.evaluate(() => {
    const bar = document.querySelector('header.bar').getBoundingClientRect()
    const seg = document.querySelector('[aria-label=Examples]'), sr = seg.getBoundingClientRect()
    const next = seg.nextElementSibling.getBoundingClientRect()
    const btns = [...seg.querySelectorAll('button')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.textContent, clipped: b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1, inside: q.right <= sr.right + 0.5 && q.left >= sr.left - 0.5 && q.top >= bar.top && q.bottom <= bar.bottom } })
    return { btns, segFits: seg.scrollWidth <= seg.clientWidth + 1 && sr.right <= next.left, overflowX: document.documentElement.scrollWidth > window.innerWidth }
  })
  for (const b of r.btns) ok(!b.clipped && b.inside, `${w} px: "${b.t}" shown in full`)
  ok(r.segFits, `${w} px: the examples fit before "Draw your own plot"`)
  ok(!r.overflowX, `${w} px: no sideways scroll`)
  await page.close()
}
await browser.close()
console.log(fails ? `HEADER FAILED: ${fails}` : 'HEADER PASSED')
process.exit(fails ? 1 : 0)
