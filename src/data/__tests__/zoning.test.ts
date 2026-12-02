import { describe, expect, it } from 'vitest';
import { zoneAt, zonesForPolygon } from '../zoning';
import type { LngLat } from '../geo';

/** ~20 m square centred on a lat/lng. */
function square(lat: number, lng: number, half = 0.0001): LngLat[] {
  return [
    [lng - half, lat - half],
    [lng + half, lat - half],
    [lng + half, lat + half],
    [lng - half, lat + half],
    [lng - half, lat - half],
  ];
}

describe('zoneAt (bundled BMA 2556 slice)', () => {
  it.each([
    ['Sukhumvit Soi 31', 13.741, 100.568, 'ย.10'],
    ['Sukhumvit Soi 39', 13.74, 100.5735, 'ย.10'],
    ['BTS Phrom Phong', 13.7305, 100.5697, 'ย.10'],
    ['Asok', 13.737, 100.5604, 'พ.5'],
    ['Sukhumvit Soi 24', 13.7225, 100.569, 'ย.9'],
  ])('%s is %s', (_name, lat, lng, zone) => {
    expect(zoneAt([lng, lat])).toBe(zone);
  });

  it('returns null outside the slice', () => {
    expect(zoneAt([100.4, 13.6])).toBeNull();
  });
});

describe('zonesForPolygon', () => {
  it('a plot inside one zone gives one zone', () => {
    expect(zonesForPolygon(square(13.741, 100.568))).toEqual(['ย.10']);
  });

  it('a plot straddling the ย.10 / พ.5 line gives both zones', () => {
    // Walk east from Asok (พ.5) to Soi 31 (ย.10) and find the boundary.
    let lng = 100.5604;
    while (zoneAt([lng, 13.737]) === 'พ.5' && lng < 100.57) lng += 0.0001;
    expect(zoneAt([lng, 13.737])).not.toBe('พ.5');
    const zones = zonesForPolygon(square(13.737, lng, 0.0004));
    expect(zones.length).toBeGreaterThanOrEqual(2);
    expect(zones).toContain('พ.5');
  });

  it('a plot outside the slice gives an empty list', () => {
    expect(zonesForPolygon(square(13.6, 100.4))).toEqual([]);
  });
});
