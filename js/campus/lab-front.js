/* js/campus/lab-front.js — Kogason Lab from outside: an old workshop, flaking plaster below, oak framing above that leans out
   over it, a clay-tiled roof with a big studio window in the front gable, blue shutters, a tiled porch with the name on it,
   and solar panels on the sunny side.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LABB = { x: 0, z: -24, w: 16, d: 12, eaves: 6.75, pitch: 0.8 };
function labRoofAt(x, z) {
  const main = LABB.eaves + Math.max(0, 6 - Math.abs(z - LABB.z)) * LABB.pitch, front = z > LABB.z ? LABB.eaves + Math.max(0, 2.5 - Math.abs(x)) * 1.2 : 0;
  return Math.max(main, Math.abs(x) < 2.5 ? front : 0) + 0.12;
}
// behind the glass: white benches, instruments with small screens, cooler lamps than the other buildings
function paintBench(h, Q, R) {
  paintWall(h, Q, [[0, "#cfc6ae"], [0.5, "#9b8c6c"], [1, "#33291c"]]);
  paintShelves(h, Q, R, 2, 0.26, 0.17, (g, x, y, hh, R) => { const w = 10 + R() * 16, t = hh * (0.45 + R() * 0.45); if (R() < 0.8) { g.fillStyle = ["#e4e2d8", "#7fa3b8", "#c98f4a", "#8c9a8e", "#d8d2c0"][(R() * 5) | 0]; g.fillRect(x, y - t, w, t); } return w + 7; });
  h.fillStyle = "#e6e2d4"; h.fillRect(0, Q * 0.74, Q, Q * 0.04); h.fillStyle = "#5b4a35"; h.fillRect(0, Q * 0.78, Q, Q * 0.22);
  for (let i = 0; i < 3; i++) { const x = Q * (0.08 + i * 0.32); h.fillStyle = "#23282c"; h.fillRect(x, Q * 0.52, Q * 0.2, Q * 0.22); h.fillStyle = "#8fd0ee"; h.fillRect(x + Q * 0.03, Q * 0.55, Q * 0.09, Q * 0.07); }
  paintLamps(h, Q, [[0.5, 0.1]], "255,250,232", "255,232,190");
}

function buildLabFront() {
  const { eaves: E, pitch } = LABB, OUT = 0.32, J = 3.75;   // OUT: how far the upper floor leans out; J: how high it starts
  const K = mason({ x: LABB.x, z: LABB.z, w: LABB.w, d: LABB.d, tall: 13, seed: 2010, trim: "trim", place: { id: "lab", eave: E } });
  const plasterM = K.of("plaster"), timberM = K.of("beam"), frameM = mat(0x3b2a1b, { roughness: 0.65 }), blueM = K.of("paint", { color: 0x24352f });
  const O = { m: plasterM, glass: roomGlass("lab", paintBench, 1.15, 2.7), frame: frameM, depth: 0.2, pane: [0.34, 0.36], reveal: plasterM };
  const beam = (F, x, y, w, h, a, out) => K.on(F, "timber", x, y, out == null ? 0.03 : out, w, h, 0.18, a, 0.12), post = (F, x, y0, y1, w) => beam(F, x, (y0 + y1) / 2, w || 0.2, y1 - y0, 0);
  const brace = (F, x0, y0, x1, y1) => beam(F, (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0), 0.16, Math.atan2(y1 - y0, x1 - x0), 0.015);
  // a ground-floor window: an oak lintel, a stone sill, painted plank shutters
  const shutters = (F, q) => [-1, 1].forEach(s => { const w = 0.52, x = q.cx + s * (q.w / 2 + w / 2 + 0.06); K.boxOn(F, blueM, w, q.h + 0.06, 0.05, x, q.y0 + q.h / 2, 0.045); [0.16, 0.84].forEach(t => K.boxOn(F, blueM, w - 0.05, 0.10, 0.04, x, q.y0 + q.h * t, 0.085)); });
  const lowWin = (F, q, shut) => { beam(F, q.cx, q.y0 + q.h + 0.12, q.w + 0.7, 0.24, 0, 0.02); K.on(F, "dressed", q.cx, q.y0 - 0.08, 0.08, q.w + 0.36, 0.16, 0.32); if (shut) shutters(F, q); };
  const flowers = (F, q) => {   // a window box, planted with what fills the plaza's beds
    const p = V(0, 0, 0); K.boxOn(F, timberM, q.w + 0.1, 0.2, 0.24, q.cx, q.y0 - 0.16, 0.2);
    for (let i = 0; i < 4; i++) { p.set(q.cx + (i - 1.5) * q.w * 0.26, q.y0 - 0.1, 0.2).applyMatrix4(F.M); shrubs.push([p.x, p.y, p.z, 0.62, "bedding", i * 1.7]); }
    for (let i = 0; i < 22; i++) { p.set(q.cx + (K.R() - 0.5) * q.w * 1.05, q.y0 + 0.02 + K.R() * 0.12, 0.2 + (K.R() - 0.5) * 0.24).applyMatrix4(F.M); blooms.push([p.x, p.y, p.z, [0xe8505b, 0xffffff, 0xf27ba6][i % 3]]); }
  };

  // front and back: plaster on the ground floor, and the framed floor leaning out over it on the ends of its joists
  const low = { y0: 1.45, w: 1.5, h: 1.5, head: "flat" }, high = { y0: 4.95, w: 1.3, h: 1.15, head: "flat" }, door = { cx: 0, y0: 0.42, w: 2.4, h: 2.7, head: "flat", door: true };
  [["s", true], ["n", false]].forEach(([side, front]) => {
    const F = K.face(side), U = K.face(side, OUT), lows = (front ? [-6.25, -3.55, 3.55, 6.25] : [-6.2, -3.1, 0, 3.1, 6.2]).map(cx => ({ ...low, cx })), ups = (front ? [-6.45, -4.05, 4.05, 6.45] : [-6.4, -3.2, 0, 3.2, 6.4]).map(cx => ({ ...high, cx }));
    const studio = { cx: 0, y0: 4.85, w: 3.5, h: 2.5, head: "flat", room: 0 }, top = E - OUT * pitch - 0.02, gp = 1.2, gh = (E - top) / gp + 2.5, peak = E + 2.5 * gp;
    K.wall(F, [[-8, 0], [8, 0], [8, J + 0.05], [-8, J + 0.05]], front ? [...lows, door] : lows, O); lows.forEach(q => lowWin(F, q, true));
    K.wall(U, front ? [[-8, J], [8, J], [8, top], [gh, top], [0, peak], [-gh, top], [-8, top]] : [[-8, J], [8, J], [8, top], [-8, top]], front ? [...ups, studio] : ups, { ...O, back: OUT + 0.04 });
    K.boxOn(U, timberM, 16.2, 0.26, 0.34, 0, J + 0.02, -0.08); for (let x = -7.8; x <= 7.8; x += 0.52) K.on(F, "beam", x, J - 0.2, 0.2, 0.15, 0.2, 0.36, 0, 0.15);
    // the frame: posts, rails and braces
    const plate = top - 0.1; if (front) { [-5.3, 5.3].forEach(x => beam(U, x, plate, 5.4, 0.2, 0)); } else beam(U, 0, plate, 16.1, 0.2, 0);
    const edges = front ? [-7.9, -7.25, -5.65, -4.85, -3.25, -2.6, 2.6, 3.25, 4.85, 5.65, 7.25, 7.9] : [-7.9, -7.2, -5.6, -4.0, -2.4, -0.8, 0.8, 2.4, 4.0, 5.6, 7.2, 7.9]; edges.forEach(x => post(U, x, J + 0.1, top, Math.abs(x) > 7.8 || Math.abs(x) === 2.6 ? 0.24 : 0.17));
    for (let i = 0; i < edges.length - 1; i++) { const a = edges[i], b = edges[i + 1]; if (b - a > 5) continue; beam(U, (a + b) / 2, 4.8, b - a, 0.16, 0); if (b - a > 1.2) (i % 2 ? brace(U, a + 0.1, J + 0.2, b - 0.1, 4.72) : brace(U, a + 0.1, 4.72, b - 0.1, J + 0.2)); }
    ups.forEach((q, i) => { beam(U, q.cx, q.y0 + q.h + 0.08, q.w + 0.3, 0.14, 0); if (front) flowers(U, q); });
    if (!front) return;
    beam(U, 0, 4.72, 5.2, 0.2, 0); beam(U, 0, 7.46, 4.2, 0.2, 0); post(U, 0, 7.5, peak - 0.3, 0.2); brace(U, -1.5, 7.55, -0.1, 8.7); brace(U, 1.5, 7.55, 0.1, 8.7); [-2.05, 2.05].forEach(x => post(U, x, 4.8, 7.4, 0.22)); [-1, 1].forEach(s => { brace(U, s * 2.55, 5.0, s * 2.1, 6.3); });
    [-1, 1].forEach(s => K.on(U, "timber", s * 1.42, E + 1.27, 0.52, Math.hypot(3.1, 3.72), 0.26, 0.09, -s * Math.atan(gp), 0.1));   // barge boards under the tiles
    K.doors(F, door, -0.06); [-1, 1].forEach(s => post(F, s * 1.36, 0.4, 3.2, 0.3)); beam(F, 0, 3.27, 3.1, 0.3, 0);
  });
  // the two gable ends: plaster up to the point, framed above the ground floor
  ["e", "w"].forEach(side => {
    const G = K.face(side), lows = rowOf(12, 3, { ...low, y0: 1.5 }), ups = [-3.2, 0, 3.2].map(cx => ({ ...high, cx })), attic = { cx: 0, y0: 8.05, w: 1.5, h: 1.3, head: "flat" }, P = E + 6 * pitch;
    K.wall(G, [[-6, 0], [6, 0], [6, E], [0, P], [-6, E]], [...lows, ...ups, attic], O); lows.forEach(q => lowWin(G, q, true));
    beam(G, 0, J, 12.1, 0.26, 0); beam(G, 0, 4.82, 12, 0.16, 0); beam(G, 0, 6.6, 12.1, 0.22, 0); beam(G, 0, 7.92, 8.6, 0.18, 0); [-5.9, -4.0, -2.4, -0.8, 0.8, 2.4, 4.0, 5.9].forEach(x => post(G, x, J, 6.6, Math.abs(x) > 5 ? 0.24 : 0.17)); [-3.4, -1.0, 1.0, 3.4].forEach(x => post(G, x, 6.6, Math.abs(x) > 3 ? E + (6 - 3.4) * pitch : 9.6, 0.17));
    brace(G, -5.75, J + 0.1, -4.1, 6.5); brace(G, 5.75, J + 0.1, 4.1, 6.5); brace(G, -3.25, 6.7, -1.1, 7.85); brace(G, 3.25, 6.7, 1.1, 7.85); beam(G, 0, 9.5, 3.2, 0.16, 0); post(G, 0, 9.5, P - 0.3, 0.17);
    ups.concat(attic).forEach(q => beam(G, q.cx, q.y0 + q.h + 0.08, q.w + 0.3, 0.14, 0));
    [-1, 1].forEach(s => K.on(G, "timber", s * 3.4, E + 2.6 * pitch - 0.08, 0.42, Math.hypot(6.95, 6.95 * pitch), 0.28, 0.09, -s * Math.atan(pitch), 0.1));
  });
  K.foot((side, x) => side === "s" && Math.abs(x) < 1.8, 0.7);

  // the roof, the front gable running back into it, and a stone chimney
  K.gable("clay", "x", LABB.z, -8.5, 8.5, E, 6, pitch, 0.78, { side: 1, at: 0, half: 2.86, pitch: 1.2 }); K.gable("clay", "z", 0, -22.5, -17.12, E, 2.5, 1.2, 0.36);
  K.rafters(K.face("n", OUT), E - 0.62, -7.8, 7.8, 0.2, 0.62); K.chimney(aged("blocks", null, { id: "lab", eave: 99 }), 5.6, LABB.z - 0.2, 1.5, 0.95, 10.4, 13.3, 3, "x");
  // solar panels, lying on the slope that faces the sun
  { const cells = ctex(256, 128, (g, W, H) => { g.fillStyle = "#c9d2da"; g.fillRect(0, 0, W, H); for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 3 ? "#16264a" : "#1b2d57"; g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28); } });
    const panelM = new THREE.MeshStandardMaterial({ map: cells, roughness: 0.25, metalness: 0.5 }), a = Math.atan(pitch); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const inn = 1.3 + r * 1.35 * Math.cos(a); K.put(panelM, new THREE.BoxGeometry(2.5, 0.05, 1.25).rotateX(-a).translate(-6.0 + c * 2.65, E + inn * pitch + 0.17, LABB.z - 6 + inn)); } }

  // the porch: two oak posts, a tiled gable, the name on a painted board, a lantern
  const pz = -16.1; [-2.38, 2.38].forEach(x => { K.lay("timber", { x, y: 1.62, z: pz, sx: 0.22, sy: 3.1, sz: 0.22, c: K.tone(0.1) }); K.lay("dressed", { x, y: 0.12, z: pz, sx: 0.42, sy: 0.3, sz: 0.42, c: K.tone(0.1) }); K.lay("timber", { x, y: 3.24, z: -17.05, sx: 0.2, sy: 0.22, sz: 2.1, c: K.tone(0.1) }); CAMPUS.later.push([x, pz, 0.2, "post"]); });
  const PF = K.face("s", 1.9); K.on(PF, "timber", 0, 3.24, 0, 5.1, 0.24, 0.22, 0, 0.1); K.put(plasterM, new THREE.ShapeGeometry(shapeOf([[-2.3, 3.3], [2.3, 3.3], [0, 4.5]])).translate(0, 0, -0.02), PF.M); [-1, 1].forEach(s => { K.on(PF, "timber", s * 1.25, 3.95, 0.24, 2.95, 0.2, 0.08, -s * Math.atan(0.52), 0.1); beam(PF, s * 0.9, 3.62, 0.15, 0.6, 0, 0); });
  K.gable("clay", "z", 0, -17.95, -15.72, 3.36, 2.38, 0.52, 0.32);
  const board = ctex(1024, 144, (g, w, h) => { g.fillStyle = "#1d3a52"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d9b45a"; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = "#ecd08a"; g.font = "600 78px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.fillText("KOGASON  LAB", w / 2, 100); });
  K.boxOn(PF, frameM, 3.5, 0.52, 0.06, 0, 3.2, 0.15); { const b = new THREE.Mesh(new THREE.PlaneGeometry(3.42, 0.48), new THREE.MeshStandardMaterial({ map: board, roughness: 0.7 })); b.applyMatrix4(new THREE.Matrix4().multiplyMatrices(PF.M, new THREE.Matrix4().makeTranslation(0, 3.2, 0.185))); b.receiveShadow = true; world.add(b); }
  K.lantern(0, 3.15, -16.75, 1.35);

  K.ivy(K.face("e"), [[-4.6, 1.8, 7.6], [3.6, 1.3, 5]], 7000, [...rowOf(12, 3, { ...low, y0: 1.5, w: 2.7 }), ...[-3.2, 0, 3.2].map(cx => ({ ...high, cx }))], 6.4); K.ivy(K.face("w"), [[4.4, 1.7, 6.6]], 4000, [...rowOf(12, 3, { ...low, y0: 1.5, w: 2.7 }), ...[-3.2, 0, 3.2].map(cx => ({ ...high, cx }))], 6.4);
  K.finish(aged("blocks", null, { id: "lab", eave: 99 }));
}
