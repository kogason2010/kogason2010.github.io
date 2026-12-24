/* js/campus/library-front.js — The Library from outside: old stone blocks, tall round-headed windows with lit bookshelves
   behind small panes, a hipped roof of clay tiles with a copper dome, and a porch of fluted columns with a carved pediment,
   lanterns and oak doors.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LIBR = { x: 0, z: 42, w: 32, d: 12, eaves: 9.42, rise: 3.25, over: 0.65 };
const LIBR_PLACE = { id: "", eave: 9.42, sills: [1.62, 5.82], bay: [32 / 11, -16, 0, 0], mid: [0, 42] };
const DOME_TOP = 18;   // metres up
// how high its roof is at a point (the robot can land on it, and drive up the slopes); top: count the dome too
function libraryRoofAt(x, z, top) {
  if (top && Math.hypot(x, z - 42) < 4) return DOME_TOP;
  const run = 6 + LIBR.over, in_ = Math.min(x + 16, 16 - x, z - 36, 48 - z) + LIBR.over;
  return LIBR.eaves + Math.max(0, Math.min(1, in_ / run)) * LIBR.rise + 0.12;
}
// behind the glass: shelves of books under warm lamps
function paintBooks(h, Q, R) {
  paintWall(h, Q, [[0, "#a8662c"], [0.45, "#7a4319"], [1, "#2a1407"]]);
  paintShelves(h, Q, R, 6, 0.2, 0.135, (g, x, y, hh, R) => { const w = 6 + R() * 12, t = hh * (0.62 + R() * 0.3); g.fillStyle = ["#7d2a16", "#8a5a20", "#3d4a28", "#5a2f1a", "#a37a3c", "#2f3b46", "#6b1f17"][(R() * 7) | 0]; if (R() < 0.9) g.fillRect(x, y - t, w - 1.5, t); return w; });
  paintLamps(h, Q, [[0.3, 0.26], [0.74, 0.2]], "255,226,160", "255,190,100");
}

function buildLibraryFront() {
  const K = mason({ x: LIBR.x, z: LIBR.z, w: LIBR.w, d: LIBR.d, tall: 13, seed: 4242, trim: "trim", place: LIBR_PLACE }), { R, trimM } = K, stoneM = K.of("blocks"), TOP = 9.2;
  const O = { m: stoneM, glass: roomGlass("library", paintBooks, 1.35, 3.2), frame: mat(0x241a12, { roughness: 0.45, metalness: 0.1 }), depth: 0.22, pane: [0.31, 0.36] };

  // four walls; no windows on the front behind the porch. Flat pilasters between the bays, a band between the floors, a
  // cornice with a row of small blocks under it
  const holes = {};
  [["n", 11, 7.6], ["s", 11, 0], ["w", 4, 0], ["e", 4, 0]].forEach(([side, n, porch]) => {
    const F = K.face(side), L = F.len, bw = L / n, w = Math.min(1.25, bw * 0.42), wins = [1.64, 5.84].flatMap(y0 => rowOf(L, n, { y0, w, h: 2.688, head: "round" }, x => Math.abs(x) < porch)); holes[side] = wins;
    K.wall(F, [[-L / 2, 0.02], [L / 2, 0.02], [L / 2, TOP], [-L / 2, TOP]], wins, O); wins.forEach(q => K.surround(F, q));
    for (let b = 1; b < n; b++) { const x = -L / 2 + bw * b; if (Math.abs(x) < porch) continue; K.boxOn(F, trimM, 0.42, 7.9, 0.1, x, 4.75, 0.05); K.boxOn(F, trimM, 0.56, 0.18, 0.16, x, TOP - 0.59, 0.08); }
    (porch ? [[-L / 2, -2.35], [2.35, L / 2]] : [[-L / 2, L / 2]]).forEach(([a, b]) => K.boxOn(F, trimM, b - a, 0.16, 0.08, (a + b) / 2, 4.9, 0.04));
    K.boxOn(F, trimM, L + 0.2, 0.3, 0.3, 0, TOP - 0.15, 0.14); for (let x = -L / 2 + 0.15; x < L / 2 - 0.1; x += 0.3) K.boxOn(F, trimM, 0.13, 0.14, 0.12, x, TOP - 0.37, 0.06);
  });
  K.put(trimM, new THREE.BoxGeometry(32.5, 0.32, 12.5).translate(0, 9.3, 42)); K.foot((side, x) => side === "n" && Math.abs(x) < 1.75); K.corners(0.78, 8.78);

  // the roof, with rafter ends under its eaves
  const ey = LIBR.eaves, run = 6 + LIBR.over, rise = LIBR.rise, sl = Math.hypot(run, rise), rows = 19, exp = sl / rows, up = (dx, dz) => V(dx * run / sl, rise / sl, dz * run / sl), hx = 16 + LIBR.over;
  K.slope("clay", V(0, ey, 42 - run), V(-1, 0, 0), up(0, 1), rows, exp, t => hx - t * run); K.slope("clay", V(0, ey, 42 + run), V(1, 0, 0), up(0, -1), rows, exp, t => hx - t * run);
  K.slope("clay", V(-hx, ey, 42), V(0, 0, 1), up(1, 0), rows, exp, t => run - t * run); K.slope("clay", V(hx, ey, 42), V(0, 0, -1), up(-1, 0), rows, exp, t => run - t * run);
  const ps = Math.hypot(7.5, 1.75); [-1, 1].forEach(s => K.slope("clay", V(s * 7.55, 6.62, 34.95), V(0, 0, -s), V(-s * 7.5 / ps, 1.75 / ps, 0), 20, ps / 20, () => 1.5));   // the porch's own
  K.boards([[-16.6, ey, 35.4], [16.6, ey, 35.4], [16.6, ey, 48.6], [-16.6, ey, 48.6], [-9.98, ey + rise - 0.03, 42], [9.98, ey + rise - 0.03, 42]], [[0, 4, 1], [1, 4, 5], [2, 5, 4], [2, 4, 3], [3, 4, 0], [1, 5, 2]]);
  const ra = V(-10, ey + rise, 42), rb = V(10, ey + rise, 42), dome = P => Math.hypot(P.x, P.z - 42) < 3.6;
  K.ridge("clay", ra, rb, dome); [[-16.6, 35.4, ra], [-16.6, 48.6, ra], [16.6, 35.4, rb], [16.6, 48.6, rb]].forEach(([x, z, t]) => K.ridge("clay", V(x, ey + 0.02, z), t)); K.ridge("clay", V(0, 8.36, 33.4), V(0, 8.36, 36.3));
  K.rafters(K.face("n"), 9.24, -16.2, 16.3, 0.25, 0.95); K.rafters(K.face("s"), 9.24, -16.2, 16.3, 0.25, 0.95); K.rafters(K.face("e"), 9.24, -5.8, 5.9, 0.25, 0.95); K.rafters(K.face("w"), 9.24, -5.8, 5.9, 0.25, 0.95);
  [[0, 35.33, 33.3, 0.07], [0, 48.67, 33.3, 0.07], [-16.67, 42, 0.07, 13.3], [16.67, 42, 0.07, 13.3]].forEach(([x, z, w, d]) => K.put(K.beamM, new THREE.BoxGeometry(w, 0.17, d).translate(x, 9.36, z)));

  // the dome: a stone drum that comes down through the slopes, aged copper with ribs, a small lantern on top
  const copperM = K.of("copper", { roughness: 0.62, metalness: 0.15 }), T = 12.44, put = (m, g, x, y, z) => K.put(m, g.translate(x, y, z));
  put(stoneM, new THREE.CylinderGeometry(3.86, 3.95, 2.3, 48), 0, 11.5, 42); put(trimM, new THREE.CylinderGeometry(4.02, 3.98, 0.22, 48), 0, 12.62, 42);
  put(trimM, new THREE.CylinderGeometry(3.7, 3.8, 1.8, 48), 0, T + 0.9, 42); put(trimM, new THREE.CylinderGeometry(3.95, 3.95, 0.22, 48), 0, T + 1.9, 42);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; put(trimM, new THREE.BoxGeometry(0.2, 1.2, 0.2), Math.cos(a) * 3.78, T + 0.95, 42 + Math.sin(a) * 3.78); }
  put(copperM, new THREE.SphereGeometry(3.6, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1), 0, T + 2.0, 42);
  for (let i = 0; i < 12; i++) K.put(copperM, new THREE.TorusGeometry(3.62, 0.05, 6, 24, Math.PI / 2).scale(1, 0.85, 1).rotateY(i / 12 * Math.PI * 2).translate(0, T + 2.0, 42));
  put(trimM, new THREE.CylinderGeometry(0.7, 0.8, 1.0, 24), 0, T + 5.56, 42); put(copperM, new THREE.SphereGeometry(0.8, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0, T + 6.06, 42); put(mat(0xc9a14a, { metalness: 0.9, roughness: 0.3 }), new THREE.CylinderGeometry(0.04, 0.06, 0.9, 8), 0, T + 7.31, 42);

  // the porch: six fluted columns, a beam with the name cut into it, a pediment with an open book, oak doors, lanterns
  const prof = [[0.52, 0], [0.52, 0.16], [0.47, 0.2], [0.5, 0.27], [0.47, 0.34], [0.385, 0.42], [0.385, 0.6], [0.38, 2], [0.365, 3.6], [0.335, 5.5], [0.335, 5.66], [0.38, 5.7], [0.36, 5.77], [0.46, 5.95], [0.5, 5.98], [0.5, 6.2]], N = LIGHT ? 40 : 80, pos = [], ix = [];
  prof.forEach(([r, y], j) => {
    const flute = j >= 6 && j <= 9 ? 0.085 : 0;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, k = r * (1 - flute * Math.pow(Math.abs(Math.sin(a * 10)), 0.7)); pos.push(Math.cos(a) * k, y, Math.sin(a) * k); if (j && i < N) { const b = j * (N + 1) + i, c = b - N - 1; ix.push(c, b, c + 1, b, b + 1, c + 1); } }
  });
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(ix); cg.computeVertexNormals();
  const xs = [-5, -3, -1, 1, 3, 5]; K.inst(cg, trimM, xs.map(x => ({ x, y: 0, z: 34.7, sx: 1, sy: 1, sz: 1, ry: R() * 6, c: K.tone(0.06) }))); xs.forEach(x => CAMPUS.circles.push([x, 34.7, 0.45, "column"])); CAMPUS.circles.push([0, 42, 3.95, "dome"]);
  K.put(trimM, new THREE.ExtrudeGeometry(shapeOf([[-7, 0], [7, 0], [0, 1.6]]), { depth: 2.6, bevelEnabled: false }).translate(0, 6.55, 33.9)); K.put(trimM, new THREE.BoxGeometry(14.9, 0.62, 3.0).translate(0, 6.36, 35.05));
  const len = Math.hypot(7.5, 1.75); [-1, 1].forEach(s => { K.lay("dressed", { x: s * 0.18, y: 7.2, z: 33.84, sx: 0.36, sy: 0.42, sz: 0.1, ry: s * 0.38 }); K.lay("dressed", { x: s * 3.72, y: 7.36, z: 33.72, sx: len, sy: 0.24, sz: 0.3, rz: -s * Math.atan2(1.75, 7.5) }); });
  K.put(trimM, new THREE.TorusGeometry(0.52, 0.075, 10, 40).translate(0, 7.2, 33.86));
  const name = ctex(1024, 96, (g, w) => { g.fillStyle = "rgba(52,32,14,0.86)"; g.font = "600 74px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; [..."LIBRARY"].forEach((ch, i) => g.fillText(ch, w / 2 - 330 + i * 110, 73)); });
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.5), new THREE.MeshStandardMaterial({ map: name, transparent: true, roughness: 1 })); cut.position.set(0, 6.36, 33.53); cut.rotation.y = Math.PI; world.add(cut);
  const F = K.face("n"), door = { cx: 0, y0: 0.42, w: 2.6, h: 3.2, head: "flat" }; [-1, 1].forEach(s => K.boxOn(F, trimM, 0.34, 3.5, 0.32, s * 1.47, 2.17, 0.13)); K.boxOn(F, trimM, 3.28, 0.36, 0.34, 0, 3.74, 0.14); K.doors(F, door, 0.18);
  [[-2, 5.0, 35.0, 1.5], [0, 5.0, 34.9, 1.7], [2, 5.0, 35.0, 1.5]].forEach(q => K.lantern(...q));

  // ivy, on the front, both ends, and up two of the columns
  K.ivy(F, [[14.6, 2.6, 10], [9.2, 1.5, 7.2], [-10.2, 1.9, 8.4], [-15.4, 2.0, 10]], 30000, holes.n, 9.1, x => Math.abs(x) < 7);
  K.ivy(K.face("w"), [[-5, 2.6, 10], [2.5, 1.6, 6]], 9000, holes.w, 9.1); K.ivy(K.face("e"), [[5, 2.4, 10], [-3, 1.8, 7]], 9000, holes.e, 9.1);
  [[-5, 4.9], [5, 3.4]].forEach(([cx, top]) => { for (let i = 0; i < 2200 * (LIGHT ? 0.28 : QUALITY === "medium" ? 0.55 : 1); i++) { const h = Math.pow(R(), 0.9), a = h * 9 + (cx > 0 ? 2 : 0) + (R() - 0.5) * (1.5 - h); K.leaf(cx + Math.sin(a) * 0.4, h * top + 0.2, 34.7 + Math.cos(a) * 0.4, a, 0.3); } });
  K.finish(stoneM);
}
