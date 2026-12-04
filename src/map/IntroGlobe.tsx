// Design step 1 (4 Dec): the opening. A satellite globe turns slowly; "Start in Bangkok" (or a click on
// Bangkok) descends in three stops of about 2 s each, then the plan map fades in underneath. Any click or key
// skips to the end. Its own MapLibre map, so the main map below loads its tiles meanwhile and is never touched.
import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import type { Map as MlMap, StyleSpecification } from 'maplibre-gl'
import { INTRO_STOPS, IMAGERY, INTRO_LINE, introTimeline, zoneOutline } from '../ui/intro'
import { camera } from './MapView'

const BANGKOK: [number, number] = [100.52, 13.75]

function style(): StyleSpecification {
  const z = zoneOutline()
  return {
    version: 8,
    projection: { type: 'globe' },
    sources: {
      sat: { type: 'raster', tiles: [...IMAGERY.tiles], tileSize: 256, maxzoom: IMAGERY.maxzoom, attribution: IMAGERY.attribution },
      zone: { type: 'geojson', data: { type: 'FeatureCollection', features: z.features } },
    },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#E4E3DB' } },
      { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-fade-duration': 200 } },
      { id: 'zone-fill', type: 'fill', source: 'zone', paint: { 'fill-color': '#95D7A2', 'fill-opacity': 0 } },
      { id: 'zone-line', type: 'line', source: 'zone', paint: { 'line-color': '#FEFEFE', 'line-width': 2.5, 'line-opacity': 0 } },
    ],
  } as StyleSpecification
}

type Phase = 'globe' | 'descent' | 'fading'

export function IntroGlobe({ onDone }: { onDone: () => void }) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<MlMap | null>(null)
  const [phase, setPhase] = useState<Phase>('globe')
  const [caption, setCaption] = useState<string>(INTRO_LINE)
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

  const start = () => {
    if (started.current || done.current || !map.current) return
    started.current = true
    setPhase('descent')
    const m = map.current
    bkkMarker.current?.remove()
    const tl = introTimeline()
    let t = 0
    INTRO_STOPS.forEach((s, i) => {
      const step = tl.stops[i]
      timers.current.push(window.setTimeout(() => {
        // The street stop lands over the plan map's view at a zoom the satellite imagery can still show
        // (Sentinel-2 is 10 m a pixel); the cross-fade then zooms the rest of the way into the plan map.
        const view = i === INTRO_STOPS.length - 1 ? camera.view() : null
        m.flyTo({ center: view?.center ?? s.center, zoom: s.zoom, pitch: view ? Math.min(view.pitch, s.pitch) : s.pitch, bearing: view?.bearing ?? s.bearing, duration: step.fly, essential: true, curve: 1.3 })
        setCaption(s.caption)
        const show = s.outline ? 0.9 : 0
        m.setPaintProperty('zone-line', 'line-opacity', show)
        m.setPaintProperty('zone-fill', 'fill-opacity', s.outline ? 0.18 : 0)
        if (s.marker) {
          const lab = document.createElement('div')
          lab.className = 'intro-marker'
          lab.innerHTML = `<span class="dot"></span><span class="lbl"></span>`
          lab.querySelector('.lbl')!.textContent = s.marker.label
          timers.current.push(window.setTimeout(() => new maplibregl.Marker({ element: lab, anchor: 'left', offset: [-7, 0] }).setLngLat(s.marker!.at).addTo(m), step.fly * 0.6))
        }
      }, t))
      t += step.fly + (i === INTRO_STOPS.length - 1 ? 0 : step.hold)
    })
    timers.current.push(window.setTimeout(() => finish(tl.fade, true), t + tl.fadeDelay))
  }

  useEffect(() => {
    if (!el.current) return
    const m = new maplibregl.Map({ container: el.current, style: style(), center: [90, 15], zoom: 1.6, attributionControl: false, interactive: true, dragRotate: false, pitchWithRotate: false, fadeDuration: 0 })
    map.current = m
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
        m.jumpTo({ center: [c.lng + dt * 0.004, c.lat] })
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
    const bkk = document.createElement('button')
    bkk.type = 'button'; bkk.className = 'intro-bkk'; bkk.setAttribute('aria-label', 'Bangkok on the globe: click to start here'); bkk.title = 'Bangkok'
    bkk.onclick = (e) => { e.stopPropagation(); start() }
    bkkMarker.current = new maplibregl.Marker({ element: bkk }).setLngLat(BANGKOK).addTo(m)
    return () => { cancelAnimationFrame(raf); for (const t of timers.current) clearTimeout(t); m.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Any click or key during the descent skips straight to the end.
  useEffect(() => {
    if (phase !== 'descent') return
    const skip = () => finish(250)
    const key = (e: KeyboardEvent) => { if (e.key !== 'Tab') skip() }
    const t = window.setTimeout(() => { window.addEventListener('pointerdown', skip, true); window.addEventListener('keydown', key, true) }, 0)
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', skip, true); window.removeEventListener('keydown', key, true) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  return (
    <div className={`intro${fading ? ' fading' : ''}`} data-intro={phase} aria-label="Opening: a globe descending to Bangkok">
      <div ref={el} className="intro-map" />
      <div className="intro-card" role="dialog" aria-live="polite">
        <p className="intro-line">{caption}</p>
        {phase === 'globe' && (
          <div className="intro-actions">
            <button type="button" className="btn primary" onClick={start} autoFocus>Start in Bangkok</button>
            <button type="button" className="btn link" onClick={() => finish(250)}>Skip</button>
          </div>
        )}
        {phase === 'descent' && <p className="intro-hint">Click anywhere or press a key to skip.</p>}
      </div>
    </div>
  )
}
