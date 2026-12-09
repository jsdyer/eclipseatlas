import { $, el, button, svg, get, share, find, fold } from "./ui.mjs";
import {
  local,
  observer,
  ut,
  iso,
  plane,
  relative,
  at,
  overlap,
  centre,
  path,
} from "./model.mjs";
const names = { P: "partial", T: "total", A: "annular", H: "hybrid" };
const examples = [
  ["Montréal · total", 45.5017, -73.5673, "2024-04-08", "Montréal"],
  ["Halifax · same day", 44.65, -63.58, "2024-04-08", "Halifax"],
  ["Langley", 49.105, -122.66, "2024-04-08", "Langley"],
  ["Winnipeg · 1979", 49.89, -97.14, "1979-02-26", "Winnipeg"],
  ["Albuquerque · ring", 35.084, -106.65, "2023-10-14", "Albuquerque"],
  ["Prince Edward Island · 1972", 46.24, -63.13, "1972-07-10", "Charlottetown"],
];
const xy = ([lon, lat]) => [360 + 2 * lon, 180 - 2 * lat];
const line = (pts) =>
  "M" +
  pts
    .map((p) =>
      xy(p)
        .map((x) => x.toFixed(2))
        .join(" "),
    )
    .join("L");
const pct = (f) =>
  f >= 1
    ? "100%"
    : f > 0.9995
      ? ">99.9%"
      : f > 0 && f < 0.0005
        ? "<0.1%"
        : (100 * f).toFixed(1) + "%";
const stamp = (e, t) => iso(ut(e, t)) + " UT";
const month = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const url = (e) => {
  const [y, m, d] = e.date.split("-");
  return (
    "https://eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm" +
    (Math.floor((+y - 1) / 100) * 100 + 1) +
    "/SE" +
    y +
    month[m - 1] +
    d +
    e.kind +
    "beselm.html"
  );
};
const valid = (v, max) =>
  v != null &&
  String(v).trim() !== "" &&
  Number.isFinite(+v) &&
  Math.abs(+v) <= max;
async function start() {
  const [events, coast] = await Promise.all([
    get("events.json"),
    get("coast.json"),
  ]);
  const q = new URLSearchParams(location.hash.slice(1));
  const map = $("map"),
    shade = svg("path", { fill: "#9c8de0", opacity: 0.48 }),
    track = svg("path", {
      fill: "none",
      stroke: "#ffca59",
      "stroke-width": 2.8,
    }),
    axis = svg("circle", { r: 5, fill: "#fff1b3" }),
    pin = svg("path", {
      d: "M0 -8L7 0L0 8L-7 0Z",
      fill: "#70f1de",
      stroke: "#052f3a",
      "stroke-width": 2,
    });
  map.append(
    svg("path", { d: coast.map(line).join(" "), fill: "#485674" }),
    shade,
    track,
    axis,
    pin,
  );
  const grid = [];
  for (let y = 89; y > -90; y -= 2)
    for (let x = -179; x < 180; x += 2) grid.push([x, y, observer(y, x)]);
  let lat,
    lon,
    place,
    id = "",
    o,
    visible = [],
    filtered = [],
    e,
    r,
    t,
    start,
    end,
    whole = false,
    frame = 0;
  let places = [],
    civil = null;
  const exampleZones = [
    "America/Toronto",
    "America/Halifax",
    "America/Vancouver",
    "America/Winnipeg",
    "America/Denver",
    "America/Halifax",
  ];
  function setZone() {
    const zone =
      places.find((p) => p.code === id && p.a === lat && p.b === lon)?.zone ||
      exampleZones[examples.findIndex((x) => x[1] === lat && x[2] === lon)];
    civil = null;
    if (zone)
      try {
        civil = {
          zone,
          format: new Intl.DateTimeFormat("en-CA", {
            timeZone: zone,
            dateStyle: "medium",
            timeStyle: "medium",
            hourCycle: "h23",
          }),
        };
      } catch {}
  }
  function localClock() {
    const at = Math.round(ut(e, t)),
      ok = civil && at >= -2208988800 && at < 2556144000;
    $("civil").textContent = ok
      ? civil.format.format(at * 1000) +
        " · " +
        civil.zone +
        " (approximate, using your browser’s time zone rules)"
      : "";
    $("clock").hidden = !ok;
    if (ok)
      $("clock").href =
        "/clockchanges/#" + new URLSearchParams({ zone: civil.zone, at });
  }
  for (const a of events)
    $("event").add(new Option(a.date + " · " + names[a.kind], a.date));
  for (let y = 1601; y < 2100; y += 100)
    $("century").add(new Option(y + "–" + (y + 99), y));
  $("anchor").value = /^\d{4}-\d\d-\d\d$/.test(q.get("around"))
    ? q.get("around")
    : new Date().toISOString().slice(0, 10);
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    $("play").textContent = "Replay";
  }
  function save() {
    share({
      lat,
      lon,
      ...(id ? { id } : {}),
      date: e.date,
      t: t.toFixed(6),
      world: whole ? 1 : 0,
      around: $("anchor").value,
    });
  }
  function draw(persist = true) {
    const p = plane(e, t),
      s = relative(e, p, o),
      cover = overlap(s.sun, s.moon, s.d);
    $("moon").setAttribute("cx", 180 - (88 * s.dx) / s.sun);
    $("moon").setAttribute("cy", 130 - (88 * s.dy) / s.sun);
    $("moon").setAttribute("r", (88 * s.moon) / s.sun);
    $("sky").setAttribute(
      "aria-label",
      pct(cover) + " of the solar disc covered geometrically",
    );
    $("amount").textContent = pct(cover) + " of the Sun covered";
    $("height").textContent =
      "Sun altitude " +
      s.alt.toFixed(1) +
      "°" +
      (s.alt <= 0 ? " · below the horizon" : "");
    $("stamp").textContent = stamp(e, t);
    localClock();
    $("slide").value = Math.round((10000 * (t - start)) / (end - start));
    $("slide").setAttribute("aria-valuetext", stamp(e, t));
    const a = centre(p);
    axis.style.display = a ? "" : "none";
    if (a) {
      const [x, y] = xy(a);
      axis.setAttribute("cx", x);
      axis.setAttribute("cy", y);
    }
    let band = "";
    for (const [x, y, site] of grid) {
      const m = relative(e, p, site);
      if (m.alt > 0 && m.edge < 0)
        band += "M" + (358 + x * 2) + " " + (178 - y * 2) + "h4v4h-4Z";
    }
    shade.setAttribute("d", band);
    if (persist) save();
  }
  function range() {
    start = whole ? e.lo : r.start;
    end = whole ? e.hi : r.end;
    $("whole").setAttribute("aria-pressed", String(whole));
    $("whole").disabled = !r;
    $("from").textContent = stamp(e, start);
    $("to").textContent = stamp(e, end);
  }
  function go(v) {
    stop();
    if (v < start || v > end) {
      whole = true;
      range();
    }
    t = Math.max(start, Math.min(end, v));
    draw();
  }
  function show(date, world = false, position = null) {
    stop();
    e =
      events.find((a) => a.date === date) ||
      events.find((a) => a.date === "2024-04-08");
    $("event").value = e.date;
    $("countsLink").href =
      "/datadrawer/?card=eclipses&at=" + e.date.slice(0, 4) + "-01";
    r = visible.find((v) => v.e === e);
    whole = world || !r;
    $("place").textContent = place + " · " + lat + "°, " + lon + "°";
    $("type").textContent =
      e.date + " · " + (r ? r.kind + " here" : "No local view");
    $("peak").disabled = !r;
    range();
    track.setAttribute("d", path(e).map(line).join(" "));
    $("contacts").replaceChildren();
    if (r) {
      const inside = r.inside
        ? Math.round((r.inside[1] - r.inside[0]) * 3600)
        : 0;
      $("summary").textContent =
        "At the local peak, " +
        pct(r.cover) +
        " of the Sun’s area is covered at an altitude of " +
        r.alt.toFixed(1) +
        "°." +
        (r.inside
          ? " About " +
            Math.floor(inside / 60) +
            " min " +
            (inside % 60) +
            " sec of " +
            (r.kind === "Total" ? "totality" : "annularity") +
            " above the horizon."
          : "") +
        (Math.abs(r.margin) < 0.0005
          ? " Close to a path edge. Small changes in position or timing can change the local classification."
          : "");
      const times = [
        [r.start, r.start > r.first + 1e-6 ? "Sunrise" : "First contact"],
        [r.peak, "Peak"],
        [r.end, r.end < r.last - 1e-6 ? "Sunset" : "Last contact"],
      ];
      if (r.inside)
        times.push(
          [r.inside[0], "Central phase starts"],
          [r.inside[1], "Central phase ends"],
        );
      for (const [v, label] of times.sort((a, b) => a[0] - b[0]))
        $("contacts").append(
          button(label + " · " + stamp(e, v).slice(11), () => go(v)),
        );
    } else
      $("summary").textContent =
        "No overlap with the Sun’s centre above the horizon at this point. Watch the shadow elsewhere or choose a local eclipse below.";
    const a = el("a", "NASA elements for " + e.date);
    a.href = url(e);
    $("source").replaceChildren(
      a,
      " · Catalogue " +
        e.cat +
        " · Saros " +
        e.saros +
        " · Global type " +
        names[e.kind] +
        " · Assumed ΔT " +
        e.dt +
        " seconds. The local type depends on where you stand.",
    );
    t =
      position != null &&
      Number.isFinite(position) &&
      position >= start &&
      position <= end
        ? position
        : (r?.peak ?? 0);
    for (const b of $("rows").querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(b.dataset.date === e.date));
    draw();
  }
  function open(v) {
    show(v.e.date);
    $("type").scrollIntoView({ block: "start" });
  }
  function totals() {
    const all = visible.filter((x) => x.kind === "Total"),
      date = $("anchor").value;
    $("totals").replaceChildren();
    for (const [title, v] of [
      ["Previous total", all.filter((x) => x.e.date < date).at(-1)],
      ["Total on or after", all.find((x) => x.e.date >= date)],
    ])
      $("totals").append(
        v
          ? button(title + " · " + v.e.date, () => open(v))
          : el("span", title + " · none in range"),
      );
  }
  function table() {
    const y = +$("century").value;
    filtered = visible.filter(
      (v) =>
        (!$("filter").value || v.kind === $("filter").value) &&
        (!y || (+v.e.date.slice(0, 4) >= y && +v.e.date.slice(0, 4) < y + 100)),
    );
    $("counts").textContent =
      visible.length +
      " local eclipses in this edition · " +
      ["Total", "Annular", "Partial"]
        .map(
          (k) =>
            visible.filter((v) => v.kind === k).length + " " + k.toLowerCase(),
        )
        .join(" · ") +
      " · Showing " +
      filtered.length;
    $("surprise").disabled = !filtered.length;
    const chart = $("history"),
      first = y || 1601,
      last = y ? y + 99 : 2100,
      x = (v) => 20 + (720 * (+v.e.date.slice(0, 4) - first)) / (last - first);
    chart.replaceChildren(
      svg("path", { d: "M20 114H740", stroke: "#aca2bd" }),
      svg("text", { x: 20, y: 138, fill: "white" }, first),
      svg(
        "text",
        { x: 740, y: 138, fill: "white", "text-anchor": "end" },
        last,
      ),
    );
    $("rows").replaceChildren(
      ...filtered.map((v) => {
        const mark = svg("line", {
          x1: x(v),
          x2: x(v),
          y1: 114,
          y2: 113 - v.cover * 108,
          stroke:
            v.kind === "Total"
              ? "#ffca59"
              : v.kind === "Annular"
                ? "#70f1de"
                : "#b6a3e9",
          "stroke-width": 3,
        });
        mark.append(
          svg("title", {}, v.e.date + " · " + v.kind + " · " + pct(v.cover)),
        );
        chart.append(mark);
        const tr = el("tr"),
          td = el("td"),
          b = button(v.e.date, () => open(v));
        b.dataset.date = v.e.date;
        b.setAttribute("aria-pressed", String(e === v.e));
        td.append(b);
        tr.append(
          td,
          el("td", v.kind),
          el("td", pct(v.cover)),
          el("td", stamp(v.e, v.peak)),
        );
        return tr;
      }),
    );
    chart.onclick = (ev) => {
      if (!filtered.length) return;
      const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(
        chart.getScreenCTM().inverse(),
      );
      open(
        filtered.reduce((a, b) =>
          Math.abs(x(a) - p.x) <= Math.abs(x(b) - p.x) ? a : b,
        ),
      );
    };
  }
  function locate(
    a,
    b,
    title = "",
    date = e?.date,
    placeId = "",
    world = false,
    position = null,
  ) {
    lat = +a;
    lon = +b;
    place =
      title ||
      examples.find((x) => x[1] === lat && x[2] === lon)?.[4] ||
      "Selected point";
    id = placeId;
    setZone();
    $("lat").value = lat;
    $("lon").value = lon;
    o = observer(lat, lon);
    pin.setAttribute(
      "transform",
      "translate(" + xy([lon, lat]).join(" ") + ")",
    );
    visible = events.map((x) => local(x, o)).filter(Boolean);
    $("near").textContent = "Eclipse history · " + place;
    $("filter").value = "";
    $("century").value = "";
    totals();
    table();
    if (/^\d{4}$/.test(date)) {
      const matches = visible
        .filter((x) => x.e.date.startsWith(date))
        .sort((a, b) => b.cover - a.cover);
      date =
        matches[0]?.e.date || events.find((x) => x.date.startsWith(date))?.date;
    }
    show(date, world, position);
  }
  for (const [label, a, b, date, title] of examples)
    $("examples").append(button(label, () => locate(a, b, title, date)));
  $("event").onchange = () => show($("event").value);
  $("coordinates").onsubmit = (ev) => {
    ev.preventDefault();
    locate($("lat").value, $("lon").value);
  };
  map.onclick = (ev) => {
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(
      map.getScreenCTM().inverse(),
    );
    locate(
      Math.max(-90, Math.min(90, (180 - p.y) / 2)).toFixed(3),
      Math.max(-180, Math.min(180, (p.x - 360) / 2)).toFixed(3),
    );
  };
  $("anchor").onchange = () => {
    totals();
    save();
  };
  $("filter").onchange = $("century").onchange = table;
  $("surprise").onclick = () =>
    open(filtered[Math.floor(Math.random() * filtered.length)]);
  $("whole").onclick = () => {
    whole = !whole;
    range();
    go(Math.max(start, Math.min(end, t)));
  };
  $("peak").onclick = () => go(r.peak);
  $("slide").oninput = () =>
    go(start + ((end - start) * $("slide").value) / 10000);
  $("play").onclick = () => {
    if (frame) {
      stop();
      save();
      return;
    }
    const origin = performance.now();
    $("play").textContent = "Pause";
    let previous = 0;
    function tick(now) {
      const f = Math.min(1, Math.max(0, (now - origin) / 13000));
      if (now - previous >= 55 || f === 1) {
        t = start + (end - start) * f;
        draw(false);
        previous = now;
      }
      if (f === 1) {
        stop();
        save();
      } else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  };
  const ok = valid(q.get("lat"), 90) && valid(q.get("lon"), 180);
  locate(
    ok ? q.get("lat") : examples[0][1],
    ok ? q.get("lon") : examples[0][2],
    "",
    q.get("date") || q.get("year"),
    q.get("id") || "",
    q.get("world") === "1",
    q.has("t") ? Number(q.get("t")) : null,
  );
  try {
    places = (await get("places.json")).map(
      ([name, country, region, a, b, code, zone, ascii]) => ({
        label: [name, region, country].filter(Boolean).join(", "),
        key: fold([name, ascii, country, region].join(" ")),
        a,
        b,
        code,
        zone,
      }),
    );
    const saved = places.find(
      (p) => p.code === id && p.a === lat && p.b === lon,
    );
    setZone();
    localClock();
    if (saved) {
      place = saved.label;
      $("near").textContent = "Eclipse history · " + place;
      $("place").textContent = place + " · " + lat + "°, " + lon + "°";
    }
    find("find", "matches", places, (p) =>
      locate(p.a, p.b, p.label, e.date, p.code),
    );
    if ($("find").value) $("find").oninput();
  } catch {
    $("matches").textContent =
      "City search unavailable. Enter coordinates instead.";
  }
}
start().catch((e) => {
  $("error").textContent =
    "Could not load the eclipse catalogue. Reload to try again.";
  console.error(e);
});
