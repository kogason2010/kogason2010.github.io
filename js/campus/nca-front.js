/* js/campus/nca-front.js — NCA, the chemistry building: an old brick hall with stone round its windows, a steep slate roof
   with dormers, three chimneys (where a newer lab would have fume stacks), and a gabled entrance with a window in the shape
   of a benzene ring.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const NCA = { x: 40, z: -2, w: 16, d: 20, eaves: 8.5, pitch: 0.8 };
function ncaRoofAt(x, z) { return NCA.eaves + Math.max(0, 8 - Math.abs(x - NCA.x)) * NCA.pitch + 0.1; }
// behind the glass: shelves of reagent bottles, benches under warm lamps
function paintLabRoom(h, Q, R) {
  paintWall(h, Q, [[0, "#b98a4e"], [0.5, "#80562a"], [1, "#2d1a0c"]]);
  paintShelves(h, Q, R, 4, 0.24, 0.17, (g, x, y, hh, R) => { const w = 9 + R() * 13, t = hh * (0.5 + R() * 0.4); if (R() < 0.85) { g.fillStyle = ["#6b3a14", "#8f5a1c", "#3f6b63", "#d8c79a", "#7a2f1c", "#a9b8ae"][(R() * 6) | 0]; g.fillRect(x, y - t, w, t); g.fillRect(x + w * 0.32, y - t - hh * 0.14, w * 0.36, hh * 0.16); } return w + 5; });
  h.fillStyle = "#3a2312"; h.fillRect(0, Q * 0.84, Q, Q * 0.16);
  paintLamps(h, Q, [[0.32, 0.16], [0.76, 0.2]], "255,236,186", "255,196,112");
}

function buildNcaFront() {
  const { eaves: E, pitch } = NCA, TOP = E + 8 * pitch;
  const K = mason({ x: NCA.x, z: NCA.z, w: NCA.w, d: NCA.d, tall: 19, seed: 1869, trim: "dressed", place: { id: "nca", eave: E } });
  const brickM = K.of("brick"), slateM = K.of("slate", { roughness: 0.85, side: THREE.DoubleSide, color: 0x3a3836 }), frameM = mat(0xb9ad95, { roughness: 0.6 }), copperM = aged("copper", { roughness: 0.62, metalness: 0.15 }, { id: "ncaspire", mid: [NCA.x, NCA.z] }), goldM = mat(0xc9a14a, { roughness: 0.3, metalness: 0.9 });
  const O = { m: brickM, glass: roomGlass("nca", paintLabRoom, 1.2, 2.9), frame: frameM, depth: 0.24, pane: [0.33, 0.38] };
  const low = { y0: 1.5, w: 1.3, h: 2.3, head: "segment" }, high = { y0: 5.15, w: 1.3, h: 2.35, head: "segment" };
  const dress = (F, list) => list.forEach(q => K.surround(F, q));
  // brick piers with sloping stone caps, a stone band between the floors, and stone corbels under the eaves
  const pier = (F, x) => { K.boxOn(F, brickM, 0.56, 4.4, 0.42, x, 2.2, 0.21); K.boxOn(F, brickM, 0.50, 2.9, 0.26, x, 5.85, 0.13); K.on(F, "dressed", x, 4.45, 0.24, 0.66, 0.2, 0.5, 0, 0.1); K.on(F, "dressed", x, 7.36, 0.15, 0.6, 0.2, 0.36, 0, 0.1); };
  const band = (F, x0, x1) => K.boxOn(F, K.trimM, x1 - x0, 0.16, 0.12, (x0 + x1) / 2, 4.62, 0.05);
  const corbels = (F, x0, x1) => { K.boxOn(F, K.trimM, x1 - x0, 0.14, 0.26, (x0 + x1) / 2, E - 0.36, 0.12); for (let x = x0 + 0.2; x < x1; x += 0.46) K.on(F, "dressed", x, E - 0.56, 0.1, 0.19, 0.27, 0.22, 0, 0.1); };

  // the front (it faces the plaza): x along it is world z + 2, so the door is at 2
  const DX = 2, F = K.face("w"), wins = [-8.35, -5.5, -2.65, 6.15, 8.4].flatMap(cx => [{ ...low, cx }, { ...high, cx }]);
  K.wall(F, [[-10, 0], [10, 0], [10, E], [-10, E]], wins, O); dress(F, wins); [-6.92, -4.07, 7.28].forEach(x => pier(F, x));
  band(F, -10, DX - 2.6); band(F, DX + 2.6, 10); corbels(F, -9.9, DX - 2.6); corbels(F, DX + 2.6, 9.9);
  // the entrance: a gabled bay standing a little forward, an arched stone doorway, three tall windows and the ring over them
  const B = K.face("w", 0.3), half = 2.6, by = E + 0.1, bp = 1.15, peak = by + half * bp, door = { cx: DX, y0: 0.42, w: 2.4, h: 3.3, head: "round", door: true };
  const tall = [-1.3, 0, 1.3].map((dx, i) => ({ cx: DX + dx, y0: 5.25, w: 0.86, h: i === 1 ? 3.2 : 2.7, head: "round", room: i === 1 ? 0 : 1 }));
  const HX = [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 6 + i * Math.PI / 3; return [DX + Math.cos(a) * 0.74, 9.72 + Math.sin(a) * 0.74]; });
  K.wall(B, [[DX - half, 0], [DX + half, 0], [DX + half, by], [DX, peak], [DX - half, by]], [door, ...tall, { poly: HX, room: 0 }], { ...O, back: 0.34 });
  K.surround(B, door, { over: 0.42, key: 0.6, sill: false }); tall.forEach(q => K.surround(B, q, { over: 0.24, key: 0.34, sides: false })); K.doors(B, door, -0.1);
  K.boxOn(B, K.trimM, 4.0, 0.14, 0.3, DX, 5.12, 0.1);
  HX.forEach((p, i) => { const q = HX[(i + 1) % 6], a = Math.atan2(q[1] - p[1], q[0] - p[0]), nx = Math.sin(a), ny = -Math.cos(a); K.on(B, "dressed", (p[0] + q[0]) / 2 + nx * 0.1, (p[1] + q[1]) / 2 + ny * 0.1, 0.02, 0.88, 0.22, 0.2, a, 0.08); K.put(frameM, new THREE.BoxGeometry(0.76, 0.05, 0.07).rotateZ(a).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.19), B.M); });
  K.put(frameM, new THREE.TorusGeometry(0.40, 0.032, 8, 36).translate(DX, 9.72, -0.18), B.M);   // the ring inside the hexagon: benzene, as chemists draw it
  K.coping(B, DX - half - 0.12, by, DX, peak + 0.02); K.coping(B, DX + half + 0.12, by, DX, peak + 0.02); K.on(B, "dressed", DX, peak + 0.3, -0.12, 0.34, 0.44, 0.34, 0, 0.05); K.put(K.trimM, new THREE.SphereGeometry(0.2, 14, 10).translate(DX, peak + 0.68, -0.12), B.M);
  [DX - half, DX + half].forEach(x => { for (let i = 0; i < 16; i++) K.on(B, "dressed", x + (x < DX ? 1 : -1) * (i % 2 ? 0.26 : 0.15), 1.0 + i * 0.5, -0.02, i % 2 ? 0.56 : 0.34, 0.48, 0.2); });
  K.on(B, "dressed", DX, 4.66, 0.02, 2.5, 0.62, 0.2, 0, 0.02);
  const name = ctex(512, 128, (g, w) => { g.fillStyle = "rgba(40,28,16,0.88)"; g.font = "600 104px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; [..."NCA"].forEach((ch, i) => g.fillText(ch, w / 2 - 128 + i * 128, 100)); });
  { const cut = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.475), new THREE.MeshStandardMaterial({ map: name, transparent: true, roughness: 1 })); cut.applyMatrix4(new THREE.Matrix4().multiplyMatrices(B.M, new THREE.Matrix4().makeTranslation(DX, 4.66, 0.135))); world.add(cut); }
  [-1.86, 1.86].forEach(dz => K.lantern(NCA.x - 8 - 0.33 - 0.46, 3.0, dz, 1.35, B));

  // the two ends, with parapets standing up past the slates, and the back
  ["n", "s"].forEach(side => {
    const G = K.face(side), rows = [...rowOf(16, 5, low), ...rowOf(16, 5, high)], attic = [-1.55, 1.55].map(cx => ({ cx, y0: 9.5, w: 1.0, h: 1.75, head: "round" }));
    const eye = { poly: Array.from({ length: 16 }, (_, i) => { const a = (i + 0.5) / 16 * Math.PI * 2; return [Math.cos(a) * 0.48, 12.75 + Math.sin(a) * 0.48]; }) };
    K.wall(G, [[-8, 0], [8, 0], [8, E + 0.35], [0, TOP + 0.4], [-8, E + 0.35]], [...rows, ...attic, eye], O); dress(G, [...rows, ...attic]); band(G, -8, 8);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; K.on(G, "dressed", Math.cos(a) * 0.61, 12.75 + Math.sin(a) * 0.61, 0, 0.31, 0.25, 0.17, a - Math.PI / 2, 0.1); } [0, Math.PI / 2].forEach(a => K.put(frameM, new THREE.BoxGeometry(0.96, 0.045, 0.06).rotateZ(a).translate(0, 12.75, -0.2), G.M));
    [-4.8, -1.6, 1.6, 4.8].forEach(x => pier(G, x)); K.coping(G, -8.1, E + 0.35, 0, TOP + 0.42, 0.5); K.coping(G, 8.1, E + 0.35, 0, TOP + 0.42, 0.5);
  });
  { const G = K.face("e"), rows = [...rowOf(20, 7, low), ...rowOf(20, 7, high)]; K.wall(G, [[-10, 0], [10, 0], [10, E], [-10, E]], rows, O); dress(G, rows); band(G, -10, 10); corbels(G, -9.9, 9.9); for (let i = 1; i < 7; i++) pier(G, -10 + 20 / 7 * i); }
  K.foot((side, x) => side === "w" && Math.abs(x - DX) < 2.5); K.corners(0.8, E - 0.6);

  // the roof: slates, and the entrance's own little gable running back into it
  K.gable("slate", "z", NCA.x, NCA.z - 9.75, NCA.z + 9.75, E, 8, pitch, 0.45, { side: -1, at: 0, half: 2.72, pitch: bp }); K.gable("slate", "x", 0, 31.95, 36.3, by - 0.05, half, bp, 0.22);
  // dormers: a window in the roof with its own gable; side: which slope, x: where along that face
  const dormer = (side, x) => {
    const D = K.face(side, -1.25), s = side === "w" ? 1 : -1, z = NCA.z + s * x, X = d => NCA.x - s * 8 + s * d, q = { cx: x, y0: 9.72, w: 0.86, h: 1.35, head: "segment", rise: 0.16 };
    K.wall(D, [[x - 0.72, 9.0], [x + 0.72, 9.0], [x + 0.72, 10.95], [x, 11.7], [x - 0.72, 10.95]], [q], O); K.surround(D, q, { over: 0.2, key: 0.28, sides: false });
    [-0.72, 0.72].forEach(dz => { const g = new THREE.BufferGeometry(), v = [[X(1.24), 9.2, z + dz], [X(1.24), 10.95, z + dz], [X(3.4), 10.95, z + dz]]; g.setAttribute("position", new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, Math.sign(dz), 0, 0, Math.sign(dz), 0, 0, Math.sign(dz)], 3)); K.put(slateM, g); });
    const ends = [X(1.02), X(4.15)].sort((a, b) => a - b); K.gable("slate", "x", z, ends[0], ends[1], 10.95, 0.72, 1.04, 0.16);
  };
  [-7.6, -4.4, 7.3].forEach(x => dormer("w", x)); [-7, -2.4, 2.4, 7].forEach(x => dormer("e", x));
  // chimneys on the ridge by each gable and one on the far slope; a louvred ventilator with a copper spire in the middle
  K.chimney(brickM, NCA.x, NCA.z - 8.6, 0.95, 1.95, TOP - 1.2, TOP + 2.5, 4, "z"); K.chimney(brickM, NCA.x, NCA.z + 8.4, 0.95, 1.95, TOP - 1.2, TOP + 2.5, 4, "z"); K.chimney(brickM, NCA.x + 4.6, NCA.z + 3.5, 1.5, 0.9, 10.4, TOP + 1.5, 3, "x");
  K.put(K.beamM, new THREE.BoxGeometry(1.5, 1.0, 1.5).translate(NCA.x, TOP - 0.05, NCA.z)); for (let i = 0; i < 6; i++) K.put(K.beamM, new THREE.BoxGeometry(1.32, 0.05, 1.32).translate(NCA.x, TOP + 0.62 + i * 0.16, NCA.z)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => K.put(K.beamM, new THREE.BoxGeometry(0.16, 1.1, 0.16).translate(NCA.x + a * 0.6, TOP + 1.0, NCA.z + b * 0.6)));
  K.put(copperM, new THREE.ConeGeometry(1.28, 0.5, 4).rotateY(Math.PI / 4).translate(NCA.x, TOP + 1.78, NCA.z)); K.put(copperM, new THREE.ConeGeometry(0.62, 2.2, 4).rotateY(Math.PI / 4).translate(NCA.x, TOP + 2.9, NCA.z));
  K.put(goldM, new THREE.SphereGeometry(0.11, 12, 8).translate(NCA.x, TOP + 4.05, NCA.z)); K.put(goldM, new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6).translate(NCA.x, TOP + 4.4, NCA.z));

  K.ivy(F, [[-9.2, 2.0, 9.4], [-4.6, 1.3, 6.4], [9.0, 1.7, 8.6]], 13000, wins, E - 0.7, x => Math.abs(x - DX) < 2.75);
  K.ivy(K.face("n"), [[-6.6, 2.2, 9.6], [1.4, 1.4, 6.2]], 9000, [...rowOf(16, 5, low), ...rowOf(16, 5, high)], E - 0.4); K.ivy(K.face("s"), [[6.8, 2.0, 9], [-3, 1.3, 5.6]], 6000, [...rowOf(16, 5, low), ...rowOf(16, 5, high)], E - 0.4);
  K.finish(aged("blocks", null, { id: "nca", eave: E }));
}
