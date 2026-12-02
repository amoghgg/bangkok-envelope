// Review R1: no figure may display as equal to or over a limit it is under.
import { describe, expect, it } from 'vitest'
import { heightText } from '../display'

describe('heightText', () => {
  it('22.996 m under the 23 m line shows enough decimals to stay under: 22.996', () => expect(heightText(22.996, false)).toBe('22.996'))
  it('22.96 shows 22.96, not 23.0', () => expect(heightText(22.96, false)).toBe('22.96'))
  it('21 shows 21.0', () => expect(heightText(21, false)).toBe('21.0'))
  it('a high-rise of 23 shows 23.0', () => expect(heightText(23, true)).toBe('23.0'))
  it('a high-rise of 22.9999999 (float noise, classed 23 m or more) shows 23.0', () => expect(heightText(22.9999999, true)).toBe('23.0'))
  it('46.04 high-rise shows 46.0', () => expect(heightText(46.04, true)).toBe('46.0'))
})
