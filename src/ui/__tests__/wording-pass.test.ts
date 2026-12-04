// Amogh (4 Dec, 19:45), item 7: the wording pass.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { plainSite, aOrAn, parkingSum } from '../panelLogic'

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')

describe('wording pass', () => {
  it('"4 rules hold this plot together" reads "Four rules limit this plot:"', () => {
    expect(plainSite('4 rules hold this plot together: a, b, c and d.')).toBe('Four rules limit this plot: a, b, c and d.')
    expect(plainSite('2 rules hold this plot together: a and b.')).toBe('Two rules limit this plot: a and b.')
    expect(plainSite('This plot is limited by x.')).toBe('This plot is limited by x.')
  })
  it('a or an by how the number is said', () => {
    expect([8, 8.5, 11, 18, 80, 12, 10, 6].map(aOrAn)).toEqual(['an', 'an', 'an', 'an', 'an', 'a', 'a', 'a'])
    expect(read('../BuildPlayer.tsx')).toMatch(/on \$\{aOrAn\(st\.frontWidth \?\? 0\)\} \$\{f2/)
  })
  it('no capital headings, no "demonstration", no teaching-model line, step 1 cut', () => {
    expect(read('../../index.css')).not.toMatch(/uppercase/)
    expect(read('../intro.ts')).not.toMatch(/demonstration|teaching model/)
    expect(read('../Method.tsx')).toMatch(/This tool applies the Bangkok building rules for zone ย\.10\. It is not a permit check\./)
    expect(read('../BuildPlayer.tsx')).not.toMatch(/Everything that follows|Press Begin when/)
  })
  it('steps 4 and 5 say what they mean', () => {
    const n = read('../buildNarration.ts')
    expect(n).toMatch(/\(for the part above 15 m\)/)
    expect(n).toMatch(/`This road is \$\{m\(w\)\} m, under \$\{minRoad\} m, so the building must stay under \$\{m\(cap\)\} m\.`/)
  })
  it('open ground and parking i', () => {
    expect(read('../Proto.tsx')).toMatch(/The rule asks for \$\{plot \? `\$\{Math\.round\(\(100 \* need\.limit\) \/ plot\)\}% of the plot, ` : ''\}\$\{whole\(need\.limit\)\} m²\./)
    expect(parkingSum({ gfa: 12000, parking: { area: 2000, required: 84 } })).toBe('10,000 m² of other floor area ÷ 120 m² per space = 84 spaces required')
    expect(parkingSum({ gfa: 12000, parking: { area: 2000, required: 80 } })).toBeNull()
  })
})
