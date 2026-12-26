/* js/math/sculptures.js — One sculpture for each of the seven Millennium Prize Problems, on plinths under their frames. Every
   shape is worked out from its own mathematics when the hall is built: the zeta function's landscape, a route between
   cities, a ring vortex, a complex curve, the rational points of an elliptic curve, and a loop slipping off a sphere.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const MSCULPT = { spin: [], flow: null, loop: null, t: 0 };

/* ---------- the mathematics ---------- */
// Riemann's zeta function at σ + it, for σ > 0 (P. Borwein's method): returns [real, imaginary]
const mathZeta = (() => {
  const n = 46, d = []; { let term = 1 / n, sum = 0; for (let i = 0; i <= n; i++) { sum += term; d.push(n * sum); term *= 4 * (n + i) * (n - i) / ((2 * i + 1) * (2 * i + 2)); } }
  return (sg, t) => {
    let a = 0, b = 0; for (let k = 0; k < n; k++) { const l = Math.log(k + 1), m = (k % 2 ? -1 : 1) * (d[k] - d[n]) * Math.exp(-sg * l); a += m * Math.cos(t * l); b -= m * Math.sin(t * l); }
    const q = Math.pow(2, 1 - sg), w = t * Math.LN2, x = -d[n] * (1 - q * Math.cos(w)), y = -d[n] * q * Math.sin(w), z = x * x + y * y; return [(a * x + b * y) / z, (b * x - a * y) / z];
  };
})();
const ZETA_ZEROS = [14.134725, 21.022040, 25.010858, 30.424876, 32.935062];   // how far up the line the first five are
// The curve y² + y = x³ − x, and the multiples of the point (0, 0) on it: 1, 2, 3, 4, 5 and 6 times it
const ECURVE = { pts: [[0, 0], [1, 0], [-1, -1], [2, -3], [0.25, -0.625], [6, 14]], y: x => { const q = 0.25 + x * x * x - x; return q < 0 ? null : [-0.5 + Math.sqrt(q), -0.5 - Math.sqrt(q)]; } };
// a short round trip through points on a sphere: start with the nearest each time, then uncross it until nothing helps
function shortRoute(P) {
  const n = P.length, D = (a, b) => P[a].angleTo(P[b]), R = [0], left = new Set(P.keys()); left.delete(0); while (left.size) { let b = -1; left.forEach(i => { if (b < 0 || D(R[R.length - 1], i) < D(R[R.length - 1], b)) b = i; }); R.push(b); left.delete(b); }
  for (let again = true, guard = 0; again && guard < 60; guard++) { again = false; for (let i = 0; i < n - 1; i++) for (let j = i + 2; j < n; j++) { const a = R[i], b = R[i + 1], c = R[j], d = R[(j + 1) % n]; if (d === a) continue; if (D(a, c) + D(b, d) < D(a, b) + D(c, d) - 1e-9) { R.splice(i + 1, j - i, ...R.slice(i + 1, j + 1).reverse()); again = true; } } }
  return R;
}

/* ---------- the sculptures ---------- */
function buildMathSculptures(g, zs) {
  const own = (c, o) => { const m = mat(c, o); m.userData.trueColor = true; return m; }, V = (x, y, z) => new THREE.Vector3(x, y, z), fine = LIGHT ? 0.55 : QUALITY === "high" ? 1 : 0.8, X = -13.35, TOP = 1.12;
  const stone = own(0xcfc8ba, { roughness: 0.42 }), brass = own(0xd2a445, { metalness: 0.9, roughness: 0.24 }), gold = own(0xf0c25a, { metalness: 0.95, roughness: 0.18 }), dark = own(0x141c33, { roughness: 0.35, metalness: 0.1 }), tinted = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.30, metalness: 0.15, side: THREE.DoubleSide }); tinted.userData.trueColor = true;
  const glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), aqua = glow(0x6ff5e2), amber = glow(0xffc861);
  const tube = (P, r, closed, seg, m) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, !!closed, "catmullrom", 0.5), Math.max(4, Math.round(seg * fine)), r, LIGHT ? 5 : 8, !!closed), m), ball = (p, r, m) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, LIGHT ? 10 : 18, LIGHT ? 8 : 12), m); q.position.copy(p); return q; };
  const turned = (P, m, n) => new THREE.Mesh(new THREE.LatheGeometry(P.map(v => new THREE.Vector2(v[0], v[1])), n || (LIGHT ? 28 : 56)), m);
  // a group that turns slowly on its plinth, `up` above the top of it
  const stand = (z, up, speed) => { const q = new THREE.Group(); q.position.set(X, TOP + up * 1.26, z); q.scale.setScalar(1.26); q.userData.keep = q.userData.noNav = true; g.add(q); MSCULPT.spin.push({ q, speed }); return q; };
  const words = [
    ["Yang–Mills", "The field lives on the links. Its energy is in the squares."], ["Riemann hypothesis", "The height of the zeta function. The lit points are zeros."], ["P vs NP", "A short route between 60 cities. Is it the shortest?"], ["Navier–Stokes", "A ring vortex, the flow in a smoke ring."],
    ["Hodge conjecture", "The curve z⁵ + w⁵ = 1, seen in three dimensions."], ["Birch and Swinnerton-Dyer", "y² + y = x³ − x, and rational points on it."], ["Poincaré conjecture", "A loop on a sphere can always shrink to a point."],
  ];
  zs.forEach((z, i) => {
    // a stone plinth, stepped at its foot, with a brass line and a plate
    const b = (w, h, d, y, m) => { const q = new THREE.Mesh(boxGeo(w, h, d), m); q.position.set(X, y, z); q.castShadow = q.receiveShadow = true; g.add(q); }; b(1.02, 0.10, 1.02, 0.05, stone); b(0.92, 0.07, 0.92, 0.135, stone); b(0.80, 0.80, 0.80, 0.57, stone); b(0.815, 0.012, 0.815, 0.19, brass); b(0.90, 0.06, 0.90, 1.0, stone); b(0.96, 0.05, 0.96, 1.055, stone);
    { const q = turned([[0, 0], [0.34, 0], [0.35, 0.006], [0.35, 0.030], [0.34, 0.036], [0, 0.036]], dark); q.position.set(X, 1.08, z); q.receiveShadow = true; g.add(q); }
    const t = ctex(640, 300, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#caa04a"); q.addColorStop(0.5, "#e4c176"); q.addColorStop(1, "#b28a3a"); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(60,40,10,0.55)"; c.lineWidth = 5; c.strokeRect(12, 12, w - 24, h - 24); c.fillStyle = "#2c1f0a"; c.textAlign = "center"; c.font = "700 50px Georgia, serif"; c.fillText(words[i][0], w / 2, 92, w - 60); c.font = "italic 36px Georgia, serif"; const L = []; let cur = ""; words[i][1].split(" ").forEach(v => { const n = cur ? cur + " " + v : v; if (c.measureText(n).width > w - 90) { L.push(cur); cur = v; } else cur = n; }); L.push(cur); L.forEach((l, k) => c.fillText(l, w / 2, 152 + k * 46)); }); t.anisotropy = 8;
    const pl = plane(0.64, 0.30, new THREE.MeshStandardMaterial({ map: t, metalness: 0.4, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.14 }), X + 0.405, 0.62, z, Math.PI / 2, g); pl.material.userData.trueColor = true; pl.receiveShadow = true;
  });

  { // Yang–Mills: a piece of the lattice in the middle of the hall, in brass, with one square of it lit
    const q = stand(zs[0], 0.72, 0.16), a = 0.36, P = (i, j, k) => V((i - 1) * a, (j - 1) * a, (k - 1) * a), rods = [], dots = [], rod = new THREE.CylinderGeometry(0.011, 0.011, a, LIGHT ? 6 : 10), s = new THREE.SphereGeometry(0.036, LIGHT ? 8 : 16, LIGHT ? 6 : 10), M = new THREE.Matrix4(), E = [new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), new THREE.Quaternion(), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const p = P(i, j, k); dots.push(s.clone().translate(p.x, p.y, p.z)); [i, j, k].forEach((v, d) => { if (v < 2) { const e = V(0, 0, 0).setComponent(d, a / 2).add(p); rods.push(rod.clone().applyMatrix4(M.compose(e, E[d], V(1, 1, 1)))); } }); }
    [...rods, ...dots].forEach(h => paint(h, (x, y, z, c) => c.setHex(0xffffff))); q.add(new THREE.Mesh(mergeGeos([...rods, ...dots]), brass));
    const sq = [P(1, 1, 2), P(2, 1, 2), P(2, 2, 2), P(1, 2, 2)]; sq.forEach((p, i) => { const e = sq[(i + 1) % 4], m = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, a, 10), aqua); m.position.copy(p).add(e).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), e.clone().sub(p).normalize()); q.add(m); });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(a, a), new THREE.MeshBasicMaterial({ color: 0x5ff0dc, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); f.position.copy(P(1, 1, 2)).add(P(2, 2, 2)).multiplyScalar(0.5); q.add(f);
  }
  { // Riemann: how big ζ is over the critical strip (real part 0 to 1), from t = 3 to 35. The line down the middle is where the zeros should all be
    const q = stand(zs[1], 0.08, 0.10), nu = Math.round(26 * fine), nv = Math.round(190 * fine), W = 0.62, L = 1.36, T0 = 3, T1 = 35, h = v => 0.30 * Math.log(1 + 1.5 * v), P = [], C = [], I = [], k = new THREE.Color(), lo = new THREE.Color(0x123a78), mi = new THREE.Color(0x3fa9c9), hi = new THREE.Color(0xf6e3b0), row = nu + 1, at = (sg, t) => h(Math.hypot(...mathZeta(sg, t)));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const y = at(Math.max(0.004, i / nu), T0 + (T1 - T0) * j / nv); P.push((i / nu - 0.5) * W, y + 0.12, (0.5 - j / nv) * L); const u = Math.min(1, y / 0.46); (u < 0.45 ? k.copy(lo).lerp(mi, u / 0.45) : k.copy(mi).lerp(hi, (u - 0.45) / 0.55)).toArray(C, C.length); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * row + i; I.push(a, a + 1, a + row, a + 1, a + row + 1, a + row); }
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); G.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); q.add(new THREE.Mesh(G, tinted));
    // the block it's cut from: four sides down to the base
    const S = [], SC = [], wall = (n, f) => { for (let i = 0; i < n; i++) { const a = f(i), b = f(i + 1); [[a, 1], [a, 0], [b, 1], [b, 1], [a, 0], [b, 0]].forEach(([o, up]) => { S.push(P[o * 3], up ? P[o * 3 + 1] : 0, P[o * 3 + 2]); SC.push(0.055, 0.085, 0.17); }); } }; wall(nv, j => j * row); wall(nv, j => (nv - j) * row + nu); wall(nu, i => nu - i); wall(nu, i => nv * row + i);
    const B = new THREE.BufferGeometry(); B.setAttribute("position", new THREE.Float32BufferAttribute(S, 3)); B.setAttribute("color", new THREE.Float32BufferAttribute(SC, 3)); B.computeVertexNormals(); q.add(new THREE.Mesh(B, tinted));
    const line = []; for (let j = 0; j <= 120; j++) { const t = T0 + (T1 - T0) * j / 120; line.push(V(0, at(0.5, t) + 0.124, (0.5 - j / 120) * L)); } q.add(tube(line, 0.0045, false, 200, amber)); ZETA_ZEROS.forEach(t => q.add(ball(V(0, 0.142, (0.5 - (t - T0) / (T1 - T0)) * L), 0.020, aqua)));
  }
  { // P vs NP: sixty cities on a globe and a short way round them all
    const q = stand(zs[2], 0.70, 0.18), R = seeded(2000), P = [], r = 0.50; while (P.length < 60) { const u = R() * 2 - 1, a = R() * 6.2832, s = Math.sqrt(1 - u * u), p = V(s * Math.cos(a), u, s * Math.sin(a)); if (P.every(o => o.angleTo(p) > 0.20)) P.push(p); }
    q.add(ball(V(0, 0, 0), r - 0.012, dark)); const dots = P.map(p => new THREE.SphereGeometry(0.021, LIGHT ? 8 : 12, LIGHT ? 6 : 9).translate(p.x * r, p.y * r, p.z * r)); dots.forEach(d => paint(d, (x, y, z, c) => c.setHex(0xffffff))); q.add(new THREE.Mesh(mergeGeos(dots), brass));
    const way = shortRoute(P), arcs = way.map((a, i) => { const A = P[a], B = P[way[(i + 1) % way.length]], w = A.angleTo(B), L = []; for (let k = 0; k <= 8; k++) L.push(A.clone().multiplyScalar(Math.sin((1 - k / 8) * w)).add(B.clone().multiplyScalar(Math.sin(k / 8 * w))).normalize().multiplyScalar(r + 0.004)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), LIGHT ? 6 : 10, 0.0075, 5); }); arcs.forEach(d => paint(d, (x, y, z, c) => c.setHex(0xffffff))); q.add(new THREE.Mesh(mergeGeos(arcs), aqua));
  }
  { // Navier–Stokes: a ring vortex. The fluid goes down through the middle and back up round the outside
    const q = stand(zs[3], 0.68, 0.14), n = LIGHT ? 20 : 34, parts = [], R0 = 0.36, col = new THREE.Color(); q.rotation.z = 0.28;
    [0.055, 0.115, 0.185].forEach((r, j) => { for (let i = 0; i < n; i++) { const a = (i + j / 3) / n * Math.PI * 2, L = []; for (let k = 0; k < 20; k++) { const f = k / 20 * Math.PI * 2, d = R0 + r * Math.cos(f) * (1 + 0.16 * Math.cos(f)), y = r * 1.15 * Math.sin(f); L.push(V(Math.cos(a) * d, y, Math.sin(a) * d)); } parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L, true), Math.round(30 * fine), 0.0055 + 0.001 * j, 5, true)); } });
    const N = parts.map(p => p.toNonIndexed()), c = N.reduce((s, p) => s + p.attributes.position.count, 0), P = new Float32Array(c * 3), U = new Float32Array(c * 2); let o = 0; N.forEach((p, i) => { P.set(p.attributes.position.array, o * 3); const u = p.attributes.uv.array; for (let k = 0; k < p.attributes.uv.count; k++) { U[(o + k) * 2] = u[k * 2]; U[(o + k) * 2 + 1] = Math.floor(i / n) + (i % 7) / 7; } o += p.attributes.position.count; });
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.BufferAttribute(P, 3)); G.setAttribute("uv", new THREE.BufferAttribute(U, 2));
    MSCULPT.flow = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float uT; varying vec2 vU; void main(){ float lay = floor(vU.y), f = pow(0.5 + 0.5 * cos((vU.x * 2.0 - uT * (1.5 - 0.45 * lay) + fract(vU.y) * 3.0) * 6.2831), 3.0); vec3 c = mix(vec3(0.10,0.32,0.85), vec3(0.30,0.85,1.0), lay * 0.5); gl_FragColor = vec4(c * (0.35 + 0.65 * f) + vec3(0.55) * f * f * 0.7, 1.0); }" }); q.add(new THREE.Mesh(G, MSCULPT.flow)); const m = new THREE.Mesh(new THREE.TorusGeometry(R0, 0.016, 10, 64), gold); m.rotation.x = Math.PI / 2; q.add(m);
  }
  { // Hodge: z⁵ + w⁵ = 1 in two complex numbers, four real dimensions, turned into three (A. J. Hanson's picture): 25 patches
    const q = stand(zs[4], 0.70, 0.15), N = Math.max(6, Math.round(14 * fine)), P = [], C = [], I = [], k = new THREE.Color(), al = Math.PI * 0.27, pw = (a, b, e) => { const r = Math.pow(Math.hypot(a, b), e), f = Math.atan2(b, a) * e; return [r * Math.cos(f), r * Math.sin(f)]; };
    for (let k1 = 0; k1 < 5; k1++) for (let k2 = 0; k2 < 5; k2++) { const o = P.length / 3; k.setHSL((0.52 + 0.075 * k1 + 0.035 * k2) % 1, 0.62, 0.42 + 0.05 * ((k1 + k2) % 3));
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * 2, y = j / N * Math.PI / 2, c = pw(Math.cosh(x) * Math.cos(y), Math.sinh(x) * Math.sin(y), 0.4), s = pw(Math.sinh(x) * Math.cos(y), Math.cosh(x) * Math.sin(y), 0.4), r1 = Math.PI * 2 * k1 / 5, r2 = Math.PI * 2 * k2 / 5, z1 = [c[0] * Math.cos(r1) - c[1] * Math.sin(r1), c[0] * Math.sin(r1) + c[1] * Math.cos(r1)], z2 = [s[0] * Math.cos(r2) - s[1] * Math.sin(r2), s[0] * Math.sin(r2) + s[1] * Math.cos(r2)]; P.push(z1[0] * 0.40, (Math.cos(al) * z1[1] + Math.sin(al) * z2[1]) * 0.40, z2[0] * 0.40); k.toArray(C, C.length); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } }
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); G.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); q.add(new THREE.Mesh(G, tinted));
  }
  { // Birch and Swinnerton-Dyer: the curve standing up in brass, both of its pieces, and the rational points on it. The line through
    // 1× and 3× the point meets the curve once more, straight above 4×: that's how points on it are added
    const q = stand(zs[5], 0.82, 0.20), sx = 0.26, sy = 0.145, at = (x, y) => V((x - 0.7) * sx, (y + 0.5) * sy, 0), solve = (a, b) => { for (let i = 0; i < 50; i++) { const m = (a + b) / 2; (ECURVE.y(m) === null) === (ECURVE.y(a) === null) ? a = m : b = m; } return ECURVE.y(a) === null ? b : a; }, e0 = solve(-1.3, -1), e1 = solve(0, 0.5), e2 = solve(0.5, 1), top = [], bot = [], far = 2.62;
    for (let i = 0; i <= 26; i++) { const x = e0 + (e1 - e0) * (0.5 - 0.5 * Math.cos(i / 26 * Math.PI)), y = ECURVE.y(x) || [-0.5, -0.5]; top.push(at(x, y[0])); if (i && i < 26) bot.unshift(at(x, y[1])); } q.add(tube([...top, ...bot], 0.017, true, 150, gold));
    const br = []; for (let i = -40; i <= 40; i++) { const x = e2 + (far - e2) * (i / 40) ** 2, y = ECURVE.y(x) || [-0.5, -0.5]; br.push(at(x, i < 0 ? y[0] : y[1])); } q.add(tube(br, 0.017, false, 200, gold));
    ECURVE.pts.filter(p => p[0] < far).forEach(p => q.add(ball(at(...p), 0.034, aqua))); q.add(ball(at(2, 2), 0.026, amber)); const seg = (a, b, r, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); q.add(c); }; seg(at(-1.35, -1.35), at(2.35, 2.35), 0.006, amber); seg(at(2, 2), at(2, -3), 0.004, amber);
    seg(at(-1.6, -0.5), at(2.9, -0.5), 0.004, brass); [e0 - 0.16].forEach(() => { const m = turned([[0, 0], [0.05, 0], [0.04, 0.02], [0.012, 0.04], [0.012, 0.16], [0, 0.16]], brass, 20); m.position.y = -0.82; q.add(m); const c = new THREE.Mesh(new THREE.TorusGeometry(0.665, 0.012, 8, LIGHT ? 48 : 90), brass); q.add(c); });
  }
  { // Poincaré: the one that's solved. Gold, with a loop that slides off it and shrinks to nothing, over and over
    const q = stand(zs[6], 0.66, 0.12); q.add(ball(V(0, 0, 0), 0.46, own(0xe9c06a, { metalness: 0.9, roughness: 0.16 }))); { const m = q.children[0]; m.geometry = new THREE.SphereGeometry(0.46, LIGHT ? 32 : 64, LIGHT ? 20 : 40); } const lines = []; for (let i = 1; i < 6; i++) lines.push(new THREE.TorusGeometry(0.4605 * Math.sin(i / 6 * Math.PI), 0.0024, 5, 72).rotateX(Math.PI / 2).translate(0, 0.4605 * Math.cos(i / 6 * Math.PI), 0)); for (let i = 0; i < 6; i++) lines.push(new THREE.TorusGeometry(0.4605, 0.0024, 5, 96).rotateY(i / 6 * Math.PI)); lines.forEach(d => paint(d, (x, y, z, c) => c.setHex(0xffffff))); q.add(new THREE.Mesh(mergeGeos(lines), own(0x8a5f1c, { metalness: 0.8, roughness: 0.35 })));
    const H = new THREE.Group(); H.rotation.set(0.5, 0, -0.35); q.add(H); const lp = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 10, 90).rotateX(Math.PI / 2), glow(0x8ffcf0)); H.add(lp); MSCULPT.loop = lp;
  }
  MSCULPT.spin.forEach(s => s.q.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent && !o.material.isMeshBasicMaterial; o.receiveShadow = true; } }));
}
function updateMathSculptures(dt) {
  const S = MSCULPT; S.t += dt; if (!reduce) S.spin.forEach(s => { s.q.rotation.y += dt * s.speed; }); if (S.flow) S.flow.uniforms.uT.value = S.t * 0.35;
  // the loop starts as the equator, and climbs until it's a point at the top
  if (S.loop) { const u = (S.t * 0.16) % 1.15, a = Math.min(1, u) * Math.PI / 2, r = 0.468 * Math.cos(a), e = a * a * (0.35), y = 0.468 * Math.sin(a); S.loop.visible = u < 1; S.loop.scale.set(Math.max(0.012, r), 0.34, Math.max(0.012, r)); S.loop.position.y = y + e * 0; }
}
