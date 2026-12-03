import { it } from 'vitest'
import { writeFileSync } from 'fs'
import { analyse, measureBlock, runChecks } from '../src/engine/engine'
it('d', () => {
  const out: string[] = []
  const run = (name: string, plot: number[][], roadY: number, w: number, d: object) => {
    const s = analyse(plot as never, [{ line: [[-100, roadY], [100, roadY]], width: w, fronting: true }] as never, { use: 'condo', units: null, nearestStationM: null, floorHeight: 3, overrun: 3 } as never)
    const m = measureBlock(s, d as never)
    const ch = runChecks(s, m)
    out.push(`${name}: gfa ${m.gfa} largest ${m.largestFloor} open ${m.openGround} planted ${m.planted} h ${m.height} cls ${JSON.stringify(m.cls)} regime ${m.regime} front ${m.frontDist} other ${m.otherDist} fails ${ch.filter((k) => k.status === 'fail').map((k) => k.ruleId)} planted-row ${ch.find((k) => k.ruleId === 'Z10-PLANTED')?.limit}`)
  }
  run('C-area new', [[-25, -35], [25, -35], [25, 35], [-25, 35]], -39, 8, { floors: 6, gfa: 10050, height: 21, plate: [[-16.75, -28], [16.75, -28], [16.75, 22], [-16.75, 22]] })
  run('E new', [[-20, -30], [20, -30], [20, 30], [-20, 30]], -36, 12, { floors: 11, gfa: 11440, height: 36, plate: [[-14, -24], [14, -24], [14, 16], [-14, 16]], topPlate: [8, 30] })
  writeFileSync('/private/tmp/claude-501/-Users-amoghbajpai/63c41d0d-3f7a-4b35-ac89-e41b202ea371/scratchpad/dbg.txt', out.join('\n'))
})
