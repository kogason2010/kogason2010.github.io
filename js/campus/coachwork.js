/* js/campus/coachwork.js — The campus's cars: original designs in the manner of the 1950s, with separate wings, chrome,
   round lamps and leather seats. One coachbuilder makes all five kinds: a saloon, a small two-door, a timber-framed
   estate, an open two-seater and a delivery van.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// The kinds. Lengths in metres, z forward from the middle. axles: rear and front; tub: the body between the wings; cabin:
// [belt, eaves, crown] heights, how far back and forward it reaches at the belt and at the eaves, and its half-widths
const CARS = {
  saloon: { axles: [-1.24, 1.26], nose: 1.98, tail: -2.1, wide: 0.72, belt: 0.96, bonnet: 0.93, boot: 0.92, cabin: { y: [0.94, 1.36, 0.13], back: [-1.42, -0.92], front: [0.66, 0.30], w: [0.665, 0.565], doors: [-0.02], taper: 0.24 }, seats: [0.0, -0.74] },
  runabout: { axles: [-0.92, 0.98], nose: 1.56, tail: -1.62, wide: 0.66, belt: 0.92, bonnet: 0.86, boot: 0.86, cabin: { y: [0.90, 1.30, 0.17], back: [-1.30, -0.72], front: [0.62, 0.30], w: [0.625, 0.53], doors: [-0.16], taper: 0.26 }, seats: [0.0, -0.62] },
  estate: { axles: [-1.24, 1.26], nose: 1.98, tail: -2.12, wide: 0.72, belt: 0.96, bonnet: 0.93, boot: 0.96, cabin: { y: [0.94, 1.40, 0.11], back: [-2.04, -1.86], front: [0.66, 0.32], w: [0.665, 0.60], doors: [0.26, -0.40], taper: 0.08 }, seats: [0.02, -0.74], timber: true },
  roadster: { axles: [-1.10, 1.14], nose: 1.82, tail: -1.84, wide: 0.66, belt: 0.84, bonnet: 0.80, boot: 0.78, seats: [-0.42], open: [-0.78, 0.22] },
  van: { axles: [-1.20, 1.22], nose: 1.80, tail: -2.0, wide: 0.72, belt: 0.98, bonnet: 0.94, boot: 0.98, cabin: { y: [0.62, 1.70, 0.17], back: [-2.00, -1.95], front: [0.97, 0.58], w: [0.715, 0.665], doors: [], van: true, taper: 0.03 }, seats: [0.12] },
};
const WHEEL_R = 0.33;
const COACH = {};   // materials shared by all of them
const tint = hex => new THREE.Color(hex).convertSRGBToLinear();
// Bright metal and paint outdoors: the light they reflect comes from the sky's picture, which has no ground in it, so a
// reflection that points down (or into the trees along the horizon) is darkened to grass and shadow
function outdoors(m) {
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <envmap_physical_pars_fragment>", THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/return envMapColor\.rgb \* envMapIntensity;\s*}\s*#endif/, `float skyline = 0.10 + 0.05 * sin( reflectVec.x * 9.0 + 1.0 ) + 0.04 * sin( reflectVec.z * 17.0 );
		return envMapColor.rgb * envMapIntensity * mix( vec3( 0.15, 0.14, 0.085 ), vec3( 1.0 ), smoothstep( skyline - 0.10 - roughness * 0.5, skyline + 0.05 + roughness * 0.5, reflectVec.y ) );
	}
#endif`)); };
  m.customProgramCacheKey = () => "outdoors"; return m;
}
function coachMaterials() {
  if (COACH.chrome) return COACH;
  const std = (color, roughness, metalness, more) => new THREE.MeshStandardMaterial(Object.assign({ color: tint(color), roughness, metalness }, more || {})), lively = (m, env) => { m.userData.env = env; return outdoors(m); };
  COACH.chrome = lively(std(0xe9e6de, 0.14, 1), 0.9); COACH.rubber = std(0x0d0d0e, 0.86, 0); COACH.white = std(0xc9c0ab, 0.7, 0); COACH.dark = std(0x070707, 0.95, 0); COACH.seam = std(0x050505, 0.9, 0);
  COACH.leather = std(0x5a2c14, 0.55, 0); COACH.hide = std(0x7a4a24, 0.55, 0); COACH.cloth = std(0x15130f, 0.95, 0); COACH.glass = lively(std(0x0d1714, 0.04, 0.2, { transparent: true, opacity: 0.42, depthWrite: false }), 1.3);
  COACH.lens = lively(std(0xc9c9c0, 0.05, 0.75), 1.1); COACH.red = std(0x5c0608, 0.2, 0); COACH.amber = std(0x8f3a05, 0.25, 0); COACH.ash = std(0xb5813f, 0.42, 0); COACH.ply = std(0x5e3216, 0.42, 0);
  return COACH;
}
const coachPaint = (color, sheen) => { const m = LIGHT ? new THREE.MeshStandardMaterial({ color: tint(color), roughness: 0.28, metalness: 0 }) : new THREE.MeshPhysicalMaterial({ color: tint(color), roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: sheen || 0.07 }); m.userData.env = 0.75; return outdoors(m); };
// a number plate
function plateTex(text, pale) { return ctex(256, 64, (g, w, h) => { g.fillStyle = pale ? "#d8d2c0" : "#101114"; g.fillRect(0, 0, w, h); g.strokeStyle = pale ? "#26241f" : "#b9b5a8"; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = pale ? "#1a1916" : "#d9d5c8"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 44px 'Arial Narrow', Arial, sans-serif"; g.fillText(text, w / 2, h / 2 + 3); }); }

// Build one. o: { paint, roof (its own colour), wheel (the discs' colour), white (whitewalls), plate, seat }. It faces +z.
// Its wheels are in userData.wheels: front left, front right, rear left, rear right (the front pair can steer)
function buildCar(kind, o) {
  const S = CARS[kind], M = coachMaterials(), car = new THREE.Group(), bins = new Map(), fine = LIGHT ? 1.6 : 1, st = [0.24 * fine, 0.44 * fine], T4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), En = new THREE.Euler();
  const put = (m, g, cast) => { if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const k = m.uuid + (cast === false); if (!bins.has(k)) bins.set(k, { m, cast, list: [] }); bins.get(k).list.push(g); };
  const at = (g, x, y, z, rx, ry, rz, sx, sy, sz) => g.applyMatrix4(T4.compose(V(x, y, z), Qn.setFromEuler(En.set(rx || 0, ry || 0, rz || 0)), V(sx || 1, sy || sx || 1, sz || sx || 1)));
  const slab = (m, w, h, d, x, y, z, rx, ry, rz) => put(m, at(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz));
  // a cushion: a box with its edges rounded off
  const cushion = (m, w, h, d, x, y, z, rx) => { const g = new THREE.SphereGeometry(1, 12, 8), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)], k = Math.pow(q.reduce((a, v) => a + Math.pow(Math.abs(v), 6), 0), -1 / 6); P.setXYZ(i, q[0] * k * w / 2, q[1] * k * h / 2, q[2] * k * d / 2); } g.computeVertexNormals(); put(m, at(g, x, y, z, rx)); };
  const paint = coachPaint(o.paint), top = o.roof != null ? coachPaint(o.roof) : paint, disc = o.wheel != null ? coachPaint(o.wheel) : paint, seat = o.seat ? M.hide : M.leather, R0 = S.axles[0], R1 = S.axles[1], arch = WHEEL_R + 0.065, PI = Math.PI;

  /* the body between the wings: full width at the doors, narrowing to the nose and in behind the rear wheels */
  const sill = 0.27, tub = pod({ z0: S.tail, z1: S.nose, yc: 0.60, e: 4.2, ec: 5, y0: sill,
    w: keyed([[S.tail, S.wide * 0.70], [R0 - 0.35, S.wide * 0.78], [R0, S.wide * 0.80], [R0 + 0.55, S.wide * 0.985], [0, S.wide], [R1 - 0.72, S.wide * 0.95], [R1 - 0.1, S.wide * 0.70], [S.nose - 0.3, S.wide * 0.52], [S.nose, S.wide * 0.44]]),
    y1: keyed([[S.tail, S.boot * 0.74], [S.tail + 0.4, S.boot * 0.93], [R0 + 0.3, S.belt], [R1 - 0.75, S.belt], [R1 - 0.1, S.bonnet], [S.nose - 0.25, S.bonnet * 0.94], [S.nose, S.bonnet * 0.84]]) });
  const end = 89.3 * PI / 180, rim = [[-end, 0], [end, 0], [end, PI], [-end, PI]];
  let cockpit = null;
  if (S.open) { const [zb, zf] = S.open, a0 = tub.at(zb, 0.5, 1)[0], a1 = tub.at(zf, 0.5, 1)[0]; cockpit = soften([[a0, PI * 0.262], [a1, PI * 0.262], [a1, PI * 0.738], [a0, PI * 0.738]], 0.18, 6); }
  put(paint, panel(tub.f, rim, cockpit ? [cockpit] : null, st, true));
  put(paint, panel(tub.f, [[tub.at(R1 + 0.2, 0.5, 1)[0], PI], [end, PI], [end, 2 * PI], [tub.at(R1 + 0.2, 0.5, 1)[0], 2 * PI]], null, st, true)); put(paint, panel(tub.f, [[-end, PI], [tub.at(R0 - 0.2, 0.5, 1)[0], PI], [tub.at(R0 - 0.2, 0.5, 1)[0], 2 * PI], [-end, 2 * PI]], null, st, true));   // round under the nose and the tail
  slab(M.dark, S.wide * 1.1, 0.30, R1 - R0 + 0.7, 0, 0.42, (R1 + R0) / 2);   // what's underneath, in shadow

  /* the wings: long teardrops over the wheels, cut away round them */
  const wing = (z0, z1, wz, y1, w, x, side) => {
    const p = pod({ z0, z1, yc: 0.60, e: 2.7, ec: 2.9, x: side * x, w, y0: sill + 0.02, y1 }), notch = b => { const out = []; for (let i = 0; i <= 10; i++) { const t = PI * i / 10, z = wz - Math.cos(t) * arch, y = WHEEL_R + Math.sin(t) * arch, q = p.at(z, y, 1); out.push([q[0], b ? PI - q[1] : q[1]]); } return out; };
    const line = [[-end, 0], ...notch(false), [end, 0], [end, PI], ...notch(true).reverse(), [-end, PI]];
    put(paint, panel(p.f, line, null, [st[0] * 1.2, st[1]], true));
    { const front = wz > 0, c = p.at(wz + (front ? 1 : -1) * (arch + 0.004), sill + 0.03, 1)[0], q = front ? [c, end] : [-end, c]; put(paint, panel(p.f, [[q[0], PI], [q[1], PI], [q[1], 2 * PI], [q[0], 2 * PI]], null, st, true)); }   // and under its outer end put(paint, wireOn(p.f, notch(side < 0), 0.011, false, true, 0.002, 4)); return p;
  };
  const wx = S.wide * 0.845, wh = S.bonnet - 0.12, front = [], rear = [];
  [1, -1].forEach(s => {
    front.push(wing(R1 - 1.12, S.nose + 0.05, R1, keyed([[R1 - 1.12, wh * 0.70], [R1 - 0.6, wh * 0.86], [R1 - 0.05, wh], [R1 + 0.35, wh * 0.985], [S.nose + 0.05, wh * 0.90]]), keyed([[R1 - 1.12, 0.10], [R1 - 0.5, 0.17], [R1, 0.205], [S.nose + 0.05, 0.185]]), wx, s));
    rear.push(wing(S.tail - 0.02, R0 + 0.86, R0, keyed([[S.tail - 0.02, wh * 0.78], [R0 - 0.25, wh * 0.965], [R0, wh * 0.98], [R0 + 0.86, wh * 0.74]]), keyed([[S.tail - 0.02, 0.15], [R0, 0.205], [R0 + 0.86, 0.10]]), wx, s));
    slab(M.dark, 0.10, 0.05, R1 - R0 - 0.8, s * (wx + 0.05), sill + 0.01, (R0 + R1) / 2);   // the running board
    slab(M.chrome, 0.012, 0.022, R1 - R0 - 0.84, s * (wx + 0.105), sill + 0.02, (R0 + R1) / 2);
  });

  /* seams, trim and handles on the sides */
  const seam = (f, line, w) => put(M.seam, stripOn(f, line, w || 0.008, 0, true), false), doors = S.open ? [[-0.52, 0.30]] : kind === "saloon" ? [[-0.86, -0.04], [-0.04, 0.62]] : kind === "estate" ? [[-0.42, 0.24], [0.24, 0.62]] : kind === "van" ? [[0.10, 0.80]] : [[-0.18, 0.56]];
  [1, -1].forEach(s => {
    const side = pts => densely(pts, [0.07, 0.07]).map(([z, y]) => tub.at(z, y, s));
    doors.forEach(([a, b]) => { seam(tub.f, side([[a, S.belt * 0.96], [a, sill + 0.05], [b, sill + 0.05], [b, S.belt * 0.96]])); const h = tub.f(...tub.at(a + 0.10, S.belt - 0.14, s), V(0, 0, 0)); put(M.chrome, at(new THREE.CylinderGeometry(0.011, 0.011, 0.12, 8), h.x + s * 0.022, h.y, h.z, PI / 2)); });
    put(M.chrome, stripOn(tub.f, side([[S.open ? -0.7 : R0 + 0.62, S.belt - 0.075], [R1 - 0.45, S.belt - 0.085], [R1 + 0.25, S.bonnet - 0.10]]), 0.014, 0.008, true), false);
    // the bonnet's edge
    seam(tub.f, densely([[R1 - 0.66, 0], [S.nose - 0.12, 0]], [0.1, 1]).map(([z]) => { const a = tub.at(z, 0.5, 1)[0]; return [a, s > 0 ? PI * 0.30 : PI * 0.70]; }));
  });
  { const a = tub.at(R1 - 0.66, 0.5, 1)[0]; seam(tub.f, densely([[a, PI * 0.30], [a, PI * 0.70]], [1, 0.1])); }
  put(M.chrome, stripOn(tub.f, densely([[tub.at(R1 - 0.6, 0.5, 1)[0], PI / 2], [tub.at(S.nose - 0.05, 0.5, 1)[0], PI / 2]], [0.08, 1]), 0.016, 0.012, true), false);   // down the middle of the bonnet

  /* the cabin: windows cut in a rounded shell, glass set in them, bright trim round each */
  if (S.cabin) {
    const C = S.cabin, [yb, ys, cr] = C.y, mix = (a, t) => a[0] + (a[1] - a[0]) * t, e = C.van ? 5 : 3.9;
    const f = (a, h, out) => { const t = Math.max(0, Math.min(1, h)), zb = mix(C.back, t), zf = mix(C.front, t), w = mix(C.w, t), [x, z] = squircle(a, e); let k = 1, y = yb + (ys - yb) * Math.min(1, h); if (h > 1) { const [c, s] = squircle((h - 1) * PI / 2, 2.5); k = c; y = ys + cr * s; } const zz = (zb + zf) / 2 + (zf - zb) / 2 * z * k; return out.set(w * x * k * (1 - (C.taper == null ? 0.15 : C.taper) * THREE.MathUtils.smoothstep(-zz, 0.2, 1.5)), y, zz); };
    const D = PI / 180, holes = [], pane = (a0, a1, h0, h1, k) => { const q = soften([[a0 * D, h0], [a1 * D, h0], [a1 * D, h1], [a0 * D, h1]], k || 0.16, 3); holes.push(q); return q; };
    const zAng = z => { const t = 0.5, zb = mix(C.back, t), zf = mix(C.front, t), q = (z - (zb + zf) / 2) / ((zf - zb) / 2); return Math.sign(q) * squircleAt(Math.min(0.97, Math.abs(q)), e) / D; };
    const wind = [51, 129]; const w0 = C.van ? 0.42 : 0.14; pane(wind[0], 88.6, w0, 0.93, 0.14); pane(91.4, wind[1], w0, 0.93, 0.14);   // a split windscreen
    if (C.van) { [0, 1].forEach(s => { const m = a => (s ? 180 - a : a), a0 = zAng(0.10), a1 = zAng(0.56); pane(Math.min(m(a0), m(a1)), Math.max(m(a0), m(a1)), 0.42, 0.88, 0.14); }); pane(244, 267.5, 0.60, 0.88, 0.2); pane(272.5, 296, 0.60, 0.88, 0.2); }
    else {
      const cuts = [zAng(mix(C.back, 0.5) + (S.timber ? 0.10 : 0.30)), ...C.doors.slice().sort((a, b) => a - b).map(zAng), zAng(mix(C.front, 0.5) - 0.13)];
      for (let i = 0; i < cuts.length - 1; i++) [0, 1].forEach(s => { const a0 = cuts[i] + (i ? 1.6 : 0), a1 = cuts[i + 1] - (i < cuts.length - 2 ? 1.6 : 0); pane(s ? 180 - a1 : a0, s ? 180 - a0 : a1, 0.13, 0.91, 0.17); });
      if (S.timber) pane(232, 308, 0.16, 0.9, 0.1); else pane(238, 302, 0.24, 0.84, 0.25);
    }
    // the shell joins up in the rear corner, where there's no window
    const start = 318 * D - 2 * PI, skirt = C.van ? 0 : -0.45, line = [[start, skirt], [start + 2 * PI, skirt], [start + 2 * PI, 1.97], [start, 1.97]], fit = holes.map(h => { const lo = Math.min(...h.map(p => p[0])); return lo > start + 2 * PI ? h.map(p => [p[0] - 2 * PI, p[1]]) : lo < start ? h.map(p => [p[0] + 2 * PI, p[1]]) : h; });
    put(top, panel(f, line, fit, [0.28 * fine, 0.42 * fine], true));
    fit.forEach(h => { put(M.glass, panel(f, h, null, [0.2 * fine, 0.4], true, -0.012), false); put(M.chrome, wireOn(f, densely(h, [0.12, 0.2], true), 0.009, true, true, 0.002, 4), false); });
    put(M.cloth, panel(f, [[start, 1.0], [start + 2 * PI, 1.0], [start + 2 * PI, 1.95], [start, 1.95]], null, [0.3, 0.4], false, 0.02), false);   // the lining under the roof
    if (!C.van) put(M.chrome, wireOn(f, densely([[start, 1.0], [start + 2 * PI, 1.0]], [0.12, 1]), 0.008, false, true, 0.004, 4), false);   // the gutter
    if (S.timber) {   // an ash frame outside, with darker panels below the windows
      const ribs = [zAng(mix(C.back, 0.5) + 0.05), ...C.doors.map(zAng), zAng(mix(C.front, 0.5) - 0.08)];
      [0, 1].forEach(s => {
        const m = a => (s ? 180 - a : a) * D, sd = s ? -1 : 1; ribs.forEach(a => put(M.ash, stripOn(f, [[m(a), 0.0], [m(a), 0.5], [m(a), 1.0]], 0.055, 0.016, true)));
        [0.04, 0.985].forEach(h => put(M.ash, stripOn(f, densely([[m(ribs[0] - 6), h], [m(ribs[ribs.length - 1]), h]], [0.1, 1]), 0.05, 0.014, true)));
        const low = pts => densely(pts, [0.08, 0.08]).map(([z, y]) => tub.at(z, y, sd)), z0 = R0 + 0.50, z1 = 0.60;
        [0.885, 0.44].forEach(y => put(M.ash, stripOn(tub.f, low([[z0, y], [z1, y]]), 0.06, 0.016, true))); [z0 + 0.03, -0.42, 0.24, z1 - 0.03].forEach(z => put(M.ash, stripOn(tub.f, low([[z, 0.45], [z, 0.88]]), 0.055, 0.018, true)));
        put(M.ply, panel(tub.f, [[z0, 0.45], [z1, 0.45], [z1, 0.88], [z0, 0.88]].map(([z, y]) => tub.at(z, y, sd)), null, st, true, 0.005), false);
      });
      [0.06, 0.97].forEach(h => put(M.ash, stripOn(f, densely([[226 * D, h], [314 * D, h]], [0.1, 1]), 0.055, 0.016, true))); [226, 270, 314].forEach(a => put(M.ash, stripOn(f, [[a * D, 0], [a * D, 0.5], [a * D, 1]], 0.05, 0.016, true)));
      [-0.42, 0, 0.42].forEach(x => slab(M.ash, 0.05, 0.03, 1.7, x, ys + cr + 0.05, -0.85)); [-1.5, -0.9, -0.3].forEach(z => slab(M.chrome, 1.0, 0.02, 0.03, 0, ys + cr + 0.03, z));   // the roof rack
    }
    // wipers and a mirror each side
    [-0.30, 0.06].forEach(x => put(M.dark, at(new THREE.BoxGeometry(0.012, 0.30, 0.012), x + 0.12, yb + 0.16, mix(C.front, 0.3) + 0.035, Math.atan2(C.front[1] - C.front[0], ys - yb), 0, -1.0), false));
    if (C.van) car.userData.side = { x: C.w[0] - 0.012, y: 1.30, z: -0.98 };
  }
  [1, -1].forEach(s => { const z = S.open ? 0.32 : R1 - 0.42, x = wx, y = S.open ? wh * 0.9 : wh * 0.92; put(M.chrome, wire([V(s * x, y, z), V(s * (x + 0.03), y + 0.10, z), V(s * (x + 0.05), y + 0.15, z - 0.01)], 0.007), false); put(M.chrome, at(new THREE.SphereGeometry(0.052, 12, 8), s * (x + 0.055), y + 0.18, z - 0.015, 0, 0, 0, 1, 1, 0.35), false); });

  /* an open one: a low screen, a dashboard, a folded hood behind the seats */
  if (S.open) {
    const [zb, zf] = S.open, y0 = S.belt - 0.02, tilt = -0.42, G = new THREE.Matrix4().compose(V(0, y0, zf + 0.12), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)), V(1, 1, 1)), line = soften([[-0.56, 0], [0.56, 0], [0.50, 0.30], [-0.50, 0.30]], 0.12, 5);
    put(M.glass, new THREE.ShapeGeometry(shapeOf(line)).applyMatrix4(G), false); put(M.chrome, wire(line.map(p => V(p[0], p[1], 0)), 0.013, true).applyMatrix4(G)); put(M.chrome, new THREE.CylinderGeometry(0.009, 0.009, 0.3, 6).translate(0, 0.15, 0).applyMatrix4(G));
    put(M.leather, wireOn(tub.f, densely(cockpit, [0.08, 0.12], true), 0.024, true, true, 0.004, 8));   // the padded edge of the cockpit
    put(M.cloth, wire([V(-0.54, y0 - 0.10, zb + 0.22), V(-0.50, y0 + 0.05, zb + 0.06), V(0, y0 + 0.10, zb - 0.02), V(0.50, y0 + 0.05, zb + 0.06), V(0.54, y0 - 0.10, zb + 0.22)], 0.075, false, 10));
    slab(M.dark, 1.14, 0.30, zf - zb + 0.1, 0, 0.36, (zb + zf) / 2);
  }
  /* seats, a wheel to steer with */
  const wide = S.wide * 1.66;
  S.seats.forEach((z, i) => { (S.cabin ? [[0, wide * (i ? 0.76 : 0.88)]] : [[-0.28, 0.50], [0.28, 0.50]]).forEach(([x, w]) => { cushion(seat, w, 0.17, 0.50, x, 0.60, z + 0.06); cushion(seat, w, S.cabin ? 0.56 : 0.50, 0.15, x, S.cabin ? 0.86 : 0.76, z - 0.20, -0.16); }); });
  { const z = S.seats[0] + 0.52, y = S.cabin ? 0.98 : 0.86; slab(paint, S.wide * (S.cabin ? 1.16 : 1.45), 0.12, 0.05, 0, y - 0.07, z + (S.cabin ? -0.06 : 0.10)); put(M.dark, at(new THREE.TorusGeometry(0.17, 0.011, 6, 26), 0.30, y - 0.02, z, 1.15 - PI / 2 + 0.35)); put(M.dark, at(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), 0.30, y - 0.06, z + 0.05, 1.1)); }

  [[S.nose - 0.55, S.nose - 0.10, wh * 0.86], [S.nose - 0.42, S.nose - 0.02, 0.48], [S.tail + 0.02, S.tail + 0.40, 0.52]].forEach(([z0, z1, y1]) => put(paint, panel(pod({ z0, z1, yc: 0.40, e: 5, ec: 2.6, w: wx, y0: 0.29, y1 }).f, [[-1.5, 0], [1.5, 0], [1.5, PI], [-1.5, PI]], null, [0.4, 0.5], true)));

  /* the face: a tall oval grille with bright bars, round lamps, bumpers front and back */
  const gz = S.nose + 0.032, gw = S.wide * 0.32, gh = S.bonnet * 0.24, gy = 0.60, oval = Array.from({ length: 28 }, (_, i) => { const [x, y] = squircle(i / 28 * 2 * PI, 2.6); return [x * gw, y * gh]; });
  put(M.dark, at(new THREE.ShapeGeometry(shapeOf(oval)), 0, gy, gz - 0.008), false); put(M.chrome, at(wire(oval.map(p => V(p[0], p[1], 0)), 0.018, true, 6), 0, gy, gz - 0.01));
  for (let i = -5; i <= 5; i++) { const x = gw * i / 6, hh = gh * Math.pow(1 - Math.pow(Math.abs(i / 6), 2.6), 1 / 2.6); slab(M.chrome, 0.011, hh * 2, 0.02, x, gy, gz + 0.002); }
  slab(M.chrome, 0.02, gh * 2.05, 0.03, 0, gy, gz + 0.004);
  [1, -1].forEach(s => {
    const x = s * wx, y = wh * 0.80, z = S.nose + 0.085, ry = s * 0.05;
    put(paint, at(new THREE.SphereGeometry(0.128, 18, 12, 0, PI * 2, 0, PI / 2), x, y, z - 0.03, -PI / 2, 0, 0, 1, 1.5, 1));   // the lamp's shell
    put(M.chrome, at(new THREE.TorusGeometry(0.112, 0.017, 8, 26), x, y, z - 0.02, 0, ry)); put(o.lamps ? o.lamps.head : M.lens, at(new THREE.SphereGeometry(0.108, 18, 8, 0, PI * 2, 0, PI / 2), x, y, z - 0.03, PI / 2, 0, 0, 1, 0.38, 1), false);
    put(M.amber, at(new THREE.SphereGeometry(0.030, 10, 8), x, y - 0.195, z - 0.055), false); put(M.chrome, at(new THREE.TorusGeometry(0.031, 0.007, 6, 14), x, y - 0.195, z - 0.05), false);
    put(o.lamps ? o.lamps.tail : M.red, at(new THREE.SphereGeometry(0.046, 12, 8), x, y - 0.03, S.tail - 0.02, 0, 0, 0, 1, 1.25, 0.6), false); put(M.chrome, at(new THREE.TorusGeometry(0.05, 0.009, 6, 18), x, y - 0.03, S.tail - 0.01, 0, 0, 0, 1, 1.25, 1), false);
  });
  const bumper = (z, d) => { const w = wx + 0.17, pts = [[-w, -0.20], [-w + 0.05, -0.07], [-w * 0.7, 0], [0, 0.05], [w * 0.7, 0], [w - 0.05, -0.07], [w, -0.20]].map(([x, q]) => V(x, 0, d * q)), g = wire(pts, 0.036, false, 8); g.applyMatrix4(new THREE.Matrix4().makeScale(1, 1.5, 0.7)); put(M.chrome, at(g, 0, 0.39, z)); [-0.34, 0.34].forEach(x => cushion(M.chrome, 0.055, 0.19, 0.07, x, 0.40, z + d * 0.045)); [-0.34, 0.34].forEach(x => slab(M.dark, 0.04, 0.04, 0.2, x, 0.38, z - d * 0.1)); };
  bumper(S.nose + 0.17, 1); bumper(S.tail - 0.13, -1);
  // plates, a small lamp over the rear one, the boot's handle
  const plate = new THREE.MeshStandardMaterial({ map: plateTex(o.plate || "C18 5UM", o.pale), roughness: 0.5 }); [[S.nose + 0.215, 0.33, 0], [S.tail - 0.175, 0.50, PI]].forEach(([z, y, ry]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.11), plate); p.position.set(0, y - (ry ? 0 : 0.03), z + (ry ? -0.045 : 0.075)); p.rotation.y = ry; car.add(p); });
  if (!S.timber && !(S.cabin && S.cabin.van)) { const q = tub.f(tub.at(S.tail + 0.16, 0.5, 1)[0], PI / 2, V(0, 0, 0)); put(M.chrome, at(new THREE.TorusGeometry(0.05, 0.009, 6, 12, PI), 0, q.y + 0.005, q.z, -0.9), false); }
  // on the bonnet, a tiny chrome flask
  { const q = tub.f(tub.at(S.nose - 0.16, 0.5, 1)[0], PI / 2, V(0, 0, 0)); put(M.chrome, at(new THREE.LatheGeometry([[0, 0], [0.028, 0], [0.027, 0.008], [0.009, 0.040], [0.009, 0.058], [0.012, 0.062], [0, 0.062]].map(p => new THREE.Vector2(p[0], p[1])), 14), 0, q.y + 0.01, q.z, -0.12), false); }

  /* wheels: tyre, painted disc, a domed chrome cap */
  const tyre = new THREE.LatheGeometry([[0.20, -0.075], [0.29, -0.088], [0.322, -0.07], [0.33, -0.03], [0.33, 0.03], [0.322, 0.07], [0.29, 0.088], [0.20, 0.075]].map(p => new THREE.Vector2(p[0], p[1])), LIGHT ? 20 : 32).rotateZ(-PI / 2);
  const face = new THREE.LatheGeometry([[0, 0.052], [0.10, 0.050], [0.14, 0.032], [0.185, 0.040], [0.200, 0.066], [0.212, 0.070], [0.215, 0.060]].map(p => new THREE.Vector2(p[0], p[1])).reverse(), LIGHT ? 20 : 32).rotateZ(-PI / 2), cap = new THREE.LatheGeometry([[0, 0.092], [0.05, 0.086], [0.085, 0.068], [0.095, 0.050]].map(p => new THREE.Vector2(p[0], p[1])).reverse(), 20).rotateZ(-PI / 2), wall = new THREE.RingGeometry(0.222, 0.272, 32, 1).rotateY(PI / 2).translate(0.089, 0, 0), bead = new THREE.TorusGeometry(0.206, 0.008, 6, 30).rotateY(PI / 2).translate(0.070, 0, 0);
  car.userData.wheels = [[-1, R1], [1, R1], [-1, R0], [1, R0]].map(([s, z]) => {
    const w = new THREE.Group(), turn = new THREE.Group(); w.position.set(s * (wx + 0.02), WHEEL_R, z); w.add(turn); if (s < 0) turn.rotation.y = PI; const spin = new THREE.Group(); turn.add(spin); w.userData.spin = spin; w.userData.side = s;
    [[tyre, M.rubber], [face, disc], [cap, M.chrome], [bead, M.chrome], ...(o.white ? [[wall, M.white]] : [])].forEach(([g, m]) => { const q = new THREE.Mesh(g, m); q.castShadow = m === M.rubber; spin.add(q); });
    car.add(w); return w;
  });
  bins.forEach(({ m, cast, list }) => { const q = new THREE.Mesh(joinGeos(list), m); q.castShadow = cast !== false; q.receiveShadow = true; car.add(q); });
  // lettering on the van's sides
  if (o.sign && car.userData.side) { const q = car.userData.side; [1, -1].forEach(s => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.81), o.sign); p.position.set(s * (q.x + 0.012), q.y, q.z); p.rotation.y = s * PI / 2; p.receiveShadow = true; car.add(p); }); }
  car.userData.size = [S.tail - 0.2, S.nose + 0.25, wx + 0.24]; return car;
}
