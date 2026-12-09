// Besselian fundamental plane, distances in equatorial Earth radii.
// Longitudes increase eastward. t is hours of TT from the reference epoch.
const rad = Math.PI / 180,
  beta = 0.99664719;
const clamp = (x) => Math.max(-1, Math.min(1, x));
const poly = (p, t) => p.reduceRight((a, c) => a * t + c, 0);
export const ut = (e, t) => e.epoch + 3600 * t - e.dt;
export const iso = (s) =>
  new Date(Math.round(s) * 1000).toISOString().slice(0, 19).replace("T", " ");
export function plane(e, t) {
  const d = poly(e.d, t) * rad;
  return {
    x: poly(e.x, t),
    y: poly(e.y, t),
    a: poly(e.a, t),
    b: poly(e.b, t),
    sd: Math.sin(d),
    cd: Math.cos(d),
    mu: (poly(e.mu, t) - 0.00417807 * e.dt) * rad,
  };
}
export function observer(lat, lon) {
  const phi = lat * rad,
    u = Math.atan2(beta * Math.sin(phi), Math.cos(phi));
  return {
    lon: lon * rad,
    rc: Math.cos(u),
    rs: beta * Math.sin(u),
    sp: Math.sin(phi),
    cp: Math.cos(phi),
  };
}
export function relative(e, p, o) {
  const h = p.mu + o.lon,
    c = Math.cos(h),
    s = Math.sin(h);
  const u = o.rc * s,
    v = o.rs * p.cd - o.rc * c * p.sd,
    z = o.rs * p.sd + o.rc * c * p.cd;
  const dx = p.x - u,
    dy = p.y - v,
    d = Math.hypot(dx, dy);
  const a = p.a - z * e.f,
    b = p.b - z * e.g;
  const alt = Math.asin(clamp(o.sp * p.sd + o.cp * p.cd * c)) / rad;
  return {
    dx,
    dy,
    d,
    a,
    b,
    alt,
    edge: d - a,
    inner: d - Math.abs(b),
    sun: (a + b) / 2,
    moon: (a - b) / 2,
  };
}
export const at = (e, o, t) => relative(e, plane(e, t), o);
export function overlap(r, R, d) {
  if (d >= r + R) return 0;
  if (d <= Math.abs(r - R)) return Math.min(1, (R / r) ** 2);
  const u = Math.acos(clamp((d * d + r * r - R * R) / (2 * d))),
    v = Math.acos(clamp((d * d + R * R - r * r) / (2 * d)));
  return Math.max(
    0,
    Math.min(
      1,
      (r * r * u + R * R * v - d * r * Math.sin(u)) / (Math.PI * r * r),
    ),
  );
}
function minTime(a, b, f) {
  for (let i = 0; i < 46; i++) {
    const x = (2 * a + b) / 3,
      y = (a + 2 * b) / 3;
    if (f(x) < f(y)) b = y;
    else a = x;
  }
  return (a + b) / 2;
}
function crossing(a, b, f) {
  const sign = f(a) >= 0;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (f(m) >= 0 === sign) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
export function local(e, o) {
  // Minimize distance to the external contact circle. Use the full fit interval,
  // then clip the contact interval to times with the Sun centre above the horizon.
  const outer = (t) => at(e, o, t).edge,
    alt = (t) => at(e, o, t).alt;
  const mid = minTime(e.lo, e.hi, outer);
  if (outer(mid) >= 0) return null;
  const first = outer(e.lo) < 0 ? e.lo : crossing(e.lo, mid, outer),
    last = outer(e.hi) < 0 ? e.hi : crossing(mid, e.hi, outer);
  const high = minTime(first, last, (t) => -alt(t));
  if (Math.max(alt(high), alt(first), alt(last)) <= 0) return null;
  const start = alt(first) >= 0 ? first : crossing(first, high, alt),
    end = alt(last) >= 0 ? last : crossing(high, last, alt);
  if (end <= start) return null;
  const peak = minTime(start, end, (t) => {
    const p = at(e, o, t);
    return p.d / p.sun;
  });
  const p = at(e, o, peak);
  const inner = (t) => at(e, o, t).inner,
    near = minTime(start, end, inner);
  let kind = "Partial",
    inside = null;
  if (inner(near) < 0) {
    kind = at(e, o, near).b < 0 ? "Total" : "Annular";
    inside = [
      inner(start) <= 0 ? start : crossing(start, near, inner),
      inner(end) <= 0 ? end : crossing(near, end, inner),
    ];
  }
  return {
    e,
    first,
    last,
    start,
    end,
    peak,
    kind,
    inside,
    cover: overlap(p.sun, p.moon, p.d),
    alt: p.alt,
    margin: inner(near),
  };
}
// Intersect the axis with the near surface of the oblate reference Earth.
export function centre(p) {
  const k = 1 / (beta * beta) - 1,
    A = 1 + k * p.sd * p.sd,
    B = k * p.y * p.cd * p.sd,
    C = p.x * p.x + p.y * p.y * (1 + k * p.cd * p.cd) - 1;
  const disc = B * B - A * C;
  if (disc < 0) return null;
  const z = (-B + Math.sqrt(disc)) / A,
    north = p.y * p.cd + z * p.sd,
    forward = z * p.cd - p.y * p.sd;
  const lat = Math.atan2(north / (beta * beta), Math.hypot(forward, p.x)) / rad;
  const lon =
    (((((Math.atan2(p.x, forward) - p.mu) / rad) % 360) + 540) % 360) - 180;
  return [lon, lat];
}
export function path(e) {
  const parts = [];
  let line = [];
  for (let i = 0; i <= 720; i++) {
    const p = centre(plane(e, e.lo + ((e.hi - e.lo) * i) / 720));
    if (!p || (line.length && Math.abs(line.at(-1)[0] - p[0]) > 180)) {
      if (line.length) parts.push(line);
      line = [];
    }
    if (p) line.push(p);
  }
  if (line.length) parts.push(line);
  return parts;
}
