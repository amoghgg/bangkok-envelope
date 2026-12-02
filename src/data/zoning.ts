// Bundled BMA 2556 (CP2556) zoning slice for the demo area (D12).
// Source and licence note: data/SOURCES.md. Outside the slice bbox every
// lookup returns null / [] and the caller must treat zone as unknown (manual).
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import raw from '../../data/zoning-demo.geojson?raw';
import { type LngLat, openRing, pointInPolygon, pointInRing } from './geo';

export interface ZoneProps {
  zone: string; // e.g. "ย.10"
  category: string | null;
}
type ZoneFeature = Feature<Polygon | MultiPolygon, ZoneProps>;

/** Slice bbox [west, south, east, north]. Zones are only known inside it. */
export const ZONING_BBOX: [number, number, number, number] = [100.55, 13.715, 100.595, 13.755];

let cache: ZoneFeature[] | null = null;
export function zoningFeatures(): ZoneFeature[] {
  if (!cache) cache = (JSON.parse(raw) as FeatureCollection<Polygon | MultiPolygon, ZoneProps>).features;
  return cache;
}

function polygonsOf(f: ZoneFeature): LngLat[][][] {
  const g = f.geometry;
  return (g.type === 'Polygon' ? [g.coordinates] : g.coordinates) as LngLat[][][];
}

function zoneAtIn(p: LngLat, features: ZoneFeature[]): string | null {
  for (const f of features) if (polygonsOf(f).some((poly) => pointInPolygon(p, poly))) return f.properties.zone;
  return null;
}

/** Zone id at a [lng, lat] point, or null when outside the bundled slice. */
export function zoneAt(p: LngLat): string | null {
  return zoneAtIn(p, zoningFeatures());
}

function segIntersects(a: LngLat, b: LngLat, c: LngLat, d: LngLat): boolean {
  const o = (p: LngLat, q: LngLat, r: LngLat) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/**
 * Distinct zone ids that a plot ring ([lng, lat], open or closed) overlaps.
 * More than one id means the plot straddles a zone line. A zone counts when
 * it contains a plot vertex or the plot centroid, when a zone vertex lies in
 * the plot, or when a zone edge crosses a plot edge. Order: by first hit
 * (vertices first), so a single-zone plot gives one id.
 */
export function zonesForPolygon(ring: LngLat[]): string[] {
  const plot = openRing(ring);
  const out: string[] = [];
  const add = (z: string) => {
    if (!out.includes(z)) out.push(z);
  };
  const feats = zoningFeatures();
  const cx = plot.reduce((s, p) => s + p[0], 0) / plot.length;
  const cy = plot.reduce((s, p) => s + p[1], 0) / plot.length;
  for (const p of [...plot, [cx, cy] as LngLat]) {
    const z = zoneAtIn(p, feats);
    if (z) add(z);
  }
  const minX = Math.min(...plot.map((p) => p[0])), maxX = Math.max(...plot.map((p) => p[0]));
  const minY = Math.min(...plot.map((p) => p[1])), maxY = Math.max(...plot.map((p) => p[1]));
  for (const f of feats) {
    if (out.includes(f.properties.zone)) continue;
    hit: for (const poly of polygonsOf(f)) {
      for (const r of poly) {
        const zr = openRing(r);
        for (let i = 0; i < zr.length; i++) {
          const a = zr[i], b = zr[(i + 1) % zr.length];
          if (Math.max(a[0], b[0]) < minX || Math.min(a[0], b[0]) > maxX) continue;
          if (Math.max(a[1], b[1]) < minY || Math.min(a[1], b[1]) > maxY) continue;
          if (pointInRing(a, plot)) { add(f.properties.zone); break hit; }
          for (let j = 0; j < plot.length; j++) {
            if (segIntersects(a, b, plot[j], plot[(j + 1) % plot.length])) { add(f.properties.zone); break hit; }
          }
        }
      }
    }
  }
  return out;
}
