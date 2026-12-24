/* js/library/furniture.js — The library's furniture: walnut reading desks topped with green leather, each with two brass
   reading lamps under green glass; captain's chairs; the round counter in the middle with its wall of card drawers; and over
   it a brass orrery, whose eight planets go round at their true speeds compared with one another.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// the green glass of a reading lamp: a trough of glass along the desk, open underneath. ry 0: it runs along x
function libShade() {
  const n = LIGHT ? 8 : 16, prof = Array.from({ length: n + 1 }, (_, i) => { const a = (-20 + 220 * i / n) * Math.PI / 180; return [Math.cos(a) * 0.082, Math.sin(a) * 0.066]; }), P = [], N = [], U = [], X = [], ends = [[-0.17, 0.80], [-0.155, 0.95], [-0.13, 1], [0.13, 1], [0.155, 0.95], [0.17, 0.80]];
  ends.forEach(([x, k], j) => prof.forEach(([z, y], i) => { P.push(x, y * k, z * k); const l = Math.hypot(z, y); N.push(j < 2 ? -0.5 : j > 3 ? 0.5 : 0, y / l, z / l); U.push(j / 5, i / n); })); const m = n + 1; for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const a = j * m + i; X.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
  return lkGeo(P, N, U, X);
}
function libReadingLamp(parts, shades, tubes, M) {   // on a desk top at y 0
  const B = LIBM.brass; parts.add(B, lkTurn([[0.082, 0], [0.084, 0.008], [0.070, 0.018], [0.030, 0.026], [0.018, 0.045], [0.022, 0.060], [0.010, 0.075], [0.009, 0.36]], 18), M); parts.add(B, lkTurn([[0.016, 0.34], [0.020, 0.355], [0.012, 0.375]], 12), M);
  [-1, 1].forEach(s => parts.add(B, lkBoard(0.016, 0.075, 0.010, 0.002).applyMatrix4(lkAt(s * 0.168, 0.385, 0)), M)); parts.add(B, lkBoard(0.34, 0.010, 0.010, 0.002).applyMatrix4(lkAt(0, 0.362, 0)), M); parts.add(B, lkTurn([[0.001, 0.462], [0.012, 0.455], [0.010, 0.445]].reverse(), 10), M);
  shades.push(libShade().applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, lkAt(0, 0.385, 0)))); tubes.push(lkTurn([[0.022, -0.12], [0.022, 0.12]], 8).applyMatrix4(lkAt(0, 0.392, 0, 0, 0, Math.PI / 2)).applyMatrix4(M));
}
function libGreenGlass() {   // it glows where the light inside comes through it, and shines white where you see up into it
  const m = LIBFX.lamps = new THREE.MeshStandardMaterial({ color: 0x0a3d22, roughness: 0.08, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 1 }); m.userData.aged = "shade"; m.userData.noGlow = true;
  return libLit(m, { key: "shade", surf: "col = vec3(1.0); rough = 0.08;", after: "{ float t = gl_FrontFacing ? 1.0 : 0.0; vec3 inner = uLampL * 0.55; vec3 glass_ = uLampL * vec3(0.012, 0.135, 0.048) * (0.35 + 0.65 * pow(abs(dot(normal, normalize(vViewPosition))), 1.5)); totalEmissiveRadiance = mix(inner, glass_, t); }" });
}

function buildLibraryFurniture() {
  const M = LIBM, rnd = seeded(77 + 13), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), glass = libGreenGlass(), tubeM = libGlow([2.4, 1.7, 0.9], [5.5, 3.7, 1.8]);

  /* ---- the reading desks ---- */
  const at = []; for (let j = 0; j < 16; j++) { const a = (j + 0.5) / 16 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.3) continue; [6.9, 10.1].forEach(r => at.push([a, r])); }   // (an aisle is left to the entrance)
  const shades = [], tubes = [], W = M.walnut, makeDesk = () => {
  const desk = new LibParts(); shades.length = tubes.length = 0;
  desk.board(W, 2.6, 0.045, 1.02, 0, 0.800, 0, { e: 0.010 }); desk.board(W, 2.54, 0.022, 0.96, 0, 0.768, 0); desk.board(M.leather, 2.36, 0.006, 0.80, 0, 0.8225, 0, { e: 0 }); [[2.40, 0.012, 0, 0.41], [2.40, 0.012, 0, -0.41], [0.012, 0.83, 1.194, 0], [0.012, 0.83, -1.194, 0]].forEach(([w, d, x, z]) => desk.board(M.brass, w, 0.005, d, x, 0.8235, z, { e: 0 }));
  desk.board(W, 2.30, 0.11, 0.022, 0, 0.705, 0.38); desk.board(W, 2.30, 0.11, 0.022, 0, 0.705, -0.38); desk.board(W, 0.05, 0.64, 0.34, 0, 0.42, 0); desk.board(W, 1.9, 0.07, 0.06, 0, 0.16, 0);
  const leg = lkTurn([[0.050, 0], [0.056, 0.03], [0.036, 0.06], [0.030, 0.10], [0.046, 0.18], [0.052, 0.26], [0.044, 0.40], [0.030, 0.48], [0.044, 0.52], [0.044, 0.56]], 14); [-1.02, 1.02].forEach(x => { desk.board(W, 0.12, 0.07, 0.86, x, 0.035, 0); desk.board(W, 0.12, 0.06, 0.80, x, 0.735, 0); [-0.27, 0.27].forEach(z => desk.add(W, leg, lkAt(x, 0.07, z, 0, 0, 0, [1.15, 1.13, 1.15]))); desk.board(W, 0.05, 0.30, 0.34, x, 0.45, 0); });
  [-0.7, 0.7].forEach(x => libReadingLamp(desk, shades, tubes, lkAt(x, 0.826, 0)));
  return desk; }, plainDesk = lkFar(makeDesk), desk = makeDesk();
  const where = at.map(([a, r]) => m4.clone().compose(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, 0)), one)); desk.crowd(library, where, { far: plainDesk, near: 6.5, r: 1.6, up: 0.6 });
  const many = (g, m, shadow) => { const im = new THREE.InstancedMesh(g, m, where.length); where.forEach((x, i) => im.setMatrixAt(i, x)); im.castShadow = !!shadow; im.frustumCulled = false; im.userData.keep = true; library.add(im); return im; }; many(lkJoin(shades), glass, true); many(lkJoin(tubes), tubeM);

  /* ---- the chairs: a dished seat with a leather pad, turned legs, spindles under a bent back ---- */
  const makeChair = () => {
  const chair = new LibParts(), seat = lkSheet(LIGHT ? 6 : 12, LIGHT ? 6 : 12, (u, v) => { const x = u * 2 - 1, z = v * 2 - 1, k = Math.sqrt(1 - 0.42 * z * z), w = Math.sqrt(1 - 0.30 * x * x); return [x * 0.235 * k, 0.468 + 0.010 * (Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(z), 4)), -z * 0.225 * w]; });
  chair.add(M.leatherRed, seat); chair.add(W, lkSheet(12, 1, (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = 1 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 0.2); return [c * m * 0.222, 0.430 + v * 0.045, s * m * 0.212]; })); chair.board(W, 0.42, 0.02, 0.40, 0, 0.436, 0);
  const spin = (r, l) => lkTurn([[r * 0.7, 0], [r * 1.05, l * 0.12], [r * 0.75, l * 0.2], [r * 1.25, l * 0.45], [r * 1.0, l * 0.72], [r * 0.65, l * 0.8], [r * 0.85, l]], 9), rod = (g, x, y, z, rx, rz) => chair.add(W, g, lkAt(x, y, z, 0, rx, rz));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => rod(spin(0.018, 0.445), x * 0.215, 0, z * 0.205, -z * 0.10, x * 0.10)); [-1, 1].forEach(x => chair.board(W, 0.018, 0.018, 0.36, x * 0.195, 0.17, 0)); chair.board(W, 0.38, 0.018, 0.018, 0, 0.19, 0);
  for (let i = 0; i < 7; i++) { const a = (i - 3) / 3 * 1.05; rod(spin(0.011, 0.30), Math.sin(a) * 0.205, 0.465, -Math.cos(a) * 0.19 + 0.01, -0.10, 0); }
  chair.add(W, lkSheet(LIGHT ? 8 : 16, 4, (u, v) => { const a = (u * 2 - 1) * 1.42, t = v * Math.PI * 2, r = 0.225 + Math.cos(t) * 0.022, y = 0.775 + Math.sin(t) * 0.030 * (1 + 0.9 * Math.cos(a * 1.05)) + 0.030 * Math.cos(a); return [Math.sin(a) * r, y, -Math.cos(a) * r * 0.98 + 0.005 - 0.02]; }));
  return chair; }, plainChair = lkFar(makeChair), chair = makeChair();
  const spots = [], seats = LIBFX.seats = []; at.forEach(([a, r], i) => {
    const d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), t = new THREE.Vector3(-d.z, 0, d.x), c = d.clone().multiplyScalar(r);
    [[-0.7, 1], [0.7, 1], [-0.7, -1], [0.7, -1]].forEach(([o, sd], ci) => { const pull = rnd() < 0.3 ? 0.06 + rnd() * 0.16 : rnd() * 0.04, turn = (rnd() - 0.5) * (pull > 0.05 ? 0.6 : 0.08), p = c.clone().addScaledVector(d, o).addScaledVector(t, sd * (0.80 + pull)); q.setFromEuler(new THREE.Euler(0, Math.atan2(-t.x * sd, -t.z * sd) + turn, 0)); spots.push(m4.clone().compose(p, q, one)); seats.push({ i: i * 4 + ci, r: r + o, sd, d: [d.x, d.z], t: [t.x, t.z] }); });   // (some left pushed back, or turned)
  });
  const crowd = chair.crowd(library, spots, { far: plainChair, near: 4.6, r: 0.6, up: 0.45, solid: false }); LIBFX.chairs = crowd;   // (life.js draws some up to the desks)

  /* ---- the counter in the middle: two rings on a marble step, with a way in facing the entrance ---- */
  const gCat = hotGroup("libCatalog", "Catalogue", new THREE.Vector3(0, 4.1, 0), library, "library"), C = new LibParts(), gap = -Math.PI / 2; Object.assign(hotspots[hotspots.length - 1], { front: [0, 0, 1], focus: { center: new THREE.Vector3(0, 1.0, 0), size: new THREE.Vector3(9.6, 2.4, 9.6) } }); LIBFX.catalog = gCat;
  C.add(M.white, lkTurn([[5.16, 0], [5.16, 0.09], [5.12, 0.125], [5.02, 0.125], [5.02, 0.215], [4.98, 0.25], [4.80, 0.25]], 96)); C.add(M.red, lkTurn([[4.80, 0.252], [0.001, 0.252]], 96));
  const ring = (r0, r1, h, w, prof) => { const a0 = gap + w / 2, a1 = gap + Math.PI * 2 - w / 2; C.add(W, lkTurn([[r1 + 0.03, 0.25], [r1 + 0.03, 0.36], [r1, 0.38], [r1, h - 0.10], [r1 + 0.02, h - 0.08], [r1 + 0.05, h - 0.02], [r1 + 0.09, h]], 96, 38, a0, a1)); C.add(W, lkTurn([[r1 + 0.09, h], [r1 + 0.09, h + 0.045], [r1 + 0.075, h + 0.055], [r0 - 0.075, h + 0.055], [r0 - 0.09, h + 0.045], [r0 - 0.09, h]], 96, 30, a0, a1)); C.add(W, lkTurn([[r0 - 0.09, h], [r0, h - 0.06], [r0, 0.25]], 96, 38, a0, a1)); C.add(M.leather, lkTurn([[r1 - 0.01, h + 0.058], [r0 + 0.01, h + 0.058]], 96, 38, a0, a1)); C.add(M.brass, lkTurn([[r1 + 0.006, h + 0.0575], [r1 - 0.012, h + 0.0585]], 96, 38, a0, a1)); C.add(M.brass, lkTurn([[r0 + 0.012, h + 0.0585], [r0 - 0.006, h + 0.0575]], 96, 38, a0, a1)); [a0, a1].forEach((a, i) => C.add(W, lkBoard(r1 - r0 + 0.10, h - 0.25, 0.05).applyMatrix4(lkAt(Math.cos(a) * (r0 + r1) / 2, (h + 0.25) / 2, Math.sin(a) * (r0 + r1) / 2, -a)))); };
  ring(4.2, 4.65, 1.25, 0.5); ring(2.3, 2.75, 1.35, 0.6);
  { const n = 26, a0 = gap + 0.25, a1 = gap + Math.PI * 2 - 0.25; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, X = Math.cos(a), Z = Math.sin(a); C.board(W, 0.05, 0.74, 0.16, X * 4.675, 0.76, Z * 4.675, { ry: -a }); if (i < n) { const b = a + (a1 - a0) / n / 2; C.board(W, 0.02, 0.56, 0.80, Math.cos(b) * 4.655, 0.76, Math.sin(b) * 4.655, { ry: -b }); C.board(M.walnutDark, 0.02, 0.44, 0.66, Math.cos(b) * 4.660, 0.76, Math.sin(b) * 4.660, { ry: -b }); } } C.add(M.brass, lkTurn(lkArc(4.90, 0.42, 0.024, -180, 180, 10), 96, 60, a0, a1)); for (let i = 0; i < 14; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / 14; C.add(M.brass, lkTurn([[0.014, 0], [0.014, 0.24]], 8), lkAt(Math.cos(a) * 4.66, 0.42, Math.sin(a) * 4.66, -a, 0, -Math.PI / 2)); } }
  // the card catalogue: five rows of little drawers all the way round
  const card = libLit(mat(0xefe3c4, { roughness: 0.85 })), makeDrawer = () => { const dr = new LibParts(); dr.board(M.oak, 0.028, 0.158, 0.236, 0.014, 0, 0, { e: 0.006 }); dr.board(M.brass, 0.008, 0.048, 0.092, 0.031, 0.022, 0, { e: 0.002 }); dr.board(card, 0.004, 0.034, 0.076, 0.035, 0.022, 0, { e: 0 }); dr.add(M.brass, lkTurn([[0.006, 0], [0.005, 0.014], [0.012, 0.022], [0.011, 0.030], [0.001, 0.034]], 10), lkAt(0.028, -0.036, 0, 0, 0, -Math.PI / 2)); return dr; }, dr = makeDrawer(), plainDrawer = lkFar(makeDrawer);
  { const n = 66, a0 = gap + 0.34, a1 = gap + Math.PI * 2 - 0.34, L = []; for (let i = 0; i < n; i++) for (let r = 0; r < 5; r++) { const a = a0 + (a1 - a0) * (i + 0.5) / n, out = rnd() < 0.02 ? 0.10 : 0; L.push(lkAt(Math.cos(a) * (2.752 + out), 0.475 + r * 0.166, Math.sin(a) * (2.752 + out), -a)); } dr.crowd(gCat, L, { far: plainDrawer, near: 3.6, r: 0.2, shadow: false, solid: false }); }
  // an open register on the counter
  const regT = tex((c, w, h) => { c.fillStyle = "#f3ead8"; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(w / 2 - 40, 0, w / 2 + 40, 0); g.addColorStop(0, "rgba(120,90,50,0)"); g.addColorStop(0.5, "rgba(100,70,40,0.45)"); g.addColorStop(1, "rgba(120,90,50,0)"); c.fillStyle = g; c.fillRect(w / 2 - 40, 0, 80, h); c.strokeStyle = "rgba(90,120,170,0.35)"; for (let y = 26; y < h; y += 14) { c.beginPath(); c.moveTo(12, y); c.lineTo(w - 12, y); c.stroke(); } c.strokeStyle = "rgba(35,40,70,0.8)"; c.lineWidth = 1.6; const R = seeded(31); for (let y = 24; y < h - 20; y += 14) [16, w / 2 + 20].forEach(x0 => { c.beginPath(); let x = x0; c.moveTo(x, y); const end = x0 + 90 + R() * 110; while (x < end) { x += 3 + R() * 5; c.lineTo(x, y - R() * 7); } c.stroke(); }); }, 512, 340), reg = plane(0.62, 0.42, libLit(new THREE.MeshStandardMaterial({ map: regT, roughness: 0.85 })), 0, 1.33, 4.43, 0, gCat); reg.rotation.x = -Math.PI / 2 + 0.05;
  // the pedestal under the orrery
  C.add(M.white, lkTurn([[1.62, 0.25], [1.62, 0.36], [1.54, 0.42], [1.46, 0.44]], 64)); C.add(M.green, lkTurn([[1.42, 0.44], [1.42, 0.98]], 64)); C.add(M.white, lkTurn([[1.42, 0.98], [1.50, 1.02], [1.58, 1.10], [1.58, 1.18], [1.50, 1.20], [0.001, 1.20]], 64)); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; C.board(M.gold, 0.03, 0.42, 0.10, Math.cos(a) * 1.425, 0.71, Math.sin(a) * 1.425, { ry: -a }); }
  C.build(gCat); libOrrery(gCat);
}

// Sizes and distances are drawn in to fit; the times to go round are not: they're each planet's year, in ours
const LIB_PLANETS = [
  ["Mercury", 0.2408, 0.30, 0.020, 0x9a8f86], ["Venus", 0.6152, 0.43, 0.034, 0xe8c98a], ["Earth", 1, 0.58, 0.036, 0x3f7fc4], ["Mars", 1.881, 0.73, 0.027, 0xc4573a],
  ["Jupiter", 11.86, 0.94, 0.082, 0xd8ab7c], ["Saturn", 29.46, 1.17, 0.068, 0xe3c88e], ["Uranus", 84.02, 1.38, 0.050, 0x9fd8dc], ["Neptune", 164.8, 1.56, 0.048, 0x3b5fc9],
];
function libOrrery(parent) {
  const M = LIBM, g = LIBFX.centre = new THREE.Group(); g.position.set(0, 1.20, 0); parent.add(g); const p = new LibParts(), H = 1.50, wheel = (r, n, y, t) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = 6.2832 / n; [[-0.28, -1], [-0.15, 1], [0.15, 1], [0.28, -1]].forEach(([k, e], j) => { const x = Math.cos(a + k * d) * (r + e * 0.011), z = Math.sin(a + k * d) * (r + e * 0.011); if (i + j) s.lineTo(x, z); else s.moveTo(x, z); }); } for (let i = 0; i < 5; i++) { const h = new THREE.Path(), a = i * 1.2566; h.absarc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.24, 0, 6.2832, true); s.holes.push(h); } const e = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 10 }); e.clearGroups(); return e.rotateX(-Math.PI / 2).translate(0, y, 0); };
  p.add(M.walnut, lkTurn([[0.52, 0], [0.54, 0.04], [0.50, 0.09], [0.42, 0.11], [0.40, 0.20], [0.44, 0.24], [0.44, 0.27], [0.001, 0.275]], 48)); p.add(M.brass, lkTurn([[0.16, 0.27], [0.17, 0.30], [0.09, 0.36], [0.055, 0.46], [0.075, 0.56], [0.055, 0.66], [0.035, 0.74], [0.030, H - 0.10], [0.05, H - 0.07], [0.02, H]], 24)); p.build(g, { solid: false });
  const turn = LIBFX.wheels = []; [[0.24, 48, 0.785, 1], [0.17, 34, 0.815, -1.41], [0.30, 60, 0.845, 0.8], [0.13, 26, 0.875, -1.85]].forEach(([r, n, y, rate], i) => { const w = new THREE.Mesh(wheel(r, n, 0, 0.014), M.brass); w.position.set(i % 2 ? 0.41 * (i === 1 ? 1 : -1) * (i === 1 ? 1 : 1.04) : 0, y, 0); w.castShadow = true; g.add(w); turn.push([w, rate]); }); { const s = new LibParts(); [[0.41, 0.815], [-0.426, 0.875]].forEach(([x, y]) => { s.add(M.brass, lkTurn([[0.010, y - 0.10], [0.010, y + 0.03]], 8), lkAt(x, 0, 0)); s.board(M.brass, Math.abs(x), 0.014, 0.03, x / 2, y - 0.09, 0); }); s.build(g, { solid: false }); }
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.135, 28, 20), libGlow([4.2, 2.7, 1.0], [7.5, 4.6, 1.7])); sun.position.y = H + 0.12; g.add(sun); const rays = new LibParts(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; rays.add(M.gold, lkTurn([[0.010, 0], [0.001, i % 2 ? 0.07 : 0.12]], 6), lkAt(Math.cos(a) * 0.142, H + 0.12, Math.sin(a) * 0.142, -a, 0, -Math.PI / 2)); } rays.build(g, { solid: false, shadow: false });
  LIBFX.planets = LIB_PLANETS.map(([name, year, r, size, col], i) => {
    const arm = new THREE.Group(), y = H - 0.13 - i * 0.052, q = new LibParts(); q.add(M.brass, lkTurn([[0.045, -0.014], [0.045, 0.014]], 14)); q.board(M.brass, r, 0.010, 0.016, r / 2, 0, 0, { e: 0.002 }); q.add(M.brass, lkTurn([[0.006, 0], [0.006, H + 0.12 - y - size * 0.8]], 8), lkAt(r, 0, 0)); arm.position.y = y; q.build(arm, { solid: false }); const ball = new THREE.Mesh(new THREE.SphereGeometry(size, 24, 16), libLit(mat(col, { roughness: 0.35 }))); ball.castShadow = true; ball.position.set(r, H + 0.12 - y, 0); arm.add(ball);
    if (name === "Saturn") { const h = new THREE.Mesh(new THREE.RingGeometry(size * 1.35, size * 2.15, 40), libLit(mat(0xd9bd88, { roughness: 0.4, side: THREE.DoubleSide }))); h.rotation.x = Math.PI / 2 - 0.466; ball.add(h); }   // (tipped 26.7°)
    if (name === "Earth") { const mo = new THREE.Group(); mo.position.copy(ball.position); arm.add(mo); const m = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), libLit(mat(0xcfcac0, { roughness: 0.6 }))); m.position.x = 0.072; mo.add(m); arm.userData.moon = mo; }
    arm.rotation.y = i * 2.4 + 0.7; g.add(arm); return [arm, year];
  });
}
// one of our years takes 80 seconds
function updateOrrery(dt) { const w = Math.PI * 2 / 80; (LIBFX.planets || []).forEach(([a, y]) => { a.rotation.y += dt * w / y; if (a.userData.moon) a.userData.moon.rotation.y += dt * w * 13.37 - dt * w; }); (LIBFX.wheels || []).forEach(([m, r]) => { m.rotation.y += dt * w * 1.6 * r; }); }
