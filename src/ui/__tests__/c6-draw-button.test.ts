// Group C6 (3 Dec): "Draw your own plot" in the header next to the examples; "New plot" starts in one click.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'fs'

const app = readFileSync('src/App.tsx', 'utf8')
describe('C6: drawing your own plot', () => {
  it('a "New plot" button starts drawing (bangkok3.html, 4 Dec: the toolbar, or the bar when there is no plot)', () => {
    expect(app).toMatch(/<TopBar onRoad=\{[^}]*\} onNewPlot=\{startNewPlot\} onDetails=/)
    expect(app).toMatch(/className="tb" onClick=\{startNewPlot\}>New plot<\/button>/)
    expect(readFileSync('src/ui/Proto.tsx', 'utf8')).toMatch(/title="Draw another plot"[^\n]*onNewPlot\(\)/)
  })
  it('"New plot" starts drawing in one click: no confirm dialog', () => {
    expect(app).not.toMatch(/window\.confirm/)
  })
})
