/* js/library/kit.js — What the library is made from: its materials (veined marbles, walnut, gold leaf, brass, green leather,
   the spines of the books) and the shapes they're cut into (chamfered boards, mouldings run along a wall or round an arch,
   turned and carved pieces). Every shape carries its size in metres, so the grain of the wood and the veins in the marble
   are the same size everywhere and nothing is stretched.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- shapes ---------- */
// how finely things are turned: less on lower graphics, and much less for the copies of the furniture that stand far off
const LK = { base: QUALITY === "high" ? 1 : LIGHT ? 0.5 : 0.75, d: 0 }; LK.d = LK.base;
const lkFar = make => { LK.d = 0.34 * Math.sqrt(LK.base); try { return make(); } finally { LK.d = LK.base; } };
// one list of triangles: corners, which way they face, and metres along and across the surface
const lkGeo = (pos, nor, uv, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); if (ix) g.setIndex(ix); return g; };
// many shapes made one
function lkJoin(list) {
  let n = 0, m = 0; list.forEach(g => { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), X = new (n > 65535 ? Uint32Array : Uint16Array)(m); let o = 0, q = 0;
  list.forEach(g => { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); if (g.index) for (let i = 0; i < g.index.count; i++) X[q++] = g.index.getX(i) + o; else for (let i = 0; i < c; i++) X[q++] = i + o; o += c; });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(X, 1)); return g;
}
// a board or block with its edges taken off (e: how much). The grain runs along its longest side
function lkBoard(w, h, d, e) {
  const g = boxGeo(w, h, d, LK.d < 0.6 ? 0 : e == null ? Math.min(0.012, Math.min(w, h, d) * 0.16) : e), P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(P.count * 2), s = [w, h, d], long = s.indexOf(Math.max(...s));
  for (let i = 0; i < P.count; i++) {
    const n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))], a = n.indexOf(Math.max(...n)), p = [P.getX(i), P.getY(i), P.getZ(i)], rest = [0, 1, 2].filter(k => k !== a), u = rest.includes(long) ? long : rest[0], v = rest.find(k => k !== u);
    uv[i * 2] = p[u] + a * 0.37; uv[i * 2 + 1] = p[v] + a * 0.71;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g;
}
// a profile, [[x, y], …], with the way it faces at each point. A corner sharper than `crease` degrees stays sharp
function lkProfile(pts, crease) {
  const out = [], cr = Math.cos(THREE.MathUtils.degToRad(crease || 38)), seg = []; let len = 0;
  for (let i = 0; i < pts.length - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy) || 1e-6; seg.push([dy / l, -dx / l, l]); }
  for (let i = 0; i < seg.length; i++) {
    const at = (k, j) => { const a = seg[i], b = seg[j]; if (!b || a[0] * b[0] + a[1] * b[1] < cr) return [a[0], a[1]]; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    out.push([pts[i], at(0, i - 1), len, pts[i + 1], at(1, i + 1), len + seg[i][2]]); len += seg[i][2];
  }
  return out;
}
const lkArc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// turned on a lathe: profile [[radius, height], …] from the bottom up, seen from outside; from angle a0 round to a1 if given
function lkTurn(pts, sides, crease, a0, a1) {
  const far = LK.d < 0.45, S = Math.max(far ? 4 : 8, Math.round(sides * LK.d)), P = [], N = [], U = [], X = [], prof = lkProfile(far && pts.length > 4 ? pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1) : pts, far ? 60 : crease), rm = Math.max(...pts.map(p => p[0])), from = a0 || 0, round = a1 == null ? Math.PI * 2 : a1 - from;
  prof.forEach(([a, na, la, b, nb, lb]) => {
    const o = P.length / 3; for (let i = 0; i <= S; i++) { const t = from + i / S * round, c = Math.cos(t), s = Math.sin(t); [[a, na, la], [b, nb, lb]].forEach(([p, n, l]) => { P.push(p[0] * c, p[1], p[0] * s); N.push(n[0] * c, n[1], n[0] * s); U.push(i / S * round * rm, l); }); }
    for (let i = 0; i < S; i++) { const k = o + i * 2; X.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  });
  return lkGeo(P, N, U, X);
}
// a moulding run along the inside of an octagon's wall: profile [[how far out from the wall, height], …], from the bottom up.
// R: the wall's distance from the middle; the ends are mitred to meet the next wall's
function lkRun(pts, R, crease) {
  const P = [], N = [], U = [], X = [], T = Math.tan(Math.PI / 8);
  lkProfile(pts, crease).forEach(([a, na, la, b, nb, lb]) => {
    const o = P.length / 3; [-1, 1].forEach(s => [[a, na, la], [b, nb, lb]].forEach(([p, n, l]) => { const h = (R - p[0]) * T; P.push(s * h, p[1], -R + p[0]); N.push(0, n[1], n[0]); U.push(s * h, l); }));
    X.push(o, o + 2, o + 1, o + 2, o + 3, o + 1);
  });
  return lkGeo(P, N, U, X);
}
// a moulding round an opening: profile [[how far from the opening's edge, how far out from the wall], …], from the outside in; up one side from y0,
// over the arch (centre height `spring`, half width r) and down the other
function lkArch(pts, r, y0, spring, z, n, crease) {
  const S = LK.d < 0.45 ? 16 : LIGHT ? 14 : n || 36, P = [], N = [], U = [], X = [], path = [[r, y0, 1, 0, 0]]; let len = spring - y0;
  for (let i = 0; i <= S; i++) { const a = i / S * Math.PI, c = Math.cos(a), s = Math.sin(a); path.push([r * c, spring + r * s, c, s, len + a * r]); } len += Math.PI * r; path.push([-r, y0, -1, 0, len + spring - y0]);
  lkProfile(pts, crease).forEach(([a, na, la, b, nb, lb]) => {
    const o = P.length / 3; path.forEach(([x, y, c, s, l]) => [[a, na, la], [b, nb, lb]].forEach(([p, m, q]) => { P.push(x + c * p[0], y + s * p[0], z + p[1]); N.push(c * m[0], s * m[0], m[1]); U.push(l, q); }));
    for (let i = 0; i < path.length - 1; i++) { const k = o + i * 2; X.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); }
  });
  return lkGeo(P, N, U, X);
}
// a flat shape with holes, `depth` thick, facing +z
function lkPlate(shape, depth, z, curve) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: LIGHT ? 12 : curve || 28 }); g.translate(0, 0, z - depth); g.clearGroups(); return g;
}
const lkArchPath = (P, r, y0, spring) => { P.moveTo(-r, y0); P.lineTo(r, y0); P.lineTo(r, spring); P.absarc(0, spring, r, 0, Math.PI, false); P.lineTo(-r, y0); return P; };
// a sheet of points, shaped by at(u, v) → [x, y, z]; its two sides are the same
function lkSheet(nu, nv, at, su, sv) {
  if (LK.d < 0.45) { nu = Math.max(1, Math.round(nu * 0.4)); nv = Math.max(1, Math.round(nv * 0.5)); } const P = [], U = [], X = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(...at(i / nu, j / nv)); U.push(i / nu * (su || 1), j / nv * (sv || 1)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; X.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = lkGeo(P, new Array(P.length).fill(0), U, X); g.computeVertexNormals(); return g;
}
const _lkM = new THREE.Matrix4(), _lkP = new THREE.Matrix4(), _lkQ = new THREE.Quaternion(), _lkE = new THREE.Euler();
const lkAt = (x, y, z, ry, rx, rz, s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _lkQ.setFromEuler(_lkE.set(rx || 0, ry || 0, rz || 0, "YXZ")), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s || 1, s || 1, s || 1));

// A collection of parts, sorted by material, that ends up as one mesh for each
class LibParts {
  constructor() { this.by = new Map(); }
  add(m, g, M) { if (M) g = g.clone().applyMatrix4(M); if (!this.by.has(m)) this.by.set(m, []); this.by.get(m).push(g); return this; }
  board(m, w, h, d, x, y, z, o) { o = o || {}; return this.add(m, lkBoard(w, h, d, o.e), lkAt(x, y, z, o.ry, o.rx, o.rz)); }
  // into each of `parents`, which share the shapes. o: { order: what's in front is drawn first, so that what it hides needn't be; shadow: false: they cast none; solid: false: too small to matter to the light (js/library/light.js) }
  build(parents, o) {
    o = o || {}; const out = []; this.by.forEach((list, m) => { const g = lkJoin(list); [].concat(parents).forEach(p => { const q = new THREE.Mesh(g, m); q.castShadow = o.shadow !== false; q.receiveShadow = true; q.renderOrder = o.order || 0; q.userData.keep = true; q.userData.solid = o.solid !== false; p.add(q); out.push(q); }); }); return out;
  }
  // these for when you're within `near` metres, and `far`, the same made more plainly, for when you aren't (each parent by itself)
  twin(parents, far, near, o) {
    const plain = far.build(parents, o), fine = this.build(parents, { shadow: false, solid: false, order: o && o.order }); fine.forEach(m => { m.visible = false; });
    parents.forEach(p => { p.updateMatrixWorld(true); const c = new THREE.Vector3(0, 0, p.position.lengthSq() ? 0 : -LIB.R).applyMatrix4(p.matrixWorld); LIBFX.twins.push({ x: c.x, z: c.z, near, on: false, plain: plain.filter(m => m.parent === p), fine: fine.filter(m => m.parent === p) }); });
  }
  // the same thing in many places: matrices
  repeat(parent, at, o) {
    o = o || {}; const out = []; this.by.forEach((list, m) => { const g = lkJoin(list), q = new THREE.InstancedMesh(g, m, at.length); at.forEach((M, i) => q.setMatrixAt(i, M)); q.castShadow = o.shadow !== false; q.receiveShadow = true; q.frustumCulled = false; q.userData.keep = true; q.userData.solid = o.solid !== false; parent.add(q); out.push(q); }); return out;
  }
  // the same, but finely made only where you're close to it (nearer than o.near), plainer further off, and not drawn at all
  // behind you. o.far: the plainer parts, with the same materials; o.r: how big it is
  crowd(parent, at, o) {
    const n = at.length, plain = o.far.repeat(parent, at, o), fine = this.repeat(parent, at, { shadow: false, solid: false }), all = [...plain, ...fine], spot = at.map(M => new THREE.Vector3().setFromMatrixPosition(M)), key = new Uint8Array(n).fill(9), c = { n: 0, k: 0, plain, fine };
    fine.forEach(q => { q.count = 0; }); plain.forEach(q => { q.onBeforeRender = (r, s, cam) => { q.count = cam === camera ? c.k : n; }; q.onAfterRender = () => { q.count = n; }; }); fine.forEach(q => { q.onBeforeRender = (r, s, cam) => { q.count = cam === camera ? c.n : 0; }; });   // (shadows, and what's reflected, are of the plain ones: all of them)
    c.set = (i, M) => { at[i] = M.clone(); spot[i].setFromMatrixPosition(M); key[i] = 9; };
    c.sort = (f, eye) => {
      let same = true; for (let i = 0; i < n; i++) { _lkS.center.copy(spot[i]); _lkS.center.y += o.up || 0; _lkS.radius = o.r; const d = eye.distanceTo(_lkS.center), k = !f.intersectsSphere(_lkS) ? 2 : d < o.near * (key[i] === 0 ? 1.1 : 1) ? 0 : 1; if (k !== key[i]) { key[i] = k; same = false; } } if (same) return;
      const L = [[], [], []]; for (let i = 0; i < n; i++) L[key[i]].push(i); L.forEach(l => l.sort((a, b) => eye.distanceToSquared(spot[a]) - eye.distanceToSquared(spot[b]))); c.n = L[0].length; c.k = L[1].length; const put = (q, l) => { l.forEach((i, j) => q.setMatrixAt(j, at[i])); q.instanceMatrix.needsUpdate = true; }; plain.forEach(q => put(q, [...L[1], ...L[0], ...L[2]])); if (c.n) fine.forEach(q => put(q, L[0]));
    };
    LIBFX.crowds.push(c); return c;
  }
}
const _lkS = new THREE.Sphere(), _lkF = new THREE.Frustum();
function libCrowds() { _lkF.setFromProjectionMatrix(_lkM.multiplyMatrices(camera.projectionMatrix, _lkP.copy(camera.matrixWorld).invert())); LIBFX.crowds.forEach(c => c.sort(_lkF, camera.position)); LIBFX.twins.forEach(t => { const d = Math.hypot(camera.position.x - t.x, camera.position.z - t.z), on = d < t.near * (t.on ? 1.08 : 1); if (on !== t.on) { t.on = on; t.plain.forEach(m => { m.visible = !on; }); t.fine.forEach(m => { m.visible = on; }); } }); }

/* ---------- materials ---------- */
const LIBM = {};   // by name, made by libMaterials()
// soft noise that repeats, in four sizes: red and green are cloudy, blue is fine grain, alpha is streaks along x (wood)
function lkNoiseTex() {
  const S = 256, R = seeded(9071), px = new Uint8Array(S * S * 4), sm = t => t * t * (3 - 2 * t);
  const layer = (nx, ny) => { const c = new Float32Array(nx * ny).map(() => R()); return (x, y) => { const fx = x / S * nx, fy = y / S * ny, x0 = fx | 0, y0 = fy | 0, tx = sm(fx - x0), ty = sm(fy - y0), C2 = (i, j) => c[((j + ny) % ny) * nx + (i + nx) % nx]; return (C2(x0, y0) * (1 - tx) + C2(x0 + 1, y0) * tx) * (1 - ty) + (C2(x0, y0 + 1) * (1 - tx) + C2(x0 + 1, y0 + 1) * tx) * ty; }; };
  const stack = l => (x, y) => l.reduce((a, [f, k]) => a + f(x, y) * k, 0), A = stack([[layer(6, 6), 0.5], [layer(13, 13), 0.27], [layer(29, 29), 0.15], [layer(61, 61), 0.08]]), B = stack([[layer(7, 7), 0.5], [layer(15, 15), 0.27], [layer(31, 31), 0.15], [layer(64, 64), 0.08]]);
  const F = stack([[layer(64, 64), 0.5], [layer(128, 128), 0.5]]), W = stack([[layer(5, 40), 0.35], [layer(9, 96), 0.35], [layer(16, 128), 0.3]]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; px[i] = A(x, y) * 255; px[i + 1] = B(x, y) * 255; px[i + 2] = F(x, y) * 255; px[i + 3] = W(x, y) * 255; }
  const t = new THREE.DataTexture(px, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LIGHT ? 2 : 8; t.needsUpdate = true; return t;
}
const LIB_NOISE = { value: null };
const _lv3 = h => { const c = new THREE.Color(h); return `vec3(${[c.r, c.g, c.b].map(v => Math.pow(v, 2.2).toFixed(4)).join(", ")})`; };   // a colour as light
// what each kind of surface looks like at q (metres along and across it). They set: col (its colour), rough, metal and bump (its height, metres)
const LIB_SURF = {
  // marble: two clouded colours, broad veins that wander, and a net of fine ones
  marble: o => `vec2 w = texture2D(uNoise, q * 0.13).rg - 0.5; vec4 a = texture2D(uNoise, q * ${(o.scale || 0.21).toFixed(3)} + w * ${(o.wander || 0.5).toFixed(2)}), b = texture2D(uNoise, q.yx * 0.53 + w * 0.8 + 0.3);
    float broad = pow(1.0 - abs(2.0 * a.r - 1.0), ${(o.thin || 14).toFixed(1)}), hair = pow(1.0 - abs(2.0 * b.g - 1.0), 22.0);
    col = mix(${_lv3(o.base)}, ${_lv3(o.second)}, smoothstep(0.3, 0.75, a.g * 0.6 + b.r * 0.4)); col = mix(col, ${_lv3(o.vein)}, clamp(broad * ${(o.strong || 0.8).toFixed(2)} + hair * ${(o.fine || 0.35).toFixed(2)}, 0.0, 1.0)); col *= 0.95 + 0.1 * b.b; rough = ${(o.rough || 0.2).toFixed(3)} + 0.10 * broad;`,
  // wood: bands of light and dark along the grain, pores, and a figure across it
  wood: o => `vec4 a = texture2D(uNoise, vec2(q.x * 0.17, q.y * 0.9) + texture2D(uNoise, q * 0.21).rg * 0.05), b = texture2D(uNoise, vec2(q.x * 0.9, q.y * 5.1));
    float g = a.a * 0.65 + b.a * 0.35, ring = 0.5 + 0.5 * sin((q.y * 38.0 + texture2D(uNoise, vec2(q.x * 0.11, q.y * 0.23)).r * 16.0)), pore = smoothstep(0.62, 0.8, texture2D(uNoise, vec2(q.x * 2.3, q.y * 21.0)).a);
    col = mix(${_lv3(o.dark)}, ${_lv3(o.light)}, smoothstep(0.25, 0.8, g * 0.75 + ring * 0.25)); col *= 1.0 - 0.45 * pore; col *= 0.88 + 0.24 * texture2D(uNoise, q * 0.6).g; rough = ${(o.rough || 0.36).toFixed(3)} + 0.14 * pore + 0.10 * (g - 0.5); bump = -0.00025 * pore + 0.00012 * g;`,
  // gold leaf and brass: a metal with slight unevenness, and darker where hands and dust have been
  metal: o => `vec4 a = texture2D(uNoise, q * 1.7), b = texture2D(uNoise, q * 7.0); col = ${_lv3(o.base)} * (0.80 + 0.32 * a.r); rough = ${(o.rough || 0.3).toFixed(3)} + ${(o.patch || 0.16).toFixed(2)} * (a.g - 0.4) + 0.05 * b.b; metal = ${(o.metal == null ? 1 : o.metal).toFixed(2)}; bump = ${(o.leaf || 0.0002).toFixed(5)} * a.r;`,
  leather: o => `vec4 a = texture2D(uNoise, q * 9.0), b = texture2D(uNoise, q * 23.0); float g = smoothstep(0.35, 0.62, a.b * 0.5 + b.r * 0.5); col = ${_lv3(o.base)} * (0.78 + 0.34 * g) * (0.86 + 0.28 * texture2D(uNoise, q * 0.8).r); rough = 0.58 - 0.14 * g; bump = 0.0006 * g;`,
  plaster: o => `vec4 a = texture2D(uNoise, q * 0.4), b = texture2D(uNoise, q * 3.0); col = ${_lv3(o.base)} * (0.93 + 0.10 * a.r + 0.05 * b.b); rough = 0.78; bump = 0.0004 * b.g;`,
};
// a material made of one of these surfaces. o.at: GLSL for q, if it isn't the shape's own metres
function libSurface(kind, o, mo) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 0.5, metalness: 0 }, mo)); m.userData.aged = kind + JSON.stringify(o);
  if (!LIB_ON) { m.color.set(o.base || o.light); m.roughness = o.rough || 0.6; m.metalness = kind === "metal" ? 0.35 : 0; }   // (an older browser: plain colours)
  return libLit(m, { surf: LIB_SURF[kind](o), at: o.at, key: kind + JSON.stringify(o), dull: kind === "plaster" || kind === "leather", bump: /bump =/.test(LIB_SURF[kind](o)) && !LIGHT, head: o.head });
}
function libMaterials() {
  LIB_NOISE.value = lkNoiseTex(); const L = LIBM;
  L.cream = libSurface("marble", { base: "#e9dcc0", second: "#dccaa6", vein: "#b0936a", strong: 0.42, fine: 0.16, thin: 10, scale: 0.17, rough: 0.34 });       // walls
  L.white = libSurface("marble", { base: "#ece8de", second: "#dcd6ca", vein: "#8f8a84", strong: 0.5, fine: 0.2, thin: 12, rough: 0.24 });                       // mouldings, balustrade
  L.red = libSurface("marble", { base: "#7c2a1e", second: "#5a1a14", vein: "#e2b9a0", strong: 0.95, fine: 0.4, thin: 16, scale: 0.33, wander: 0.7, rough: 0.13 });   // the great columns
  L.green = libSurface("marble", { base: "#1f4335", second: "#122c23", vein: "#a9c9b4", strong: 0.85, fine: 0.45, thin: 18, scale: 0.36, wander: 0.8, rough: 0.13 });
  L.siena = libSurface("marble", { base: "#d6a24e", second: "#b87a2c", vein: "#5c2f16", strong: 0.75, fine: 0.4, thin: 15, scale: 0.3, wander: 0.8, rough: 0.18 });
  L.walnut = libSurface("wood", { dark: "#3a1d0f", light: "#7d4826", rough: 0.32 });
  L.walnutDark = libSurface("wood", { dark: "#27140b", light: "#543017", rough: 0.42 });
  L.oak = libSurface("wood", { dark: "#4f2c12", light: "#9a6432", rough: 0.36 });
  L.gold = libSurface("metal", { base: "#f3c063", rough: 0.27, leaf: 0.0005 });
  L.brass = libSurface("metal", { base: "#d9a441", rough: 0.2, patch: 0.1 });
  L.bronze = libSurface("metal", { base: "#7a5232", rough: 0.36 });
  L.iron = libSurface("metal", { base: "#3a322a", rough: 0.42, metal: 0.85 });
  L.leather = libSurface("leather", { base: "#1f4a33" });
  L.leatherRed = libSurface("leather", { base: "#5e1a18" });
  L.plaster = libSurface("plaster", { base: "#ecdfc4" });
  L.blue = libSurface("plaster", { base: "#1f4a63" });   // inside the dome's coffers
  L.dark = libLit(new THREE.MeshStandardMaterial({ color: 0x120b07, roughness: 0.9 }));
}
