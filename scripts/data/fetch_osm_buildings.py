"""Fetch OSM buildings (ways + multipolygon relations) in the demo bbox from Overpass.

Usage: python3 -I scripts/data/fetch_osm_buildings.py <out.json>
Retries with backoff across two public endpoints.
"""
import sys
import time
import urllib.parse
import urllib.request

BBOX = "13.715,100.550,13.755,100.595"
QUERY = f"""[out:json][timeout:180];(
way["building"]({BBOX});
relation["building"]({BBOX});
way["building:part"]({BBOX});
);out geom;"""
ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter",
             "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]


def main(out):
    data = urllib.parse.urlencode({"data": QUERY}).encode()
    wait = 10
    for attempt in range(8):
        url = ENDPOINTS[attempt % len(ENDPOINTS)]
        try:
            req = urllib.request.Request(url, data=data, headers={"User-Agent": "envelope-data-prep/0.1"})
            with urllib.request.urlopen(req, timeout=240) as r:
                body = r.read()
            if body.lstrip().startswith(b"{"):
                open(out, "wb").write(body)
                print(f"ok from {url}: {len(body)} bytes")
                return
            print(f"{url}: non-JSON reply")
        except Exception as e:  # noqa: BLE001
            print(f"{url}: {e}")
        time.sleep(wait)
        wait = min(wait * 2, 120)
    sys.exit("all attempts failed")


if __name__ == "__main__":
    main(sys.argv[1])
