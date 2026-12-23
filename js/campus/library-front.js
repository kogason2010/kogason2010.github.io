/* js/campus/library-front.js — The outside of the Library: worn stones round its corners, windows and foot, a hipped roof of
   clay tiles, the porch (fluted columns, carved pediment, lanterns), oak doors, lit reading rooms behind small panes, and
   ivy. js/campus/buildings.js puts up the walls; its surfaces come from js/campus/stone.js.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LIBR = { x0: -16, x1: 16, z0: 36, z1: 48, eaves: 9.42, rise: 3.25, over: 0.65, raise: 2.3 };   // the walls, and the roof on them; raise: how much higher the dome sits than on a flat roof
const DOME_TOP = 18;   // metres up
// how high its roof is at a point (the robot can land on it, and drive up the slopes); top: count the dome too
function libraryRoofAt(x, z, top) {
  if (top && Math.hypot(x, z - 42) < 4) return DOME_TOP;
  const run = 6 + LIBR.over, in_ = Math.min(x - LIBR.x0, LIBR.x1 - x, z - LIBR.z0, LIBR.z1 - z) + LIBR.over;
  return LIBR.eaves + Math.max(0, Math.min(1, in_ / run)) * LIBR.rise + 0.12;
}
// The windows of one wall, in the wall's own frame: bays 2.9 m wide or so on two floors, round-headed.
// each: called with { cx: centre, y0: sill, ys: where the arch springs, r: its radius }; skip: metres either side of the middle with none (the porch)
function libraryWindows(len, skip, each) {
  const n = Math.round(len / 2.9), bw = len / n, r = Math.min(1.25, bw * 0.42) / 2;
  for (let f = 0; f < 2; f++) for (let b = 0; b < n; b++) { const cx = -len / 2 + bw * (b + 0.5), y0 = 1.64 + f * 4.2; if (Math.abs(cx) >= skip) each({ cx, y0, ys: y0 + 2.688 - r, r }); }
}
// each wall: its length, where its middle is, and which way it faces (as an angle); the first is the front
const LIBR_WALLS = [[32, 0, LIBR.z0 - 0.03, Math.PI, 7.6], [32, 0, LIBR.z1 + 0.03, 0, 0], [12, LIBR.x0 - 0.03, 42, -Math.PI / 2, 0], [12, LIBR.x1 + 0.03, 42, Math.PI / 2, 0]];

// what's behind the glass: shelves of books under warm lamps, four rooms from bright to nearly dark
let libGlass = null;
function libraryGlass() {
  if (libGlass) return libGlass;
  const R = seeded(77), room = ctex(1024, 1024, (g, W) => {
    const Q = W / 2;
    [1, 0.8, 0.32, 0.12].forEach((lit, q) => {
      const c = canvasOf(Q, Q), h = c.getContext("2d"), bg = h.createLinearGradient(0, 0, 0, Q);
      bg.addColorStop(0, "#a8662c"); bg.addColorStop(0.45, "#7a4319"); bg.addColorStop(1, "#2a1407"); h.fillStyle = bg; h.fillRect(0, 0, Q, Q);
      for (let r = 0; r < 6; r++) {
        const y = Q * (0.2 + r * 0.135), hh = Q * 0.105; h.fillStyle = "#1a0c05"; h.fillRect(0, y - hh, Q, hh + 6);
        for (let x = 2; x < Q;) { const w = 6 + R() * 12, t = hh * (0.62 + R() * 0.3); h.fillStyle = ["#7d2a16", "#8a5a20", "#3d4a28", "#5a2f1a", "#a37a3c", "#2f3b46", "#6b1f17"][(R() * 7) | 0]; if (R() < 0.9) h.fillRect(x, y - t, w - 1.5, t); x += w; }
        h.fillStyle = "#5e3516"; h.fillRect(0, y, Q, 7);
      }
      [[0.3, 0.26], [0.74, 0.2]].forEach(([x, y]) => { const gl = h.createRadialGradient(x * Q, y * Q, 0, x * Q, y * Q, Q * 0.5); gl.addColorStop(0, "rgba(255,226,160,1)"); gl.addColorStop(0.12, "rgba(255,190,100,0.75)"); gl.addColorStop(1, "rgba(255,150,60,0)"); h.fillStyle = gl; h.fillRect(0, 0, Q, Q); });
      const vg = h.createLinearGradient(0, 0, 0, Q); vg.addColorStop(0, "rgba(10,4,0,0)"); vg.addColorStop(1, "rgba(10,4,0,0.65)"); h.fillStyle = vg; h.fillRect(0, 0, Q, Q);
      h.fillStyle = `rgba(14,14,20,${1 - lit})`; h.fillRect(0, 0, Q, Q);
      // softened, so it reads as a room beyond the glass (drawn small, then stretched: every browser can do that)
      const s = canvasOf(96, 96); s.getContext("2d").drawImage(c, 0, 0, 96, 96); g.imageSmoothingQuality = "high"; g.drawImage(s, (q % 2) * Q, (q >> 1) * Q, Q, Q);
    });
  });
  libGlass = new THREE.MeshStandardMaterial({ color: 0x0c0f12, emissive: 0xffffff, emissiveMap: room, emissiveIntensity: 1.35, roughness: 0.12, metalness: 0 });
  libGlass.userData.env = 0.55; libGlass.userData.glow = [1.35, 3.2];   // how bright by day and at night (atmosphere.js)
  FX.windowMats.push(libGlass);
  return libGlass;
}

function buildLibraryFront() {
  const R = seeded(4242), R2 = (a, b) => a + (b - a) * R(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const stoneM = aged("blocks"), trimM = aged("trim"), tileM = aged("tile", { roughness: 0.8 }), oakM = aged("wood", { roughness: 0.7 }), beamM = aged("wood", { color: 0xc9b49a }), ironM = mat(0x15130f, { roughness: 0.55, metalness: 0.7 });
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V3(1, 1, 1), P = V3(0, 0, 0), white = new THREE.Color(1, 1, 1);
  const REACH = new THREE.Sphere(V3(0, 6, 41), 21);   // all of it, so it can be skipped when it's out of view
  const add = (m, cast) => { m.castShadow = cast !== false; m.receiveShadow = true; world.add(m); return m; };
  const inst = (geo, m, list, cast) => {
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach((t, i) => { im.setMatrixAt(i, t.m || M4.compose(P.set(t.x, t.y, t.z), Q.setFromEuler(E.set(t.rx || 0, t.ry || 0, t.rz || 0)), S.set(t.sx, t.sy, t.sz))); im.setColorAt(i, t.c || white); });
    geo.boundingSphere = REACH; im.userData.cull = true;   // (its own bounds are one block's; build.js leaves culling on for these)
    return add(im, cast);
  };
  const tone = v => { const k = 1 - v + R() * v * 2; return new THREE.Color(k, k * R2(0.95, 1.02), k * R2(0.88, 1.02)); };
  const block = wornBox(0.09), rough = wornBox(0.16);

  // round the foot: two courses of rough stones, stopping at the steps
  {
    const st = [];
    [[LIBR.x0, LIBR.z0, 1, 0, 32, 0, -1], [LIBR.x0, LIBR.z1, 1, 0, 32, 0, 1], [LIBR.x0, LIBR.z0, 0, 1, 12, -1, 0], [LIBR.x1, LIBR.z0, 0, 1, 12, 1, 0]].forEach(([x, z, dx, dz, len, nx, nz]) => {
      for (let r = 0; r < 2; r++) for (let s = -0.3; s < len + 0.2;) {
        const w = R2(0.5, 1.15);
        if (!(nz === -1 && Math.abs(x + s + w / 2) < 1.75)) st.push({ x: x + dx * (s + w / 2) + nx * R2(0.10, 0.17), y: 0.2 + r * 0.40, z: z + dz * (s + w / 2) + nz * R2(0.10, 0.17), sx: dx ? w * 0.97 : 0.42, sy: 0.43, sz: dx ? 0.42 : w * 0.97, ry: R2(-0.02, 0.02), rz: R2(-0.015, 0.015), c: tone(0.2) });
        s += w;
      }
    });
    inst(rough, stoneM, st);
  }
  // long and short stones up the corners, and stones round every window: jambs, an arch, a sill
  {
    const st = [], m = new THREE.Matrix4(), W = new THREE.Matrix4();
    [[LIBR.x0, LIBR.z0], [LIBR.x1, LIBR.z0], [LIBR.x0, LIBR.z1], [LIBR.x1, LIBR.z1]].forEach(([x, z]) => {
      const sx = Math.sign(x), sz = z < 42 ? -1 : 1;
      for (let i = 0; i < 16; i++) { const a = i % 2, w = a ? 1.0 : 0.62, d = a ? 0.62 : 1.0; st.push({ x: x - sx * (w / 2 - 0.16) + R2(-0.012, 0.012), y: 1.02 + i * 0.5, z: z - sz * (d / 2 - 0.16) + R2(-0.012, 0.012), sx: w, sy: 0.485, sz: d, ry: R2(-0.012, 0.012), c: tone(0.12) }); }
    });
    LIBR_WALLS.forEach(([len, wx, wz, face, skip]) => {
      W.makeRotationY(face).setPosition(wx, 0, wz);
      // x along the wall, y up, turned by a, w by h, standing out by out
      const put = (x, y, a, w, h, out) => { const t = 0.17 + (out || 0); m.compose(P.set(x, y, (out || 0) / 2), Q.setFromEuler(E.set(0, 0, a)), S.set(w, h, t)); st.push({ m: new THREE.Matrix4().multiplyMatrices(W, m), c: tone(0.13) }); };
      libraryWindows(len, skip, ({ cx, y0, ys, r }) => {
        for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9, rr = r + 0.15 + (i === 4 ? 0.07 : 0); put(cx + Math.cos(a) * rr, ys + Math.sin(a) * rr, a - Math.PI / 2, (r + 0.15) * Math.PI / 9 * 0.97, i === 4 ? 0.46 : 0.31); }
        const jh = (ys - y0) / 6; for (let i = 0; i < 6; i++) [-1, 1].forEach(s => { const w = i % 2 ? 0.40 : 0.27; put(cx + s * (r + w / 2 + 0.005), y0 + jh * (i + 0.5), 0, w, jh * 0.97); });
        put(cx, y0 - 0.07, 0, r * 2 + 0.62, 0.17, 0.16);
      });
    });
    inst(block, trimM, st, false);   // (they stand out too little to throw a shadow worth drawing)
  }
  // the roof: rows of clay tiles, each laid a little crooked, on a hipped roof with rafter ends under the eaves
  {
    const sh = new THREE.Shape(); sh.moveTo(-0.2, 0.27); sh.lineTo(-0.2, -0.17); sh.quadraticCurveTo(-0.19, -0.27, 0, -0.285); sh.quadraticCurveTo(0.19, -0.27, 0.2, -0.17); sh.lineTo(0.2, 0.27); sh.closePath();
    const tile = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 2 }).translate(0, 0, -0.02);
    const clay = [[0.36, 0.125, 0.055], [0.42, 0.165, 0.075], [0.30, 0.095, 0.045], [0.45, 0.205, 0.10], [0.24, 0.085, 0.048], [0.34, 0.15, 0.08]], list = [], caps = [], X = V3(), Y = V3(), Z = V3(), D = new THREE.Matrix4();
    const clayOf = (n, lo, hi) => { const c = clay[(R() * n) | 0], k = R2(lo, hi); return new THREE.Color(c[0] * k, c[1] * k, c[2] * k); }, CW = 0.405;
    // one slope: from o, the middle of its lower edge, `rows` rows up; halfAt: half its width at a height (0 to 1)
    const slope = (o, right, up, rows, exp, halfAt) => {
      const n = V3().crossVectors(right, up).normalize();
      for (let r = 0; r < rows; r++) {
        const hl = halfAt(r / rows), cn = Math.max(1, Math.floor(hl * 2 / CW));
        for (let i = 0; i < cn + (r % 2); i++) {
          const s = (i - (cn + (r % 2) - 1) / 2) * CW + R2(-0.012, 0.012); if (Math.abs(s) > hl + 0.1) continue;
          P.copy(o).addScaledVector(right, s).addScaledVector(up, (r + 0.55) * exp + R2(-0.022, 0.022)).addScaledVector(n, 0.045 + R() * 0.022);
          const tw = R2(-0.045, 0.045), tl = 0.11 + R2(-0.03, 0.04);
          X.copy(right).multiplyScalar(Math.cos(tw)).addScaledVector(up, Math.sin(tw)); Z.copy(n).multiplyScalar(Math.cos(tl)).addScaledVector(up, -Math.sin(tl)).normalize(); Z.addScaledVector(X, -Z.dot(X)).normalize(); Y.crossVectors(Z, X);
          list.push({ m: new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(P), c: clayOf(6, 0.8, 1.2) });
        }
      }
    };
    const ey = LIBR.eaves, run = 6 + LIBR.over, rise = LIBR.rise, sl = Math.hypot(run, rise), rows = 19, exp = sl / rows, up = (dx, dz) => V3(dx * run / sl, rise / sl, dz * run / sl), hx = LIBR.x1 + LIBR.over;
    slope(V3(0, ey, 42 - run), V3(-1, 0, 0), up(0, 1), rows, exp, t => hx - t * run); slope(V3(0, ey, 42 + run), V3(1, 0, 0), up(0, -1), rows, exp, t => hx - t * run);
    slope(V3(-hx, ey, 42), V3(0, 0, 1), up(1, 0), rows, exp, t => run - t * run); slope(V3(hx, ey, 42), V3(0, 0, -1), up(-1, 0), rows, exp, t => run - t * run);
    const ps = Math.hypot(7.5, 1.75); [-1, 1].forEach(s => slope(V3(s * 7.55, 6.62, 34.95), V3(0, 0, -s), V3(-s * 7.5 / ps, 1.75 / ps, 0), 20, ps / 20, () => 1.5));   // the porch's own
    inst(tile, tileM, list, false);
    // the boards under the tiles (these cast the roof's shadow)
    const v = [[-16.6, ey, 35.4], [16.6, ey, 35.4], [16.6, ey, 48.6], [-16.6, ey, 48.6], [-9.98, ey + rise - 0.03, 42], [9.98, ey + rise - 0.03, 42]], pts = [];
    [[0, 4, 1], [1, 4, 5], [2, 5, 4], [2, 4, 3], [3, 4, 0], [1, 5, 2]].forEach(t => t.forEach(i => pts.push(...v[i])));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals();
    add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3a1c10, roughness: 1, side: THREE.DoubleSide })));
    // half-round caps along the ridge, the hips and the porch
    const line = (a, b) => {
      const d = b.clone().sub(a), n = Math.round(d.length() / 0.42); d.normalize();
      for (let i = 0; i < n; i++) { P.copy(a).addScaledVector(d, (i + 0.5) * 0.42); if (Math.hypot(P.x, P.z - 42) < 3.6) continue; X.crossVectors(V3(0, 1, 0), d).normalize(); Z.crossVectors(X, d); caps.push({ m: D.makeBasis(X, d, Z).setPosition(P.x, P.y + 0.06 + R() * 0.02, P.z).clone(), c: clayOf(4, 0.85, 1.15) }); }
    };
    const ra = V3(-10, ey + rise, 42), rb = V3(10, ey + rise, 42); line(ra, rb); [[-16.6, 35.4, ra], [-16.6, 48.6, ra], [16.6, 35.4, rb], [16.6, 48.6, rb]].forEach(([x, z, t]) => line(V3(x, ey + 0.02, z), t));
    for (let i = 0; i < 7; i++) caps.push({ m: D.makeBasis(V3(1, 0, 0), V3(0, 0, 1), V3(0, -1, 0)).setPosition(0, 8.42, 33.6 + i * 0.42).clone(), c: clayOf(4, 0.95, 1.05) });
    inst(new THREE.CylinderGeometry(0.15, 0.175, 0.46, 10), tileM, caps, false);
    const rf = [], wood = (x, z, sx, sz) => rf.push({ x: x + R2(-0.02, 0.02), y: 9.24, z, sx, sy: 0.2, sz, c: tone(0.2) });
    for (let x = -16.2; x <= 16.3; x += 0.62) { wood(x, 35.72, 0.15, 0.95); wood(x, 48.28, 0.15, 0.95); } for (let z = 36.2; z <= 48; z += 0.62) { wood(-16.28, z, 0.95, 0.15); wood(16.28, z, 0.95, 0.15); }
    inst(rough, beamM, rf);
    [[0, 35.33, 33.3, 0.07], [0, 48.67, 33.3, 0.07], [-16.67, 42, 0.07, 13.3], [16.67, 42, 0.07, 13.3]].forEach(([x, z, w, d]) => { const f = add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.17, d), beamM)); f.position.set(x, 9.36, z); });
    // the dome's drum comes down through the slopes
    const dr = add(new THREE.Mesh(new THREE.CylinderGeometry(3.86, 3.95, 2.3, 48), stoneM)); dr.position.set(0, 11.5, 42); const dc = add(new THREE.Mesh(new THREE.CylinderGeometry(4.02, 3.98, 0.22, 48), trimM)); dc.position.set(0, 12.62, 42);
  }
  // the porch: six fluted columns, a beam with the name cut into it, a pediment with an open book
  {
    const prof = [[0.52, 0], [0.52, 0.16], [0.47, 0.2], [0.5, 0.27], [0.47, 0.34], [0.385, 0.42], [0.385, 0.6], [0.38, 2], [0.365, 3.6], [0.335, 5.5], [0.335, 5.66], [0.38, 5.7], [0.36, 5.77], [0.46, 5.95], [0.5, 5.98], [0.5, 6.2]], N = LIGHT ? 40 : 80, pos = [], ix = [];
    prof.forEach(([r, y], j) => {
      const flute = j >= 6 && j <= 9 ? 0.085 : 0;
      for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, k = r * (1 - flute * Math.pow(Math.abs(Math.sin(a * 10)), 0.7)); pos.push(Math.cos(a) * k, y, Math.sin(a) * k); if (j && i < N) { const b = j * (N + 1) + i, c = b - N - 1; ix.push(c, b, c + 1, b, b + 1, c + 1); } }
    });
    const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(ix); cg.computeVertexNormals();
    const xs = [-5, -3, -1, 1, 3, 5]; inst(cg, trimM, xs.map(x => ({ x, y: 0, z: 34.7, sx: 1, sy: 1, sz: 1, ry: R() * 6, c: tone(0.06) }))); xs.forEach(x => CAMPUS.circles.push([x, 34.7, 0.45, "column"])); CAMPUS.circles.push([0, 42, 3.95, "dome"]);
    const tri = new THREE.Shape(); tri.moveTo(-7, 0); tri.lineTo(7, 0); tri.lineTo(0, 1.6); tri.closePath();
    const ped = add(new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 2.6, bevelEnabled: false }), trimM)); ped.position.set(0, 6.55, 33.9);
    const beam = add(new THREE.Mesh(new THREE.BoxGeometry(14.9, 0.62, 3.0), trimM)); beam.position.set(0, 6.36, 35.05);
    const carved = [], len = Math.hypot(7.5, 1.75);
    [-1, 1].forEach(s => { carved.push({ x: s * 0.18, y: 7.2, z: 33.84, sx: 0.36, sy: 0.42, sz: 0.1, ry: s * 0.38 }, { x: s * 3.72, y: 7.36, z: 33.72, sx: len, sy: 0.24, sz: 0.3, rz: -s * Math.atan2(1.75, 7.5) }); }); inst(block, trimM, carved);
    const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.075, 10, 40), trimM)); ring.position.set(0, 7.2, 33.86);
    const name = ctex(1024, 96, (g, w) => { g.fillStyle = "rgba(52,32,14,0.86)"; g.font = "600 74px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; [..."LIBRARY"].forEach((ch, i) => g.fillText(ch, w / 2 - 330 + i * 110, 73)); });
    const cut = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.5), new THREE.MeshStandardMaterial({ map: name, transparent: true, roughness: 1 })); cut.position.set(0, 6.36, 33.53); cut.rotation.y = Math.PI; world.add(cut);
    // two oak leaves with iron straps and rings
    [-1, 1].forEach(s => {
      const d = add(new THREE.Mesh(wornBox(0.03), oakM)); d.scale.set(1.27, 3.2, 0.12); d.position.set(s * 0.645, 2.02, 35.78);
      [1.0, 2.0, 3.0].forEach(y => { const i = add(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.07, 0.02), ironM)); i.position.set(s * 0.72, y, 35.705); });
      const h = add(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 8, 20), ironM)); h.position.set(s * 0.17, 1.75, 35.69);
    });
    // three lanterns on rods
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 2.6, 0.8) });
    [[-2, 5.0, 35.0, 1.5], [0, 5.0, 34.9, 1.7], [2, 5.0, 35.0, 1.5]].forEach(([x, y, z, k]) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); world.add(g);
      const part = (geo, m, yy) => { const o = new THREE.Mesh(geo, m); o.position.y = yy; g.add(o); return o; };
      part(new THREE.CylinderGeometry(0.11, 0.085, 0.28, 6), glow, 0); part(new THREE.ConeGeometry(0.17, 0.14, 6), ironM, 0.21); part(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 6), ironM, -0.155); part(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 5), ironM, 0.5);
      for (let i = 0; i < 6; i++) { const b = part(new THREE.BoxGeometry(0.014, 0.3, 0.014), ironM, 0), a = i / 6 * 6.283; b.position.x = Math.cos(a) * 0.108; b.position.z = Math.sin(a) * 0.108; }
    });
  }
  buildIvy(R, R2, inst);
}

// ivy: thousands of small leaves climbing from the ground, thicker low down, round the windows and up two of the columns.
// It thins out toward the edges of each climb, and turns red in patches, more of them higher up.
function buildIvy(R, R2, inst) {
  const sh = new THREE.Shape(); [[0, -0.5], [0.16, -0.3], [0.46, -0.28], [0.32, -0.02], [0.44, 0.22], [0.18, 0.2], [0, 0.5], [-0.18, 0.2], [-0.44, 0.22], [-0.32, -0.02], [-0.46, -0.28], [-0.16, -0.3]].forEach((p, i) => i ? sh.lineTo(...p) : sh.moveTo(...p));
  const leafG = new THREE.ShapeGeometry(sh), LP = leafG.attributes.position, shade = [];
  for (let i = 0; i < LP.count; i++) { const x = LP.getX(i), y = LP.getY(i), k = 0.55 + 0.5 * Math.min(1, Math.hypot(x, y) * 2) + (y > 0 ? -0.08 : 0.1); LP.setZ(i, -Math.abs(x) * 0.35 - y * y * 0.3); shade.push(k, k, k * 0.95); }
  leafG.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3)); leafG.computeVertexNormals();
  // fewer leaves, a little larger, on the lighter settings
  const share = LIGHT ? 0.28 : QUALITY === "medium" ? 0.55 : 1, big = Math.pow(share, -0.4);
  const list = [], greens = [[0.035, 0.085, 0.018], [0.06, 0.14, 0.025], [0.10, 0.20, 0.035], [0.16, 0.25, 0.05], [0.045, 0.11, 0.03]], reds = [[0.36, 0.07, 0.025], [0.45, 0.15, 0.03], [0.28, 0.045, 0.03]];
  const leaf = (x, y, z, ry, d) => {
    const dep = R(), s = R2(0.09, 0.165) * (0.75 + 0.4 * d) * big, au = fbm(x * 0.45 + 3, y * 0.45, z * 0.45, 3) + (y - 5) * 0.03, red = R() < THREE.MathUtils.smoothstep(au, 0.52, 0.66) * 0.75, c = red ? reds[(R() * 3) | 0] : greens[(R() * 5) | 0], k = (0.22 + dep * dep) * R2(0.8, 1.2);
    list.push({ x: x + Math.sin(ry) * dep * 0.24, y, z: z + Math.cos(ry) * dep * 0.24, sx: s, sy: s, sz: s, rx: R2(-0.1, 0.75), ry: ry + R2(-0.6, 0.6), rz: Math.PI + R2(-0.7, 0.7), c: new THREE.Color(c[0] * k, c[1] * k, c[2] * k) });
  };
  // climbs: where along the wall each starts, how wide it is and how high it gets; n leaves in all
  const wall = (len, skip, climbs, n, put) => {
    const holes = []; libraryWindows(len, 0, w => holes.push(w));
    const inWindow = (t, y) => holes.some(w => y > w.y0 - 0.02 && (y < w.ys ? Math.abs(t - w.cx) < w.r + 0.02 : Math.hypot(t - w.cx, y - w.ys) < w.r + 0.02));
    for (let c = 0, tries = 0; c < n && tries < n * 40; tries++) {
      const y = Math.pow(R(), 1.25) * 9.1 + 0.1, cl = climbs[(R() * climbs.length) | 0], t = cl[0] + (R() - 0.5) * (cl[1] * 2.3 + 2.6);   // near one of the climbs, so few tries are wasted
      if (Math.abs(t) > len / 2 || Math.abs(t) < skip || inWindow(t, y)) continue;
      let d = -1; climbs.forEach(([x, w, h]) => { const wob = (fbm(y * 0.55, x, 3, 3) - 0.5) * 2.6; d = Math.max(d, 1 - Math.abs(t - x - wob) / (w * (1.15 - 0.75 * y / h)) - Math.max(0, y / h - 0.55) * 1.1); });
      if (d < -0.75) continue;
      d += (fbm(t * 1.1 + 5, y * 1.1, 7, 4) - 0.5) * 1.7; if (d < 0.12) continue;
      put(t, y, Math.min(1, d)); c++;
    }
  };
  wall(32, 7.0, [[-14.6, 2.6, 10], [-9.2, 1.5, 7.2], [10.2, 1.9, 8.4], [15.4, 2.0, 10]], 30000 * share, (t, y, d) => leaf(t, y, 35.93, Math.PI, d));
  wall(12, 0, [[-5, 2.6, 10], [2.5, 1.6, 6]], 9000 * share, (t, y, d) => leaf(-16.07, y, 42 + t, -Math.PI / 2, d));
  wall(12, 0, [[-5, 2.4, 10], [3, 1.8, 7]], 9000 * share, (t, y, d) => leaf(16.07, y, 42 + t, Math.PI / 2, d));
  [[-5, 4.9], [5, 3.4]].forEach(([cx, top]) => { for (let i = 0; i < 2200 * share; i++) { const h = Math.pow(R(), 0.9), a = h * 9 + (cx > 0 ? 2 : 0) + (R() - 0.5) * (1.5 - h); leaf(cx + Math.sin(a) * 0.4, h * top + 0.2, 34.7 + Math.cos(a) * 0.4, a, 0.3); } });
  FX.ivy = inst(leafG, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55, vertexColors: true }), list, false);
}
