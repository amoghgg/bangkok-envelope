"""Build data/heights.json: known building heights for the demo bbox.

Usage:
  python3 -I scripts/data/make_heights.py <osm_buildings.json> <out heights.json> [overture.jsonl]

Inputs: Overpass JSON from fetch_osm_buildings.py; optional Overture rows from
fetch_overture_buildings.py.

Why keyed by a point, not an OSM id: OpenFreeMap z14 tiles merge all
buildings with the same render_height into one MultiPolygon whose feature id
is just one member's OSM id x10 (+type digit). So the app cannot look up a
tile building by id. Each entry is keyed by a representative point inside the
OSM footprint (shapely point_on_surface, rounded to 6 decimals, "lng,lat");
the app finds the entries whose point falls inside a tile polygon part.

Height per entry (source):
  osm-height  OSM `height` tag (metres; "m" suffix stripped; feet ignored)
  osm-levels  OSM `building:levels` x LEVEL_M (no roof allowance)
  overture    Overture `height` (non-OSM source) for an OSM building that has
              neither tag; joined by Overture point_on_surface inside the OSM
              footprint. Overture num_floors is used x LEVEL_M if no height.
A building whose tags are missing but whose building:part children carry
height/levels gets the max of the parts (source of that part).
"""
import json
import re
import sys

from shapely import wkt as shp_wkt
from shapely.geometry import Polygon, shape
from shapely.ops import unary_union
from shapely.strtree import STRtree

LEVEL_M = 3.2
BBOX = (100.550, 13.715, 100.595, 13.755)


def parse_height(v):
    if v is None:
        return None
    s = v.strip().lower().replace(",", ".")
    if "ft" in s or "'" in s:
        return None
    m = re.match(r"^([0-9]+(?:\.[0-9]+)?)\s*(m|meter|meters)?$", s)
    if not m:
        return None
    h = float(m.group(1))
    return h if 2 <= h <= 400 else None


def parse_levels(v):
    if v is None:
        return None
    m = re.match(r"^\s*([0-9]+(?:\.[0-9]+)?)\s*$", v)
    if not m:
        return None
    n = float(m.group(1))
    return n if 1 <= n <= 120 else None


def tag_height(t):
    h = parse_height(t.get("height"))
    if h:
        return h, "osm-height"
    n = parse_levels(t.get("building:levels"))
    if n:
        return round(n * LEVEL_M, 1), "osm-levels"
    return None, None


def geom_of(e):
    if e["type"] == "way":
        pts = [(p["lon"], p["lat"]) for p in e.get("geometry", [])]
        if len(pts) < 4:
            return None
        g = Polygon(pts)
        return g if g.is_valid else g.buffer(0)
    polys = []
    for m in e.get("members", []):
        if m.get("role") == "outer" and m.get("geometry"):
            pts = [(p["lon"], p["lat"]) for p in m["geometry"]]
            if len(pts) >= 4 and pts[0] == pts[-1]:
                polys.append(Polygon(pts).buffer(0))
    return unary_union(polys) if polys else None


def area_m2(g):
    c = g.centroid
    import math
    kx = 111_320 * math.cos(math.radians(c.y))
    return g.area * kx * 110_574


def main(src, dst, ovt=None):
    d = json.load(open(src, encoding="utf-8"))
    buildings, parts = [], []
    for e in d["elements"]:
        t = e.get("tags", {})
        g = geom_of(e)
        if g is None or g.is_empty:
            continue
        rec = {"id": f"{e['type']}/{e['id']}", "g": g, "tags": t}
        if "building" in t:
            buildings.append(rec)
        elif "building:part" in t:
            parts.append(rec)
    for b in buildings:
        b["h"], b["s"] = tag_height(b["tags"])
    # parts -> parent max
    tree = STRtree([b["g"] for b in buildings])
    n_from_parts = 0
    for p in parts:
        ph, ps = tag_height(p["tags"])
        if not ph:
            continue
        pt = p["g"].representative_point()
        for i in tree.query(pt, predicate="within"):
            b = buildings[i]
            if b["s"] is None or b.get("from_part"):
                if b["h"] is None or ph > b["h"]:
                    if b["h"] is None:
                        n_from_parts += 1
                    b["h"], b["s"], b["from_part"] = ph, ps, True
    stats = {"osm_buildings": len(buildings), "osm_parts": len(parts), "filled_from_parts": n_from_parts}

    n_ovt = 0
    if ovt:
        for line in open(ovt, encoding="utf-8"):
            r = json.loads(line)
            srcs = {s.get("dataset") for s in (r.get("sources") or [])}
            h = r.get("height")
            if not h and r.get("num_floors"):
                h = r["num_floors"] * LEVEL_M
            if not h or not (2 <= h <= 400):
                continue
            if srcs == {"OpenStreetMap"}:
                continue  # same data we already read from OSM
            pt = shp_wkt.loads(r["wkt"]).representative_point()
            for i in tree.query(pt, predicate="within"):
                b = buildings[i]
                if b["h"] is None:
                    b["h"], b["s"], b["ovt"] = round(h, 1), "overture", r["id"]
                    n_ovt += 1
                break
    stats["filled_from_overture"] = n_ovt

    out = {}
    for b in buildings:
        if b["h"] is None:
            continue
        rp = b["g"].representative_point()
        key = f"{rp.x:.6f},{rp.y:.6f}"
        e = {"id": b["id"], "h": round(b["h"], 1), "s": b["s"], "a": round(area_m2(b["g"]))}
        if b["tags"].get("name:en") or b["tags"].get("name"):
            e["n"] = b["tags"].get("name:en") or b["tags"].get("name")
        out[key] = e
    stats["with_height"] = len(out)
    res = {
        "meta": {
            "bbox": list(BBOX),
            "level_m": LEVEL_M,
            "key": "representative point inside the OSM footprint, 'lng,lat' 6 dp",
            "fields": {"id": "OSM id", "h": "height m", "s": "source", "a": "footprint m2", "n": "name"},
            "sources": "OpenStreetMap (ODbL)" + (", Overture Maps buildings (ODbL)" if ovt else ""),
            "stats": stats,
        },
        "buildings": out,
    }
    with open(dst, "w", encoding="utf-8") as fh:
        json.dump(res, fh, ensure_ascii=False, separators=(",", ":"))
    print(json.dumps(stats))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
