"""Build data/stations.geojson: BTS Sukhumvit line, MRT Blue line and Airport Rail Link
stations (points) plus their platforms (lines/polygons) from OpenStreetMap.

One-time offline prep. Step 1 (network): fetch Overpass JSON with --fetch <out.json>.
Step 2: python3 -I scripts/data/make_stations.py <overpass.json> data/stations.geojson

Bbox = demo bbox (13.715-13.755, 100.550-100.595) expanded by ~1 km.
"""
import json
import math
import sys
import urllib.parse
import urllib.request

BBOX = (13.706, 100.5407, 13.764, 100.6043)  # s, w, n, e
QUERY = f"""[out:json][timeout:90];(
node["railway"="station"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
node["public_transport"="station"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
way["railway"="platform"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
way["public_transport"="platform"]["railway"]({BBOX[0]},{BBOX[1]},{BBOX[2]},{BBOX[3]});
);out geom tags;"""

OPERATOR_NETWORK = {
    "ระบบขนส่งมวลชนกรุงเทพ": "BTS",  # BTSC, Sukhumvit line
    "ทางด่วนและรถไฟฟ้ากรุงเทพ": "MRT",  # BEM, MRT Blue line
    "เอเชียเอราวัน": "ARL",  # Asia Era One, Airport Rail Link
}
NAME_NETWORK = {"Ekkamai": "BTS"}  # node carries no operator/network tag
PLATFORM_MAX_M = 100


def fetch(out):
    data = urllib.parse.urlencode({"data": QUERY}).encode()
    req = urllib.request.Request("https://overpass-api.de/api/interpreter", data=data,
                                 headers={"User-Agent": "envelope-data-prep/0.1"})
    with urllib.request.urlopen(req, timeout=180) as r, open(out, "wb") as fh:
        fh.write(r.read())


def network_of(t):
    if t.get("railway") != "station":
        return None  # drops bus depots, the unopened Orange line nodes, Khlong Toei port
    if t.get("operator") == "การรถไฟแห่งประเทศไทย":
        return None  # SRT heavy rail, not mass transit for ข้อ 37 purposes here
    net = t.get("network") or ""
    if net == "ARL":
        return "ARL"
    if net in ("BTS", "Sukhumvit Line"):
        return "BTS"
    if t.get("operator") in OPERATOR_NETWORK:
        return OPERATOR_NETWORK[t["operator"]]
    return NAME_NETWORK.get(t.get("name:en"))


def dist_m(a, b):
    lat = math.radians((a[1] + b[1]) / 2)
    dx = (a[0] - b[0]) * 111_320 * math.cos(lat)
    dy = (a[1] - b[1]) * 110_540
    return math.hypot(dx, dy)


def r6(c):
    return [round(c[0], 6), round(c[1], 6)]


def main(src, dst):
    d = json.load(open(src, encoding="utf-8"))
    stations = []
    for e in d["elements"]:
        if e["type"] != "node":
            continue
        t = e.get("tags", {})
        net = network_of(t)
        if not net:
            continue
        stations.append({
            "type": "Feature",
            "id": f"node/{e['id']}",
            "properties": {"kind": "station", "name_en": t.get("name:en"), "name_th": t.get("name:th") or t.get("name"),
                           "network": net, "station": f"node/{e['id']}"},
            "geometry": {"type": "Point", "coordinates": r6([e["lon"], e["lat"]])},
        })
    platforms = []
    for e in d["elements"]:
        if e["type"] != "way":
            continue
        t = e.get("tags", {})
        if "platform" not in (t.get("railway"), t.get("public_transport")):
            continue
        if t.get("train") == "yes" or t.get("tram") == "yes":
            # Here these are SRT halt platforms (Asok halt, Sukhumvit 71) next to
            # MRT/ARL stations; BTS/MRT/ARL platforms in this bbox carry no mode tag.
            print(f"skip platform way/{e['id']} (train/tram=yes, SRT)")
            continue
        coords = [r6([p["lon"], p["lat"]]) for p in e["geometry"]]
        cx = sum(c[0] for c in coords) / len(coords)
        cy = sum(c[1] for c in coords) / len(coords)
        best = min(stations, key=lambda s: dist_m(s["geometry"]["coordinates"], (cx, cy)))
        dm = dist_m(best["geometry"]["coordinates"], (cx, cy))
        if dm > PLATFORM_MAX_M:
            print(f"skip platform way/{e['id']} ({dm:.0f} m from {best['properties']['name_en']})")
            continue
        closed = len(coords) > 3 and coords[0] == coords[-1]
        geom = {"type": "Polygon", "coordinates": [coords]} if closed else {"type": "LineString", "coordinates": coords}
        platforms.append({
            "type": "Feature",
            "id": f"way/{e['id']}",
            "properties": {"kind": "platform", "name_en": best["properties"]["name_en"],
                           "name_th": best["properties"]["name_th"], "network": best["properties"]["network"],
                           "station": best["id"]},
            "geometry": geom,
        })
        print(f"platform way/{e['id']} -> {best['properties']['name_en']} ({dm:.0f} m, {geom['type']})")
    for s in stations:
        p = s["properties"]
        print("station", s["id"], p["network"], p["name_en"], p["name_th"])
    fc = {"type": "FeatureCollection", "name": "mass-transit-stations-demo", "bbox": [BBOX[1], BBOX[0], BBOX[3], BBOX[2]],
          "features": stations + platforms}
    with open(dst, "w", encoding="utf-8") as fh:
        json.dump(fc, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(stations)} stations, {len(platforms)} platforms -> {dst}")


if __name__ == "__main__":
    if sys.argv[1] == "--fetch":
        fetch(sys.argv[2])
    else:
        main(sys.argv[1], sys.argv[2])
