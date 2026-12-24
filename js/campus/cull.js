/* js/campus/cull.js — Draws only what can be seen. The graphics card is sent whole meshes, seen or not, so what matters is
   how the campus is cut up:
   · things that repeat (stones, shrubs, flowers) and the merged still parts are split by area, so the areas out of view are left out;
   · what's fixed to a building's wall or roof slope is left out while you're behind that wall or slope;
   · things that are small on the screen get a simpler shape, or are left out. How small is counted in the screen's own
     pixels, so a sharper screen keeps the finer shape further away;
   · the lawn is laid in squares (js/campus/grass.js), and only the squares in view, near enough and with grass on them are drawn.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const CULL = {
  sides: [],    // { mesh, c: a point on the wall, n: the way it faces; for a roof slope, along: the way its ridge runs, half: half its length }
  sizes: [],    // { mesh, c, r: where it is and how far it reaches, size: metres, steps: [[pixels, geometry, share of them], …] finest first; past the last, not drawn }
  off: false,   // (for tests: draw everything)
};
// a coarse copy of a shape: corners within `cell` of each other become one, and the triangles that vanish are dropped
function coarse(geo, M, cell) {
  const P = geo.attributes.position, ix = geo.index, n = ix ? ix.count : P.count, ids = new Map(), pos = [], idx = [], v = new THREE.Vector3(), of = new Int32Array(P.count);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); const k = Math.round(v.x / cell) + "," + Math.round(v.y / cell) + "," + Math.round(v.z / cell); let a = ids.get(k); if (a == null) { a = pos.length / 3; ids.set(k, a); pos.push(v.x, v.y, v.z); } of[i] = a; }
  const seen = new Set(); for (let i = 0; i < n; i += 3) { const a = of[ix ? ix.getX(i) : i], b = of[ix ? ix.getX(i + 1) : i + 1], c = of[ix ? ix.getX(i + 2) : i + 2]; if (a === b || b === c || c === a) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(k)) continue; seen.add(k); idx.push(a, b, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// the same shape again, sharing its data on the graphics card, with bounds of its own
function sameShape(geo, sphere) { const g = new THREE.BufferGeometry(); g.index = geo.index; g.attributes = geo.attributes; g.groups = geo.groups; g.boundingSphere = sphere; return g; }
const reachOf = geo => { if (!geo.boundingSphere) geo.computeBoundingSphere(); return geo.boundingSphere.center.length() + geo.boundingSphere.radius; };
// Split an instanced mesh by area. The original stays where it is, drawing nothing, with the pieces under it: hiding it hides them all
function byArea(im, cell) {
  const n = im.count, m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), R0 = reachOf(im.geometry), at = [], lists = new Map(), box = new THREE.Box3(); if (!n) return [];
  for (let i = 0; i < n; i++) { im.getMatrixAt(i, m); m.decompose(p, q, s); at.push([p.x, p.y, p.z, R0 * Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z))]); box.expandByPoint(p); }
  const size = box.getSize(new THREE.Vector3()), heavy = (im.geometry.index ? im.geometry.index.count : im.geometry.attributes.position.count) / 3, step = Math.max(cell || (heavy > 300 ? 12 : 22), Math.max(size.x, size.z) / 7);
  at.forEach((a, i) => { const k = Math.floor((a[0] - box.min.x) / step) + "_" + Math.floor((a[2] - box.min.z) / step); if (!lists.has(k)) lists.set(k, []); lists.get(k).push(i); });
  const bounds = list => { const b = new THREE.Box3(); list.forEach(i => b.expandByPoint(p.set(at[i][0], at[i][1], at[i][2]))); const c = b.getCenter(new THREE.Vector3()); return new THREE.Sphere(c, Math.max(...list.map(i => Math.hypot(at[i][0] - c.x, at[i][1] - c.y, at[i][2] - c.z) + at[i][3]))); };
  if (lists.size === 1) { im.geometry = sameShape(im.geometry, bounds([...lists.values()][0])); im.frustumCulled = im.userData.cull = true; return [im]; }
  const out = []; lists.forEach(list => {
    const o = new THREE.InstancedMesh(sameShape(im.geometry, bounds(list)), im.material, list.length);
    list.forEach((i, k) => { im.getMatrixAt(i, m); o.setMatrixAt(k, m); }); if (im.instanceColor) { const c = new THREE.Color(); list.forEach((i, k) => { im.getColorAt(i, c); o.setColorAt(k, c); }); }
    Object.assign(o, { castShadow: im.castShadow, receiveShadow: im.receiveShadow, renderOrder: im.renderOrder, frustumCulled: true, customDepthMaterial: im.customDepthMaterial }); Object.assign(o.userData, im.userData, { cull: true }); out.push(o);
  });
  im.count = 0; im.castShadow = false; im.userData.cull = true; out.forEach(o => im.add(o)); return out;
}
// Split one big mesh (the ground, the hedge) by area. The pieces share its corners on the graphics card
function byPlace(mesh, cell) {
  const g = mesh.geometry, P = g.attributes.position, ix = g.index, n = ix ? ix.count : P.count, at = i => (ix ? ix.getX(i) : i), cells = new Map();
  for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), k = Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / cell + 0.5) + "_" + Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / cell + 0.5); let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(a, b, c); }
  if (cells.size < 2) return; const v = new THREE.Vector3();
  cells.forEach(list => {
    const box = new THREE.Box3(); list.forEach(i => box.expandByPoint(v.fromBufferAttribute(P, i))); const c = box.getCenter(new THREE.Vector3()); let r = 0; list.forEach(i => { r = Math.max(r, v.fromBufferAttribute(P, i).distanceToSquared(c)); });
    const piece = new THREE.BufferGeometry(); piece.attributes = g.attributes; piece.setIndex(new THREE.BufferAttribute(P.count > 65535 ? new Uint32Array(list) : new Uint16Array(list), 1)); piece.boundingSphere = new THREE.Sphere(c, Math.sqrt(r) + 0.1);
    const o = new THREE.Mesh(piece, mesh.material); Object.assign(o, { castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, renderOrder: mesh.renderOrder, customDepthMaterial: mesh.customDepthMaterial }); mesh.add(o);
  });
  mesh.geometry = new THREE.BufferGeometry(); mesh.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3)); mesh.geometry.boundingSphere = new THREE.Sphere(); mesh.castShadow = false;
}
// Half as many leaf cards, each a little bigger, for a shrub that's further off
function halfCards(geo) {
  const P = geo.attributes.position, pos = new Float32Array(P.array), ix = [], g = new THREE.BufferGeometry();
  for (let q = 0; q < P.count; q += 4) { if ((q >> 2) % 2) continue; for (let a = 0; a < 3; a++) { let m = 0; for (let j = 0; j < 4; j++) m += pos[(q + j) * 3 + a] / 4; for (let j = 0; j < 4; j++) { const i = (q + j) * 3 + a; pos[i] = m + (pos[i] - m) * 1.38; } } ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  Object.assign(g.attributes, geo.attributes); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(ix); return g;
}
// Leave a mesh out while the camera is behind the plane through c facing n. A thing that stands out a little from its wall
// can still be seen past the wall's end from just behind it, so it goes only once you're well behind. Tiles stand up from
// their slope, so from past either end of it (along, half) their edges show from behind too
function behindWall(mesh, { c, n, along, half }) { CULL.sides.push({ mesh, c, n, along, half }); }
// Simpler shapes as it gets small on the screen. size: how big one of them is, in metres
function bySize(mesh, size, steps) { const s = mesh.geometry.boundingSphere; steps.forEach(st => { if (st[1] && !st[1].boundingSphere) st[1] = sameShape(st[1], s); }); CULL.sizes.push({ mesh, n: mesh.count, c: s.center, r: s.radius, size, steps }); }

const _cv = new THREE.Vector3();
function cullCampus() {
  const cam = _cv.setFromMatrixPosition(camera.matrixWorld), k = renderer.domElement.height * camera.projectionMatrix.elements[5] / 2;   // pixels covered by a metre, a metre away
  CULL.sides.forEach(s => { const x = cam.x - s.c.x, y = cam.y - s.c.y, z = cam.z - s.c.z, d = x * s.n.x + y * s.n.y + z * s.n.z; s.mesh.visible = CULL.off || d > -(0.7 + 0.3 * Math.sqrt(x * x + y * y + z * z)) || (!!s.along && Math.abs(x * s.along.x + z * s.along.z) > s.half - 0.3); });
  CULL.sizes.forEach(s => {
    const d = Math.max(0.5, Math.hypot(cam.x - s.c.x, cam.y - s.c.y, cam.z - s.c.z) - s.r), px = s.size * k / d; let st = null;
    for (const q of s.steps) if (px >= q[0]) { st = q; break; }
    if (CULL.off) st = s.steps[0]; const g = st && st[1]; if (g) { s.mesh.geometry = g; s.mesh.count = st[2] ? Math.ceil(s.n * st[2]) : s.n; } s.small = !g; if (!g) s.mesh.visible = false; else if (!s.side) s.mesh.visible = true;
  });
}
// ones in both lists: their size only ever hides them, after their wall has had its say
function cullReady() { const sided = new Set(CULL.sides.map(s => s.mesh)); CULL.sizes.forEach(s => { s.side = sided.has(s.mesh); }); }
