"""Pull Overture Maps buildings for the demo bbox with DuckDB over the public S3 parquet.

Needs `pip install duckdb` (run in a venv). Usage:
  python -I scripts/data/fetch_overture_buildings.py <release e.g. 2026-11-18.0> <out.geojsonl>
Writes one JSON object per line: {id, height, num_floors, sources, wkt}.
"""
import json
import sys

import duckdb

W, S, E, N = 100.550, 13.715, 100.595, 13.755


def main(release, out):
    con = duckdb.connect()
    con.execute("INSTALL spatial; LOAD spatial; INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
    q = f"""
    SELECT id, height, num_floors, to_json(sources) AS sources, ST_AsText(geometry) AS wkt
    FROM read_parquet('s3://overturemaps-us-west-2/release/{release}/theme=buildings/type=building/*', hive_partitioning=1)
    WHERE bbox.xmin < {E} AND bbox.xmax > {W} AND bbox.ymin < {N} AND bbox.ymax > {S}
    """
    rows = con.execute(q).fetchall()
    with open(out, "w", encoding="utf-8") as fh:
        for r in rows:
            fh.write(json.dumps({"id": r[0], "height": r[1], "num_floors": r[2], "sources": json.loads(r[3]) if r[3] else None,
                                 "wkt": r[4]}) + "\n")
    print(f"{len(rows)} Overture buildings -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
