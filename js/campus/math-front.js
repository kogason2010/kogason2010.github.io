/* js/campus/math-front.js — Mathematics: pale limestone, cut deep on the ground floor and smooth above, with a columned
   entrance, a balustrade along the top, and a great iron-and-glass roof light that glows at night.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const MATHB = { x: -40, z: -4, w: 16, d: 18, top: 9.6, half: 4.3, long: 5.3, wall: 11.3, ridge: 14.5 };   // half, long: half the roof light's width and length; wall, ridge: how high its sides and its ridge are
// how high the roof light is at a point (the roof round it is flat)
function mathRoofAt(x, z) { return MATHB.wall + Math.max(0, Math.min(MATHB.half - Math.abs(x - MATHB.x), MATHB.long - Math.abs(z - MATHB.z))) / MATHB.half * (MATHB.ridge - MATHB.wall); }
// behind the glass: a lecture room, a chalkboard full of working, lamps
function paintLecture(h, Q, R) {
  paintWall(h, Q, [[0, "#c79a5e"], [0.5, "#8f6232"], [1, "#2f1c0e"]]); h.fillStyle = "#4a2c14"; h.fillRect(Q * 0.08, Q * 0.22, Q * 0.84, Q * 0.44); h.fillStyle = "#1f3a31"; h.fillRect(Q * 0.11, Q * 0.25, Q * 0.78, Q * 0.38);
  h.strokeStyle = "rgba(235,240,228,0.8)"; h.lineWidth = 3; for (let r = 0; r < 6; r++) { h.beginPath(); let x = Q * 0.15; const y = Q * (0.30 + r * 0.055), end = Q * (0.45 + R() * 0.38); h.moveTo(x, y); while (x < end) { x += 5 + R() * 9; h.lineTo(x, y + (R() - 0.5) * 13); } h.stroke(); }
  h.fillStyle = "#2a190c"; for (let i = 0; i < 5; i++) h.fillRect(i * Q / 5 + 8, Q * 0.76, Q / 5 - 16, Q * 0.24);
  paintLamps(h, Q, [[0.28, 0.14], [0.72, 0.14]], "255,238,196", "255,200,124");
}

function buildMathFront() {
  const { x: X, z: Z, top: T, half: GW, long: GL, wall: GY, ridge: GR } = MATHB, CUT = 4.42;
  const K = mason({ x: X, z: Z, w: 16, d: 18, tall: 15, seed: 1637, trim: "dressed", tint: 0xe2d8c6, place: { id: "math", eave: 9.4, cut: CUT } });
  const limeM = K.of("lime"), stoneM = K.trimM, frameM = mat(0x2c2620, { roughness: 0.6 }), leadM = mat(0x4a4d50, { roughness: 0.75, metalness: 0.2 });
  const O = { m: limeM, glass: roomGlass("math", paintLecture, 1.2, 3.0), frame: frameM, depth: 0.28, pane: [0.4, 0.46], reveal: limeM };
  const low = { y0: 1.4, w: 1.25, h: 2.45, head: "round" }, high = { y0: 5.45, w: 1.15, h: 2.3, head: "flat" };
  // a hood over an upper window: a ledge on two brackets, every other one with a small pediment
  const tri = (F, x, y, w, h, t, out) => K.put(stoneM, new THREE.ExtrudeGeometry(shapeOf([[-w / 2, 0], [w / 2, 0], [0, h]]), { depth: t, bevelEnabled: false }).translate(x, y, out), F.M);
  const hood = (F, q, i) => { const y = q.y0 + q.h + 0.42; K.boxOn(F, stoneM, q.w + 0.95, 0.13, 0.34, q.cx, y, 0.15); [-1, 1].forEach(s => K.on(F, "dressed", q.cx + s * (q.w / 2 + 0.28), y - 0.2, 0.1, 0.16, 0.3, 0.22, 0, 0.05)); if (i % 2) tri(F, q.cx, y + 0.06, q.w + 0.95, 0.42, 0.26, 0); };
  const dress = (F, lows, highs) => { lows.forEach(q => K.surround(F, q, { over: 0.4, key: 0.6, sides: false })); highs.forEach((q, i) => { K.surround(F, q, { over: 0.24, key: 0.24 }); hood(F, q, i); }); };
  const bands = (F, x0, x1) => { const c = (x0 + x1) / 2, w = x1 - x0; K.boxOn(F, stoneM, w, 0.3, 0.2, c, CUT + 0.13, 0.08); K.boxOn(F, stoneM, w, 0.1, 0.1, c, 5.2, 0.03); K.boxOn(F, stoneM, w, 0.34, 0.1, c, 8.86, 0.04); for (let x = x0 + 0.2; x < x1; x += 0.42) K.on(F, "dressed", x, 9.18, 0.24, 0.17, 0.2, 0.44, 0, 0.05); };

  // the front, facing the plaza: x along it is -(world z) - 4, so the door is at -4, in a part that stands a little forward
  const DX = -4, HW = 3.3, F = K.face("e"), xs = [0.85, 3.15, 5.45, 7.75], lows = xs.map(cx => ({ ...low, cx })), highs = xs.map(cx => ({ ...high, cx }));
  K.wall(F, [[-9, 0], [9, 0], [9, T], [-9, T]], [...lows, ...highs], O); dress(F, lows, highs); bands(F, DX + HW, 9); bands(F, -9, DX - HW);
  const B = K.face("e", 0.32), door = { cx: DX, y0: 0.42, w: 2.4, h: 3.0, head: "flat", door: true }, tall = [-2.0, 0, 2.0].map(dx => ({ cx: DX + dx, y0: 5.5, w: 1.2, h: 2.85, head: "round", room: dx ? 1 : 0 }));
  K.wall(B, [[DX - HW, 0], [DX + HW, 0], [DX + HW, T], [DX - HW, T]], [door, ...tall], { ...O, back: 0.36 }); K.doors(B, door, -0.12); tall.forEach(q => K.surround(B, q, { over: 0.3, key: 0.46 }));
  K.boxOn(B, stoneM, HW * 2, 0.34, 0.1, DX, 8.86, 0.04);
  // columns either side of the door, a beam over them with the name cut into it, and a pediment on top of it all
  { const prof = [[0.33, 0], [0.33, 0.1], [0.29, 0.13], [0.31, 0.18], [0.29, 0.23], [0.245, 0.29], [0.245, 0.4], [0.235, 1.9], [0.21, 2.86], [0.21, 2.92], [0.24, 2.95], [0.225, 3.0], [0.29, 3.12], [0.31, 3.14], [0.31, 3.26]], cg = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), LIGHT ? 14 : 24);
    [-2.8, -1.78, 1.78, 2.8].forEach(dx => { K.boxOn(B, stoneM, 0.74, 0.72, 0.62, DX + dx, 0.36, 0.2); K.put(stoneM, cg.clone().translate(DX + dx, 0.72, 0.2), B.M); });
    K.boxOn(B, stoneM, 6.5, 0.56, 0.66, DX, 4.26, 0.22); K.boxOn(B, stoneM, 6.8, 0.14, 0.86, DX, 4.61, 0.26);
    const name = ctex(1024, 80, (g, w) => { g.fillStyle = "rgba(44,32,18,0.86)"; g.font = "600 62px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; [..."MATHEMATICS"].forEach((ch, i) => g.fillText(ch, w / 2 + (i - 5) * 88, 62)); });
    const cut = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.39), new THREE.MeshStandardMaterial({ map: name, transparent: true, roughness: 1 })); cut.applyMatrix4(new THREE.Matrix4().multiplyMatrices(B.M, new THREE.Matrix4().makeTranslation(DX, 4.26, 0.56))); world.add(cut);
    tri(B, DX, T + 0.1, 7.5, 1.75, 2.0, -1.6); const len = Math.hypot(3.85, 1.85); [-1, 1].forEach(s => K.on(B, "dressed", DX + s * 1.9, T + 1.02, 0.42, len, 0.2, 0.3, -s * Math.atan2(1.85, 3.85), 0.02)); K.boxOn(B, stoneM, 7.6, 0.2, 0.5, DX, T + 0.05, 0.3);
    // its emblem: a triangle and a square drawn in one circle
    K.put(stoneM, new THREE.TorusGeometry(0.5, 0.05, 8, 40).translate(DX, T + 0.78, 0.43), B.M); const poly = (n, a0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832, b = a0 + (i + 1) / n * 6.2832, l = 2 * 0.48 * Math.sin(Math.PI / n), m = (a + b) / 2, r = 0.48 * Math.cos(Math.PI / n); K.put(stoneM, new THREE.BoxGeometry(l, 0.045, 0.07).rotateZ(m + Math.PI / 2).translate(DX + Math.cos(m) * r, T + 0.78 + Math.sin(m) * r, 0.42), B.M); } }; poly(3, Math.PI / 2); poly(4, Math.PI / 4);
  }
  [-2.29, 2.29].forEach(dz => K.lantern(X + 8 + 0.35 + 0.44, 3.05, dz, 1.3, B));

  [["n", 16, 6], ["s", 16, 6], ["w", 18, 7]].forEach(([side, len, n]) => { const G = K.face(side), l = rowOf(len, n, low), h = rowOf(len, n, high); K.wall(G, [[-len / 2, 0], [len / 2, 0], [len / 2, T], [-len / 2, T]], [...l, ...h], O); dress(G, l, h); bands(G, -len / 2, len / 2); });
  K.foot((side, x) => side === "e" && Math.abs(x - DX) < 3.35); K.corners(CUT + 0.3, 8.7);

  // the cornice, the lead roof, and the balustrade round it
  [[1.0, 0.16, T - 0.24], [1.3, 0.2, T - 0.06]].forEach(([o, h, y]) => K.put(stoneM, new THREE.BoxGeometry(16 + o, h, 18 + o).translate(X, y, Z))); K.put(leadM, new THREE.BoxGeometry(15.6, 0.06, 17.6).translate(X, T + 0.05, Z));
  const bal = [], pg = new THREE.LatheGeometry([[0.085, 0], [0.085, 0.05], [0.05, 0.09], [0.10, 0.24], [0.085, 0.36], [0.045, 0.5], [0.075, 0.56], [0.075, 0.62]].map(p => new THREE.Vector2(p[0], p[1])), 8);
  const rail = (side, x0, x1) => {
    const G = K.face(side, -0.12), n = Math.max(1, Math.round((x1 - x0) / 3)), p = new THREE.Vector3();
    K.boxOn(G, stoneM, x1 - x0, 0.18, 0.34, (x0 + x1) / 2, T + 0.13, 0); K.boxOn(G, stoneM, x1 - x0, 0.14, 0.32, (x0 + x1) / 2, T + 0.91, 0);
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; K.on(G, "dressed", x, T + 0.5, 0, 0.42, 0.92, 0.42, 0, 0.04); K.on(G, "dressed", x, T + 1.02, 0, 0.54, 0.12, 0.54, 0, 0.04); if (i === 0 || i === n) K.put(stoneM, new THREE.LatheGeometry([[0.13, 0], [0.09, 0.06], [0.07, 0.12], [0.21, 0.27], [0.24, 0.42], [0.19, 0.56], [0.05, 0.66], [0.06, 0.72], [0, 0.78]].map(q => new THREE.Vector2(q[0], q[1])), 14).translate(x, T + 1.08, 0), G.M); }
    for (let x = x0 + 0.36; x < x1 - 0.3; x += 0.27) { if (Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * i / n).some(c => Math.abs(x - c) < 0.29)) continue; p.set(x, T + 0.22, 0).applyMatrix4(G.M); bal.push({ x: p.x, y: p.y, z: p.z, sx: 1, sy: 1, sz: 1, c: K.tone(0.06) }); }
  };
  rail("e", DX + HW + 0.6, 8.85); rail("e", -8.85, DX - HW - 0.55); rail("n", -7.85, 7.85); rail("s", -7.85, 7.85); rail("w", -8.85, 8.85); K.inst(pg, stoneM, bal);

  // the roof light: glass on an iron frame, over the hall
  const glassM = new THREE.MeshStandardMaterial({ color: 0x3f5a60, roughness: 0.12, metalness: 0.25, emissive: 0xffb765, emissiveIntensity: 0.1, side: THREE.DoubleSide }); glassM.envMapIntensity = 0.7; glassM.userData.glow = [0.10, 1.15]; FX.windowMats.push(glassM);
  K.put(stoneM, new THREE.BoxGeometry(GW * 2 + 0.5, 0.7, GL * 2 + 0.5).translate(X, T + 0.4, Z));
  const y0 = T + 0.75, rl = GL - GW, c = [[-GW, -GL], [GW, -GL], [GW, GL], [-GW, GL]].map(([a, b]) => [X + a, Z + b]), R0 = V(X, GR, Z - rl), R1 = V(X, GR, Z + rl), at = (i, y) => V(c[i % 4][0], y, c[i % 4][1]);
  const sheet = pts => { const g = new THREE.BufferGeometry(), tri = []; for (let i = 1; i < pts.length - 1; i++) tri.push(...pts[0].toArray(), ...pts[i].toArray(), ...pts[i + 1].toArray()); g.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); K.put(glassM, g); };
  const ends = [[R0, R0], [R0, R1], [R1, R1], [R1, R0]], mix = (a, b, t) => a.clone().lerp(b, t);
  for (let i = 0; i < 4; i++) {
    const [ra, rb] = ends[i], a0 = at(i, y0), b0 = at(i + 1, y0), a1 = at(i, GY), b1 = at(i + 1, GY); sheet([b0, a0, a1, b1]); sheet(ra === rb ? [b1, a1, ra] : [b1, a1, ra, rb]);
    K.bar(K.ironM, a0, a1, 0.12); K.bar(K.ironM, a1, b1, 0.12); K.bar(K.ironM, a0, b0, 0.1); K.bar(K.ironM, a1, ra, 0.12); if (ra !== rb) K.bar(K.ironM, ra, rb, 0.14);
    const n = Math.round(a0.distanceTo(b0) / 0.72); for (let k = 1; k < n; k++) { const t = k / n, p1 = mix(a1, b1, t), span = a1.distanceTo(b1), s = Math.min(t, 1 - t) * span; K.bar(K.ironM, mix(a0, b0, t), p1, 0.045); const u = Math.min(1, s / GW), foot = p1, top = ra === rb ? mix(t < 0.5 ? a1 : b1, ra, u) : (s >= GW ? mix(ra, rb, Math.max(0, Math.min(1, (t * span - GW) / (span - 2 * GW)))) : mix(t < 0.5 ? a1 : b1, t < 0.5 ? ra : rb, u)); K.bar(K.ironM, foot, top, 0.045); }
    [0.33, 0.66].forEach(t => K.bar(K.ironM, mix(a1, ra, t), mix(b1, rb, t), 0.045));
  }
  [R0, R1].forEach(p => { K.put(K.ironM, new THREE.SphereGeometry(0.13, 10, 8).translate(p.x, p.y + 0.2, p.z)); K.put(K.ironM, new THREE.ConeGeometry(0.06, 0.6, 8).translate(p.x, p.y + 0.6, p.z)); });

  K.ivy(F, [[-8.6, 1.3, 8.2], [8.6, 1.4, 7.6], [4.3, 0.9, 4.6]], 7000, [...lows, ...highs], 8.4, x => Math.abs(x - DX) < 3.45); K.ivy(K.face("n"), [[-6.6, 1.9, 8.6], [3, 1.3, 5.4]], 7000, [...rowOf(16, 6, low), ...rowOf(16, 6, high)], 8.4); K.ivy(K.face("s"), [[6.4, 1.8, 8.4]], 4000, [...rowOf(16, 6, low), ...rowOf(16, 6, high)], 8.4);
  K.finish(aged("blocks", null, { id: "math", eave: 9.4 }));
}
