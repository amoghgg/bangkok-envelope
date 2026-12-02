// Writes fixtures/output.caseA.json and output.caseB.json from hand-computed numbers
// (arithmetic in src/engine/__tests__/cases.notes.md, section "Fixtures").
const fs = require('fs');
const out = process.argv[2];
const ORIGIN = [100.5735, 13.74];
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const stack = (ring, n, fh) => Array.from({ length: n }, (_, k) => ({ ring, z0: k * fh, z1: (k + 1) * fh }));
// Extruded strip: columns at y stations, top z per station, rectangle x0..x1.
function mesh(x0, x1, ys, zs) {
  const P = [], I = [];
  const v = (x, y, z) => (P.push(x, y, z), P.length / 3 - 1);
  const bl = [], br = [], tl = [], tr = [];
  ys.forEach((y, i) => { bl.push(v(x0, y, 0)); br.push(v(x1, y, 0)); tl.push(v(x0, y, zs[i])); tr.push(v(x1, y, zs[i])); });
  const q = (a, b, c, d) => I.push(a, b, c, a, c, d);
  for (let i = 0; i < ys.length - 1; i++) {
    q(bl[i], bl[i + 1], br[i + 1], br[i]);   // bottom
    q(tl[i], tr[i], tr[i + 1], tl[i + 1]);   // top
    q(bl[i], tl[i], tl[i + 1], bl[i + 1]);   // left wall
    q(br[i], br[i + 1], tr[i + 1], tr[i]);   // right wall
  }
  const n = ys.length - 1;
  q(bl[0], br[0], tr[0], tl[0]);             // front wall
  q(bl[n], tl[n], tr[n], br[n]);             // rear wall
  return { positions: P, indices: I };
}
const C = (ruleId, label, status, measured, limit, unit, compare, source) => ({ ruleId, label, status, measured, limit, unit, compare, source });
const manual = (ruleId, label, unit, compare, source) => C(ruleId, label, 'manual', null, null, unit, compare, source);
const R = (ruleId, name, value, unit, formula, source, ruleStatus, note) => Object.assign({ ruleId, name, value, unit, formula, source, ruleStatus, active: true }, note ? { note } : {});

// ---------- Case A: 40 x 60 plot, 12 m road, condo ----------
function largeChecks({ plate, rear, height, gfa, open, planted, spaces }) {
  return [
    C('R-55-cl41', 'Road setback', 'pass', 6, 1.2, 'm', '>=', 'MR55 ข้อ 41'),
    C('R-33-cl4', 'Clearance from every boundary (incl. basement)', 'pass', 6, 6, 'm', '>=', 'MR33 ข้อ 4'),
    C('BMA-55', 'Clear space all round above 15 m', 'pass', 6, 2, 'm', '>=', 'BMA 2544 ข้อ 55'),
    C('R-55-cl44', 'Under the height line (front face)', 'pass', height, 36, 'm', '<=', 'MR55 ข้อ 44'),
    C('R-33-road', 'Road width for the class (frontage 40 m >= 12 m)', 'pass', 12, 10, 'm', '>=', 'MR33 ข้อ 2'),
    manual('R-33-onward', 'Road runs on to a road of the same width class', '', '>=', 'MR33 ข้อ 2'),
    manual('R-33-strip', '12 m strip from road to building', 'm', '>=', 'MR33 ข้อ 2 ¶3'),
    manual('R-33-cl3', '6 m fire road round the building', 'm', '>=', 'MR33 ข้อ 3'),
    manual('R-33-2021', 'Fire-engine pad 3 x 10 m and ambulance bay 2.4 x 7 m', 'm', '>=', 'MR33 ข้อ 29/1'),
    C('R-33-roof', '10 x 10 m roof deck (shorter side of top plate)', 'pass', 28, 10, 'm', '>=', 'MR33 ข้อ 29'),
    C('Z10-FAR', 'Floor area within FAR', 'pass', gfa, 19200, 'm2', '<=', 'CP2556 ข้อ 17'),
    C('Z10-OSR', 'Open space >= 4% of floor area', 'pass', open, +(0.04 * gfa).toFixed(2), 'm2', '>=', 'CP2556 ข้อ 17'),
    C('Z10-PLANTED', 'Planted ground >= half the required open space', 'pass', planted, +(0.02 * gfa).toFixed(2), 'm2', '>=', 'CP2556 ข้อ 17'),
    C('R-33-cl6', 'Open space >= 30% of plot', 'pass', open, 720, 'm2', '>=', 'MR33 ข้อ 6'),
    C('R-55-cl33', 'Open space >= 30% of largest floor', 'pass', open, +(0.3 * plate).toFixed(2), 'm2', '>=', 'MR55 ข้อ 33'),
    C('BMA-52-1', 'Open space >= 30% of plot (Bangkok)', 'pass', open, 720, 'm2', '>=', 'BMA 2544 ข้อ 52(1)'),
    C('PARK-BMA', 'Parking spaces (per-unit rate needs a unit count)', 'manual', spaces, spaces, 'spaces', '>=', 'BMA 2544 ข้อ 84(16), 84(3)'),
  ];
}
const A = {
  rules: [
    R('Z10-FAR', 'Floor area ratio', 19200, 'm2', '8 x 2,400 m2', 'CP2556 ข้อ 17', 'CHECKED'),
    R('Z10-OSR', 'Open space ratio', 768, 'm2', '4% x 19,200 m2 at full FAR', 'CP2556 ข้อ 17', 'CHECKED'),
    R('Z10-PLANTED', 'Planted share', 384, 'm2', '50% x 768 m2 at full FAR', 'CP2556 ข้อ 17', 'CHECKED'),
    R('R-CLASS-XL', 'Extra-large line', 10000, 'm2', 'FAR allows 19,200 >= 10,000: extra-large designs possible', 'MR33 ข้อ 1', 'CHECKED'),
    R('R-33-road', 'Road wide enough for the class', 10, 'm', 'road 12 m >= 10 m, frontage 40 m >= 12 m', 'MR33 ข้อ 2', 'CHECKED'),
    R('R-33-cl4', 'Clearance from every boundary', 6, 'm', '6 m all round, basement included', 'MR33 ข้อ 4', 'CHECKED'),
    R('R-55-cl41', 'Road setback', 1.2, 'm', '12 m road: 12 / 10 from the boundary', 'MR55 ข้อ 41', 'CHECKED'),
    R('R-55-cl44', 'Height against road width', 36, 'm', '2 x (12 + 6) at the large-regime front face', 'MR55 ข้อ 44', 'CHECKED'),
    R('R-33-cl6', 'Open space, share of plot', 720, 'm2', '30% x 2,400 m2', 'MR33 ข้อ 6', 'CHECKED'),
    R('BMA-52-1', 'Bangkok residential open space', 720, 'm2', '30% x 2,400 m2', 'BMA 2544 ข้อ 52(1)', 'MEDIUM'),
    R('PARK-BMA', 'Parking', 130, 'spaces', 'at full FAR, parking inside: flats 15,560 m2 / 120 -> 130 spaces, 3,640 m2', 'BMA 2544 ข้อ 84(16)', 'MEDIUM'),
    R('EIA-FLAG', 'EIA likely required', null, '', 'floor area >= 4,000 m2', 'ONEP notification (No. 2) 2561', 'MEDIUM', 'Informational.'),
  ],
  footprint: rect(-14, -24, 14, 24),
  mesh: mesh(-14, 14, [-24, 24], [36, 132]),
  capacity: { byEnvelope: 36960, byFar: 19200, byClass: null, binding: 'FAR' },
  designs: [
    {
      id: 'A', goal: 'Most floor area',
      floors: stack(rect(-14, -24, 14, 17.5), 11, 3), regime: 'large', cls: { highRise: true, extraLarge: true },
      gfa: 12782, height: 34.5, openGround: 1238, plantedGround: 260, parking: { spaces: 87, area: 2436 },
      checks: largeChecks({ plate: 1162, height: 34.5, gfa: 12782, open: 1238, planted: 260, spaces: 87 }),
    },
    {
      id: 'B', goal: "Most planted ground within 10% of A's floor area",
      floors: stack(rect(-14, -24, 14, 14), 11, 3), regime: 'large', cls: { highRise: true, extraLarge: true },
      gfa: 11704, height: 34.5, openGround: 1336, plantedGround: 400, parking: { spaces: 79, area: 2212 },
      checks: largeChecks({ plate: 1064, height: 34.5, gfa: 11704, open: 1336, planted: 400, spaces: 79 }),
    },
  ],
  requestId: 0, origin: ORIGIN, error: null,
};

// ---------- Case B: same plot, 8 m road, condo ----------
function smallChecks({ plate, front, hLimit, height, gfa, open, spaces }) {
  return [
    C('R-CLASS-HIGH', 'Under 23 m (road under 10 m)', 'pass', height, 23, 'm', '<', 'MR33 ข้อ 1, ข้อ 2'),
    C('R-CLASS-XL', 'Under 10,000 m2 (road under 10 m)', 'pass', gfa, 10000, 'm2', '<', 'MR33 ข้อ 1, ข้อ 2'),
    C('R-55-cl41', 'Road setback', 'pass', front, 2, 'm', '>=', 'MR55 ข้อ 41'),
    C('BMA-55', 'Clear space all round above 15 m', 'pass', 2, 2, 'm', '>=', 'BMA 2544 ข้อ 55'),
    C('R-SMALL-SIDE', 'Side and rear distance', 'pass', 3, 3, 'm', '>=', 'MR55 ข้อ 50 / BMA ข้อ 54 (assumed)'),
    C('R-55-cl44', 'Under the height line (front face)', 'pass', height, hLimit, 'm', '<=', 'MR55 ข้อ 44'),
    C('Z10-FAR', 'Floor area within FAR', 'pass', gfa, 19200, 'm2', '<=', 'CP2556 ข้อ 17'),
    C('Z10-OSR', 'Open space >= 4% of floor area', 'pass', open, +(0.04 * gfa).toFixed(2), 'm2', '>=', 'CP2556 ข้อ 17'),
    C('Z10-PLANTED', 'Planted ground >= half the required open space', 'pass', open, +(0.02 * gfa).toFixed(2), 'm2', '>=', 'CP2556 ข้อ 17'),
    C('R-55-cl33', 'Open space >= 30% of largest floor', 'pass', open, +(0.3 * plate).toFixed(2), 'm2', '>=', 'MR55 ข้อ 33'),
    C('BMA-52-1', 'Open space >= 30% of plot (Bangkok)', 'pass', open, 720, 'm2', '>=', 'BMA 2544 ข้อ 52(1)'),
    C('PARK-BMA', 'Parking spaces, inside the building (per-unit rate needs a unit count)', 'manual', spaces, spaces, 'spaces', '>=', 'BMA 2544 ข้อ 84(16), 84(3)'),
  ];
}
const B = {
  rules: [
    R('Z10-FAR', 'Floor area ratio', 19200, 'm2', '8 x 2,400 m2 (not the binding limit here)', 'CP2556 ข้อ 17', 'CHECKED'),
    R('R-33-road', 'Road wide enough for the class', 10, 'm', 'road 8 m < 10 m', 'MR33 ข้อ 2', 'CHECKED', 'Large regime skipped: on this road the building must stay under 23 m and under 10,000 m2.'),
    R('R-CLASS-XL', 'Extra-large line', 9999, 'm2', 'under 10,000 m2: the road, not FAR, is the limit', 'MR33 ข้อ 1, ข้อ 2', 'CHECKED'),
    R('R-CLASS-HIGH', 'High-rise line', 23, 'm', 'under 23 m to the highest part, overrun 1.5 m counted', 'MR33 ข้อ 1; MR55 ข้อ 44', 'CHECKED'),
    R('R-55-cl41', 'Road setback', 2, 'm', '6 m from centreline - 8 / 2', 'MR55 ข้อ 41', 'CHECKED'),
    R('R-55-cl44', 'Height against road width', 20, 'm', '2 x (8 + 2) at 2 m back', 'MR55 ข้อ 44', 'CHECKED'),
    R('R-SMALL-SIDE', 'Side and rear distance', 3, 'm', '3 m on every non-road edge', 'MR55 ข้อ 50 / BMA ข้อ 54', 'ASSUMED'),
    R('BMA-52-1', 'Bangkok residential open space', 720, 'm2', '30% x 2,400 m2: plate <= 1,680 m2', 'BMA 2544 ข้อ 52(1)', 'MEDIUM'),
    R('PARK-BMA', 'Parking', 68, 'spaces', 'parking inside, under the class line: flats 8,095 m2 / 120 -> 68 spaces, 1,904 m2; total 9,999 m2', 'BMA 2544 ข้อ 84(16)', 'MEDIUM'),
    R('EIA-FLAG', 'EIA likely required', null, '', 'floor area >= 4,000 m2', 'ONEP notification (No. 2) 2561', 'MEDIUM', 'Informational.'),
  ],
  footprint: rect(-17, -28, 17, 27),
  mesh: mesh(-17, 17, [-28, -26.5, 27], [20, 23, 23]),
  capacity: { byEnvelope: 11760, byFar: 19200, byClass: 9999, binding: 'class' },
  designs: [
    {
      id: 'A', goal: 'Most floor area',
      floors: stack(rect(-17, -28, 17, 21), 6, 3), regime: 'small', cls: { highRise: false, extraLarge: false },
      gfa: 9996, height: 19.5, openGround: 734, plantedGround: 734, parking: { spaces: 68, area: 1904 },
      checks: smallChecks({ plate: 1666, front: 2, hLimit: 20, height: 19.5, gfa: 9996, open: 734, spaces: 68 }),
    },
    {
      id: 'B', goal: "Most planted ground within 10% of A's floor area",
      floors: stack(rect(-17, -26.5, 17, 11.5), 7, 3), regime: 'small', cls: { highRise: false, extraLarge: false },
      gfa: 9044, height: 22.5, openGround: 1108, plantedGround: 1108, parking: { spaces: 61, area: 1708 },
      checks: smallChecks({ plate: 1292, front: 3.5, hLimit: 23, height: 22.5, gfa: 9044, open: 1108, spaces: 61 }),
    },
  ],
  requestId: 0, origin: ORIGIN, error: null,
};
fs.writeFileSync(out + '/output.caseA.json', JSON.stringify(A, null, 1) + '\n');
fs.writeFileSync(out + '/output.caseB.json', JSON.stringify(B, null, 1) + '\n');
fs.writeFileSync(out + '/input.cases.json', JSON.stringify({
  about: 'Plot of Cases A and B in lng/lat: the local ring [[-20,-30],[20,-30],[20,30],[-20,30]] placed at origin [100.5735, 13.74] with LLD toLocal scales mLat 110636.94, mLng 108154.27. Front edge is the south edge; road A is 12 m, road B is 8 m, centreline parallel to it.',
  origin: ORIGIN,
  plot: { type: 'Polygon', coordinates: [[[100.57331508, 13.73972884], [100.57368492, 13.73972884], [100.57368492, 13.74027116], [100.57331508, 13.74027116], [100.57331508, 13.73972884]]] },
}, null, 1) + '\n');
