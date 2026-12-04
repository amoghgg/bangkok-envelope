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
  /** One line shown at this stop. */
  caption: string
  outline?: boolean
  marker?: { at: [number, number]; label: string }
}

const SOI35_CENTRE: [number, number] = [100.57014, 13.73570]

export const INTRO_STOPS: IntroStop[] = [
  { id: 'city', center: [100.535, 13.745], zoom: 10.6, pitch: 0, bearing: 0, caption: 'Bangkok. The outlined district is zone ย.10, the zone this tool models.', outline: true },
  { id: 'district', center: [100.572, 13.737], zoom: 13.6, pitch: 20, bearing: 0, caption: 'Zone ย.10, around Sukhumvit: high-density housing under the 2013 Bangkok city plan.', outline: true },
  { id: 'street', center: SOI35_CENTRE, zoom: 15.5, pitch: 40, bearing: -20, caption: 'Soi Sukhumvit 35: the example plot.', marker: { at: SOI35_CENTRE, label: 'Example plot, Soi 35' } },
]

/** Flight time to each stop, the hold at each, and the fade to the plan map (milliseconds). */
export function introTimeline() {
  const stops = INTRO_STOPS.map((s, i) => ({ id: s.id, fly: i === 0 ? 2600 : 2200, hold: 2000 }))
  const fadeDelay = 2000
  const fade = 900
  const total = stops.reduce((t, s) => t + s.fly + s.hold, 0) - stops[stops.length - 1].hold + fadeDelay + fade
  return { stops, fadeDelay, fade, total }
}

/** Zone ย.10 from the bundled CP2556 slice (third-party extraction, no licence stated; see data/SOURCES.md). */
export function zoneOutline(): FeatureCollection<Polygon | MultiPolygon, { zone: string }> & { label: string } {
  const features = zoningFeatures().filter((f) => f.properties.zone === 'ย.10')
  return { type: 'FeatureCollection', features, label: 'Zone ย.10 outline from a third-party extraction of the 2013 Bangkok city plan, not an official BMA file' }
}

/** Satellite imagery for the globe: EOX Sentinel-2 cloudless, the 2016 layer only (CC BY 4.0). */
export const IMAGERY = {
  tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
  maxzoom: 15,
  licence: 'CC BY 4.0',
  attribution: 'Sentinel-2 cloudless, s2maps.eu, by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017), CC BY 4.0',
} as const

export const INTRO_LINE = 'A teaching model of the Bangkok building rules: what a plot in zone ย.10 may hold, in 3D.'
