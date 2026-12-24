/* js/campus/sculpt.js — Curved surfaces for the campus's cars, fountain and sculpture: rounded sections, panels cut to an
   outline with holes in them (windows, wheel arches), and wires and strips that follow a surface.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// The point at angle a on a rounded square of half-size 1. e: how square (2 is a circle, 6 nearly a square)
function squircle(a, e) { const c = Math.cos(a), s = Math.sin(a), r = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e); return [c * r, s * r]; }
// the angle, up to a right angle, at which it gets to height t
function squircleAt(t, e) { let lo = 0, hi = Math.PI / 2; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (squircle(m, e)[1] < t) lo = m; else hi = m; } return (lo + hi) / 2; }
// a smooth curve through [position, value] pairs, flat beyond its ends and never overshooting between them
function keyed(pts) {
  const n = pts.length, d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0])), m = pts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
  return x => {
    if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
// an outline with its corners rounded off (k: how much of each side the rounding takes, up to a half)
function soften(pts, k, n) {
  const out = [], N = pts.length; n = n || 5;
  pts.forEach((p, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], s = [p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k], e = [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k]; for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]); } });
  return out;
}
// more points along a line (or round an outline), so it can follow a curve
function densely(pts, step, closed) {
  const out = []; pts.forEach((p, i) => { if (!closed && i === pts.length - 1) { out.push(p); return; } const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot((q[0] - p[0]) / step[0], (q[1] - p[1]) / step[1]))); for (let j = 0; j < n; j++) out.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); });
  return out;
}

const _sa = new THREE.Vector3(), _sb = new THREE.Vector3(), _sc = new THREE.Vector3(), _sd = new THREE.Vector3();
// which way surface f faces at (a, b)
function facing(f, a, b, out, flip) { const h = 1e-3; f(a + h, b, _sa); f(a - h, b, _sb); f(a, b + h, _sc); f(a, b - h, _sd); out.crossVectors(_sa.sub(_sb), _sc.sub(_sd)); if (out.lengthSq() < 1e-20) out.set(0, 1, 0); out.normalize(); if (flip) out.negate(); return out; }
// A panel: the part of surface f (a function of a, b that fills in a point) inside an outline, less its holes.
// step: how far apart, in a and b, its points may be; flip: face the other way; lift: stand this far off the surface
function panel(f, outline, holes, step, flip, lift) {
  const sh = shapeOf(outline); (holes || []).forEach(h => sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))));
  const g0 = new THREE.ShapeGeometry(sh, 1), P0 = g0.attributes.position, P = []; for (let i = 0; i < P0.count; i++) P.push([P0.getX(i), P0.getY(i)]);
  let T = Array.from(g0.index.array); const long = (i, j) => Math.hypot((P[i][0] - P[j][0]) / step[0], (P[i][1] - P[j][1]) / step[1]) > 1;
  // halve every side that's too long, until none is
  for (let round = 0; round < 9; round++) {
    const mids = new Map(), N = []; let more = false;
    const mid = (i, j) => { const k = i < j ? i * 1e6 + j : j * 1e6 + i; if (!mids.has(k)) { mids.set(k, P.length); P.push([(P[i][0] + P[j][0]) / 2, (P[i][1] + P[j][1]) / 2]); } return mids.get(k); };
    for (let t = 0; t < T.length; t += 3) {
      let a = T[t], b = T[t + 1], c = T[t + 2]; const l = [long(a, b), long(b, c), long(c, a)], n = l[0] + l[1] + l[2];
      if (!n) { N.push(a, b, c); continue; } more = true;
      if (n === 3) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); N.push(a, x, z, x, b, y, z, y, c, x, y, z); continue; }
      while (!(long(a, b) && (n === 1 || long(b, c)))) { const s = a; a = b; b = c; c = s; }
      const x = mid(a, b); if (n === 1) N.push(a, x, c, x, b, c); else { const y = mid(b, c); N.push(x, b, y, a, x, y, a, y, c); }
    }
    T = N; if (!more) break;
  }
  const pos = new Float32Array(P.length * 3), nor = new Float32Array(P.length * 3), uv = new Float32Array(P.length * 2), v = new THREE.Vector3(), n = new THREE.Vector3();
  P.forEach(([a, b], i) => { facing(f, a, b, n, flip); f(a, b, v); if (lift) v.addScaledVector(n, lift); pos.set([v.x, v.y, v.z], i * 3); nor.set([n.x, n.y, n.z], i * 3); uv.set([a, b], i * 2); });
  if (flip) for (let t = 0; t < T.length; t += 3) { const s = T[t]; T[t] = T[t + 1]; T[t + 1] = s; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(T); return g;
}
// a round wire through points in space
function wire(pts, r, closed, sides) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!closed, "catmullrom", 0.3), Math.max(2, closed ? pts.length : pts.length - 1), r, sides || 5, !!closed); }
// the same, following a surface: line is a list of [a, b] on it
function wireOn(f, line, r, closed, flip, lift, sides) { const n = new THREE.Vector3(); return wire(line.map(([a, b]) => { facing(f, a, b, n, flip); return f(a, b, new THREE.Vector3()).addScaledVector(n, lift || 0); }), r, closed, sides); }
// a flat strip on a surface, w wide, standing t proud of it (0: just a line painted on)
function stripOn(f, line, w, t, flip) {
  const pos = [], ix = [], p = line.map(([a, b]) => { const n = facing(f, a, b, new THREE.Vector3(), flip).clone(); return { p: f(a, b, new THREE.Vector3()), n }; }), tan = new THREE.Vector3(), side = new THREE.Vector3(), q = new THREE.Vector3();
  const up = Math.max(t, 0.0025), ring = t ? [[-1, -0.01], [-1, up], [1, up], [1, -0.01]] : [[-1, up], [1, up]], M = ring.length;
  p.forEach((c, i) => { tan.subVectors(p[Math.min(p.length - 1, i + 1)].p, p[Math.max(0, i - 1)].p).normalize(); side.crossVectors(tan, c.n).normalize(); ring.forEach(([s, h]) => { q.copy(c.p).addScaledVector(side, s * w / 2).addScaledVector(c.n, h); pos.push(q.x, q.y, q.z); }); if (i) for (let j = 0; j < M - 1; j++) { const a = (i - 1) * M + j, b = a + M; ix.push(a, a + 1, b, a + 1, b + 1, b); } });
  let g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.setIndex([...Array(g.attributes.position.count).keys()]); return g;
}

// A rounded pod, lying along z from z0 to z1: a car's body, a wing. w, y0, y1: its half-width, bottom and top along the way;
// e, ec: how square it is across and at its ends, which close in on height yc. f(a, b): a from end to end (-90° to 90°), b
// over the top from the right (0) to the left (180°), and on round its nearly flat underside. at(z, y, side): the a, b of a point on its side
function pod(o) {
  const mid = (o.z0 + o.z1) / 2, half = (o.z1 - o.z0) / 2, num = v => (typeof v === "function" ? v : () => v), W = num(o.w), Y0 = num(o.y0), Y1 = num(o.y1), x0 = o.x || 0;
  const f = (a, b, out) => { const [k, s] = squircle(a, o.ec), z = mid + s * half, [c, t] = squircle(b, o.e), lo = Y0(z), y = lo + (Y1(z) - lo) * (t < 0 ? t * 0.08 : t); return out.set(x0 + W(z) * k * c, o.yc + (y - o.yc) * Math.pow(k, 0.8), z); };
  const at = (z, y, side) => { const s = Math.max(-0.9999, Math.min(0.9999, (z - mid) / half)), a = Math.sign(s) * squircleAt(Math.abs(s), o.ec), k = Math.pow(squircle(a, o.ec)[0], 0.8), t = Math.max(0, Math.min(1, (o.yc + (y - o.yc) / k - Y0(z)) / (Y1(z) - Y0(z)))), b = squircleAt(t, o.e); return [a, side < 0 ? Math.PI - b : b]; };
  return { f, at };
}
