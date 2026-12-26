/* js/basement/basement.js — Spiral stair and the basement SFC suite: the room, the instrument bench, flammables cabinet, mat,
   cart and clock. The SFC, its workstation and the CO₂ supply are instruments: instruments/basement-*.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- Spiral stair: a round opening in the floor leads down to the basement SFC suite ---------- */
const STAIR = { x: -2.0, z: 3.35, r: 0.78 }, RISE = 0.2, NTREAD = 17;
const DTH = THREE.MathUtils.degToRad(25), GAP = THREE.MathUtils.degToRad(64);
const stairSteel = mat(0x56636b, { metalness: 0.55, roughness: 0.38 }), treadMat = mat(0x3d474e, { metalness: 0.45, roughness: 0.6 });
const railMat = mat(C.steel, { metalness: 0.7, roughness: 0.3 });
const treadGeo = (() => {
  const r0 = 0.07, r1 = 0.74, a = DTH / 2 + 0.012, s = new THREE.Shape();
  s.moveTo(r0 * Math.cos(-a), r0 * Math.sin(-a)); s.absarc(0, 0, r1, -a, a, false);
  s.lineTo(r0 * Math.cos(a), r0 * Math.sin(a)); s.absarc(0, 0, r0, a, -a, true);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return g;
})();
// angles run counter-clockwise seen from above; direction of angle a on the floor is (cos a, -sin a)
const treadTop = i => -(i + 1) * RISE;
// clip: nothing is built below this height (upstairs, the flight vanishes into the dark well)
function spiral(parent, i0, i1, poleBottom, poleTop, clip) {
  clip = clip == null ? -1e9 : clip;
  for (let i = i0; i <= i1; i++) {
    if (treadTop(i) - 0.035 > clip) {
      const t = new THREE.Mesh(treadGeo, treadMat); t.rotation.y = i * DTH; t.position.set(STAIR.x, treadTop(i) - 0.035, STAIR.z);
      t.castShadow = t.receiveShadow = true; parent.add(t);
    }
    const a = i * DTH + DTH * 0.35, bx = STAIR.x + Math.cos(a) * 0.71, bz = STAIR.z - Math.sin(a) * 0.71;
    const b0 = Math.max(treadTop(i), clip), b1 = treadTop(i) + 0.9;
    if (b1 - b0 > 0.05) cyl(0.009, 0.009, b1 - b0, railMat, bx, (b0 + b1) / 2, bz, parent, 6);
  }
  const pts = [];
  for (let a = i0 * DTH - DTH * 0.5; a <= i1 * DTH + DTH * 0.5 + 1e-6; a += DTH / 4) {
    const y = -(1 + a / DTH) * RISE + 0.9; if (y < clip) break;
    pts.push(new THREE.Vector3(STAIR.x + Math.cos(a) * 0.71, y, STAIR.z - Math.sin(a) * 0.71));
  }
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 4, 0.02, 8, false), railMat); rail.castShadow = true; parent.add(rail);
  // newel post where the handrail starts, standing on the top tread
  const p0 = pts[0]; cyl(0.024, 0.024, p0.y - treadTop(i0) + 0.02, railMat, p0.x, (p0.y + treadTop(i0)) / 2, p0.z, parent, 10);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 8), railMat); knob.position.copy(p0); parent.add(knob);
  cyl(0.055, 0.055, poleTop - poleBottom, stairSteel, STAIR.x, (poleTop + poleBottom) / 2, STAIR.z, parent, 16);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10), stairSteel); cap.position.set(STAIR.x, poleTop, STAIR.z); parent.add(cap);
}
// upstairs: guard rail round the opening (open on the room side), a short well, the top two treads
const gStairs = hotGroup("stairs", "Downstairs", new THREE.Vector3(STAIR.x, 1.5, STAIR.z));
(function () {
  const R = STAIR.r + 0.05, arc = Math.PI * 2 - GAP;
  [[1.02, 0.024], [0.56, 0.014]].forEach(([y, th]) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(R, th, 8, 80, arc), railMat);
    t.rotation.set(-Math.PI / 2, 0, GAP / 2); t.position.set(STAIR.x, y, STAIR.z); t.castShadow = true; t.userData.noNav = true; gStairs.add(t);
  });
  for (let j = 0; j < 9; j++) { const a = GAP / 2 + j * arc / 8; cyl(0.02, 0.02, 1.02, railMat, STAIR.x + Math.cos(a) * R, 0.51, STAIR.z - Math.sin(a) * R, gStairs, 8); }
  const kick = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.1, 80, 1, true, GAP / 2 + Math.PI / 2, arc), mat(C.yellow, { side: THREE.DoubleSide, roughness: 0.5 }));
  kick.position.set(STAIR.x, 0.05, STAIR.z); kick.userData.noNav = true; gStairs.add(kick);   // ring-shaped: the robot's map uses an exact disc instead
  const edge = new THREE.Mesh(new THREE.RingGeometry(STAIR.r, STAIR.r + 0.045, 64), mat(C.yellow, { roughness: 0.6 }));
  edge.rotation.x = -Math.PI / 2; edge.position.set(STAIR.x, 0.006, STAIR.z); gStairs.add(edge);
  // the well only goes as deep as the slab, so nothing hangs out under the diorama; it reads as a dark drop
  const well = new THREE.Mesh(new THREE.CylinderGeometry(STAIR.r, STAIR.r, 0.3, 64, 1, true), mat(0x56626a, { side: THREE.BackSide, roughness: 0.9 }));
  well.position.set(STAIR.x, -0.15, STAIR.z); gStairs.add(well);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(STAIR.r, 64), new THREE.MeshBasicMaterial({ color: 0x0b1115 }));
  dark.rotation.x = -Math.PI / 2; dark.position.set(STAIR.x, -0.29, STAIR.z); gStairs.add(dark);
  spiral(gStairs, 0, 5, -0.29, 0.98, -0.27);
})();

/* ---------- Basement: SFC suite (hidden until you take the stairs) ---------- */
const basement = new THREE.Group(); basement.visible = false; scene.add(basement);
const WTOP = -0.31, WH = WTOP - (BY - 0.3);
// Ground and sealed concrete, 4.8 m of it to a picture, with saw-cut joints 2.4 m apart. Drawn twice over from the same
// random numbers: once for the colour, and once for how polished each spot is (js/lab/room.js does the same for its tiles)
function concreteArt(shine) {
  let sd = 23; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  return (g, w) => {
    const k = w / 1024; g.fillStyle = shine ? "rgb(255,112,255)" : "#a6acab"; g.fillRect(0, 0, w, w);
    const blot = (x, y, r, a, b) => { for (const dx of [-w, 0, w]) for (const dy of [-w, 0, w]) { if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > w) continue; const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } };   // (wrapped round the edges, so the picture tiles)
    for (let i = 0; i < 150; i++) { const d = rnd(), r = (24 + rnd() * 130) * k, al = 0.03 + rnd() * 0.06; blot(rnd() * w, rnd() * w, r, shine ? `rgba(255,${d < 0.5 ? 70 : 160},255,${al * 2.4})` : d < 0.45 ? `rgba(66,74,78,${al})` : d < 0.85 ? `rgba(214,218,217,${al})` : `rgba(150,136,116,${al})`, shine ? "rgba(255,112,255,0)" : "rgba(150,156,158,0)"); }
    // the sand and small stones the grinding brought up
    const N = LIGHT ? 2600 : 11000; for (let i = 0; i < N; i++) { const big = rnd() < 0.05, r = (big ? 1.6 + rnd() * 2.2 : 0.5 + rnd() * 0.9) * k, x = rnd() * w, y = rnd() * w, d = rnd(), al = 0.12 + rnd() * 0.25; g.fillStyle = shine ? `rgba(255,${80 + d * 60 | 0},255,0.4)` : d < 0.5 ? `rgba(222,224,220,${al})` : d < 0.85 ? `rgba(70,78,82,${al})` : `rgba(142,120,96,${al})`; g.beginPath(); g.ellipse(x, y, r, r * (0.6 + rnd() * 0.4), rnd() * 3, 0, 7); g.fill(); }
    if (!LIGHT) for (let i = 0; i < 5; i++) { let x = rnd() * w, y = rnd() * w, a = rnd() * 6.3; g.strokeStyle = shine ? "rgba(255,190,255,0.5)" : "rgba(58,64,68,0.32)"; g.lineWidth = 0.9 * k; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 26; s++) { a += (rnd() - 0.5) * 0.8; x += Math.cos(a) * 9 * k; y += Math.sin(a) * 9 * k; g.lineTo(x, y); } g.stroke(); }   // hairline cracks
    // the joints: a dark cut with a worn, lighter edge
    [0, 0.5].forEach(f => { const c = f * w; [[c - 3 * k, 7 * k, shine ? "rgba(255,150,255,0.5)" : "rgba(222,226,225,0.35)"], [c - 1.4 * k, 2.8 * k, shine ? "rgb(255,235,255)" : "rgba(40,46,50,0.9)"]].forEach(([at, th, col]) => { g.fillStyle = col; g.fillRect(at, 0, th, w); g.fillRect(0, at, w, th); if (!f) { g.fillRect(at + w, 0, th, w); g.fillRect(0, at + w, w, th); } }); });
  };
}
const concreteTex = tex(concreteArt(false), FLOOR_PX, FLOOR_PX), concreteShine = tex(concreteArt(true), FLOOR_PX, FLOOR_PX); concreteShine.encoding = THREE.LinearEncoding;
[concreteTex, concreteShine].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ROOMSZ / 4.8, ROOMSZ / 4.8); t.anisotropy = LIGHT ? 4 : 16; });
box(ROOMSZ, 0.3, ROOMSZ, 0x5d666b, ROOMMID, BY - 0.15, ROOMMID, basement).userData.shell = true;
dropShadow(basement, BY - 0.7);
const bFloor = new THREE.Mesh(new THREE.PlaneGeometry(ROOMSZ, ROOMSZ), new THREE.MeshStandardMaterial({ map: concreteTex, roughnessMap: concreteShine, roughness: 0.92, metalness: 0 }));
bFloor.rotation.x = -Math.PI / 2; bFloor.position.set(ROOMMID, BY + 0.002, ROOMMID); bFloor.receiveShadow = true; bFloor.userData.keep = bFloor.userData.shell = true; basement.add(bFloor);
// painted block walls
const blockTex = tex((g, w, h) => {
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, k = w / 512, bw = w / 2, bh = h / 4, j = 3.2 * k;
  g.fillStyle = "#aeb6b3"; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
    if (r % 2 === 0 && c < 0) continue; const x = (c + (r % 2) * 0.5) * bw + j, y = r * bh + j, W = bw - j * 2, H2 = bh - j * 2, v = ((r * 5 + (((c % 2) + 2) % 2) * 3) % 4) * 2 - 3;   // (the block cut by the picture's edge is the same one on both sides)
    g.fillStyle = `rgb(${214 + v},${220 + v},${217 + v})`; g.fillRect(x, y, W, H2);
    g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(x, y, W, 1.6 * k); g.fillStyle = "rgba(84,96,94,0.35)"; g.fillRect(x, y + H2 - 1.6 * k, W, 1.8 * k); g.fillStyle = "rgba(84,96,94,0.16)"; g.fillRect(x + W - 1.4 * k, y, 1.4 * k, H2);
  }
  for (let i = 0; i < 5200; i++) { const d = rnd(), s = (0.7 + rnd() * 1.5) * k; g.fillStyle = d < 0.5 ? "rgba(255,255,255,0.22)" : "rgba(92,104,102,0.13)"; g.fillRect(rnd() * w, rnd() * h, s, s); }   // the open grain of the blocks, under the paint
}, LIGHT ? 256 : 512, LIGHT ? 256 : 512);
blockTex.wrapS = blockTex.wrapT = THREE.RepeatWrapping; blockTex.anisotropy = 8;
const baseWalls = [];
function blockWall(len, x, z, ry) {
  const t = blockTex.clone(); t.needsUpdate = true; t.repeat.set(len / 0.8, WH / 0.8);
  const m = plane(len, WH, new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0 }), x, BY - 0.3 + WH / 2, z, ry, basement); m.receiveShadow = m.userData.keep = m.userData.shell = true; baseWalls.push(m);
}
[box(0.3, WH, ROOMSZ, 0xc9d0cd, -4.35, BY - 0.3 + WH / 2, ROOMMID, basement), box(ROOMSZ, WH, 0.3, 0xc9d0cd, ROOMMID, BY - 0.3 + WH / 2, -4.35, basement)].forEach(m => { m.userData.shell = true; });
blockWall(ROOMSZ, -4.199, ROOMMID, Math.PI / 2);
blockWall(ROOMSZ, ROOMMID, -4.199, 0);
box(0.34, 0.05, ROOMSZ + 0.04, 0xeef1ef, -4.35, WTOP + 0.025, ROOMMID, basement);
box(ROOMSZ + 0.04, 0.05, 0.34, 0xeef1ef, ROOMMID, WTOP + 0.025, -4.35, basement);
box(0.05, 0.9, ROOMSZ, 0x7d8f96, -4.17, BY + 0.45, ROOMMID, basement, { roughness: 0.6 });          // painted dado band
box(ROOMSZ, 0.9, 0.05, 0x7d8f96, ROOMMID, BY + 0.45, -4.17, basement, { roughness: 0.6 });
// exposed services along the tops of the walls
[[0.045, C.steel, 3.02, 0.6], [0.032, 0xb87333, 2.86, 0.35], [0.022, 0x8a9499, 2.74, 0.5]].forEach(([r, c, y, m]) => {
  cyl(r, r, ROOMSZ, c, ROOMMID, BY + y, -4.1 + r, basement, 12, { metalness: m, roughness: 0.4 }).rotation.z = Math.PI / 2;
  cyl(r, r, ROOMSZ, c, -4.1 + r, BY + y, ROOMMID, basement, 12, { metalness: m, roughness: 0.4 }).rotation.x = Math.PI / 2;
});
for (let s = -3.6; s <= 4.9; s += 1.7) { box(0.03, 0.36, 0.06, 0x6b767c, s, BY + 2.88, -4.17, basement); box(0.06, 0.36, 0.03, 0x6b767c, -4.17, BY + 2.88, s, basement); }
// wall-mounted light fittings
const fixMat = new THREE.MeshBasicMaterial({ color: 0xf2f8ff });
const BASE_FITTINGS = [[-1.6, -4.13, 0], [1.4, -4.13, 0], [-4.13, -0.6, 1], [-4.13, 1.9, 1]];   // x, z, and 1 on the left wall
BASE_FITTINGS.forEach(([x, z, side]) => {
  const g = new THREE.Group(); g.position.set(x, BY + 2.55, z); if (side) g.rotation.y = Math.PI / 2; basement.add(g);
  box(1.2, 0.09, 0.12, 0xdfe5e8, 0, 0, 0.02, g).userData.shell = true; box(1.1, 0.04, 0.02, fixMat, 0, -0.01, 0.085, g).castShadow = false;
});
const bLight = new THREE.PointLight(0xeef6ff, 0.55, 9, 2); bLight.position.set(-0.4, BY + 2.7, -1.2); scene.add(bLight);
// floor drain and safety striping in front of the gas cylinders
const drainTex = tex((g, w, h) => { g.fillStyle = "#59636a"; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill(); g.fillStyle = "#1c2226"; for (let x = 18; x < w - 12; x += 12) g.fillRect(x, 22, 5, h - 44); g.strokeStyle = "#3d464c"; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.stroke(); }, 128, 128);
const drain = new THREE.Mesh(new THREE.CircleGeometry(0.13, 32), new THREE.MeshStandardMaterial({ map: drainTex, transparent: true, roughness: 0.85, metalness: 0.1 }));
drain.rotation.x = -Math.PI / 2; drain.position.set(1.2, BY + 0.006, 0.6); drain.receiveShadow = true; basement.add(drain);
const stripeTex = tex((g, w, h) => { g.fillStyle = "#f2c230"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f2428"; for (let x = -h; x < w; x += 28) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 14, h); g.lineTo(x + 14 + h, 0); g.lineTo(x + h, 0); g.fill(); } }, 256, 32);
const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.12), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.6 }));
stripe.rotation.set(-Math.PI / 2, 0, Math.PI / 2); stripe.position.set(-3.6, BY + 0.007, -1.95); stripe.receiveShadow = true; basement.add(stripe);

// stair from the ceiling opening down to the basement floor
const gUp = hotGroup("upstairs", "Upstairs", new THREE.Vector3(STAIR.x + 0.3, BY + 0.75, STAIR.z + 0.5), basement, "down");
spiral(gUp, 0, NTREAD - 1, BY, 0.98);
cyl(0.16, 0.16, 0.04, stairSteel, STAIR.x, BY + 0.02, STAIR.z, gUp, 20);

/* SFC bench along the back wall */
box(4.8, 1.22, 0.78, C.cab, 0.1, BY + 0.61, -3.81, basement);
for (let x = -2.1; x <= 2.3; x += 0.8) { box(0.76, 1.0, 0.014, C.cab, x + 0.4, BY + 0.6, -3.415, basement, { roughness: 0.55 }); box(0.12, 0.014, 0.03, C.steel, x + 0.4, BY + 1.02, -3.395, basement, { metalness: 0.6 }); }
box(4.9, 0.06, 0.82, C.epoxy, 0.1, BY + 1.31 - 0.03, -3.8, basement);
// a slim strip of light along the foot of the bench
const baseKickMat = new THREE.MeshBasicMaterial({ color: 0xf2f8ff });
{ const k = box(4.62, 0.012, 0.012, baseKickMat, 0.1, BY + 0.055, -3.408, basement); k.castShadow = k.receiveShadow = false; }
// flammables cabinet
box(0.9, 1.1, 0.55, C.yellow, 3.45, BY + 0.55, -3.86, basement, { roughness: 0.5 });
box(0.012, 0.9, 0.01, 0xb08a1c, 3.45, BY + 0.58, -3.58, basement);
plane(0.36, 0.08, new THREE.MeshBasicMaterial({ map: flamTex }), 3.45, BY + 0.95, -3.582, 0, basement);
// anti-fatigue mat in front of the instrument bench
const matTex = tex((g, w, h) => { g.fillStyle = "#23292d"; g.fillRect(0, 0, w, h); g.fillStyle = "#2e353a"; for (let y = 4; y < h; y += 10) for (let x = 4 + ((y / 10) % 2) * 5; x < w; x += 10) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); } g.strokeStyle = "#f2c230"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); }, 256, 80);
const bmat = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.75), new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.95 }));
bmat.rotation.x = -Math.PI / 2; bmat.position.set(-0.25, BY + 0.008, -2.98); bmat.receiveShadow = true; basement.add(bmat);
// a steel cart with spare solvent, and what goes with it (js/core/glassware.js, js/core/benchware.js)
(function () {
  const cx = 2.35, cz = -1.75, steelM = { metalness: 0.6, roughness: 0.35 };
  [0.18, 0.62, 0.95].forEach(y => box(0.9, 0.025, 0.55, C.steel, cx, BY + y, cz, basement, steelM));
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    cyl(0.014, 0.014, 0.88, C.steel, cx + sx * 0.43, BY + 0.53, cz + sz * 0.255, basement, 8, steelM);
    cyl(0.035, 0.035, 0.03, 0x2a2f33, cx + sx * 0.4, BY + 0.05, cz + sz * 0.23, basement, 12).rotation.x = Math.PI / 2;
  });
  box(0.03, 0.03, 0.5, 0x2a2f33, cx + 0.47, BY + 0.98, cz, basement);
  // solvent for the week, a carton of vials, gloves, and a bucket to carry a bottle in
  const W = new Ware(basement, 0.4), T = BY + 0.9625; bottle(cx - 0.30, T, cz - 0.10, 0.078, 0.315, 0xe8eef1, 0x24292d, W, { of: "hexane", fill: 0.85, face: 0.1 }); bottle(cx - 0.12, T, cz - 0.13, 0.078, 0.315, 0xe8eef1, 0x2f8f4e, W, { of: "meoh", fill: 0.9, face: -0.05 }); bottle(cx + 0.06, T, cz - 0.10, 0.078, 0.315, 0xe8eef1, 0x2f8f4e, W, { of: "meoh", fill: 0.45, face: 0.12 }); bottle(cx - 0.02, T, cz + 0.10, 0.060, 0.245, 0xe8eef1, 0xd9a21b, W, { of: "ipa", fill: 0.7, face: 0 });
  carrier(W, cx + 0.30, T, cz + 0.06, -0.2, 0x2a4f8a, "etoh", 0xd9731b); vialRack(W, cx - 0.26, T, cz + 0.17, 0.08, 10, 5, 1.7, (i, j) => (i * 5 + j > 41 ? null : i % 4 < 2 ? 0x2f6fb5 : 0xe9ecea), 0xdfe4e6);
  carton(W, cx - 0.18, BY + 0.6325, cz, 0.06, 0.36, 0.19, 0.28, "Collection bottles\n1 L, pack of 6"); gloveBox(W, cx + 0.22, BY + 0.6325, cz + 0.05, -0.1, "L", 0x2f7f6a); carton(W, cx, BY + 0.1925, cz, -0.03, 0.50, 0.26, 0.38, "SFC columns\n4.6 × 250 mm"); W.done();
})();
basementClock = wallClock(basement, 2.75, BY + 2.05, -4.16, 0.24);

/* ---- the rest of the room: storage along the left wall, a sample freezer, a pallet of
        consumables, a spill kit and an extinguisher, and floor markings for the walkway and the cart's bay ---- */
(function () {
  let rs = 606; const R = () => { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; };   // (seeded() isn't loaded yet)
  const steelM = { metalness: 0.6, roughness: 0.35 }, F = BY;
  // wire shelving against the left wall: four shelves of boxes, amber solvent bottles and binders
  const SX = -3.88, SZ = 1.0;
  [-0.88, 0.88].forEach(dz => [-0.22, 0.22].forEach(dx => cyl(0.014, 0.014, 1.9, C.steel, SX + dx, F + 0.95, SZ + dz, basement, 8, steelM)));
  // four shelves, facing +x: cartons, solvent in amber glass, binders
  const STOCK = [["Gloves, nitrile\n10 × 100, size M", 0.40, 0.27], ["Solvent inlet filters\npack of 20", 0.24, 0.16], ["Pipette tips\n200 µL, 10 × 96", 0.34, 0.24], ["Filters, PTFE\n0.2 µm, 47 mm", 0.27, 0.19], ["Lab wipes\n30 boxes", 0.42, 0.32], ["Vial caps\nPTFE and silicone", 0.28, 0.18], ["Tubing, PEEK\n1/16 in", 0.30, 0.22], ["Bottles, 1 L\nborosilicate", 0.36, 0.30]];
  let sk = 0; [0.12, 0.62, 1.12, 1.62].forEach((y, k) => {
    box(0.48, 0.02, 1.8, C.steel, SX, F + y, SZ, basement, steelM); const W = new Ware(basement, 0.4), T = F + y + 0.01, FA = Math.PI / 2;
    for (let z = SZ + 0.84; z > SZ - 0.62;) {   // from the front along to the back
      const kind = R(); if (kind < 0.55) { const [t, w, h] = STOCK[sk++ % STOCK.length]; if (z - w < SZ - 0.86) break; carton(W, SX, T, z - w / 2, FA + (R() - 0.5) * 0.05, w - 0.015, h, 0.38, t); if (R() < 0.35 && k < 3) carton(W, SX + 0.02, T + h, z - w / 2, FA + (R() - 0.5) * 0.25, 0.20, 0.12, 0.26, STOCK[(sk + 3) % STOCK.length][0]); z -= w + 0.01; }
      else if (kind < 0.78 && k < 3) { const list = [["dcm", 0x24292d], ["etoac", 0x24292d], ["water", 0x1f5fb0]]; for (let i = 0; i < 3 && z - 0.14 > SZ - 0.86; i++) {   // solvent on one shelf, wash bottles and made-up buffers on the others
        const f = FA + (R() - 0.5) * 0.3; if (k === 2) bottle(SX + 0.10, T, z - 0.066, 0.058, 0.245, 0xe8eef1, list[i][1], W, { of: list[i][0], fill: 0.9, face: f }); else if (k === 1) washBottle(SX + 0.10, T, z - 0.066, 0.050, 0.200, ["ipa", "methanol", "water"][i], W, f); else mediaBottle(SX + 0.08, T, z - 0.066, 0.055, 0.215, 0xf0f8fc, 0.85, W, { ml: 1000, face: f, tape: [["pH 7 buffer", "pH 4 buffer", "wash"][i], ["green", "yellow", "white"][i]] }); z -= 0.132; } }
      else { const S = [["CO₂ supply\ninspections", 0x2f6fb5], ["SFC methods", 0xc23a3a], ["Chiral screens\n2025 – 2026", 0x3a7d44], ["Safety data\nGases", 0xd9a21b]]; for (let i = 0; i < 3 && z - 0.08 > SZ - 0.86; i++) { const [t, c] = S[(i + k) % 4]; binder(W, SX + 0.06 - R() * 0.02, T, z - 0.036, FA, c, t, 0.070, 0.335, 0.262); z -= 0.075; } z -= 0.03; }
    }
    W.done();
  });
  // an upright sample freezer at the back wall, -20 °C on its display
  const FX0 = 4.75, FZ = -3.75;
  box(0.78, 1.85, 0.72, 0xf1f3f3, FX0, F + 0.925, FZ, basement, { roughness: 0.4 });
  box(0.74, 1.6, 0.02, 0xe6eaeb, FX0, F + 0.88, FZ + 0.37, basement, { roughness: 0.35 });
  box(0.03, 0.5, 0.04, C.steel, FX0 - 0.3, F + 1.1, FZ + 0.4, basement, steelM);
  const disp = tex((g, w, h) => { g.fillStyle = "#0c1a14"; g.fillRect(0, 0, w, h); g.fillStyle = "#5fe39a"; g.font = "700 30px monospace"; g.textAlign = "center"; g.fillText("-20.1 °C", w / 2, 40); }, 160, 56);
  plane(0.2, 0.07, new THREE.MeshBasicMaterial({ map: disp }), FX0 + 0.15, F + 1.76, FZ + 0.362, 0, basement);
  const lab2 = tex((g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "#c23a3a"; g.fillRect(0, 0, w, 16); g.fillStyle = "#1f2428"; g.font = "600 13px sans-serif"; g.fillText("SAMPLES · -20 °C", 8, 34); g.font = "400 11px sans-serif"; g.fillText("No food or drink", 8, 52); }, 140, 64);
  plane(0.22, 0.1, new THREE.MeshBasicMaterial({ map: lab2 }), FX0 + 0.1, F + 1.35, FZ + 0.382, 0, basement);
  // a pallet of boxed consumables, shrink-wrapped
  const PX = -0.15, PZ = 4.45;
  for (let i = 0; i < 3; i++) box(1.0, 0.04, 0.12, 0xb8946a, PX, F + 0.13, PZ - 0.42 + i * 0.42, basement, { roughness: 0.9 });
  [-0.42, 0, 0.42].forEach(dx => box(0.1, 0.1, 1.0, 0xa98560, PX + dx, F + 0.05, PZ, basement, { roughness: 0.9 }));
  { const W = new Ware(basement); [[-0.25, -0.24, 0], [0.25, -0.24, 0], [-0.25, 0.24, 0], [0.25, 0.24, 0], [0, -0.24, 1], [0, 0.24, 1]].forEach(([dx, dz, lvl], i) => carton(W, PX + dx, F + 0.15 + lvl * 0.325, PZ + dz, (R() - 0.5) * 0.03, lvl ? 0.9 : 0.48, 0.32, 0.46, ["Solvent bottles\n4 × 2.5 L", "Autosampler vials\n1.5 mL, 10 × 500", "Waste carboys\n10 L"][i % 3])); W.done(); }
  const wrap = box(1.02, 0.68, 1.0, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, transparent: true, opacity: 0.18, depthWrite: false }), PX, F + 0.48, PZ, basement); wrap.castShadow = false;
  // spill kit drum and a fire extinguisher by the cylinders
  { const W = new Ware(basement), X = 4.95, Z = -2.75; W.shade(X, F, Z, 0.24); W.add("plastic", turnGeo([[0, 0], [0.225, 0], [0.236, 0.010], [0.240, 0.030], [0.240, 0.185], [0.246, 0.197], [0.240, 0.209], [0.240, 0.395], [0.246, 0.407], [0.240, 0.419], [0.240, 0.585], [0.246, 0.592], [0.246, 0.604], [0, 0.604]], 48), C.yellow, at3(X, F, Z)); W.add("plastic", turnGeo([[0.250, 0.590], [0.254, 0.594], [0.254, 0.634], [0.248, 0.642], [0.232, 0.644], [0.226, 0.636], [0, 0.636]], 48), INK.dark, at3(X, F, Z)); W.add("steel", new THREE.TorusGeometry(0.2555, 0.006, 8, 48), INK.steel, at3(X, F + 0.603, Z, 0, Math.PI / 2)); W.box("steel", 0.034, 0.030, 0.020, INK.steel, X - 0.18, F + 0.603, Z + 0.186, -0.77, 0.003);
    W.label(printed("spill", 230, 130, (g, w, h) => { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, w, h); g.fillStyle = "#15191c"; g.fillRect(0, 0, w, 44); g.fillStyle = "#f2c230"; g.textAlign = "center"; g.font = "700 31px Arial, sans-serif"; g.fillText("SPILL KIT", w / 2, 33); g.fillStyle = "#15191c"; g.font = "600 15px Arial, sans-serif"; g.fillText("Chemical · 75 L", w / 2, 68); g.font = "400 13px Arial, sans-serif"; g.fillText("Pads · socks · gloves · goggles", w / 2, 90); g.fillText("Bags and labels for the waste", w / 2, 110); }), 0.36, 0.2035, 0.2410, X, F + 0.302, Z, -0.55); W.done(); }
  { const W = new Ware(basement), X = -4.05, Z = -0.25, red = 0xc0282d; W.add("plastic", turnGeo([[0, 0.370], [0.058, 0.370], [0.066, 0.378], [0.067, 0.392], [0.067, 0.800], [0.062, 0.838], [0.044, 0.864], [0.022, 0.874], [0.020, 0.890], [0, 0.890]], 36), red, at3(X, F, Z)); W.add("steel", bar(0.017, 0.040, 16), INK.steel, at3(X, F + 0.885, Z)); W.box("steel", 0.030, 0.052, 0.040, INK.steel, X, F + 0.920, Z, 0, 0.004); W.add("plastic", boxGeo(0.026, 0.010, 0.125, 0.003), INK.dark, at3(X, F + 0.957, Z + 0.045, 0, -0.10)); W.add("plastic", boxGeo(0.024, 0.010, 0.105, 0.003), INK.dark, at3(X, F + 0.917, Z + 0.062, 0, 0.12)); W.add("steel", new THREE.TorusGeometry(0.012, 0.0018, 6, 18), INK.yellow, at3(X + 0.020, F + 0.936, Z + 0.004, Math.PI / 2)); W.tube("soft", [[X, F + 0.905, Z - 0.02], [X + 0.02, F + 0.905, Z - 0.075], [X + 0.03, F + 0.80, Z - 0.095], [X + 0.03, F + 0.58, Z - 0.092]], 0.0085, INK.dark); W.add("soft", turnGeo([[0.034, -0.170], [0.030, -0.100], [0.014, -0.030], [0.012, 0], [0, 0.002]], 24), INK.dark, at3(X + 0.03, F + 0.585, Z - 0.092));
    W.label(printed("ext", 150, 190, (g, w, h) => { g.fillStyle = "#f8f9f7"; g.fillRect(0, 0, w, h); g.fillStyle = "#15191c"; g.fillRect(0, 0, w, 40); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "700 26px Arial, sans-serif"; g.fillText("CO₂", w / 2, 29); g.fillStyle = "#15191c"; g.font = "700 17px Arial, sans-serif"; g.fillText("B : C", w / 2, 66); g.font = "400 13px Arial, sans-serif"; ["1  Pull the pin", "2  Aim at the base", "3  Squeeze", "4  Sweep"].forEach((t, i) => { g.textAlign = "left"; g.fillText(t, 18, 96 + i * 22); }); }), 0.105, 0.133, 0.0676, X, F + 0.60, Z, Math.PI / 2 - 0.25); W.box("steel", 0.10, 0.030, 0.085, INK.dark, X - 0.045, F + 0.74, Z, 0, 0.002); W.done(); }
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.25), new THREE.MeshStandardMaterial({ map: tex((g, w, h) => { g.fillStyle = "#c0282d"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "700 21px Arial, sans-serif"; g.fillText("FIRE", w / 2, 30); g.fillText("EXTINGUISHER", w / 2, 54, w - 14); g.fillRect(w / 2 - 15, 84, 30, 74); g.beginPath(); g.arc(w / 2, 84, 15, Math.PI, 0); g.fill(); g.fillRect(w / 2 - 5, 60, 10, 14); g.fillRect(w / 2 - 5, 60, 32, 6); }, 128, 168), roughness: 0.5 })); s.position.set(-4.165, F + 1.32, -0.25); s.rotation.y = Math.PI / 2; basement.add(s); }
  // floor markings: a walkway from the stairs to the bench, and a bay for the cart
  const tape = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.6 });
  [-1.25, 0.15].forEach(x => { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 4.6), tape); t.rotation.x = -Math.PI / 2; t.position.set(x, F + 0.006, 0.0); t.receiveShadow = true; basement.add(t); });
  [[2.35, -1.25, 1.25, 0.06], [2.35, -2.25, 1.25, 0.06], [1.73, -1.75, 0.06, 1.06], [2.97, -1.75, 0.06, 1.06]].forEach(([x, z, w, d]) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(w, d), tape); t.rotation.x = -Math.PI / 2; t.position.set(x, F + 0.006, z); basement.add(t); });
})();
