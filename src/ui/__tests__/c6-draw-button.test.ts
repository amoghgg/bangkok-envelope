// Group C6 (3 Dec): "Draw your own plot" in the header next to the examples; "New plot" starts in one click.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'

const app = readFileSync('src/App.tsx', 'utf8')
describe('C6: drawing your own plot', () => {
  it('the header has a "Draw your own plot" button that starts drawing', () => {
    const header = app.slice(app.indexOf('<header'), app.indexOf('</header>'))
    expect(header).toMatch(/Draw your own plot/)
    expect(header).toMatch(/startNewPlot/)
  })
  it('"New plot" starts drawing in one click: no confirm dialog', () => {
    expect(app).not.toMatch(/window\.confirm/)
  })
})
