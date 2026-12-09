"""Prepare NASA elements, a simplified coastline and GeoNames shortcuts."""

import csv, io, json, sys, zipfile, hashlib
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def write(name, data):
    (ROOT / "web" / name).write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    )


def event(r):
    day = datetime(int(r["year"]), int(r["month"]), int(r["day"]), tzinfo=timezone.utc)
    hour = int(float(r["t0"]))
    # t0 is a whole dynamical hour close to greatest eclipse, sometimes next midnight.
    greatest = int(r["td_ge"].split(":")[0])
    if greatest - hour > 12:
        day += timedelta(days=1)
    if hour - greatest > 12:
        day -= timedelta(days=1)

    def poly(key, n=3):
        return [float(r[key + str(i)]) for i in range(n)]

    return dict(
        date=f"{int(r['year']):04}-{int(r['month']):02}-{int(r['day']):02}",
        kind=r["eclipse_type"][0],
        cat=int(float(r["cat_no"])),
        saros=int(r["saros"]),
        epoch=int(day.replace(hour=hour).timestamp()),
        dt=float(r["dt"]),
        x=poly("x", 4),
        y=poly("y", 4),
        d=poly("d"),
        mu=poly("mu"),
        a=poly("l1"),
        b=poly("l2"),
        f=float(r["tan_f1"]),
        g=float(r["tan_f2"]),
        lo=float(r["tmin"]),
        hi=float(r["tmax"]),
    )


def build(nasa, towns, land):
    rows = [
        event(r) for r in csv.DictReader(nasa.open()) if 1601 <= int(r["year"]) <= 2100
    ]
    assert len(rows) == 1193 and len({r["date"] for r in rows}) == len(rows)
    places = []
    with zipfile.ZipFile(towns) as z:
        for line in io.TextIOWrapper(z.open("cities500.txt"), encoding="utf8"):
            r = line.rstrip("\n").split("\t")
            if r[8] != "CA" and int(r[14]) < 15000 and r[7] != "PPLC":
                continue
            places.append(
                [
                    r[1],
                    r[8],
                    r[10],
                    round(float(r[4]), 5),
                    round(float(r[5]), 5),
                    r[0],
                    r[17],
                    r[2] if r[2] != r[1] else "",
                ]
            )
    coast = []
    for f in json.loads(land.read_text())["features"]:
        g = f["geometry"]
        for polygon in (
            [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        ):
            coast.append([[round(x, 3), round(y, 3)] for x, y in polygon[0]])
    write("events.json", rows)
    write("places.json", places)
    write("coast.json", coast)
    write(
        "edition.json",
        dict(
            events=len(rows),
            places=len(places),
            sha256=[
                hashlib.sha256(p.read_bytes()).hexdigest() for p in (nasa, towns, land)
            ],
        ),
    )
    print(len(rows), len(places))


if __name__ == "__main__":
    build(*map(Path, sys.argv[1:]))
