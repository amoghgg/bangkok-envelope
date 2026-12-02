import { describe, expect, it } from 'vitest';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { createHeightIndex, DEFAULT_HEIGHT_M, heightFor } from '../heights';
import type { LngLat } from '../geo';

function sq(lng: number, lat: number, half: number): LngLat[] {
  return [
    [lng - half, lat - half],
    [lng + half, lat - half],
    [lng + half, lat + half],
    [lng - half, lat + half],
    [lng - half, lat - half],
  ];
}
function poly(rings: LngLat[][], props: Record<string, unknown> = {}): Feature<Polygon> {
  return { type: 'Feature', properties: props, geometry: { type: 'Polygon', coordinates: rings } };
}

describe('heightFor with the bundled file', () => {
  it('finds Liberty Park 1 (OSM height 102 m) from a tile polygon around its footprint', () => {
    // Key point of way/340724920 is 100.564906,13.741582.
    const r = heightFor(poly([sq(100.564906, 13.741582, 0.00012)], { render_height: 40 }));
    expect(r).toMatchObject({ height: 102, estimated: false, source: 'osm-height', osmId: 'way/340724920' });
  });

  it('falls back to the tile render_height, marked estimated', () => {
    const r = heightFor(poly([sq(100.58, 13.75, 0.00001)], { render_height: 14 }));
    expect(r).toEqual({ height: 14, estimated: true, source: 'tile' });
  });

  it('falls back to the default height when the tile has none, marked estimated', () => {
    const r = heightFor(poly([sq(100.4, 13.6, 0.0001)]));
    expect(r).toEqual({ height: DEFAULT_HEIGHT_M, estimated: true, source: 'default' });
  });
});

describe('heightFor matching rules (synthetic index)', () => {
  // ~11 m squares: area ~ (0.0001 deg)^2 ~ 11.1 x 10.8 m = 120 m2
  const idx = createHeightIndex({
    '100.5000,13.7000': { id: 'way/1', h: 30, s: 'osm-height', a: 120 },
    '100.5004,13.7000': { id: 'way/2', h: 90, s: 'osm-levels', a: 2000 },
  });

  it('ignores points that fall in a hole', () => {
    const outer = sq(100.5, 13.7, 0.0002);
    const hole = sq(100.5, 13.7, 0.00005);
    expect(idx.heightFor(poly([outer, hole])).source).toBe('default');
  });

  it('a merged polygon holding two buildings takes the one whose footprint area is closest', () => {
    // 0.0004 x 0.0008 deg box ~ 44 x 89 m ~ 3,900 m2: closer to way/2 (2,000) than way/1 (120)
    const ring: LngLat[] = [
      [100.4998, 13.6998],
      [100.5006, 13.6998],
      [100.5006, 13.7002],
      [100.4998, 13.7002],
    ];
    expect(idx.heightFor(poly([ring]))).toMatchObject({ height: 90, osmId: 'way/2', estimated: false });
  });

  it('a MultiPolygon is judged by its largest part', () => {
    const f: Feature<MultiPolygon> = {
      type: 'Feature',
      properties: { render_height: 5 },
      geometry: { type: 'MultiPolygon', coordinates: [[sq(100.6, 13.6, 0.00001)], [sq(100.5, 13.7, 0.00006)]] },
    };
    expect(idx.heightFor(f)).toMatchObject({ height: 30, osmId: 'way/1' });
  });

  it('levels-derived heights are not flagged estimated but keep their source', () => {
    expect(idx.heightFor(poly([sq(100.5004, 13.7, 0.0002)]))).toMatchObject({ source: 'osm-levels', estimated: false });
  });
});
