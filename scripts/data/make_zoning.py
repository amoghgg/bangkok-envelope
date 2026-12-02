"""Cut the demo slice out of the BMA 2556 zoning GeoJSON (third-party extraction).

Usage: python3 -I scripts/data/make_zoning.py <bkk-zoning-current.geojson> data/zoning-demo.geojson
Source: https://raw.githubusercontent.com/Kanesuan/KNS.MAP/main/public/data/bkk-zoning-current.geojson
"""
import json
import sys

from shapely.geometry import box, mapping, shape

BBOX = (100.550, 13.715, 100.595, 13.755)  # lon_min, lat_min, lon_max, lat_max
TOL_DEG = 1.0 / 111_320  # ~1 m


def rnd(coords):
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], 6), round(coords[1], 6)]
    return [rnd(c) for c in coords]


def main(src, dst):
    fc = json.load(open(src, encoding="utf-8"))
    b = box(*BBOX)
    out = []
    for f in fc["features"]:
        g = shape(f["geometry"])
        if not g.intersects(b):
            continue
        s = g.simplify(TOL_DEG, preserve_topology=True)
        gm = mapping(s)
        out.append({
            "type": "Feature",
            "properties": {"zone": f["properties"]["zone"], "category": f["properties"].get("category")},
            "geometry": {"type": gm["type"], "coordinates": rnd(gm["coordinates"])},
        })
    res = {
        "type": "FeatureCollection",
        "name": "bkk-zoning-demo-slice",
        "bbox": list(BBOX),
        "features": out,
    }
    with open(dst, "w", encoding="utf-8") as fh:
        json.dump(res, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(out)} features -> {dst}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
