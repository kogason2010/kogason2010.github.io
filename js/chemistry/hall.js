/* js/chemistry/hall.js — What fills NCA's hall, round the benches and the assembly line: the cell the robot arms work in,
   racks of cartons, the big display over them, the painted lane and the carriers that go round it, the dispatch door they
   leave by, plants, and the lab-assist bots. The line itself is js/chemistry/assembly.js, the glass column js/chemistry/column.js.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const HALL = { carts: [], bots: [], tick: [], door: null, wall: null, path: null };
const hallDim = () => LAB_ON ? Math.max(0, CHEM_LIGHT.dim) : night ? 1 : 0;   // 0 by day, 1 with the lights off
const HM = {};   // the hall's materials, by name
function hallMaterials() {
  const M = (n, c, o) => { HM[n] = mat(c, o); };
  M("white", 0xeef1f2, { roughness: 0.38 }); M("pale", 0xd9dfe3, { roughness: 0.5 }); M("alu", 0xd3d9dd, { roughness: 0.36, metalness: 0.45 }); M("steel", 0x8b969d, { roughness: 0.38, metalness: 0.7 });
  M("dark", 0x2a3138, { roughness: 0.5, metalness: 0.2 }); M("black", 0x14181c, { roughness: 0.6 }); M("rubber", 0x1b1f22, { roughness: 0.92 }); M("blue", 0x2566ad, { roughness: 0.42 }); M("navy", 0x20405f, { roughness: 0.5 });
  M("yellow", 0xf0bd2c, { roughness: 0.45 }); M("pot", 0xe9ebe9, { roughness: 0.6 }); M("soil", 0x3a2a1e, { roughness: 1 }); M("tote", 0x3c78b8, { roughness: 0.55 });
  HM.guard = new THREE.MeshStandardMaterial({ color: 0xbfe0f2, roughness: 0.06, transparent: true, opacity: 0.20, depthWrite: false, side: THREE.DoubleSide });
  HM.lamp = new THREE.MeshBasicMaterial({ color: 0xffffff });
}

/* ---------- the lane: a loop of straight runs with rounded corners ---------- */
// where things are, x and z. The carriers come in at the dock, give the line an empty pallet, take a finished system, and go
const HLANE = { near: 3.05, far: 6.45, dock: 6.08, inX: ASM.slotX(0), outX: ASM.slotX(6), side: 2.5, half: 0.56 };
// a path through points [x, z, how round the corner is], as a list of places a few centimetres apart, with how far along each is
function hallPath(P) {
  const V = P.map(p => new THREE.Vector2(p[0], p[1])), out = [V[0].clone()];
  for (let i = 1; i < V.length - 1; i++) {
    const a = V[i].clone().sub(V[i - 1]), b = V[i + 1].clone().sub(V[i]), r = Math.min(P[i][2] || 0, a.length() / 2, b.length() / 2); if (r < 0.01) { out.push(V[i].clone()); continue; }
    const s = V[i].clone().addScaledVector(a.normalize(), -r), e = V[i].clone().addScaledVector(b.normalize(), r);
    for (let k = 0; k <= 14; k++) { const t = k / 14, u = 1 - t; out.push(new THREE.Vector2(u * u * s.x + 2 * u * t * V[i].x + t * t * e.x, u * u * s.y + 2 * u * t * V[i].y + t * t * e.y)); }
  }
  out.push(V[V.length - 1].clone()); const at = [0]; for (let i = 1; i < out.length; i++) at.push(at[i - 1] + out[i].distanceTo(out[i - 1]));
  return { P: out, at, L: at[at.length - 1], get(s, to) { s = Math.max(0, Math.min(this.L, s)); let i = 1; while (i < at.length - 1 && at[i] < s) i++; const k = (s - at[i - 1]) / Math.max(1e-6, at[i] - at[i - 1]); return to.copy(out[i - 1]).lerp(out[i], k); },
    near(x, z) { let b = 0, d = 1e9; out.forEach((p, i) => { const q = Math.hypot(p.x - x, p.y - z); if (q < d) { d = q; b = i; } }); return at[b]; } };
}
// a stripe on the floor along a path, from `off - w / 2` to `off + w / 2` beside it, broken into dashes if asked. skip(x, z): where to leave it out
function hallStripe(path, off, w, y, dash, skip) {
  const P = [], X = [], N = path.P.length, side = i => { const a = path.P[Math.max(0, i - 1)], b = path.P[Math.min(N - 1, i + 1)], dx = b.x - a.x, dz = b.y - a.y, l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
  const put = (p, n) => { [off - w / 2, off + w / 2].forEach(o => P.push(p.x + n[0] * o, y, p.y + n[1] * o)); };
  if (!dash) { for (let i = 0; i < N; i++) put(path.P[i], side(i)); for (let i = 0; i < N - 1; i++) { const k = i * 2; if (!skip || !skip((P[k * 3] + P[k * 3 + 9]) / 2, (P[k * 3 + 2] + P[k * 3 + 11]) / 2, path.at[i])) X.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  else { const p = new THREE.Vector2(), q = new THREE.Vector2(); for (let s = dash[2] || 0; s < path.L - dash[0]; s += dash[0] + dash[1]) { path.get(s + dash[0] / 2, p); if (skip && skip(p.x, p.y, s)) continue; for (let j = 0, o = P.length / 3; j <= 4; j++) { const at = s + dash[0] * j / 4; path.get(at, p); path.get(at + 0.02, q); const l = q.distanceTo(p) || 1; put(p, [-(q.y - p.y) / l, (q.x - p.x) / l]); if (j) { const k = o + (j - 1) * 2; X.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(X); return g;
}
const hallPaint = (c, o) => { const m = chemLit(new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, o)), { map: 1 }); return m; };
function hallFloorMesh(g, m, order) { const q = new THREE.Mesh(g, m); q.receiveShadow = true; q.userData.keep = q.userData.shell = true; q.renderOrder = order || 0; chem.add(q); FX_CHEM.paint.push(q); return q; }

function buildHallFloor() {
  FX_CHEM.paint = []; const L = HLANE;
  const path = HALL.path = hallPath([[-5.75, L.dock], [-2.9, L.dock, 0.9], [-1.0, L.near, 1.3], [L.inX, L.near], [L.inX, L.side], [L.inX, L.near], [L.outX, L.near], [L.outX, L.side], [L.outX, L.near], [L.outX, L.far, 0.8], [-1.8, L.far, 0.8], [-3.3, L.dock, 0.8], [-5.75, L.dock]]);
  HALL.stop = { dockOut: 0, infeed: 0, outfeed: 0 }; { let i = path.P.findIndex(p => p.x === L.inX && p.y === L.side); HALL.stop.infeed = path.at[i]; i = path.P.findIndex(p => p.x === L.outX && p.y === L.side); HALL.stop.outfeed = path.at[i]; HALL.stop.dock = path.L; }
  // (drawn as one lane: the loop without the two side steps up to the line)
  const lane = hallPath([[-4.2, L.dock], [-2.9, L.dock, 0.9], [-1.0, L.near, 1.3], [L.outX, L.near, 0.75], [L.outX, L.far, 0.8], [-1.8, L.far, 0.8], [-3.3, L.dock, 0.8], [-4.2, L.dock]]);
  { const fine = hallPath(lane.P.map(p => [p.x, p.y])), Q = new THREE.Vector2(); lane.fine = []; for (let s = 0; s < fine.L; s += 0.1) { fine.get(s, Q); lane.fine.push([Q.x, Q.y, s]); } }
  const over = (x, z, s) => lane.fine.some(q => Math.abs(q[2] - s) > 2.2 && Math.hypot(q[0] - x, q[1] - z) < L.half - 0.03), words = [[1.6, 1.45], [11.2, 1.3]], word0 = (x, z) => z > 6 && words.some(w => Math.abs(x - w[0]) < w[1]);   // (where the way in crosses the way out, and under the words)
  hallFloorMesh(hallStripe(lane, 0, L.half * 2, 0.0045), hallPaint(0x2a5f8f));
  hallFloorMesh(mergeGeos([-1, 1].map(s => hallStripe(lane, s * L.half, 0.045, 0.006, null, over)).map(g => paint(g, (x, y, z, c) => c.setHex(0xffffff)))), hallPaint(0xf4f7f8), 1);
  HALL.dash = hallPaint(0xbfe3f5, { emissive: 0x2f9fe0 }); hallFloorMesh(hallStripe(lane, 0, 0.05, 0.006, [0.42, 0.5, 0.3], (x, z, s) => over(x, z, s) || word0(x, z)), HALL.dash, 1);   // (they glow with the lights off)
  // yellow and black where the carriers cross to the line, and at the dock
  const haz = tex((g, w, h) => { g.fillStyle = "#f0bd2c"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d2226"; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * w / 4, h); g.lineTo(i * w / 4 + w / 8, h); g.lineTo(i * w / 4 + w / 8 + h, 0); g.lineTo(i * w / 4 + h, 0); g.fill(); } }, 256, 32); haz.wrapS = THREE.RepeatWrapping; haz.anisotropy = 8;
  const hazM = hallPaint(0xffffff, { map: haz }), tape = (x, z, w, d) => { const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.0065, z), u = g.attributes.uv; for (let i = 0; i < 4; i++) { const a = [u.getX(i), u.getY(i)]; w > d ? u.setXY(i, a[0] * w / 0.42, a[1]) : u.setXY(i, a[1] * d / 0.42, a[0]); } hallFloorMesh(g, hazM, 1); };
  [L.inX, L.outX].forEach(x => { tape(x - 0.60, 2.23, 0.07, 0.52); tape(x + 0.60, 2.23, 0.07, 0.52); });
  tape(-3.92, L.dock, 0.09, 1.9);
  // a pale blue ground for the cell
  hallFloorMesh(new THREE.PlaneGeometry(8.32, 3.5).rotateX(-Math.PI / 2).translate(10.0, 0.0042, 0.23), hallPaint(0x9fc0d8));
  // words painted on the lane
  const word = (s, x, z, w, ry) => { const t = tex((g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = "#eaf3f8"; g.font = "800 92px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, W / 2, H / 2 + 4); }, 768, 128); t.anisotropy = 8; const g = new THREE.PlaneGeometry(w, w / 6).rotateX(-Math.PI / 2).rotateY(ry || 0).translate(x, 0.007, z); hallFloorMesh(g, hallPaint(0xffffff, { map: t, transparent: true, depthWrite: false }), 2); };
  word("CARRIERS ONLY", 1.6, L.far + 0.02, 2.5); word("KEEP CLEAR", 11.2, L.far + 0.02, 2.2);
}

/* ---------- the dispatch door in the left wall ---------- */
const HDOCK = { z0: 5.13, z1: 7.03, h: 2.55 };   // (js/chemistry/room.js leaves the gap)
function buildHallDock() {
  const P = new LibParts(), zc = (HDOCK.z0 + HDOCK.z1) / 2, w = HDOCK.z1 - HDOCK.z0, X = -4.2;
  // frame, rubber down both sides, and the housing the shutter rolls into
  [HDOCK.z0 - 0.05, HDOCK.z1 + 0.05].forEach(z => { P.board(HM.steel, 0.10, HDOCK.h + 0.1, 0.10, X + 0.02, (HDOCK.h + 0.1) / 2, z); P.board(HM.yellow, 0.16, 0.9, 0.16, X + 0.12, 0.45, z + (z < zc ? -0.10 : 0.10)); P.board(HM.black, 0.165, 0.12, 0.165, X + 0.12, 0.3, z + (z < zc ? -0.10 : 0.10)); P.board(HM.black, 0.165, 0.12, 0.165, X + 0.12, 0.62, z + (z < zc ? -0.10 : 0.10)); });
  P.board(HM.steel, 0.24, 0.30, w + 0.36, X + 0.10, HDOCK.h + 0.2, zc); P.build(chem);
  const lampM = HALL.dockLamp = new THREE.MeshBasicMaterial({ color: 0xffb648 }); box(0.05, 0.07, 0.34, lampM, X + 0.24, HDOCK.h + 0.2, zc, chem).userData.keep = true;
  const sg = tex((g, W, H) => { g.fillStyle = "#1f2d3a"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.font = "800 60px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.fillText("DISPATCH", 26, 70); g.fillStyle = "#7fc4f0"; g.font = "500 26px 'IBM Plex Mono', monospace"; g.fillText("CARRIERS IN AND OUT", 28, 108); }, 384, 128); sg.anisotropy = 8;
  plane(1.5, 0.5, new THREE.MeshBasicMaterial({ map: sg }), X + 0.012, 3.32, zc, Math.PI / 2, chem);
  // the bay behind it, only ever seen through the opening
  const inside = tex((g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#2a3743"); gr.addColorStop(0.7, "#46586a"); gr.addColorStop(1, "#7b8d9b"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#e9f6ff"; g.fillRect(W * 0.12, 22, W * 0.76, 9); const R = seeded(5); for (let r = 0; r < 3; r++) for (let x = 14; x < W - 46;) { const bw = 34 + R() * 34, bh = 38 + R() * 26, y = H - 20 - r * 74; g.fillStyle = ["#b98f5f", "#a87f52", "#c39a69"][(R() * 3) | 0]; g.fillRect(x, y - bh, bw, bh); g.fillStyle = "rgba(255,255,255,0.55)"; g.fillRect(x + 6, y - bh + 8, bw * 0.35, 9); g.fillStyle = "#33424f"; g.fillRect(0, y, W, 6); x += bw + 7; }
  }, 256, 320);
  const through = m => { m.onBeforeCompile = sh => { sh.uniforms.uEye = { value: camera.position }; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBay;").replace("#include <project_vertex>", "#include <project_vertex>\nvBay = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBay; uniform vec3 uEye;").replace("#include <clipping_planes_fragment>", `{ vec3 h = mix( uEye, vBay, ( ${X.toFixed(3)} - 0.15 - uEye.x ) / ( vBay.x - uEye.x ) ); if ( h.z < ${HDOCK.z0.toFixed(3)} || h.z > ${HDOCK.z1.toFixed(3)} || h.y > ${HDOCK.h.toFixed(3)} ) discard; }`); }; return m; };
  const V = new THREE.Group(); V.userData.keep = V.userData.shell = true; chem.add(V); const back = through(new THREE.MeshBasicMaterial({ map: inside })), wall = through(new THREE.MeshBasicMaterial({ color: 0x3d4c59 })), floorIn = through(new THREE.MeshBasicMaterial({ color: 0x5b6d7b }));
  HALL.bay = [back, wall, floorIn].map(m => [m, m.color.clone()]);
  plane(w + 1.2, 2.9, back, -6.7, 1.45, zc, Math.PI / 2, V); [[HDOCK.z0 - 0.35, 0], [HDOCK.z1 + 0.35, Math.PI]].forEach(([z, r]) => plane(2.4, 2.9, wall, -5.6, 1.45, z, r, V)); const fl = plane(2.4, w + 1.2, floorIn, -5.55, 0.004, zc, 0, V); fl.rotation.x = -Math.PI / 2;
  // the shutter: slats, and a rubber edge. It goes up inside the wall
  const slat = tex((g, W, H) => { for (let i = 0; i < 16; i++) { const y = i * H / 16, gr = g.createLinearGradient(0, y, 0, y + H / 16); gr.addColorStop(0, "#f3f6f8"); gr.addColorStop(0.55, "#cfd7dc"); gr.addColorStop(0.9, "#a9b3ba"); gr.addColorStop(1, "#6f7b84"); g.fillStyle = gr; g.fillRect(0, y, W, H / 16 + 1); } }, 16, 512);
  const S = new THREE.Group(); S.userData.keep = true; S.position.set(X - 0.13, 0, zc); chem.add(S); const sh = plane(w + 0.02, HDOCK.h, new THREE.MeshStandardMaterial({ map: slat, roughness: 0.5, metalness: 0.25 }), 0, HDOCK.h / 2, 0, Math.PI / 2, S); sh.receiveShadow = sh.castShadow = true; box(0.06, 0.07, w, HM.rubber, 0, 0.035, 0, S);
  HALL.door = { S, k: 0, want: 0 };
}
function hallDoor(dt) {
  const D = HALL.door, near = HALL.carts.some(c => { const x = c.g.position.x; return x < -2.2 && c.state !== "dock"; }); D.want = near ? 1 : 0;
  if (D.k !== D.want) { D.k += Math.sign(D.want - D.k) * Math.min(Math.abs(D.want - D.k), dt / 0.75); D.S.position.y = easeIO(D.k) * (HDOCK.h - 0.12); }
  HALL.dockLamp.color.setHex(D.k > 0.95 ? 0x46e08a : D.k > 0 ? 0xffb648 : 0x7d8790);
}

/* ---------- the carriers: a round base like the robot vacuum's, with rollers on top to pass a pallet across ---------- */
function buildCarts() {
  const P = new LibParts(), D = ASM.TOP - 0.03;
  P.add(HM.white, lkTurn([[0.40, 0.07], [0.475, 0.09], [0.50, 0.13], [0.50, 0.25], [0.475, 0.30], [0.40, 0.33], [0, 0.335]], 44, 30)); P.add(HM.black, lkTurn([[0.36, 0.03], [0.44, 0.05], [0.44, 0.09]], 36)); P.add(HM.dark, lkTurn([[0.503, 0.105], [0.506, 0.125], [0.503, 0.145]], 44)); P.add(HM.black, lkTurn([[0.09, 0.333], [0.09, 0.372], [0.075, 0.388], [0, 0.39]], 20), lkAt(0.33, 0, 0));
  [[-0.26, -0.20], [0.26, -0.20], [-0.26, 0.20], [0.26, 0.20]].forEach(([x, z]) => P.add(HM.alu, lkTurn([[0.026, 0.33], [0.026, D - 0.09]], 12), lkAt(x, 0, z)));
  P.board(HM.alu, 0.94, 0.05, 0.05, 0, D - 0.075, -0.32); P.board(HM.alu, 0.94, 0.05, 0.05, 0, D - 0.075, 0.32); [-0.45, 0.45].forEach(x => P.board(HM.alu, 0.05, 0.09, 0.69, x, D - 0.055, 0)); P.board(HM.dark, 0.80, 0.03, 0.56, 0, D - 0.10, 0);
  for (let i = 0; i < 7; i++) P.add(HM.steel, new THREE.CylinderGeometry(0.028, 0.028, 0.84, 12).rotateZ(Math.PI / 2), lkAt(0, D - 0.03, -0.27 + i * 0.09));
  const n = 3; for (let i = 0; i < n; i++) {
    const g = new THREE.Group(); ASM.dyn.add(g); P.build(g); const ringM = new THREE.MeshBasicMaterial({ color: 0x4fd8ff, toneMapped: false }), ring = new THREE.Mesh(lkTurn([[0.502, 0.185], [0.508, 0.195], [0.508, 0.215], [0.502, 0.225]], 44), ringM); g.add(ring);
    const c = { g, ringM, load: null, state: "go", t: 0, s: 0, v: 0, next: 0 }; HALL.carts.push(c); chemPart(g);
  }
  // spread round the loop to start with: one about to bring an empty pallet, one on its way there, one leaving with a system
  const S = HALL.stop, C = HALL.carts; C[0].s = S.infeed - 2.6; C[0].next = 1; hallLoad(C[0], newPallet(-1, 0)); C[1].s = S.infeed - 6.4; C[1].next = 1; hallLoad(C[1], newPallet(-1, 0)); C[2].s = S.outfeed + 9; C[2].next = 0; hallLoad(C[2], newPallet(-1, 7));
  C.forEach(c => hallPlace(c)); hallWallDraw();
}
const _h2 = new THREE.Vector2();
function hallPlace(c) {
  HALL.path.get(c.s, _h2); c.g.position.set(_h2.x, 0, _h2.y); if (c.load) c.load.g.position.set(_h2.x, ASM.TOP, _h2.y);
  // (in the bay, it's only there if you'd see it through the doorway)
  let on = true; if (_h2.x < -4.4) { const e = camera.position, z = e.z + (_h2.y - e.z) * (-4.35 - e.x) / (_h2.x - e.x); on = z > HDOCK.z0 + 0.1 && z < HDOCK.z1 - 0.1 && HALL.door.k > 0.02; } c.g.visible = on; if (c.load) c.load.g.visible = on;
}
function hallLoad(c, p) { c.load = p; p.cart = c; const i = ASM.pallets.indexOf(p); if (i >= 0) ASM.pallets.splice(i, 1); p.slot = -1; }
// Each goes round: the dock (its system is taken off and it gets an empty pallet), the start of the line, the end of the line, and back
function moveCarts(dt) {
  const S = HALL.stop, goal = c => c.next === 0 ? S.dock : c.next === 1 ? S.infeed : S.outfeed, L = HALL.path.L;
  HALL.carts.forEach(c => {
    c.t += dt; let col = 0x4fd8ff;
    if (c.state === "go") {
      const to = goal(c) - c.s, ahead = Math.min(...HALL.carts.filter(q => q !== c).map(q => (q.s - c.s + L) % L)), hold = ahead < 2.2 || (c.next === 0 && to < 3.4 && HALL.carts.some(q => q !== c && (q.state === "dock" || q.s < 2.4)));
      const want = hold ? 0 : Math.min(1.9, Math.sqrt(Math.max(0, to) * 2 * 1.5) + 0.05, Math.sqrt(Math.max(0, ahead - 2.2) * 2 * 2.2) + 0.05); c.v += Math.max(-3.2 * dt, Math.min(1.6 * dt, want - c.v)); c.s = Math.min(goal(c), c.s + c.v * dt); if (hold) col = 0xffb648;
      if (to < 0.004) { c.v = 0; c.t = 0; c.state = c.next === 0 ? "dock" : "wait"; }
    } else if (c.state === "wait") {
      col = 0xffb648;
      if (c.next === 1 && c.load && !palletAt(0) && ASM.phase === "work") { c.state = "pass"; c.t = 0; }
      if (c.next === 2 && !c.load) { const p = palletAt(ASM.slots - 1); if (p && ASM.phase === "work" && ASM.t > 0.4) { hallLoad(c, p); c.state = "pass"; c.t = 0; } }
    } else if (c.state === "pass") {   // the pallet rolls across
      col = 0x46e08a; const k = easeIO(Math.min(1, c.t / 1.1)), p = c.load, x = c.g.position.x, z = c.g.position.z;
      if (c.next === 1) p.g.position.set(x, ASM.TOP, z + (ASM.Z - z) * k); else p.g.position.set(x, ASM.TOP, ASM.Z + (z - ASM.Z) * k);
      if (c.t >= 1.1) { if (c.next === 1) { p.slot = 0; p.x = ASM.slotX(0); p.cart = null; p.g.visible = true; p.g.position.set(p.x, ASM.TOP, ASM.Z); ASM.pallets.push(p); c.load = null; c.next = 2; } else { ASM.built++; hallWallDraw(); c.next = 0; } c.state = "go"; c.t = 0; }
      c.ringM.color.setHex(col); return;
    } else if (c.t > 1.6) {   // in the dock, behind the shutter
      if (c.load) { ASM.dyn.remove(c.load.g); c.load = null; } hallLoad(c, newPallet(-1, 0)); c.s = 0; c.next = 1; c.state = "go"; c.t = 0;
    }
    hallPlace(c); c.ringM.color.setHex(col);
  });
}

/* ---------- the cell round the arms ---------- */
function buildCell(g) {
  const P = new LibParts(), G = new LibParts(), Z0 = -1.42, Z1 = 2.0, x0 = 5.95, x1 = 14.05, H = 3.12, posts = [x0, 8.65, 11.35, x1], b = (m, w, h, d, x, y, z, o) => P.board(m, w, h, d, x, y, z, Object.assign({ e: 0.006 }, o));
  posts.forEach(x => [Z0, Z1].forEach(z => { b(HM.alu, 0.075, H, 0.075, x, H / 2, z); b(HM.dark, 0.17, 0.02, 0.17, x, 0.01, z); [[-1, 0], [1, 0], [0, 1], [0, -1]].forEach(([i, k]) => b(HM.dark, i ? 0.003 : 0.012, H - 0.1, k ? 0.003 : 0.012, x + i * 0.0385, H / 2, z + k * 0.0385, { e: 0.001 })); }));
  [Z0, Z1].forEach(z => b(HM.alu, x1 - x0, 0.075, 0.075, (x0 + x1) / 2, H, z)); posts.forEach(x => b(HM.alu, 0.075, 0.075, Z1 - Z0, x, H, (Z0 + Z1) / 2));
  // a cable tray along the back, with cables in it
  b(HM.steel, x1 - x0, 0.012, 0.20, (x0 + x1) / 2, H - 0.12, Z0 + 0.14); [-1, 1].forEach(s => b(HM.steel, x1 - x0, 0.06, 0.008, (x0 + x1) / 2, H - 0.09, Z0 + 0.14 + s * 0.1)); [[HM.black, -0.05], [HM.blue, 0], [HM.rubber, 0.05]].forEach(([m, z]) => P.add(m, new THREE.CylinderGeometry(0.015, 0.015, x1 - x0 - 0.1, 8).rotateZ(Math.PI / 2), lkAt((x0 + x1) / 2, H - 0.10, Z0 + 0.14 + z)));
  // guards along the front and the two ends, a rail along their tops, and yellow at the corners
  for (let i = 0; i < 3; i++) { const a = posts[i] + 0.06, c = posts[i + 1] - 0.06; G.add(HM.guard, new THREE.BoxGeometry(c - a, 0.98, 0.012), lkAt((a + c) / 2, 0.62, Z1)); b(HM.alu, c - a + 0.05, 0.045, 0.045, (a + c) / 2, 1.13, Z1); b(HM.alu, c - a + 0.05, 0.045, 0.045, (a + c) / 2, 0.12, Z1); }
  [x0, x1].forEach(x => { b(HM.yellow, 0.080, 0.5, 0.080, x, 0.42, Z1); });
  // light bars under the frame, over the line
  HALL.bars = [[Z1 - 0.22], [Z0 + 0.5]].map(([z]) => { b(HM.dark, x1 - x0 - 0.3, 0.05, 0.11, (x0 + x1) / 2, H - 0.06, z); const m = box(x1 - x0 - 0.4, 0.014, 0.075, HM.lamp, (x0 + x1) / 2, H - 0.092, z, g); m.castShadow = m.receiveShadow = false; return z; });
  // at each arm: a beacon on the frame, and a tablet on a stalk showing which part is next
  ASM.robots.forEach((r, i) => {
    const x = r.x; b(HM.dark, 0.05, 0.05, 0.05, x, H + 0.06, Z1); P.add(HM.alu, new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8), lkAt(x, H + 0.12, Z1));
    r.beacon = new THREE.MeshBasicMaterial({ color: 0x46e08a, toneMapped: false }); const q = new THREE.Mesh(lkTurn([[0.034, 0], [0.034, 0.10], [0.026, 0.115], [0, 0.118]], 16), r.beacon); q.position.set(x, H + 0.17, Z1); q.userData.keep = true; g.add(q);
    b(HM.dark, 0.32, 0.21, 0.02, x, 1.36, Z1 + 0.05, { rx: -0.35 }); r.pad = screenTex(192, 124, hallPad); r.pad.draw(r, i, "ready"); const s = plane(0.30, 0.19, new THREE.MeshBasicMaterial({ map: r.pad.t, toneMapped: false }), x, 1.364, Z1 + 0.0615, 0, g); s.rotation.x = -0.35; s.userData.keep = true;
  });
  P.build(g); G.build(g, { shadow: false, solid: false }).forEach(m => { m.renderOrder = 2; m.receiveShadow = false; });
}
const PART_NAMES = { sampler: "Autosampler", pumpA: "Pump", detector: "Detector", degasser: "Degasser", controller: "Controller", tray: "Solvent tray", oven: "Column oven" };
function hallPad(g, W, H, r, i, st, kind) {
  g.fillStyle = "#0d1720"; g.fillRect(0, 0, W, H); g.fillStyle = st === "ready" ? "#2f4454" : "#1b6f4b"; g.fillRect(0, 0, W, 30); g.fillStyle = "#eaf4fa"; g.font = "700 16px 'IBM Plex Mono', monospace"; g.fillText("STATION " + (i + 1), 10, 21);
  g.fillStyle = "#8fb0c4"; g.font = "500 13px 'IBM Plex Mono', monospace"; g.fillText(st === "ready" ? "WAITING" : "FITTING", 10, 56); g.fillStyle = "#ffffff"; g.font = "700 19px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.fillText(PART_NAMES[kind || r.picks[0]], 10, 80); r.picks.forEach((k, j) => { g.fillStyle = kind === k ? "#46e08a" : "#33495a"; g.fillRect(10 + j * 48, 98, 40, 7); });
}

/* ---------- racks of cartons along the back wall ---------- */
function hallCartons() {   // one picture with four printed cartons on it, their sides, and their tops
  const T = tex((g, W, H) => {
    const R = seeded(77), card = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${R() < 0.5 ? "90,60,30" : "255,235,205"},${0.05 + R() * 0.06})`; g.fillRect(x + R() * w, y + R() * h, 2 + R() * 16, 1); } };
    [["PUMP", "LC", "#2566ad"], ["DETECTOR", "PDA", "#c8463c"], ["COLUMN OVEN", "CTO", "#2f8f5b"], ["AUTOSAMPLER", "SIL", "#d08a1e"]].forEach(([n, , c], i) => {
      const x = (i % 2) * 512, y = (i >> 1) * 256; card(x, y, 512, 256, ["#c79a66", "#bd9160", "#cba273", "#c1945f"][i]); g.fillStyle = "rgba(225,196,150,0.75)"; g.fillRect(x + 232, y, 48, 256);
      g.fillStyle = "#f7f8f6"; g.fillRect(x + 34, y + 60, 176, 128); g.fillStyle = c; g.fillRect(x + 34, y + 60, 176, 34); g.fillStyle = "#fff"; g.font = "800 22px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.fillText("NCA", x + 44, y + 85); g.fillStyle = "#24303a"; g.font = "700 20px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.fillText(n, x + 44, y + 122); for (let k = 0; k < 34; k++) { g.fillRect(x + 44 + k * 4.4, y + 136, 1 + R() * 2.4, 38); }
      g.strokeStyle = "rgba(60,40,22,0.75)"; g.lineWidth = 5; [[330, 1], [420, 1]].forEach(([ax]) => { g.beginPath(); g.moveTo(x + ax, y + 170); g.lineTo(x + ax, y + 88); g.moveTo(x + ax - 20, y + 110); g.lineTo(x + ax, y + 86); g.lineTo(x + ax + 20, y + 110); g.stroke(); }); g.fillStyle = "rgba(60,40,22,0.75)"; g.fillRect(x + 300, y + 184, 150, 5);
    });
    card(0, 512, 512, 256, "#c4976353".slice(0, 7)); card(512, 512, 512, 256, "#cda475"); g.fillStyle = "rgba(228,200,156,0.85)"; g.fillRect(512, 616, 512, 48); g.fillStyle = "rgba(70,46,24,0.55)"; g.fillRect(512, 638, 512, 3);
  }, 1024, 768); T.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: T, roughness: 0.82 });
  const make = (k, w, h, d) => { const g = lkBoard(w, h, d, 0.005), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, cell = (i, u, v, x, y) => U.setXY(i, (x + 0.01 + u * 0.98) * 0.5, 1 - (y + 0.02 + (1 - v) * 0.96) / 3); for (let i = 0; i < P.count; i++) { const n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))], a = n.indexOf(Math.max(...n)), x = P.getX(i) / w + 0.5, y = P.getY(i) / h + 0.5, z = P.getZ(i) / d + 0.5; if (a === 2) cell(i, x, y, k % 2, k >> 1); else if (a === 0) cell(i, z, y, 0, 2); else cell(i, x, z, 1, 2); } return g; };
  return { m, make };
}
function buildRacks() {
  const P = new LibParts(), C = hallCartons(), R = seeded(31), Z = -3.83, D = 0.66, Y = [0.16, 0.92, 1.68], X0 = 5.62, W = 2.30, n = 4, up = HM.navy;
  for (let i = 0; i <= n; i++) { const x = X0 + i * W; [Z - D / 2, Z + D / 2].forEach(z => { P.board(up, 0.07, 2.35, 0.05, x, 1.175, z, { e: 0.004 }); P.board(HM.dark, 0.12, 0.012, 0.10, x, 0.006, z); }); for (let k = 0; k < 4; k++) P.board(up, 0.02, 0.02, D + 0.14, x, 0.42 + k * 0.55, Z, { rx: k % 2 ? 0.62 : -0.62 }); }
  for (let i = 0; i < n; i++) Y.forEach((y, k) => {
    const cx = X0 + (i + 0.5) * W; [Z - D / 2 + 0.02, Z + D / 2 + 0.01].forEach(z => P.board(HM.yellow, W - 0.07, 0.075, 0.03, cx, y - 0.03, z, { e: 0.004 })); P.board(HM.alu, W - 0.09, 0.012, D, cx, y + 0.012, Z);
    // cartons side by side, a gap here and there, and now and then a small one on top
    if (k === 0 && i % 2) { for (let j = 0; j < 4; j++) { const x = cx - 0.78 + j * 0.52, h = 0.26; P.board(HM.tote, 0.44, h, 0.54, x, y + 0.02 + h / 2, Z + 0.02, { e: 0.02 }); P.board(HM.tote, 0.48, 0.03, 0.58, x, y + 0.02 + h, Z + 0.02, { e: 0.008 }); P.board(HM.pale, 0.16, 0.09, 0.006, x, y + 0.16, Z + 0.293); } return; }
    let x = cx - W / 2 + 0.10; const end = cx + W / 2 - 0.10; while (x < end - 0.34) { const w = Math.min(end - x, 0.46 + R() * 0.22), h = 0.36 + R() * 0.20, d = 0.50 + R() * 0.08, kd = (R() * 4) | 0; if (R() < 0.88) { P.add(C.m, C.make(kd, w - 0.02, h, d), lkAt(x + w / 2, y + 0.02 + h / 2, Z + 0.03, (R() - 0.5) * 0.07)); if (k === 2 && R() < 0.35) P.add(C.m, C.make((kd + 1) % 4, w * 0.72, 0.2, d * 0.7), lkAt(x + w / 2, y + 0.12 + h, Z, (R() - 0.5) * 0.4)); } x += w; }
  });
  P.build(chem);
}

/* ---------- the display over the racks: what the line is doing ---------- */
function buildHallWall() {
  const W = 9.0, H = 1.125, x = 10.22, y = 3.55, P = new LibParts(); P.board(HM.dark, W + 0.10, H + 0.10, 0.07, x, y, -4.165, { e: 0.01 }); P.build(chem);
  HALL.wall = screenTex(2048, 256, hallWallPaint); const m = plane(W, H, new THREE.MeshBasicMaterial({ map: HALL.wall.t, toneMapped: false }), x, y, -4.126, 0, chem); m.userData.keep = true; HALL.wall.t.anisotropy = 8; ASM.counter = { draw() { hallWallDraw(); } }; hallWallDraw();
}
function hallWallDraw() { if (HALL.wall) HALL.wall.draw(); }
function hallWallPaint(g, W, H) {
  g.setTransform(W / 2048, 0, 0, W / 2048, 0, 0); const gr = g.createLinearGradient(0, 0, 2048, 256); gr.addColorStop(0, "#0c1a28"); gr.addColorStop(0.55, "#0f2536"); gr.addColorStop(1, "#0b1722"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 256); g.fillStyle = "#1d6fc0"; g.fillRect(0, 248, 2048, 8);
  g.fillStyle = "#fff"; g.font = "800 92px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.fillText("HPLC", 48, 112); g.fillStyle = "#7fc4f0"; g.fillText("Assembly", 48, 202);
  // the seven stations, with what's on each pallet
  const names = ["IN", "SAMPLER", "PUMP", "CONTROL", "TRAY", "CHECK", "OUT"], X = 548, S = 162;
  for (let i = 0; i < 7; i++) {
    const x = X + i * S, p = palletAt(i), n = p ? p.stack.length : 0, busy = i > 0 && i < 5 && ASM.robots[i - 1] && ASM.robots[i - 1].busy, on = busy || (i === 5 && p && ASM.phase === "work"); g.fillStyle = on ? "#17695a" : "#1b3a52"; g.fillRect(x, 26, S - 12, 166); g.fillStyle = on ? "#5dffa4" : "#4d7ea2"; g.fillRect(x, 26, S - 12, 8);
    for (let k = 0; k < 6; k++) if (k < n) { g.fillStyle = "#f2f8fc"; g.fillRect(x + 36, 160 - k * 21, 54, 18); g.fillStyle = "#55c1ff"; g.fillRect(x + 40, 164 - k * 21, 16, 4); } if (p && p.oven) { g.fillStyle = "#c3d5e0"; g.fillRect(x + 94, 76, 22, 102); } if (p) { g.fillStyle = "#4fa3df"; g.fillRect(x + 24, 180, 102, 6); }
    g.fillStyle = on ? "#c9f5dc" : "#b4d0e2"; g.font = "700 26px 'IBM Plex Mono', monospace"; g.textAlign = "center"; g.fillText(names[i], x + (S - 12) / 2, 227, S - 14); g.textAlign = "left";
  }
  g.fillStyle = "#8fb0c4"; g.font = "600 24px 'IBM Plex Mono', monospace"; g.fillText("BUILT SINCE YOU", 1716, 62); g.fillText("CAME IN", 1716, 92); g.fillStyle = "#5ff0dc"; g.font = "800 122px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.fillText(String(ASM.built), 1712, 206);
}

/* ---------- plants ---------- */
function buildPlant(P, x, z, s, seed) {
  const R = seeded(seed), leafM = HM.leaf = HM.leaf || new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: false, map: tex((g, W, H) => { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, "#c9c56a"); gr.addColorStop(0.13, "#b7bb5c"); gr.addColorStop(0.16, "#2f6137"); gr.addColorStop(0.5, "#3f7a45"); gr.addColorStop(0.84, "#2f6137"); gr.addColorStop(0.87, "#b7bb5c"); gr.addColorStop(1, "#c9c56a"); g.fillStyle = gr; g.fillRect(0, 0, W, H); const Q = seeded(8); for (let y = 0; y < H; y += 5 + Q() * 9) { g.fillStyle = `rgba(150,190,140,${0.14 + Q() * 0.24})`; g.beginPath(); g.moveTo(W * 0.16, y); for (let i = 0; i <= 8; i++) g.lineTo(W * (0.16 + i * 0.085), y + (Q() - 0.5) * 9); for (let i = 8; i >= 0; i--) g.lineTo(W * (0.16 + i * 0.085), y + 3 + (Q() - 0.5) * 5); g.fill(); } }, 128, 512), roughness: 0.5, side: THREE.DoubleSide });
  P.add(HM.pot, lkTurn([[0.17, 0], [0.19, 0.02], [0.235, 0.40], [0.235, 0.44], [0.215, 0.445], [0.205, 0.40]], 30), lkAt(x, 0, z, 0, 0, 0, s)); P.add(HM.soil, new THREE.CircleGeometry(0.21, 24).rotateX(-Math.PI / 2), lkAt(x, 0.40 * s, z, 0, 0, 0, s));
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.03 + 0.12 * Math.sqrt(i / 15), h = 0.95 - 0.42 * i / 15 + R() * 0.16, w = 0.050 + R() * 0.014, lean = 0.05 + r * 1.5, tw = (R() - 0.5) * 1.4, g = lkSheet(4, 14, (u, v) => { const wide = w * Math.min(1, 0.75 + v * 0.9) * Math.pow(Math.max(0, 1 - v), 0.42) * 1.08, q = (u - 0.5) * 2, t = tw * v, px = q * wide * Math.cos(t), pz = q * wide * Math.sin(t) + 0.014 * q * q; return [px, v * h, pz + lean * v * v * 0.8]; }); P.add(leafM, g, lkAt(x + Math.sin(a) * r * s, 0.38 * s, z + Math.cos(a) * r * s, a, 0, 0, s)); }
}

/* ---------- the bots who work here ---------- */
function buildHallBots() {
  const put = (o, x, z, h, state) => { const p = cbotBuild(o); chem.add(p.root); p.root.userData.keep = true; Object.assign(p, { x, z, heading: h, state, speed: 0.6 }); p.root.position.set(x, 0, z); p.root.rotation.y = h; roomLitAll(CHEM_LIGHT, p.root); HALL.bots.push(p); return p; };
  put({ role: "Lab-assist bot", kind: "biped", h: 1.02, w: 1.04, accent: 0x2566ad, eye: "#7fe3ff", carry: "clipboard" }, 11.55, 4.86, -Math.PI / 2 + 0.25, "look");
  if (!LIGHT) put({ role: "Lab-assist bot", kind: "biped", h: 0.94, w: 1.0, accent: 0x3a9d5a, eye: "#9cf0b8" }, 3.18, 1.28, -Math.PI / 2, "idle");
}

/* ---------- shadows ---------- */
// NCA's are kept, like the lab's (js/core/shadows.js): the room is drawn into the sun's picture once, and each frame only the line and whatever else moves goes over it
function hallShadows() {
  if (worldOn || spaceOn) return; const F = FX_CHEM;
  if (!HALL.still && ASM.dyn) {
    const mid = new THREE.Object3D(); mid.position.set(10.0, 1.2, 0.7); chem.add(mid); mid.updateMatrixWorld(true);
    HALL.still = { root: chem, moving: [{ o: ASM.dyn, r: 0.1 }, { o: mid, r: 6.6 }, ...HALL.carts.map(c => ({ o: c.g, r: 1.5, up: 1.0 })), ...HALL.bots.map(p => ({ o: p.root, r: 1.1, up: 0.9 })), { o: HALL.door.S, r: 1.7, up: 1.2 }, { o: F.doorPivot, r: 1.4, up: 1.1 }, { o: F.carriage, r: 0.5 }, { o: F.fArm, r: 0.7 }],
      before() { KEPT.casts = []; HALL.still.moving.forEach(m => m.o.traverse(o => { if (o.isMesh && o.castShadow) KEPT.casts.push(o); })); } };   // (the parts on the line come and go)
  }
  if (chem.visible && HALL.still && KEPT.asked !== HALL.still) keepShadows(HALL.still);
}

/* ---------- all of it ---------- */
function buildHall() {
  hallMaterials(); buildHallFloor(); buildHallDock(); buildRacks(); buildHallWall();
  const P = new LibParts(); buildPlant(P, -3.78, 4.42, 1.1, 3); buildPlant(P, 3.86, -3.84, 0.86, 5); buildPlant(P, 15.15, -3.75, 1.15, 9); buildPlant(P, 12.55, 4.35, 0.95, 12); P.build(chem);
}
function updateHall(dt, time) { if (!HALL.door) return; hallShadows(); moveCarts(dt); hallDoor(dt); HALL.tick.forEach(f => f(dt, time)); HALL.bots.forEach(p => { p.t += dt; cbotPose(p, dt, false); }); HALL.dash.emissiveIntensity = 0.9 * hallDim(); HALL.bay.forEach(([m, c]) => { m.color.copy(c).multiplyScalar(1 - 0.62 * hallDim()); }); }
