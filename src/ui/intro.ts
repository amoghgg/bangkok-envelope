// Design step 1 (4 Dec): the globe opening. Pure data and decisions; the map work is in src/map/IntroGlobe.tsx.
import type { FeatureCollection, Polygon, MultiPolygon } from 'geojson'
import { zoningFeatures } from '../data/zoning'

export type IntroMode = 'play' | 'skip'

/** A link with a plot opens straight on the plot; reduced motion opens on the street with no flight. */
export function introMode(o: { hash: string; reducedMotion: boolean }): IntroMode {
  if (o.reducedMotion) return 'skip'
  if (/^#v\d+=/.test(o.hash)) return 'skip'
  return 'play'
}

export interface IntroStop {
  id: 'city' | 'district' | 'street'
  center: [number, number]
  zoom: number
  pitch: number
  bearing: number
  /** The caption card at this stop (bangkok3.html): its label, its headline and one line. */
  title: string
  headline: string
  caption: string
  outline?: boolean
  marker?: { at: [number, number]; label: string }
  /** The whole road, highlighted at the street stop (Amogh, 4 Dec 20:40: the road, not a point on it). */
  road?: [number, number][]
}

const SOI35_CENTRE: [number, number] = [100.57014, 13.73570]
/** On Soi Sukhumvit 35 itself, at the same latitude (OpenFreeMap's road line: 100.56986 @ 13.73534, 100.56975 @ 13.73627). */
const SOI35_ROAD: [number, number] = [100.56982, 13.73570]
/** Soi Sukhumvit 35 from Sukhumvit Road to its end, from OpenFreeMap's transportation_name layer (read 4 Dec 20:50). */
const SOI35_LINE: [number, number][] = [[100.56866, 13.731261], [100.569481, 13.733132], [100.569615, 13.733257], [100.569658, 13.733314], [100.569685, 13.733392], [100.569894, 13.735055], [100.569754, 13.736274]]

export const INTRO_STOPS: IntroStop[] = [
  { id: 'city', center: [100.5872, 13.7257], zoom: 10.6, pitch: 0, bearing: 0, title: 'Stop 1 of 3 · The city', headline: 'Bangkok', caption: 'The marked patch is the area this tool covers: the Sukhumvit area, in planning zone ย.10. The rules shown later are that zone\'s rules.', outline: true },
  { id: 'district', center: [100.572, 13.737], zoom: 14.6, pitch: 30, bearing: -15, title: 'Stop 2 of 3 · The district', headline: 'Sukhumvit · zone ย.10', caption: 'A dense residential and commercial zone, ย.10. Its plan allows a floor area of up to 8 times the plot. Next: one street inside it.', outline: true },
  { id: 'street', center: SOI35_CENTRE, zoom: 18.3, pitch: 50, bearing: -28, title: 'Stop 3 of 3 · The street', headline: 'Soi Sukhumvit 35', caption: 'A side street running north from Sukhumvit Road. On streets like this one the road width decides most of what can be built. Draw a plot beside it next.', marker: { at: SOI35_ROAD, label: 'Soi Sukhumvit 35' } , road: SOI35_LINE },
]

/** Flight time to each stop, the hold at each, and the fade to the plan map (milliseconds). */
export function introTimeline() {
  const stops = INTRO_STOPS.map((s, i) => ({ id: s.id, fly: [6000, 3600, 4200][i], hold: [2500, 2200, 2000][i] }))
  const fadeDelay = 2000
  const fade = 1500
  const total = stops.reduce((t, s) => t + s.fly + s.hold, 0) - stops[stops.length - 1].hold + fadeDelay + fade
  return { stops, fadeDelay, fade, total }
}

/** Zone ย.10 from the bundled CP2556 slice (third-party extraction, no licence stated; see data/SOURCES.md). */
export function zoneOutline(): FeatureCollection<Polygon | MultiPolygon, { zone: string }> & { label: string } {
  const features = zoningFeatures().filter((f) => f.properties.zone === 'ย.10')
  return { type: 'FeatureCollection', features, label: 'Zone ย.10 outline from a third-party extraction of the 2013 Bangkok city plan, not an official BMA file' }
}

/** Satellite imagery: Esri World Imagery, as in Amogh's prototype (he accepted Esri's terms, 4 Dec). */
export const IMAGERY = {
  tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
  maxzoom: 19,
  licence: 'Esri terms of use',
  attribution: 'Imagery: Esri, Maxar, Earthstar Geographics',
} as const

export const INTRO_LINE = 'This tool applies the Bangkok building rules for zone ย.10. It is not a permit check.'

/** A click during the descent runs the rest of the opening this many times faster (Amogh, 4 Dec). */
export const INTRO_SPEEDUP = 3
/** Milliseconds left until `due`, at `f` times the speed, from `now` (never negative). */
export function sped(due: number, now: number, f: number): number {
  return Math.max(0, Math.round((due - now) / f))
}
