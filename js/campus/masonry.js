/* js/campus/masonry.js — The mason's kit: what the campus's old buildings are put together from. Walls with real openings
   (glass set back behind small panes), worn stones round corners, windows and foot, pitched roofs of clay tiles or slates laid
   one by one, chimneys, oak doors, lanterns and ivy. Each building (library-front.js, nca-front.js, math-front.js,
   lab-front.js, and the café in buildings.js) makes a kit for itself, builds with it, then calls finish().
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- openings: { cx: its middle along the wall, y0: its sill, w, h, head: "flat", "round" or "segment", rise } ---------- */
const riseOf = o => (o.head === "round" ? o.w / 2 : o.head === "segment" ? o.rise || o.w * 0.2 : 0);
// how high the opening is, dx from its middle
function headAt(o, dx) {
  const rise = riseOf(o), y1 = o.y0 + o.h; if (!rise) return y1;
  const r = (o.w * o.w / 4 + rise * rise) / (2 * rise); return y1 - r + Math.sqrt(Math.max(0, r * r - dx * dx));
}
function outlineOf(o) {
  if (o.poly) return o.poly;
  const x0 = o.cx - o.w / 2, x1 = o.cx + o.w / 2, rise = riseOf(o), ys = o.y0 + o.h - rise, out = [[x0, o.y0], [x1, o.y0], [x1, ys]];
  if (rise) { const n = o.head === "round" ? 12 : 8, r = (o.w * o.w / 4 + rise * rise) / (2 * rise), a0 = Math.asin(Math.min(1, o.w / 2 / r)); for (let i = 1; i < n; i++) { const a = a0 - 2 * a0 * i / n; out.push([o.cx + Math.sin(a) * r, o.y0 + o.h - r + Math.cos(a) * r]); } }
  out.push([x0, ys]); return out;
}
// a row of the same opening, evenly spaced along a wall
const rowOf = (len, n, o, skip) => Array.from({ length: n }, (_, i) => ({ ...o, cx: -len / 2 + len / n * (i + 0.5) })).filter(q => !skip || !skip(q.cx));
const shapeOf = pts => new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));

/* ---------- what's behind the glass: four rooms on one texture, from bright to nearly dark ---------- */
// furnish(ctx, size, random): draws one room, lamps and all; day, night: how brightly it shows
const ROOMS = {};
function roomGlass(id, furnish, day, night) {
  if (ROOMS[id]) return ROOMS[id];
  const R = seeded(77 + id.length), tex = ctex(1024, 1024, (g, W) => {
    const Q = W / 2;
    [1, 0.8, 0.32, 0.12].forEach((lit, q) => {
      const c = canvasOf(Q, Q), h = c.getContext("2d"); furnish(h, Q, R);
      const vg = h.createLinearGradient(0, 0, 0, Q); vg.addColorStop(0, "rgba(10,4,0,0)"); vg.addColorStop(1, "rgba(10,4,0,0.65)"); h.fillStyle = vg; h.fillRect(0, 0, Q, Q);
      h.fillStyle = `rgba(14,14,20,${1 - lit})`; h.fillRect(0, 0, Q, Q);
      // softened, so it reads as a room beyond the glass (drawn small, then stretched: every browser can do that)
      const s = canvasOf(96, 96); s.getContext("2d").drawImage(c, 0, 0, 96, 96); g.imageSmoothingQuality = "high"; g.drawImage(s, (q % 2) * Q, (q >> 1) * Q, Q, Q);
    });
  });
  const m = ROOMS[id] = new THREE.MeshStandardMaterial({ color: 0x0c0f12, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: day, roughness: 0.12, metalness: 0 });
  m.userData.glow = [day, night];   // (atmosphere.js switches between them)
  FX.windowMats.push(m); return m;
}
// painting them: a wall, shelves of things, hanging lamps
function paintWall(h, Q, stops) { const bg = h.createLinearGradient(0, 0, 0, Q); stops.forEach(([at, c]) => bg.addColorStop(at, c)); h.fillStyle = bg; h.fillRect(0, 0, Q, Q); }
function paintShelves(h, Q, R, rows, top, step, thing) {
  for (let r = 0; r < rows; r++) { const y = Q * (top + r * step), hh = Q * step * 0.78; h.fillStyle = "rgba(20,10,5,0.75)"; h.fillRect(0, y - hh, Q, hh + 6); for (let x = 2; x < Q;) x += thing(h, x, y, hh, R); h.fillStyle = "#5e3516"; h.fillRect(0, y, Q, 7); }
}
function paintLamps(h, Q, at, core, halo) {
  at.forEach(([x, y]) => { const gl = h.createRadialGradient(x * Q, y * Q, 0, x * Q, y * Q, Q * 0.5); gl.addColorStop(0, `rgba(${core},1)`); gl.addColorStop(0.12, `rgba(${halo},0.75)`); gl.addColorStop(1, `rgba(${halo},0)`); h.fillStyle = gl; h.fillRect(0, 0, Q, Q); });
}

/* ---------- the kit ---------- */
const CLAY = [[0.36, 0.125, 0.055], [0.42, 0.165, 0.075], [0.30, 0.095, 0.045], [0.45, 0.205, 0.10], [0.24, 0.085, 0.048], [0.34, 0.15, 0.08]];
const SLATE = [[0.118, 0.110, 0.104], [0.152, 0.140, 0.126], [0.094, 0.092, 0.086], [0.156, 0.122, 0.112], [0.122, 0.124, 0.096], [0.190, 0.172, 0.146]];
// o: { x, z, w, d: its footprint, tall: its height, seed, place: where its weather is (js/campus/stone.js), trim: the kind of dressed stone, tint: its colour }
function mason(o) {
  const R = seeded(o.seed), R2 = (a, b) => a + (b - a) * R(), white = new THREE.Color(1, 1, 1), M4 = new THREE.Matrix4(), T4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(1, 1, 1), P = V(0, 0, 0);
  const REACH = new THREE.Sphere(V(o.x, o.tall / 2, o.z), Math.hypot(o.w, o.d, o.tall) / 2 + 2.5);   // all of it, so it can be skipped when it's out of view
  const of = (kind, opts) => aged(kind, opts, o.place), trimM = of(o.trim || "trim", o.tint ? { color: o.tint } : null), batches = new Map(), lists = new Map();
  const block = wornBox(0.09), rough = wornBox(0.16);
  const tone = v => { const k = 1 - v + R() * v * 2; return new THREE.Color(k, k * R2(0.95, 1.02), k * R2(0.88, 1.02)); };
  const add = (m, cast) => { m.castShadow = cast !== false; m.receiveShadow = true; world.add(m); return m; };
  // many copies of one thing: each { x, y, z, sx, sy, sz, rx, ry, rz } or { m: matrix }, and c: its colour
  // They're put up wall by wall (and slope by slope), so the ones on the far side can be left out (js/campus/cull.js).
  // steps: simpler shapes for further off, [[size in pixels, shape], …]; size: how big one of the things is
  const inst = (geo, m, list, cast, size, steps) => {
    if (!list.length) return null;
    const walls = new Map(); list.forEach(t => { const k = t.on ? t.on.id : ""; if (!walls.has(k)) walls.set(k, []); walls.get(k).push(t); });
    let last = null; walls.forEach(part => {
      const b = new THREE.Box3(), where = part.map(t => (t.m ? V().setFromMatrixPosition(t.m) : V(t.x, t.y, t.z))); where.forEach(p => b.expandByPoint(p)); const c = b.getCenter(V()), reach = steps ? new THREE.Sphere(c, Math.max(...where.map(p => p.distanceTo(c))) + 1) : REACH;
      last = instAll(steps ? sameShape(geo, reach) : geo, m, part, cast, reach); const on = part[0].on; if (steps) bySize(last, size, steps.map(([px, g, share]) => [px, g === geo ? last.geometry : g, share])); if (on) behindWall(last, on);
      if (inst.into) inst.into.add(last);
    });
    return last;
  };
  const instAll = (geo, m, list, cast, reach) => {
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach((t, i) => { im.setMatrixAt(i, t.m || M4.compose(P.set(t.x, t.y, t.z), Q.setFromEuler(E.set(t.rx || 0, t.ry || 0, t.rz || 0)), S.set(t.sx, t.sy, t.sz))); im.setColorAt(i, t.c || white); });
    geo.boundingSphere = reach; im.frustumCulled = im.userData.cull = true;   // (its own bounds are one block's, so three.js leaves instanced things out of culling; build.js leaves these in)
    return add(im, cast);
  };
  // geometry of one material, gathered up and joined by finish()
  const put = (m, geo, M, cast) => { const key = m.uuid + (cast === false ? "-" : "+"); if (!batches.has(key)) batches.set(key, { m, cast, geos: [] }); if (M) geo.applyMatrix4(M); batches.get(key).geos.push(geo); };
  // stones and beams, gathered by kind: "dressed" (worn blocks of trim), "rubble" (rough ones of the wall's stone), "beam" (oak)
  const lay = (kind, t) => { if (!lists.has(kind)) lists.set(kind, []); lists.get(kind).push(t); };

  // The four faces, each with its own frame: x along it, y up, z out of it. out: how far this part of it stands forward
  const SIDES = { s: [o.w, o.x, o.z + o.d / 2 + 0.03, 0], n: [o.w, o.x, o.z - o.d / 2 - 0.03, Math.PI], e: [o.d, o.x + o.w / 2 + 0.03, o.z, Math.PI / 2], w: [o.d, o.x - o.w / 2 - 0.03, o.z, -Math.PI / 2] };
  const WALLS = {}; Object.entries(SIDES).forEach(([k, [, x, z, a]]) => { WALLS[k] = { id: k, c: V(x, 0, z), n: V(Math.sin(a), 0, Math.cos(a)) }; });
  const face = (side, out) => { const [len, x, z, a] = SIDES[side]; return { side, len, a, on: out ? { id: side + out, c: WALLS[side].c.clone().addScaledVector(WALLS[side].n, out), n: WALLS[side].n } : WALLS[side], M: new THREE.Matrix4().makeRotationY(a).setPosition(x + Math.sin(a) * (out || 0), 0, z + Math.cos(a) * (out || 0)) }; };
  // a stone (or beam) on a face: centre x, y, how far out its middle is, its size, turned by a
  const on = (F, kind, x, y, out, w, h, t, a, v) => lay(kind, { m: new THREE.Matrix4().multiplyMatrices(F.M, M4.compose(P.set(x, y, out), Q.setFromEuler(E.set(0, 0, a || 0)), S.set(w, h, t))), c: tone(v == null ? 0.13 : v), on: F.on });
  const boxOn = (F, m, w, h, t, x, y, out, cast) => put(m, new THREE.BoxGeometry(w, h, t).translate(x, y, out), F.M, cast);

  // One wall: pts is its outline (a gable's comes to a point), openings what's cut through it. O: { m: its surface, glass,
  // frame: the woodwork's material, depth: how far back the glass is, pane: a pane's [width, height], back: how far its edges
  // turn back toward the building (for a part that stands forward) }
  function wall(F, pts, openings, O) {
    const shape = shapeOf(pts), rd = O.depth || 0.22, fz = -rd + 0.04, bar = (w, h, x, y, t) => boxOn(F, O.frame, w, h, t || 0.05, x, y, fz);
    const RV = { position: [], normal: [], uv: [], index: [] };
    // a strip along each edge of an outline, from z0 back to z1, facing the middle of it (or away, for a wall's own edges)
    const strips = (list, z0, z1, away) => {
      const cx = list.reduce((a, p) => a + p[0], 0) / list.length, cy = list.reduce((a, p) => a + p[1], 0) / list.length;
      list.forEach((p, i) => {
        const q = list[(i + 1) % list.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l;
        const inward = nx * (cx - p[0]) + ny * (cy - p[1]) > 0; if (inward === !!away) { nx = -nx; ny = -ny; }
        const i0 = RV.position.length / 3; [[p, z0], [q, z0], [q, z1], [p, z1]].forEach(([v, zz], k) => { RV.position.push(v[0], v[1], zz); RV.normal.push(nx, ny, 0); RV.uv.push(k === 1 || k === 2 ? l : 0, zz); });
        if (nx * -dy + ny * dx > 0) RV.index.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else RV.index.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2);
      });
    };
    const flush = m => { if (!RV.position.length) return; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(RV.position, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(RV.normal, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(RV.uv, 2)); g.setIndex(RV.index); put(m, g, F.M, false); Object.values(RV).forEach(a => { a.length = 0; }); };
    openings.forEach(q => {
      const line = outlineOf(q), hole = new THREE.Path(); hole.moveTo(...line[0]); line.slice(1).forEach(p => hole.lineTo(...p)); hole.closePath(); shape.holes.push(hole);
      strips(line, 0, -rd - 0.01); if (q.door) return;
      // its glass, showing one of the four rooms
      const xs = line.map(p => p[0]), ys = line.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
      const gg = new THREE.ShapeGeometry(shapeOf(line), 2).translate(0, 0, -rd), GP = gg.attributes.position, U = gg.attributes.uv, pick = R(), room = q.room != null ? q.room : pick < 0.34 ? 0 : pick < 0.62 ? 1 : pick < 0.9 ? 2 : 3;
      for (let i = 0; i < GP.count; i++) U.setXY(i, (room % 2) * 0.5 + 0.02 + (GP.getX(i) - x0) / w * 0.46, (room < 2 ? 0.5 : 0) + 0.02 + (GP.getY(i) - y0) / h * 0.46);
      put(O.glass, gg, F.M, false);
      if (q.poly) return;   // (an odd-shaped one brings its own bars)
      // the frame, then the bars between the panes
      const t = 0.06, spring = q.y0 + q.h - riseOf(q), [pw, ph] = O.pane || [0.31, 0.36], n = Math.max(1, Math.round(q.w / pw));
      bar(q.w, t, q.cx, q.y0 + t / 2, 0.07); [-1, 1].forEach(s => bar(t, spring - q.y0, q.cx + s * (q.w / 2 - t / 2), (q.y0 + spring) / 2, 0.07)); bar(q.w, 0.05, q.cx, spring - (riseOf(q) ? 0 : 0.03), 0.07);
      for (let i = 1; i < n; i++) { const dx = -q.w / 2 + q.w * i / n, top = headAt(q, dx); bar(i * 2 === n ? 0.05 : 0.032, top - q.y0, q.cx + dx, (q.y0 + top) / 2); }
      for (let y = q.y0 + ph; y < q.y0 + q.h - 0.1; y += ph) { let hw = q.w / 2; if (y > spring) { while (hw > 0.05 && headAt(q, hw) < y) hw -= 0.02; } bar(hw * 2, 0.032, q.cx, y); }
    });
    put(O.m, new THREE.ShapeGeometry(shape, 4), F.M); flush(O.reveal || trimM);
    if (O.back) { strips(pts, 0, -O.back, true); flush(O.m); }
  }
  // stones round an opening: up its sides, over its head, and a sill
  function surround(F, q, k) {
    const s = Object.assign({ over: 0.31, key: 0.46, sill: true, sides: true }, k), rise = riseOf(q), spring = q.y0 + q.h - rise, out = 0.17, c = q.cx;
    if (rise) {
      const r = (q.w * q.w / 4 + rise * rise) / (2 * rise), a0 = Math.asin(Math.min(1, q.w / 2 / r)), n = q.head === "round" ? 9 : Math.max(5, Math.round(q.w / 0.24) | 1), cy = q.y0 + q.h - r;
      for (let i = 0; i < n; i++) { const a = a0 - 2 * a0 * (i + 0.5) / n, mid = i === (n - 1) / 2, rr = r + s.over / 2 + (mid ? (s.key - s.over) / 2 : 0); on(F, "dressed", c + Math.sin(a) * rr, cy + Math.cos(a) * rr, 0, (r + s.over / 2) * 2 * a0 / n * 0.97, mid ? s.key : s.over, out, -a); }
    } else if (s.over) {   // a flat arch: five stones, leaning outward from the keystone
      const n = 5, wide = (q.w + 0.36) / n; for (let i = 0; i < n; i++) { const mid = i === 2; on(F, "dressed", c + (i - 2) * wide, spring + s.over / 2 + (mid ? 0.05 : 0), mid ? 0.03 : 0, wide * 0.97, mid ? s.key : s.over, out, (2 - i) * 0.055); }
    }
    const n = Math.max(3, Math.round((spring - q.y0) / 0.42)), jh = (spring - q.y0) / n;
    if (s.sides) for (let i = 0; i < n; i++) [-1, 1].forEach(d => { const w = i % 2 ? 0.40 : 0.27; on(F, "dressed", c + d * (q.w / 2 + w / 2 + 0.005), q.y0 + jh * (i + 0.5), 0, w, jh * 0.97, out); });
    if (s.sill) on(F, "dressed", c, q.y0 - 0.07, 0.08, q.w + (s.sides ? 0.62 : 0.3), 0.17, out + 0.16);
  }
  // two courses of rough stones round the foot; gap(side, x): true where there's none (steps, a shopfront)
  function foot(gap, top) {
    const hh = (top || 0.8) / 2;
    ["n", "s", "w", "e"].forEach(side => {
      const F = face(side);
      for (let r = 0; r < 2; r++) for (let s = -F.len / 2 - 0.3; s < F.len / 2 + 0.2;) { const w = R2(0.5, 1.15), c = s + w / 2; if (!gap || !gap(side, c)) lay("rubble", { m: new THREE.Matrix4().multiplyMatrices(F.M, M4.compose(P.set(c, hh * (r + 0.5), R2(0.07, 0.14)), Q.setFromEuler(E.set(0, R2(-0.02, 0.02), R2(-0.015, 0.015))), S.set(w * 0.97, hh * 1.07, 0.42))), c: tone(0.2), on: F.on }); s += w; }
    });
  }
  // long and short stones up the four corners
  function corners(y0, y1) {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const x = o.x + sx * o.w / 2, z = o.z + sz * o.d / 2, n = Math.round((y1 - y0) / 0.5), hh = (y1 - y0) / n;
      for (let i = 0; i < n; i++) { const a = i % 2, w = a ? 1.0 : 0.62, d = a ? 0.62 : 1.0; lay("dressed", { x: x - sx * (w / 2 - 0.16) + R2(-0.012, 0.012), y: y0 + (i + 0.5) * hh, z: z - sz * (d / 2 - 0.16) + R2(-0.012, 0.012), sx: w, sy: hh * 0.97, sz: d, ry: R2(-0.012, 0.012), c: tone(0.12) }); }
    });
  }

  /* roofs: every tile and slate is its own, laid a little crooked */
  const COVER = { clay: { w: 0.405, colours: CLAY }, slate: { w: 0.34, colours: SLATE } }, covers = { clay: [], slate: [] }, caps = { clay: [], slate: [] };
  const colourOf = (kind, n, lo, hi) => { const cs = COVER[kind].colours, c = cs[(R() * Math.min(n, cs.length)) | 0], k = R2(lo, hi); return new THREE.Color(c[0] * k, c[1] * k, c[2] * k); };
  const X = V(), Y = V(), Z = V(), D = new THREE.Matrix4(); let slopes = 0;
  // one slope: from c, the middle of its lower edge, `rows` rows up; halfAt: half its width at a height (0 to 1); skip(point): leave one out
  function slope(kind, c, right, up, rows, exp, halfAt, skip) {
    const n = V().crossVectors(right, up).normalize(), on = { id: kind + ++slopes, c: c.clone().addScaledVector(up, rows * exp / 2), n, along: right.clone(), half: halfAt(0) }, CW = COVER[kind].w, list = covers[kind], tip = kind === "slate" ? 0.055 : 0.11;
    for (let r = 0; r < rows; r++) {
      const hl = halfAt(r / rows), cn = Math.max(1, Math.ceil(hl * 2 / CW - 0.35));
      for (let i = 0; i < cn + (r % 2); i++) {
        const s = (i - (cn + (r % 2) - 1) / 2) * CW + R2(-0.012, 0.012); if (Math.abs(s) > hl + 0.16) continue;
        P.copy(c).addScaledVector(right, s).addScaledVector(up, (r + 0.55) * exp + R2(-0.022, 0.022)).addScaledVector(n, 0.045 + R() * 0.022); if (skip && skip(P)) continue;
        const tw = R2(-0.045, 0.045), tl = tip + R2(-0.03, 0.04) * (kind === "slate" ? 0.5 : 1);
        X.copy(right).multiplyScalar(Math.cos(tw)).addScaledVector(up, Math.sin(tw)); Z.copy(n).multiplyScalar(Math.cos(tl)).addScaledVector(up, -Math.sin(tl)).normalize(); Z.addScaledVector(X, -Z.dot(X)).normalize(); Y.crossVectors(Z, X);
        list.push({ m: new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(P), c: colourOf(kind, 6, 0.8, 1.2), on });
      }
    }
  }
  // half-round caps along a ridge or a hip, from a to b
  function ridge(kind, a, b, skip) {
    const d = b.clone().sub(a), n = Math.max(1, Math.round(d.length() / 0.42)); d.normalize();
    for (let i = 0; i < n; i++) { P.copy(a).addScaledVector(d, (i + 0.5) * 0.42); if (skip && skip(P)) continue; X.crossVectors(V(0, 1, 0), d).normalize(); Z.crossVectors(X, d); caps[kind].push({ m: D.makeBasis(X, d, Z).setPosition(P.x, P.y + 0.06 + R() * 0.02, P.z).clone(), c: colourOf(kind, 4, 0.85, 1.15) }); }
  }
  // the boards under the tiles (these cast the roof's shadow): corners, then triangles of them
  const boardM = new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 1, side: THREE.DoubleSide });
  function boards(v, tris) { const pts = []; tris.forEach(t => t.forEach(i => pts.push(...v[i]))); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); add(new THREE.Mesh(g, boardM)); }
  // A gabled roof. along: "x" or "z", the way its ridge runs, from a to b; mid: where the ridge is across it; y: how high the
  // slopes are above the walls, which are `half` either side of the ridge; pitch: metres up per metre in; over: the eaves.
  // gap: a smaller gable that runs into one slope, { side: which (-1 or 1 across the ridge), at: its middle along it, half,
  // pitch }: this roof stops where that one takes over
  function gable(kind, along, mid, a, b, y, half, pitch, over, gap) {
    const q = Math.hypot(1, pitch), sl = (half + over) * q, rows = Math.max(2, Math.round(sl / (kind === "slate" ? 0.30 : 0.39))), exp = sl / rows, ey = y - over * pitch, ry = y + half * pitch, c = (a + b) / 2, hl = (b - a) / 2;
    const at = (u, v, h) => (along === "x" ? V(u, h, v) : V(v, h, u));
    const under = p => { const u = Math.abs((along === "x" ? p.x : p.z) - gap.at); return u < gap.half && y + (gap.half - u) * gap.pitch > p.y - 0.02; };
    [-1, 1].forEach(s => { const up = at(0, -s / q, pitch / q), right = at(along === "x" ? s : -s, 0, 0); slope(kind, at(c, mid + s * (half + over), ey), right, up, rows, exp, () => hl, gap && gap.side === s ? under : null); });
    ridge(kind, at(a, mid, ry), at(b, mid, ry));
    // the boards: one sheet a side, notched where a smaller gable comes in
    [-1, 1].forEach(s => {
      const g = gap && gap.side === s ? gap : null, line = [[a, -over], ...(g ? [[g.at - g.half, -over], [g.at - g.half, 0], [g.at, g.half * g.pitch / pitch], [g.at + g.half, 0], [g.at + g.half, -over]] : []), [b, -over], [b, half], [a, half]];
      const sheet = new THREE.ShapeGeometry(shapeOf(line)), SP = sheet.attributes.position, pts = []; sheet.index.array.forEach(k => pts.push(...at(SP.getX(k), mid + s * (half - SP.getY(k)), y + SP.getY(k) * pitch - 0.03).toArray()));
      const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); bg.computeVertexNormals(); add(new THREE.Mesh(bg, boardM));
    });
    return ry;
  }
  // rafter ends under an eave, along a face
  function rafters(F, y, x0, x1, out, len) { for (let x = x0; x <= x1; x += 0.62) on(F, "beam", x + R2(-0.02, 0.02), y, out, 0.14, 0.18, len || 0.9, 0, 0.2); }
  // stones along the sloping top of a gable, from (x0, y0) up to (x1, y1), and one along the way at its foot
  function coping(F, x0, y0, x1, y1, thick) {
    const l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / 0.62), a = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; on(F, "dressed", x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 0.06, -(thick || 0.4) / 2 + 0.08, l / n * 0.97, 0.18, thick || 0.4, a, 0.1); }
    on(F, "dressed", x0, y0 - 0.12, 0.02, 0.72, 0.42, 0.5, 0, 0.1);
  }
  // a bar from a to b
  function bar(m, a, b, t) { const d = b.clone().sub(a), l = d.length(); D.compose(a.clone().add(b).multiplyScalar(0.5), Q.setFromUnitVectors(V(0, 0, 1), d.normalize()), S.set(1, 1, 1)); put(m, new THREE.BoxGeometry(t, t, l), D.clone()); }
  // a chimney: a stack with a stone cap and clay pots, from y0 up to y1
  function chimney(m, x, z, w, d, y0, y1, pots, long) {
    put(m, new THREE.BoxGeometry(w, y1 - y0, d).translate(x, (y0 + y1) / 2, z));
    lay("dressed", { x, y: y1 - 0.42, z, sx: w + 0.14, sy: 0.14, sz: d + 0.14, c: tone(0.1) }); lay("dressed", { x, y: y1 + 0.07, z, sx: w + 0.24, sy: 0.2, sz: d + 0.24, c: tone(0.1) });
    for (let i = 0; i < pots; i++) { const t = (i - (pots - 1) / 2) * 0.42, px = x + (long === "x" ? t : 0), pz = z + (long === "x" ? 0 : t); put(potM, new THREE.LatheGeometry([[0.15, 0], [0.17, 0.05], [0.12, 0.12], [0.115, 0.5], [0.16, 0.55], [0.16, 0.62], [0.10, 0.62], [0.10, 0.4]].map(p => new THREE.Vector2(p[0], p[1])), 12).translate(px, y1 + 0.16, pz)); }
  }
  const potM = of("trim", { color: 0xd2734a });

  /* doors, lanterns, ivy */
  const ironM = mat(0x15130f, { roughness: 0.55, metalness: 0.7 }), oakM = of("wood", { roughness: 0.7 }), beamM = of("beam", { color: 0xffe0c0 });
  // two oak leaves with iron straps and rings, filling an opening
  function doors(F, q, out) {
    const z = out || 0;
    [-1, 1].forEach(s => {
      const x0 = q.cx + (s < 0 ? -q.w / 2 + 0.02 : 0.012), x1 = q.cx + (s < 0 ? -0.012 : q.w / 2 - 0.02), n = riseOf(q) ? 7 : 1, pts = [[x0, q.y0], [x1, q.y0]];
      for (let i = 0; i <= n; i++) { const x = x1 + (x0 - x1) * i / n; pts.push([x, headAt(q, x - q.cx) - 0.02]); }
      put(oakM, new THREE.ExtrudeGeometry(shapeOf(pts), { depth: 0.10, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, z - 0.05), F.M);
      const spring = q.y0 + q.h - riseOf(q); [0.18, 0.5, 0.84].forEach(t => boxOn(F, ironM, q.w * 0.40, 0.07, 0.02, q.cx + s * q.w * 0.28, q.y0 + (spring - q.y0) * t, z + 0.072));
      put(ironM, new THREE.TorusGeometry(0.09, 0.016, 6, 16).translate(q.cx + s * 0.17, q.y0 + 1.25, z + 0.085), F.M);
    });
  }
  const glowM = MASON.glow || (MASON.glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 2.6, 0.8) }));
  // a six-sided lantern on a rod (hung), or on a bracket from the wall behind it (F)
  function lantern(x, y, z, k, F) {
    const T = new THREE.Matrix4().makeScale(k, k, k).setPosition(x, y, z), part = (m, geo) => put(m, geo, T, m !== glowM && undefined);
    part(glowM, new THREE.CylinderGeometry(0.11, 0.085, 0.28, 6)); part(ironM, new THREE.ConeGeometry(0.17, 0.14, 6).translate(0, 0.21, 0)); part(ironM, new THREE.CylinderGeometry(0.12, 0.12, 0.03, 6).translate(0, -0.155, 0));
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; part(ironM, new THREE.BoxGeometry(0.014, 0.3, 0.014).translate(Math.cos(a) * 0.108, 0, Math.sin(a) * 0.108)); }
    if (!F) { part(ironM, new THREE.CylinderGeometry(0.01, 0.01, 0.5, 5).translate(0, 0.5, 0)); return; }
    const B = new THREE.Matrix4().makeRotationY(F.a).setPosition(x, y, z), arm = 0.34 * k;   // an arm out from the wall, with a curl under it
    put(ironM, new THREE.BoxGeometry(0.03, 0.03, arm + 0.06).translate(0, 0.33 * k, -arm / 2), B); put(ironM, new THREE.TorusGeometry(arm * 0.5, 0.012, 6, 12, Math.PI / 2).rotateY(-Math.PI / 2).translate(0, 0.33 * k - arm * 0.5, -arm * 0.98), B); put(ironM, new THREE.BoxGeometry(0.09, 0.3, 0.02).translate(0, 0.25 * k, -arm - 0.02), B);
  }
  // Ivy: thousands of small leaves climbing from the ground, thicker low down, round the openings. climbs: [where along the
  // wall it starts, how wide it is, how high it gets]; n: leaves in all; top: as high as any may grow; skip(x, y): none here.
  // It thins toward the edges of each climb, and turns red in patches, more of them higher up. Fewer, larger leaves on the
  // lighter levels of detail
  const leaves = [], share = LIGHT ? 0.28 : QUALITY === "medium" ? 0.55 : 1, big = Math.pow(share, -0.4), at = V();
  const greens = [[0.035, 0.085, 0.018], [0.06, 0.14, 0.025], [0.10, 0.20, 0.035], [0.16, 0.25, 0.05], [0.045, 0.11, 0.03]], reds = [[0.36, 0.07, 0.025], [0.45, 0.15, 0.03], [0.28, 0.045, 0.03]];
  function leaf(x, y, z, ry, d) {
    const on = Object.values(WALLS).find(w => Math.abs(Math.sin(ry) - w.n.x) + Math.abs(Math.cos(ry) - w.n.z) < 0.01 && Math.abs((x - w.c.x) * w.n.x + (z - w.c.z) * w.n.z) < 0.5);
    const dep = R(), s = R2(0.09, 0.165) * (0.75 + 0.4 * d) * big, au = fbm(x * 0.45 + 3, y * 0.45, z * 0.45, 3) + (y - 5) * 0.03, red = R() < THREE.MathUtils.smoothstep(au, 0.52, 0.66) * 0.75, c = red ? reds[(R() * 3) | 0] : greens[(R() * 5) | 0], k = (0.22 + dep * dep) * R2(0.8, 1.2);
    leaves.push({ x: x + Math.sin(ry) * dep * 0.24, y, z: z + Math.cos(ry) * dep * 0.24, sx: s, sy: s, sz: s, rx: R2(-0.1, 0.75), ry: ry + R2(-0.6, 0.6), rz: Math.PI + R2(-0.7, 0.7), c: new THREE.Color(c[0] * k, c[1] * k, c[2] * k), on });
  }
  function ivy(F, climbs, count, openings, top, skip) {
    const n = count * share, inside = (t, y) => openings.some(q => y > q.y0 - 0.02 && Math.abs(t - q.cx) < q.w / 2 + 0.02 && y < headAt(q, Math.min(q.w / 2, Math.abs(t - q.cx))) + 0.02);
    for (let c = 0, tries = 0; c < n && tries < n * 40; tries++) {
      const y = Math.pow(R(), 1.25) * top + 0.1, cl = climbs[(R() * climbs.length) | 0], t = cl[0] + (R() - 0.5) * (cl[1] * 2.3 + 2.6);   // near one of the climbs, so few tries are wasted
      if (Math.abs(t) > F.len / 2 || inside(t, y) || (skip && skip(t, y))) continue;
      let d = -1; climbs.forEach(([x, w, h]) => { const wob = (fbm(y * 0.55, x, 3, 3) - 0.5) * 2.6; d = Math.max(d, 1 - Math.abs(t - x - wob) / (w * (1.15 - 0.75 * y / h)) - Math.max(0, y / h - 0.55) * 1.1); });
      if (d < -0.75) continue;
      d += (fbm(t * 1.1 + 5, y * 1.1, 7, 4) - 0.5) * 1.7; if (d < 0.12) continue;
      at.set(t, y, 0.04).applyMatrix4(F.M); leaf(at.x, y, at.z, F.a, Math.min(1, d)); c++;
    }
  }
  function leafShape() {
    const sh = shapeOf([[0, -0.5], [0.16, -0.3], [0.46, -0.28], [0.32, -0.02], [0.44, 0.22], [0.18, 0.2], [0, 0.5], [-0.18, 0.2], [-0.44, 0.22], [-0.32, -0.02], [-0.46, -0.28], [-0.16, -0.3]]), g = new THREE.ShapeGeometry(sh), LP = g.attributes.position, shade = [];
    for (let i = 0; i < LP.count; i++) { const x = LP.getX(i), y = LP.getY(i), k = 0.55 + 0.5 * Math.min(1, Math.hypot(x, y) * 2) + (y > 0 ? -0.08 : 0.1); LP.setZ(i, -Math.abs(x) * 0.35 - y * y * 0.3); shade.push(k, k, k * 0.95); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3)); g.computeVertexNormals(); return g;
  }

  // put up everything that was gathered
  function finish(rubbleM) {
    batches.forEach(({ m, cast, geos }) => { const g = joinGeos(geos.map(q => { if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); if (!q.attributes.uv) q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; })); add(new THREE.Mesh(g, m), cast); });
    // (a stone's rounded edge is a few centimetres; once that's under a pixel or two, a plainer block looks the same)
    const stones = g => { const r = g === rough ? 0.16 : 0.09; return LIGHT ? null : [[14, g], [5, edgedBox(r)], [0, plainBox()]]; }, put1 = (g, m, kind, cast) => inst(g, m, lists.get(kind) || [], cast, 0.3, stones(g));
    put1(block, trimM, "dressed", false);   // (they stand out too little to throw a shadow worth drawing)
    put1(rough, rubbleM || of("blocks"), "rubble"); put1(rough, beamM, "beam"); put1(block, of("beam"), "timber");
    if (covers.clay.length) {
      const sh = new THREE.Shape(); sh.moveTo(-0.2, 0.27); sh.lineTo(-0.2, -0.17); sh.quadraticCurveTo(-0.19, -0.27, 0, -0.285); sh.quadraticCurveTo(0.19, -0.27, 0.2, -0.17); sh.lineTo(0.2, 0.27); sh.closePath();
      const tile = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 2 }).translate(0, 0, -0.02);
      inst(tile, of("tile", { roughness: 0.8 }), covers.clay, false, 0.4, [[13, tile], [0, flatTile(0.40, 0.27, -0.27, 0.03)]]); inst(new THREE.CylinderGeometry(0.15, 0.175, 0.46, 10), of("tile", { roughness: 0.8 }), caps.clay, false);
    }
    if (covers.slate.length) { const slate = new THREE.BoxGeometry(0.325, 0.50, 0.026); inst(slate, of("slate", { roughness: 0.85, color: 0xffeedd }), covers.slate, false, 0.33, [[13, slate], [0, flatTile(0.325, 0.25, -0.25, 0.013)]]); inst(new THREE.CylinderGeometry(0.10, 0.125, 0.46, 8), of("slate", { roughness: 0.85, color: 0xffeedd }), caps.slate, false); }
    // the ivy: every leaf cut out close to; fewer corners further off, then the leaves in front only
    const leafG = leafShape(); inst.into = FX.ivy;
    if (leaves.length) inst(leafG, MASON.leaf || (MASON.leaf = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55, vertexColors: true })), leaves, false, 0.13, [[7, leafG], [4.5, leafPlain()], [2.6, leafPlain(), 0.7], [0, leafPlain(), 0.45]]);
    inst.into = null;
  }
  return { ...o, R, R2, tone, of, trimM, ironM, oakM, beamM, glowM, block, rough, add, inst, put, lay, face, on, boxOn, wall, surround, foot, corners, slope, ridge, boards, gable, rafters, coping, bar, chimney, doors, lantern, ivy, leaf, finish };
}
const MASON = { glow: null, leaf: null };   // shared by every kit

/* the plainer shapes for things further away */
const PLAINER = {};
const plainBox = () => PLAINER.box || (PLAINER.box = new THREE.BoxGeometry(1, 1, 1));
// a block with one flat strip along each edge, shaded as if it were round
function edgedBox(r) { return PLAINER["edge" + r] || (PLAINER["edge" + r] = boxGeo(1, 1, 1, r * 0.62)); }
// a tile or slate as its top and its lower edge, w wide, from y1 down to y0, its top at z
function flatTile(w, y1, y0, z) {
  const k = "tile" + w; if (PLAINER[k]) return PLAINER[k]; const g = new THREE.BufferGeometry(), x = w / 2;
  g.setAttribute("position", new THREE.Float32BufferAttribute([-x, y0, z, x, y0, z, x, y1, z, -x, y1, z, -x, y0, z - 0.05, x, y0, z - 0.05, x, y0, z, -x, y0, z], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([-x, y0, x, y0, x, y1, -x, y1, -x, 0, x, 0, x, 0.05, -x, 0.05], 2)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); return (PLAINER[k] = g);
}
// an ivy leaf with six corners
function leafPlain() {
  if (PLAINER.leaf) return PLAINER.leaf; const p = [[0, -0.5], [0.45, -0.22], [0.40, 0.16], [0, 0.5], [-0.40, 0.16], [-0.45, -0.22]], pos = [], col = [];
  p.forEach(([x, y]) => { const k = 0.55 + 0.5 * Math.min(1, Math.hypot(x, y) * 2) + (y > 0 ? -0.08 : 0.1); pos.push(x, y, -Math.abs(x) * 0.35 - y * y * 0.3); col.push(k, k, k * 0.95); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex([0, 1, 5, 1, 2, 5, 2, 4, 5, 2, 3, 4]); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 < 2), 2)); return (PLAINER.leaf = g);
}
