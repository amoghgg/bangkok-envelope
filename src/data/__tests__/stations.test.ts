import { describe, expect, it } from 'vitest';
import { nearestStation, nearestStationDistance, stationFeatures } from '../stations';
import type { LngLat } from '../geo';

function square(lat: number, lng: number, half = 0.0001): LngLat[] {
  return [
    [lng - half, lat - half],
    [lng + half, lat - half],
    [lng + half, lat + half],
    [lng - half, lat + half],
  ];
}

describe('bundled stations', () => {
  it('has the BTS, MRT and ARL stations of the demo area', () => {
    const names = stationFeatures()
      .filter((f) => f.properties.kind === 'station')
      .map((f) => `${f.properties.network} ${f.properties.name_en}`);
    for (const n of ['BTS Asok', 'BTS Phrom Phong', 'BTS Thong Lo', 'BTS Nana', 'MRT Sukhumvit', 'MRT Queen Sirikit National Convention Centre', 'ARL Makkasan']) {
      expect(names).toContain(n);
    }
  });
});

describe('nearestStationDistance', () => {
  it('is 0 for a plot over the Phrom Phong platform', () => {
    expect(nearestStationDistance(square(13.7305, 100.5697))).toBe(0);
  });

  it('Sukhumvit Soi 39 at 13.7400,100.5735 is about 1 km from Phrom Phong', () => {
    const d = nearestStationDistance(square(13.74, 100.5735));
    expect(d).toBeGreaterThan(900);
    expect(d).toBeLessThan(1250);
    expect(nearestStation(square(13.74, 100.5735))?.name_en).toBe('Phrom Phong');
  });

  it('measures to the platform edge, not the station point', () => {
    // 150 m north of the Phrom Phong node: the platform runs east-west along
    // Sukhumvit, so the edge distance is smaller than the point distance.
    const plot = square(13.7305 + 0.00135, 100.5697, 0.00005);
    const d = nearestStationDistance(plot);
    expect(d).toBeGreaterThan(100);
    expect(d).toBeLessThan(150);
  });

  it('a plot 30 m wide, 400 m from a point, is under 500 m', () => {
    const d = nearestStationDistance(square(13.7333, 100.5604 + 0.0037)); // east of Asok along Sukhumvit
    expect(d).toBeLessThan(500);
  });
});
