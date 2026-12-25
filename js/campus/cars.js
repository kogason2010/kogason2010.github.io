/* js/campus/cars.js — The car park: a cobbled yard with old cars in it (coachwork.js), a lane out through a gate in the
   hedge and away over the hills, and two cars that come and go by themselves, stopping for whoever is in the way.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const YARD = { x0: 20, z0: 23, x1: 44, z1: 41, row: [26.6, 37.4], bay: i => 22.9 + i * 2.6 };   // two rows of eight bays, 2.6 m wide
const GATE = { x: WB, z: 32, half: 2.5 };   // in the hedge's east side
// the lane, from the yard to where it goes out of sight behind the hills
const LANE = [[44, 32], [50, 32], [58, 32], [66, 32], [78, 30], [92, 24.5], [107, 23], [122, 30], [136, 43], [150, 62]];
const LANE_W = 3.8;
const laneNear = (x, z, r) => LANE.some((p, i) => i && segDist(x, z, [LANE[i - 1][0], LANE[i - 1][1], p[0], p[1]]) < r);
// how high the ground is drawn at a point (its mesh is a 4 m grid, flat between; see buildGround)
function groundY(x, z) {
  const u = (x + 380) / 4, v = (z + 380) / 4, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, H = (p, q) => hillH(p * 4 - 380, q * 4 - 380);
  if (a + b < 1) { const o = H(i, j); return o + a * (H(i + 1, j) - o) + b * (H(i, j + 1) - o); }
  const o = H(i + 1, j + 1); return o + (1 - a) * (H(i, j + 1) - o) + (1 - b) * (H(i + 1, j) - o);
}

function buildParking() {
  const setts = aged("setts"), kerb = aged("dressed"), stone = aged("blocks"), { x0, z0, x1, z1 } = YARD, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  flat(new THREE.PlaneGeometry(x1 - x0, z1 - z0), setts, cx, 0.016, cz); CAMPUS.lots.push([x0, z0, x1, z1]);
  // kerbstones round it, with a way in from the path and one out to the lane; lines of pale setts between the bays
  const R = seeded(1952), stones = [], tone = () => { const k = 0.86 + R() * 0.28; return new THREE.Color(k, k * 0.98, k * 0.94); }, lay = (x, z, w, d, h) => stones.push({ x, y: h / 2, z, w, h, d, c: tone() });
  const run = (a, b, put, skip) => { for (let s = a; s < b;) { const l = Math.min(b - s, 0.75 + R() * 0.35), m = s + l / 2; if (!skip || !skip(m)) put(m, l * 0.975); s += l; } };
  run(x0, x1, (m, l) => lay(m, z0, l, 0.2, 0.10), m => m < 23.4); run(x0, x1, (m, l) => lay(m, z1, l, 0.2, 0.10)); run(z0, z1, (m, l) => lay(x0, m, 0.2, l, 0.10), m => m < 25); run(z0, z1, (m, l) => lay(x1, m, 0.2, l, 0.10), m => Math.abs(m - 32) < GATE.half);
  YARD.row.forEach(z => { for (let i = 0; i <= 8; i++) { const x = 21.6 + i * 2.6; run(z - 2.5, z + 2.5, (m, l) => lay(x, m, 0.12, l, 0.034)); } });
  { const im = new THREE.InstancedMesh(wornBox(0.09), kerb, stones.length); stones.forEach((s, i) => { im.setMatrixAt(i, tmp.compose(V(s.x, s.y, s.z), new THREE.Quaternion(), V(s.w, s.h, s.d))); im.setColorAt(i, s.c); }); im.receiveShadow = true; im.geometry.boundingSphere = new THREE.Sphere(V(cx, 0, cz), 16); im.frustumCulled = im.userData.cull = true; world.add(im); }

  buildLane(setts); buildGate(stone);

  /* the cars, noses toward the campus. (The duck waits in the empty bay beside the van's.) */
  const cream = 0xb0a27c, park = (kind, i, row, o, turned) => {
    const c = buildCar(kind, o), x = YARD.bay(i), z = YARD.row[row], [a, b, w] = c.userData.size; c.position.set(x + (R() - 0.5) * 0.16, 0, z + (R() - 0.5) * 0.3); c.rotation.y = (turned ? 0 : Math.PI) + (R() - 0.5) * 0.03; world.add(c);
    CAMPUS.boxes.push([x - w - 0.02, z - (b - a) / 2, x + w + 0.02, z + (b - a) / 2, "car", kind === "van" ? 1.85 : kind === "roadster" ? 0.95 : 1.5]); blobs.push([x, z, 2.5, 5.2, 0], [x, z, 2.0, 4.2, 0]);
  };
  park("roadster", 0, 0, { paint: 0x1c3a1e, seat: 1, plate: "TLC 254" }); park("runabout", 1, 0, { paint: 0x5b7f7c, roof: cream, wheel: cream, plate: "GC 1952" });
  park("saloon", 3, 0, { paint: 0x4f0d14, wheel: cream, white: 1, seat: 1, plate: "HPLC 1" }); park("estate", 4, 0, { paint: 0x26401f, wheel: cream, plate: "NMR 600" });
  park("saloon", 1, 1, { paint: 0x101113, wheel: 0x101113, white: 1, seat: 1, plate: "PH 7 00" }, true); park("runabout", 2, 1, { paint: 0x9a6a14, roof: 0x9a6a14, wheel: cream, plate: "UV 280" });
  park("roadster", 4, 1, { paint: 0x7c0f0c, wheel: cream, seat: 1, plate: "RF 0 33" }); park("saloon", 7, 1, { paint: 0x59636a, roof: 0x2c3338, wheel: 0x59636a, white: 1, plate: "MZ 524" });

  buildPump(); buildTraffic(cream);
}

// the lane: setts as far as the gate, then gravel worn into two tracks, following the ground
function buildLane(setts) {
  flat(new THREE.PlaneGeometry(GATE.x + 1 - YARD.x1, GATE.half * 2), setts, (GATE.x + 1 + YARD.x1) / 2, 0.015, 32);
  const curve = new THREE.CatmullRomCurve3(LANE.slice(2).map(([x, z]) => V(x, 0, z)), false, "catmullrom", 0.5), n = LIGHT ? 90 : 170, pos = [], uv = [], ix = [], across = [-0.62, -0.5, -0.22, 0, 0.22, 0.5, 0.62], p = V(0, 0, 0), t = V(0, 0, 0), L = curve.getLength();
  for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, p); curve.getTangentAt(i / n, t); across.forEach((a, j) => { const x = p.x - t.z * a * LANE_W, z = p.z + t.x * a * LANE_W; pos.push(x, groundY(x, z) + (Math.abs(a) > 0.55 ? -0.05 : 0.05), z); uv.push(j / 6, i / n * L / LANE_W); if (i && j) { const k = i * 7 + j; ix.push(k - 8, k - 1, k - 7, k - 7, k - 1, k); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < ix.length; k += 3) { const s = ix[k]; ix[k] = ix[k + 1]; ix[k + 1] = s; } g.setIndex(ix); g.computeVertexNormals(); }
  const map = ctex(512, 512, (c, w) => {
    c.fillStyle = "#6f6654"; c.fillRect(0, 0, w, w);
    const wear = c.createLinearGradient(0, 0, w, 0); [[0, "#3a4226ff"], [0.14, "#5c5442ff"], [0.28, "#8b8270ff"], [0.40, "#6a614eff"], [0.5, "#434d2cff"], [0.60, "#6a614eff"], [0.72, "#8b8270ff"], [0.86, "#5c5442ff"], [1, "#3a4226ff"]].forEach(([k, v]) => wear.addColorStop(k, v)); c.fillStyle = wear; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 42000; i++) { const x = Math.random() * w, k = Math.random(), s = 1 + Math.random() * 1.6; c.fillStyle = Math.abs(x / w - 0.5) < 0.10 && k < 0.8 ? "rgba(66,86,38,0.45)" : k < 0.5 ? "rgba(196,186,164,0.28)" : "rgba(40,36,28,0.30)"; c.fillRect(x, Math.random() * w, s, s); }
  });
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 1, color: 0x8c8a86 })); m.receiveShadow = true; m.userData.keep = true; world.add(m);
}

// The gate: two stone piers with balls on top and a lantern each, tall iron gates standing open, the campus's name over the
// way in, and a white pole that lifts when a car comes
function buildGate(stone) {
  const { x, z, half } = GATE, K = mason({ x, z, w: 3, d: 8, tall: 5, seed: 1066, trim: "dressed", place: { id: "gate", eave: 99 } }), iron = K.ironM;
  [-1, 1].forEach(s => {
    const pz = z + s * (half + 0.55);
    for (let i = 0; i < 6; i++) K.lay("rubble", { x, y: 0.22 + i * 0.44, z: pz, sx: 1.12 - i * 0.01, sy: 0.435, sz: 1.12 - i * 0.01, ry: (i % 2) * Math.PI / 2, c: K.tone(0.12) });
    K.lay("dressed", { x, y: 2.70, z: pz, sx: 1.34, sy: 0.16, sz: 1.34, c: K.tone(0.08) }); K.lay("dressed", { x, y: 2.84, z: pz, sx: 1.12, sy: 0.14, sz: 1.12, c: K.tone(0.08) }); K.lay("dressed", { x, y: 2.97, z: pz, sx: 0.5, sy: 0.14, sz: 0.5, c: K.tone(0.08) });
    K.put(K.trimM, new THREE.SphereGeometry(0.31, 24, 16).translate(x, 3.30, pz)); K.put(K.trimM, new THREE.CylinderGeometry(0.13, 0.19, 0.10, 16).translate(x, 3.05, pz));
    // a low wall from each pier into the hedge
    for (let i = 0; i < 2; i++) for (let r = 0; r < 4; r++) K.lay("rubble", { x: x + K.R2(-0.03, 0.03), y: 0.2 + r * 0.4, z: pz + s * (0.9 + i * 0.75), sx: 1.72, sy: 0.4, sz: 0.76, c: K.tone(0.2) }); K.lay("dressed", { x, y: 1.70, z: pz + s * 1.28, sx: 1.8, sy: 0.14, sz: 1.5, c: K.tone(0.1) });
    // the gate leaf, folded back against the hedge
    const G = (gx, gy, w, h, d) => K.put(iron, new THREE.BoxGeometry(w, h, d).translate(gx, gy, pz - s * 0.46)); const a = x - 0.62, b = a - 2.3, top = q => 1.75 + 0.5 * Math.sin((a - q) / 2.3 * Math.PI / 2);
    G((a + b) / 2, 0.16, 2.3, 0.06, 0.04); G((a + b) / 2, 1.02, 2.3, 0.05, 0.04); G(a, 1.0, 0.07, 1.8, 0.07); G(b, 1.2, 0.06, 2.2, 0.06);
    for (let i = 1; i < 16; i++) { const q = a - 2.3 * i / 16, h = top(q); G(q, h / 2 + 0.05, 0.022, h, 0.022); K.put(iron, new THREE.ConeGeometry(0.028, 0.13, 6).translate(q, h + 0.10, pz - s * 0.46)); }
    K.put(iron, wire(Array.from({ length: 9 }, (_, i) => V(a - 2.3 * i / 8, top(a - 2.3 * i / 8) - 0.05, pz - s * 0.46)), 0.02));
    K.lantern(x - 0.92, 2.10, pz, 1.0, { a: -Math.PI / 2 });
    CAMPUS.later.push([x - 0.2, pz, 0.75, "post"], [x - 1.8, pz - s * 0.46, 0.3, "post"], [x - 2.7, pz - s * 0.46, 0.25, "post"]);
  });
  // the arch over the way: two bows, uprights between them, scrolls at its feet, and the name
  const bow = (h, r) => K.put(iron, wire(Array.from({ length: 17 }, (_, i) => { const t = i / 16, q = (t - 0.5) * 2; return V(x, h + (1 - q * q) * 0.95, z + q * (half + 0.5)); }), r, false, 8)); bow(3.45, 0.032); bow(4.0, 0.032);
  for (let i = 1; i < 14; i++) { if (i > 1 && i < 13) continue; const q = i / 7 - 1, y = 3.45 + (1 - q * q) * 0.95; K.put(iron, new THREE.BoxGeometry(0.024, 0.55, 0.024).translate(x, y + 0.27, z + q * (half + 0.5))); }
  const name = ctex(1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 104px Georgia, 'Times New Roman', serif"; g.fillStyle = "#e6c878"; g.fillText("KOGASON  CAMPUS", w / 2, h / 2 + 4, w - 20); });
  const nameM = new THREE.MeshStandardMaterial({ map: name, alphaTest: 0.45, roughness: 0.4, metalness: 0.1, emissive: 0xd8b868, emissiveMap: name, emissiveIntensity: 0.12 }); nameM.userData.glow = [0.12, 0.7]; FX.windowMats.push(nameM);
  // it bends with the arch: a strip of the lettering for each side
  [-1, 1].forEach(s => { const g = new THREE.PlaneGeometry(4.5, 0.56, 24, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = P.getX(i) / (half + 0.5); P.setY(i, P.getY(i) + 3.73 + (1 - q * q) * 0.95); } const m = new THREE.Mesh(g, nameM); m.position.set(x + s * 0.02, 0, z); m.rotation.y = s * Math.PI / 2; world.add(m); });
  K.finish(stone);
  // the pole: pivots by the south pier, with a weight on its short end
  const pole = FX.pole = new THREE.Group(); pole.position.set(x - 1.6, 1.0, z + half - 0.15); world.add(pole); const bands = ctex(256, 16, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#8f1d16" : "#e2dccb"; g.fillRect(i * w / 8, 0, w / 8, h); } });
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 4.6, 12).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0, -2.3 + 0.3), new THREE.MeshStandardMaterial({ map: bands, roughness: 0.6, color: 0xbdb6a6 })); { const U = arm.geometry.attributes.uv; for (let i = 0; i < U.count; i++) { const v = U.getY(i); U.setXY(i, v, 0.5); } }
  const weight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.34).translate(0, 0, 0.42), iron); arm.castShadow = weight.castShadow = true; arm.userData.keep = weight.userData.keep = true; pole.add(arm, weight); wbox(0.16, 1.05, 0.16, iron, x - 1.72, 0.52, z + half - 0.15);
}

// an old petrol pump at the yard's corner. (Iso-octane is what 100 on the octane scale is measured by.)
function buildPump() {
  const g = new THREE.Group(); g.position.set(43.0, 0, 24.2); g.rotation.y = -Math.PI * 0.21; world.add(g); const M = coachMaterials(), red = coachPaint(0x7a120e), cream = coachPaint(0xb0a27c);
  cyl(0.34, 0.38, 0.12, aged("dressed"), 0, 0.06, 0, g, 24); cyl(0.25, 0.27, 1.25, red, 0, 0.74, 0, g, 28); cyl(0.27, 0.27, 0.05, M.chrome, 0, 1.38, 0, g, 28); cyl(0.235, 0.25, 0.42, cream, 0, 1.60, 0, g, 28); cyl(0.27, 0.27, 0.04, M.chrome, 0, 1.82, 0, g, 28);
  const face = (t, y, r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 })); m.position.set(0, y, 0.262); g.add(m); const b = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 28), M.chrome); b.position.set(0, y, 0.262); g.add(b); };
  face(ctex(128, 128, (c, w) => { c.fillStyle = "#efe7d2"; c.fillRect(0, 0, w, w); c.strokeStyle = "#1c1a17"; c.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.beginPath(); c.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); c.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); c.stroke(); } c.beginPath(); c.moveTo(64, 70); c.lineTo(88, 34); c.stroke(); c.fillStyle = "#1c1a17"; c.font = "700 12px Arial"; c.textAlign = "center"; c.fillText("GALLONS", 64, 94); }), 1.60, 0.15);
  // the globe on top
  const globe = ctex(256, 128, (c, w, h) => { c.fillStyle = "#e8dfc6"; c.fillRect(0, 0, w, h); c.fillStyle = "#8f1d16"; c.textAlign = "center"; [64, 192].forEach(x => { c.font = "700 19px Georgia, serif"; c.fillText("ISO-OCTANE", x, 56); c.font = "700 32px Georgia, serif"; c.fillText("100", x, 88); }); });
  const gm = new THREE.MeshStandardMaterial({ map: globe, emissive: 0xffffff, emissiveMap: globe, emissiveIntensity: 0.1, roughness: 0.3 }); gm.userData.glow = [0.1, 1.1]; FX.windowMats.push(gm); const s = new THREE.Mesh(new THREE.SphereGeometry(0.23, 28, 18), gm); s.scale.z = 0.62; s.position.y = 2.05; s.castShadow = true; g.add(s);
  const hose = new THREE.Mesh(wire([V(0.24, 1.30, 0.05), V(0.42, 1.20, 0.10), V(0.46, 0.75, 0.12), V(0.40, 0.42, 0.12), V(0.33, 0.62, 0.12), V(0.29, 1.0, 0.10)], 0.02, false, 8), M.rubber); hose.castShadow = true; g.add(hose); box(0.05, 0.16, 0.08, M.chrome, 0.30, 1.06, 0.10, g);
  CAMPUS.later.push([43.0, 24.2, 0.4, "post"]); blobs.push([43.0, 24.2, 1.3, 1.3, 0]);
}

/* ---- coming and going ---- */
// Two cars keep the lane busy, one at a time: each drives in from the hills, parks nose-in, waits, backs out and leaves.
// Their back axles follow a line, so they turn as cars do. They stop for the robot vacuum and for anyone on foot.
const TRAFFIC = { list: [], wait: 6, busy: null };
function buildTraffic(cream) {
  const lamp = c => { const m = new THREE.MeshStandardMaterial({ color: tint(c), roughness: 0.05, metalness: 0.3, emissive: 0x000000 }); m.userData.env = 1.1; return m; }, head = lamp(0xc9c9c0), tail = lamp(0x5c0608); FX.carLamps = [head, tail];
  const sign = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.5, map: ctex(768, 384, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = "#17382b"; g.textAlign = "center"; g.font = "700 74px Georgia, 'Times New Roman', serif"; g.fillText("RETENTION TIME", w / 2, 230); g.font = "italic 400 36px Georgia, serif"; g.fillText("coffee roasted on campus", w / 2, 290); g.fillRect(210, 316, w - 420, 4);
    // a cup, and a peak for its steam
    g.fillRect(w / 2 - 46, 112, 84, 14); g.beginPath(); g.moveTo(w / 2 - 40, 118); g.quadraticCurveTo(w / 2 - 36, 166, w / 2 - 4, 166); g.quadraticCurveTo(w / 2 + 28, 166, w / 2 + 32, 118); g.fill(); g.strokeStyle = "#17382b"; g.lineWidth = 8; g.beginPath(); g.arc(w / 2 + 40, 134, 14, -1.4, 1.5); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2 - 70, 98); g.lineTo(w / 2 - 28, 98); g.bezierCurveTo(w / 2 - 12, 98, w / 2 - 12, 34, w / 2 - 4, 34); g.bezierCurveTo(w / 2 + 6, 34, w / 2 + 6, 98, w / 2 + 26, 98); g.lineTo(w / 2 + 62, 98); g.stroke();
  }) });
  const cars = [["van", { paint: 0x183a26, roof: cream, wheel: cream, plate: "RT 10 45", sign }, 7, 0, 38], ["runabout", { paint: 0x6d1a12, roof: cream, wheel: cream, white: 1, plate: "ECL 4 5", seat: 1 }, 5, 1, 26]];
  const beamT = ctex(64, 128, (g, w, h) => { for (let y = 0; y < h; y++) { const t = y / h, k = Math.pow(1 - t, 1.6) * 0.8, half = (0.10 + 0.40 * t) * w, l = g.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0); l.addColorStop(0, "rgba(255,226,170,0)"); l.addColorStop(0.5, `rgba(255,226,170,${k})`); l.addColorStop(1, "rgba(255,226,170,0)"); g.fillStyle = l; g.fillRect(0, y, w, 1); } });
  TRAFFIC.list = cars.map(([kind, o, bay, row, stay]) => {
    const car = buildCar(kind, { ...o, lamps: { head, tail } }), S = CARS[kind], base = S.axles[1] - S.axles[0], bx = YARD.bay(bay), up = row ? 1 : -1, zEnd = YARD.row[row] - up * base / 2, r = 3.0, aisle = 32 - up * 1.15, zs = aisle + up * r;   // up: which way its nose points in the bay
    car.visible = false; world.add(car); car.traverse(q => { q.userData.keep = true; if (q.isMesh) q.frustumCulled = true; });
    const arc = (ox, oz, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = a0 + (a1 - a0) * i / 8; return [ox + Math.cos(a) * r, oz + Math.sin(a) * r]; }), out = LANE.slice().reverse().slice(0, -2);
    const PI = Math.PI, into = [...out, [50, 32 - up * 0.3], [46.5, aisle], [bx + r + 0.4, aisle], ...arc(bx + r, zs, -up * PI / 2, row ? -PI : PI), [bx, (zs + zEnd) / 2], [bx, zEnd]];
    const back = [[bx, zEnd], [bx, (zs + zEnd) / 2], ...arc(bx - r, zs, 0, -up * PI / 2)], off = [[bx - r, aisle], [bx - r + 1.2, aisle], [46.5, aisle], [50, 32 - up * 0.3], ...LANE.slice(2)];
    const line = pts => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, "centripetal"); c.arcLengthDivisions = 600; return { c, L: c.getLength() }; };
    const beams = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 9).rotateX(-PI / 2).translate(0, 0.05, 4.5 + S.nose), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); if (!LIGHT) addDriver(car, S, o.paint); { const U = beams.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setY(i, 1 - U.getY(i)); } beams.renderOrder = 3; beams.visible = false; beams.userData.keep = true; car.add(beams);
    const hits = [0, 1, 2].map(() => { const c = [999, 999, S.wide * 1.2, "car"]; CAMPUS.later.push(c); return c; });
    return { kind, car, S, base, bay: [bx, YARD.row[row]], legs: [line(into), line(back), line(off)], leg: -1, s: 0, v: 0, stay, t: 0, hits, beams, held: 0, turn: 0 };
  });
}
// a robot at the wheel, sitting still, both hands on it
function addDriver(car, S, accent) {
  if (typeof cbotBuild !== "function") return; const p = cbotBuild({ role: "Driver", kind: "biped", h: 1, w: 1, accent, eye: "#7fe3ff", aerial: false }), k = 0.67;
  Object.assign(p, { state: "sit", sitBlend: 1, t: 1, lookYaw: 0 }); for (let i = 0; i < 60; i++) cbotPose(p, 0.1, false); p.arms.forEach((a, i) => { a.sh.rotation.set(-1.05, 0, i ? -0.12 : 0.12); a.el.rotation.x = -0.55; });
  p.root.scale.setScalar(k); p.root.position.set(0.29, 0.70 - 0.55 * k, S.seats[0] - 0.02); p.sk.castShadow = false; car.add(p.root);
}
const _tp = new THREE.Vector3(), _tq = new THREE.Vector3();
function updateTraffic(dt, time) {
  const T = TRAFFIC; if (!T.list.length) return; dt = Math.min(dt, 0.1);
  const moving = T.list.some(m => m.leg >= 0 && m.leg < 3);
  T.wait -= dt;
  if (!moving && T.wait <= 0) {   // whose turn: someone parked long enough goes, or someone who's away comes
    const go = T.list.filter(m => m.leg === 3 && m.t > m.stay), come = T.list.filter(m => m.leg === -1), m = go[0] || come[(Math.random() * come.length) | 0];
    if (m) { m.leg = m.leg === 3 ? 1 : 0; m.s = 0; m.v = 0; m.car.visible = true; }
  }
  let lift = 0;
  T.list.forEach(m => {
    if (m.leg === 3) { m.t += dt; return; } if (m.leg < 0) return;
    const { c, L } = m.legs[m.leg], rev = m.leg === 1, dir = rev ? -1 : 1, X = m.car.position.x, Z = m.car.position.z;
    // how fast: quick on the lane, slow in the yard, slower backing out; and always able to stop at the end
    let want = rev ? 1.1 : X > 62 ? 7.5 : X > 47 ? 4 : 2.4; if (m.leg !== 2) want = Math.min(want, Math.sqrt(2 * 1.2 * Math.max(0, L - m.s)) + 0.05);
    // anyone in the way?
    let blocked = false; const h = m.car.rotation.y, fx = Math.sin(h) * dir, fz = Math.cos(h) * dir, reach = (rev ? -m.S.tail : m.S.nose) + 0.6 + m.v * 0.9;
    if (m.s > 0.5) { const inWay = (x, z) => { const dx = x - X, dz = z - Z, f = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); return f > 0.5 && f < reach + 0.5 && side < m.S.wide + 0.55; }; if (DRV.y < 1.2 && inWay(DRV.x, DRV.z)) blocked = "robot"; else if ((FX.bots || []).some(b => !b.faded && inWay(b.x, b.z))) blocked = "bot"; }
    if (blocked) { want = 0; m.held += dt; if (blocked === "robot" && m.held > 1.6 && DRV.msgT <= 0) { m.held = -4; DRV.msgT = 2.5; toast(rev ? "Beep, beep! It's trying to back out" : "Beep, beep! You're in its way"); if (typeof carHorn === "function") carHorn(); } } else m.held = 0;
    m.v += Math.max(-5 * dt, Math.min(1.6 * dt, want - m.v)); m.s = Math.min(L, m.s + m.v * dt);
    // the back axle on its line, the body in front of it
    const u = m.s / L; c.getPointAt(u, _tp); c.getTangentAt(u, _tq); const a = Math.atan2(_tq.x * dir, _tq.z * dir), ax = -m.S.axles[0], nx = _tp.x + Math.sin(a) * m.base, nz = _tp.z + Math.cos(a) * m.base, far = Math.abs(_tp.x) > 62, y0 = far ? groundY(_tp.x, _tp.z) + 0.05 : 0.016, y1 = far ? groundY(nx, nz) + 0.05 : 0.016;
    m.car.position.set(_tp.x + Math.sin(a) * ax, y0 + (y1 - y0) * ax / m.base, _tp.z + Math.cos(a) * ax); m.car.rotation.set(0, a, 0); m.car.rotateX(-Math.atan2(y1 - y0, m.base)); m.car.rotateZ(Math.sin(time * 9) * 0.0022 * Math.min(1, m.v));
    // wheels roll; the front pair turns into the bend
    c.getTangentAt(Math.min(1, u + 0.4 / L), _tp); const bend = Math.atan2(_tp.x * _tq.z - _tp.z * _tq.x, _tp.x * _tq.x + _tp.z * _tq.z) / 0.4; m.turn += (Math.max(-0.65, Math.min(0.65, Math.atan(m.base * bend * dir))) - m.turn) * Math.min(1, dt * 6);
    m.car.userData.wheels.forEach((w, i) => { w.userData.spin.rotation.x += w.userData.side * dir * m.v * dt / WHEEL_R; if (i < 2) w.rotation.y = m.turn; });
    m.hits.forEach((q, i) => { const d = (i - 1) * 1.25; q[0] = m.car.position.x + Math.sin(a) * d; q[1] = m.car.position.z + Math.cos(a) * d; });
    const gx = m.car.position.x; if (gx > 49 && gx < 70 && m.leg !== 1) lift = 1;
    if (m.s >= L - 0.02) { if (m.leg === 0) { m.leg = 3; m.t = 0; m.v = 0; T.wait = 8 + Math.random() * 10; } else if (m.leg === 1) { m.leg = 2; m.s = 0; m.v = 0; } else { m.leg = -1; m.car.visible = false; m.hits.forEach(q => { q[0] = q[1] = 999; }); T.wait = 14 + Math.random() * 16; } }
  });
  T.list.forEach(m => { m.beams.visible = !!FX.night && m.leg >= 0 && m.leg < 3 && m.car.visible; });
  if (FX.pole) FX.pole.rotation.x += (lift * 1.32 - FX.pole.rotation.x) * Math.min(1, dt * 1.6);
}
