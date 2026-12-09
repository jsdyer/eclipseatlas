import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  local,
  observer,
  ut,
  iso,
  plane,
  centre,
  path,
  overlap,
} from "../web/model.mjs";
const events = JSON.parse(
    readFileSync(new URL("../web/events.json", import.meta.url)),
  ),
  e = events.find((x) => x.date === "2024-04-08");
test("catalogue and paths stay in bounds", () => {
  assert.equal(events.length, 1193);
  for (const a of events)
    for (const piece of path(a))
      piece.forEach(([x, y], i) => {
        assert.ok(Math.abs(x) <= 180 && Math.abs(y) <= 90);
        if (i) assert.ok(Math.abs(x - piece[i - 1][0]) <= 180);
      });
  const [x, y] = centre(plane(e, 0.308));
  assert.ok(Math.abs(x + 104.13) < 0.15 && Math.abs(y - 25.29) < 0.15);
});
test("Dallas contacts and two sides of the path", () => {
  const d = local(e, observer(32.78, -96.8));
  assert.equal(d.kind, "Total");
  assert.equal(d.cover, 1);
  assert.match(iso(ut(e, d.peak)), /18:42:/);
  assert.ok(Math.abs((d.inside[1] - d.inside[0]) * 3600 - 229) < 8);
  assert.equal(local(e, observer(45.5017, -73.5673)).kind, "Total");
  const h = local(e, observer(44.65, -63.58));
  assert.equal(h.kind, "Partial");
  assert.ok(Math.abs(h.cover - 0.98366) < 0.0001);
  assert.equal(local(e, observer(-35, 150)), null);
});
test("ring, tangency and obscuration by area", () => {
  assert.equal(overlap(2, 1, 0), 0.25);
  assert.equal(overlap(1, 1, 2), 0);
  const a = local(
    events.find((v) => v.date === "2023-10-14"),
    observer(35.084, -106.65),
  );
  assert.equal(a.kind, "Annular");
  assert.ok(Math.abs(a.cover - 0.896) < 0.002);
});
