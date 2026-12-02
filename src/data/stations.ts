// Bundled mass-transit stations (BTS Sukhumvit line, MRT Blue line, Airport
// Rail Link) for the ย.10 station exemption (CP2556 ข้อ 17 (8), (10); the
// 500 m is measured from the station surroundings, ข้อ 37). Built offline by
// scripts/data/make_stations.py from OpenStreetMap (ODbL).
//
// Each station has its OSM node and, for elevated BTS/ARL stations, its
// platform polygons. Distance is the minimum over all of them, so for BTS/ARL
// it is in effect to the platform edge. MRT stations are underground and have
// only the OSM node (station centre), so for MRT the figure is conservative.
import type { Feature, FeatureCollection, LineString, Point, Polygon } from 'geojson';
import raw from '../../data/stations.geojson?raw';
import { distanceRingTo, type LngLat } from './geo';

export interface StationProps {
  kind: 'station' | 'platform';
  name_en: string;
  name_th: string;
  network: 'BTS' | 'MRT' | 'ARL';
  /** OSM id of the station node this feature belongs to, e.g. "node/5391626093". */
  station: string;
}
export type StationFeature = Feature<Point | LineString | Polygon, StationProps>;

let cache: StationFeature[] | null = null;
export function stationFeatures(): StationFeature[] {
  if (!cache) cache = (JSON.parse(raw) as FeatureCollection<Point | LineString | Polygon, StationProps>).features;
  return cache;
}

export interface NearestStation extends StationProps {
  distanceM: number;
  /** Whether the distance was taken to a platform or to the station node. */
  measuredTo: 'station' | 'platform';
}

function distTo(plot: LngLat[], f: StationFeature): number {
  const g = f.geometry;
  if (g.type === 'Point') return distanceRingTo(plot, { kind: 'point', p: g.coordinates as LngLat });
  if (g.type === 'LineString') return distanceRingTo(plot, { kind: 'line', path: g.coordinates as LngLat[] });
  return distanceRingTo(plot, { kind: 'polygon', ring: g.coordinates[0] as LngLat[] });
}

/** Nearest station to a plot ring ([lng, lat]); null if no station is bundled. */
export function nearestStation(ring: LngLat[]): NearestStation | null {
  let best: NearestStation | null = null;
  for (const f of stationFeatures()) {
    const d = distTo(ring, f);
    if (!best || d < best.distanceM) best = { ...f.properties, distanceM: d, measuredTo: f.properties.kind };
  }
  return best;
}

/**
 * Distance in metres from the plot polygon to the nearest station, measured
 * as rules.json parameter stationDistanceTo says: 'nearestPlatform' = the
 * nearest of platforms and station nodes; 'stationPoint' = station nodes only.
 */
export function nearestStationDistance(ring: LngLat[], to: 'nearestPlatform' | 'stationPoint' = 'nearestPlatform'): number {
  if (to === 'nearestPlatform') return nearestStation(ring)?.distanceM ?? Infinity;
  let best = Infinity;
  for (const f of stationFeatures()) if (f.properties.kind === 'station') best = Math.min(best, distTo(ring, f));
  return best;
}
