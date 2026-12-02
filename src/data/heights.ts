// Bundled surrounding-building heights for the demo area (D11).
// Built offline by scripts/data/make_heights.py from OpenStreetMap.
//
// Join with the map tiles: OpenFreeMap z14 tiles merge every building with
// the same render_height into one MultiPolygon, and the feature id is only
// one member's OSM id x10 plus a type digit. So ids cannot be joined. Each
// entry in data/heights.json is keyed by a representative point inside its
// OSM footprint ("lng,lat", 6 dp). heightFor() takes one tile polygon, finds
// the entries whose point lies inside it, and picks the one whose footprint
// area is closest to the polygon's own area (handles merged blocks and
// building:part polygons). The map layer should split tile MultiPolygons into
// one feature per part before calling heightFor; given a MultiPolygon it
// judges the largest part only.
//
// No match: the tile's render_height, else DEFAULT_HEIGHT_M; both estimated.
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import raw from '../../data/heights.json?raw';
import { type LngLat, pointInPolygon, ringAreaM2 } from './geo';

export type HeightSource = 'osm-height' | 'osm-levels' | 'overture' | 'other';

export interface HeightEntry {
  id: string; // OSM id, e.g. "way/340724920"
  h: number; // metres
  s: HeightSource;
  a: number; // OSM footprint area, m2
  n?: string; // name, when tagged
}

export interface HeightResult {
  height: number;
  /** true when the height did not come from a source tag (tile default or app default). */
  estimated: boolean;
  source: HeightSource | 'tile' | 'default';
  osmId?: string;
}

/** Storey-less fallback: about three floors. */
export const DEFAULT_HEIGHT_M = 9;
/** Factor used by the prep script for building:levels. */
export const LEVEL_M = 3.2;

const CELL = 0.001; // degrees, ~110 m

interface Indexed extends HeightEntry {
  p: LngLat;
}

export interface HeightIndex {
  heightFor(feature: Feature<Polygon | MultiPolygon>): HeightResult;
  size: number;
}

export function createHeightIndex(buildings: Record<string, HeightEntry>): HeightIndex {
  const grid = new Map<string, Indexed[]>();
  for (const [key, e] of Object.entries(buildings)) {
    const [lng, lat] = key.split(',').map(Number);
    const k = `${Math.floor(lng / CELL)}:${Math.floor(lat / CELL)}`;
    const cell = grid.get(k) ?? [];
    cell.push({ ...e, p: [lng, lat] });
    grid.set(k, cell);
  }

  function match(rings: LngLat[][]): Indexed | null {
    const outer = rings[0];
    if (!outer || outer.length < 3) return null;
    const xs = outer.map((p) => p[0]);
    const ys = outer.map((p) => p[1]);
    const area = ringAreaM2(outer) || 1;
    let best: Indexed | null = null;
    let bestScore = Infinity;
    for (let gx = Math.floor(Math.min(...xs) / CELL); gx <= Math.floor(Math.max(...xs) / CELL); gx++) {
      for (let gy = Math.floor(Math.min(...ys) / CELL); gy <= Math.floor(Math.max(...ys) / CELL); gy++) {
        for (const e of grid.get(`${gx}:${gy}`) ?? []) {
          if (!pointInPolygon(e.p, rings)) continue;
          const score = Math.abs(Math.log(Math.max(e.a, 1) / area));
          if (score < bestScore) {
            best = e;
            bestScore = score;
          }
        }
      }
    }
    return best;
  }

  function heightFor(feature: Feature<Polygon | MultiPolygon>): HeightResult {
    const g = feature.geometry;
    let rings: LngLat[][];
    if (g.type === 'Polygon') rings = g.coordinates as LngLat[][];
    else {
      const parts = g.coordinates as LngLat[][][];
      rings = parts.reduce((a, b) => (ringAreaM2(b[0]) > ringAreaM2(a[0]) ? b : a), parts[0] ?? []);
    }
    const hit = match(rings);
    if (hit) return { height: hit.h, estimated: false, source: hit.s, osmId: hit.id };
    const rh = feature.properties?.render_height;
    if (typeof rh === 'number' && rh > 0) return { height: rh, estimated: true, source: 'tile' };
    return { height: DEFAULT_HEIGHT_M, estimated: true, source: 'default' };
  }

  return { heightFor, size: Object.keys(buildings).length };
}

let bundled: HeightIndex | null = null;
/** Index over data/heights.json, built on first use. */
export function bundledHeights(): HeightIndex {
  if (!bundled) bundled = createHeightIndex((JSON.parse(raw) as { buildings: Record<string, HeightEntry> }).buildings);
  return bundled;
}

/** Height for one tile building polygon (see the join note at the top). */
export function heightFor(feature: Feature<Polygon | MultiPolygon>): HeightResult {
  return bundledHeights().heightFor(feature);
}
