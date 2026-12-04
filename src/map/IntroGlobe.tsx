// Design step 1 (4 Dec): the opening. A satellite globe turns slowly; "Start in Bangkok" (or a click on
// Bangkok) descends in three stops of about 2 s each, then the plan map fades in underneath. Any click or key
// speeds the rest up three times (Esc skips). Its own MapLibre map, so the main map below loads its tiles meanwhile and is never touched.
import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { Map as MlMap, StyleSpecification } from 'maplibre-gl'
import { INTRO_STOPS, IMAGERY, introTimeline, INTRO_SPEEDUP, sped, zoneOutline, type IntroStop } from '../ui/intro'
import { camera } from './MapView'

const BANGKOK: [number, number] = [100.52, 13.75]

function style(): StyleSpecification {
  const z = zoneOutline()
  return {
    version: 8,
    projection: { type: 'globe' },
    sky: { 'sky-color': '#0b1a33', 'horizon-color': '#9fc3ee', 'fog-color': '#c9dcf2', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.55, 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 8, 0] },
    sources: {
      sat: { type: 'raster', tiles: [...IMAGERY.tiles], tileSize: 256, maxzoom: IMAGERY.maxzoom, attribution: IMAGERY.attribution },
      zone: { type: 'geojson', data: { type: 'FeatureCollection', features: z.features } },
      road: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#03060b' } },
      { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': -0.12, 'raster-contrast': 0.08, 'raster-fade-duration': 300 } },
      { id: 'zone-fill', type: 'fill', source: 'zone', paint: { 'fill-color': '#95D7A2', 'fill-opacity': 0 } },
      { id: 'zone-line', type: 'line', source: 'zone', paint: { 'line-color': '#FEFEFE', 'line-width': 2.5, 'line-opacity': 0, 'line-dasharray': [2, 1.5] } },
      // The street stop: the whole road lit, a soft glow under a bright core (4 Dec 20:40).
      { id: 'road-glow', type: 'line', source: 'road', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFD54A', 'line-width': 22, 'line-blur': 10, 'line-opacity': 0, 'line-opacity-transition': { duration: 900, delay: 0 } } },
      { id: 'road-line', type: 'line', source: 'road', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFF3C4', 'line-width': 5, 'line-opacity': 0, 'line-opacity-transition': { duration: 900, delay: 0 } } },
    ],
  } as StyleSpecification
}

type Phase = 'globe' | 'descent' | 'fading'

/** The marked zone's bounds, for framing the city stop on it. */
export function zoneBounds(): [[number, number], [number, number]] {
  let w = 180, s = 90, e = -180, n = -90
  const walk = (c: unknown): void => { if (typeof (c as number[])[0] === 'number') { const [x, y] = c as number[]; w = Math.min(w, x); e = Math.max(e, x); s = Math.min(s, y); n = Math.max(n, y) } else for (const k of c as unknown[]) walk(k) }
  for (const f of zoneOutline().features) walk(f.geometry.coordinates)
  return [[w, s], [e, n]]
}

/** The opening globe's frame: radius min(0.45 × width, height − 360 px, so the headline stays clear), its centre on
 *  the bottom edge (padding pushes the map's centre down), so only the top half shows. */
export function globeFrame(w: number, h: number): { zoom: number; padding: { top: number; bottom: number; left: number; right: number }; radius: number } {
  const radius = Math.max(200, Math.min(0.45 * w, h - 360))
  return { radius, zoom: Math.log2((2 * Math.PI * radius) / 512), padding: { top: Math.round(h * 0.98), bottom: 0, left: 0, right: 0 } }
}

export function IntroGlobe({ onDone }: { onDone: () => void }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<MlMap | null>(null)
  const [phase, setPhase] = useState<Phase>('globe')
  const [stop, setStop] = useState<IntroStop | null>(null)
  // Each caption shows when its flight lands, not when it leaves (4 Dec 20:40: "Bangkok" over all of Thailand).
  const [arrived, setArrived] = useState(false)
  const landing = useRef(0)
  const [fading, setFading] = useState(false)
  const timers = useRef<number[]>([])
  const done = useRef(false)
  const started = useRef(false)
  const bkkMarker = useRef<maplibregl.Marker | null>(null)

  const finish = (fadeMs: number, zoomIn = false) => {
    if (done.current) return
    done.current = true
    for (const t of timers.current) clearTimeout(t)
    map.current?.stop()
    // At the natural end the satellite zooms on into the plan map's view while it fades out.
    const v = zoomIn ? camera.view() : null
    if (v && map.current) map.current.easeTo({ center: v.center, zoom: v.zoom, pitch: v.pitch, bearing: v.bearing, duration: fadeMs, easing: (x) => x })
    setPhase('fading'); setFading(true)
    timers.current.push(window.setTimeout(() => onDone(), fadeMs))
  }

  // The descent runs as a chain: one pending step at a time, so a click can run the rest of it faster.
  const speed = useRef(1)
  const pending = useRef<{ id: number; due: number; fn: () => void } | null>(null)
  const flight = useRef<{ end: number; opts: maplibregl.FlyToOptions } | null>(null)
  const after = (ms: number, fn: () => void) => {
    const id = window.setTimeout(() => { pending.current = null; fn() }, ms / speed.current)
    timers.current.push(id)
    pending.current = { id, due: performance.now() + ms / speed.current, fn }
  }
  const faster = () => {
    if (done.current || speed.current !== 1) return
    speed.current = INTRO_SPEEDUP
    const now = performance.now(), p = pending.current
    if (p) { clearTimeout(p.id); const left = sped(p.due, now, INTRO_SPEEDUP); const id = window.setTimeout(() => { pending.current = null; p.fn() }, left); timers.current.push(id); pending.current = { id, due: now + left, fn: p.fn } }
    const f = flight.current
    if (f && now < f.end && map.current) { const d = sped(f.end, now, INTRO_SPEEDUP); map.current.flyTo({ ...f.opts, duration: d }); flight.current = { end: now + d, opts: f.opts } }
  }

  const start = () => {
    if (started.current || done.current || !map.current) return
    started.current = true
    setPhase('descent')
    const m = map.current
    bkkMarker.current?.remove()
    // The descent plays on its own: no drags, zooms or rotations (a click speeds it up).
    for (const h of ['dragPan', 'scrollZoom', 'dragRotate', 'doubleClickZoom', 'touchZoomRotate', 'keyboard', 'boxZoom'] as const) m[h].disable()
    const tl = introTimeline()
    const stopAt = (i: number) => {
      const s = INTRO_STOPS[i], step = tl.stops[i], last = i === INTRO_STOPS.length - 1
      // The street stop lands over the plan map's view at a zoom the satellite imagery can still show; the
      // cross-fade then zooms the rest of the way into the plan map.
      const view = last ? camera.view() : null
      let center = view?.center ?? s.center, zoom = s.zoom
      // The city stop centres on the marked zone, above the caption card, with the city around it.
      if (i === 0) {
        const c = m.cameraForBounds(zoneBounds(), { padding: { top: 80, bottom: 80, left: 80, right: 80 } })
        const b = zoneBounds()
        center = [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2]
        zoom = Math.min(c?.zoom ?? s.zoom, 11.6)
      }
      const capRoom = i === 0 ? Math.min(240, m.getContainer().clientHeight * 0.3) : 0
      const opts: maplibregl.FlyToOptions = { center, zoom, pitch: s.pitch, bearing: s.bearing, padding: { top: 0, bottom: capRoom, left: 0, right: 0 }, essential: true, curve: i === 0 ? 1.6 : 1.3 }
      const d = step.fly / speed.current
      m.flyTo({ ...opts, duration: d })
      flight.current = { end: performance.now() + d, opts }
      setArrived(false); setStop(s)
      m.setPaintProperty('zone-line', 'line-opacity', s.outline ? 1 : 0)
      m.setPaintProperty('zone-fill', 'fill-opacity', s.outline ? (i === 0 ? 0.28 : 0.18) : 0.08)
      // On landing: the caption, then at the street the road lit along its whole length and named beside it.
      cancelAnimationFrame(landing.current)
      const land = () => {
        if (done.current) return
        if (performance.now() < (flight.current?.end ?? 0) - 120) { landing.current = requestAnimationFrame(land); return }
        setArrived(true)
        if (s.road) {
          ;(m.getSource('road') as maplibregl.GeoJSONSource).setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: s.road } })
          m.setPaintProperty('road-glow', 'line-opacity', 0.75); m.setPaintProperty('road-line', 'line-opacity', 1)
        }
        if (s.marker) {
          const lab = document.createElement('div')
          lab.className = 'pin road-pin'
          lab.innerHTML = `<span></span>`
          lab.querySelector('span')!.textContent = s.marker.label
          new maplibregl.Marker({ element: lab, anchor: 'left', offset: [16, 0] }).setLngLat(s.marker.at).addTo(m)
        }
      }
      landing.current = requestAnimationFrame(land)
      if (!last) after(step.fly + step.hold, () => stopAt(i + 1))
      else after(step.fly + tl.fadeDelay, () => finish(tl.fade / speed.current, true))
    }
    stopAt(0)
  }

  useEffect(() => {
    if (!el.current) return
    const m = new maplibregl.Map({ container: el.current, style: style(), center: [78, 16], zoom: 1.55, attributionControl: false, pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5), interactive: true, dragRotate: false, pitchWithRotate: false, fadeDuration: 0 })
    map.current = m
    // Opening (Amogh, 4 Dec 16:10): a large globe in the lower half, only its top half above the bottom edge.
    const place = () => { const g = globeFrame(m.getContainer().clientWidth, m.getContainer().clientHeight); m.jumpTo({ zoom: g.zoom, padding: g.padding }) }
    place()
    const onResize = () => { if (!started.current) place() }
    window.addEventListener('resize', onResize)
    const credit = new maplibregl.AttributionControl({ compact: true })
    m.addControl(credit, 'bottom-right')
    // Credits collapsed by default.
    m.once('load', () => el.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))
    // The globe turns slowly until the descent starts.
    let raf = 0, last = performance.now()
    const spin = (now: number) => {
      const dt = now - last; last = now
      if (!started.current && !m.isMoving()) {
        const c = m.getCenter()
        m.jumpTo({ center: [c.lng + dt * 0.006, c.lat] })
      }
      if (!started.current) raf = requestAnimationFrame(spin)
    }
    raf = requestAnimationFrame(spin)
    // A click on Bangkok on the globe starts the descent.
    m.on('click', (e) => {
      if (started.current) return
      const p = m.project(BANGKOK), d = Math.hypot(p.x - e.point.x, p.y - e.point.y)
      if (d < 40) start()
    })
    return () => { window.removeEventListener('resize', onResize); cancelAnimationFrame(raf); cancelAnimationFrame(landing.current); for (const t of timers.current) clearTimeout(t); m.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // During the descent a click (or any key but Tab and Esc) runs the rest of it three times faster; Esc skips it.
  useEffect(() => {
    if (phase !== 'descent') return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(250); else if (e.key !== 'Tab') faster() }
    const t = window.setTimeout(() => { window.addEventListener('pointerdown', faster, true); window.addEventListener('keydown', key, true) }, 0)
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', faster, true); window.removeEventListener('keydown', key, true) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  return (
    <div className={`intro${fading ? ' fading' : ''}`} data-intro={phase} aria-label="Opening: a globe descending to Bangkok">
      <div ref={el} className="intro-map" />
      {phase === 'globe' && (
        <div id="intro" role="dialog" aria-label="Buildable Bangkok">
          <b>Buildable Bangkok · 1.0</b>
          <h1>What can be built on a plot, and why.</h1>
          <p>Draw a plot on the map. The building rules are applied in front of you, one at a time.</p>
          <button id="go" type="button" onClick={start} autoFocus>Start in Bangkok</button>
        </div>
      )}
      {phase !== 'globe' && stop && arrived && (
        <div id="cap" className="glass cap-in" data-cap aria-live="polite">
          <div id="capT">{stop.title}</div><div id="capS">{stop.headline}</div><div id="capX">{stop.caption}</div>
        </div>
      )}
      {phase === 'descent' && <button type="button" id="skip-intro" className="tb glass" onClick={() => finish(250)}>Skip intro</button>}
    </div>
  )
}
