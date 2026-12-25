/* js/core/helpers.js — The building blocks every model is made from: colours, materials, box / cyl / plane, drawn textures,
   status LEDs, instrument modules, LCD screens, merged vertex-coloured parts, and the NCA's LC module and solvent bottle.
   Shared by the site and the offline instrument viewer (instruments/), so an instrument looks the same in both.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- Levels ---------- */
const BY = -3.6;                                         // basement floor level (top of the slab)

/* ---------- Colours, materials and shapes ---------- */
const C = {
  tileA: 0x8f9ca5, tileB: 0x9ba7af, wallA: 0xbccbc4, wallB: 0xdbe1dd, trim: 0x46525a,
  cab: 0x6f8ea5, hood: 0xdfe4e6, hoodIn: 0xb7c3c9, cabLine: 0x4f6b80, splash: 0x8fb9b7, epoxy: 0x24292d, metal: 0x3a4248, steel: 0xb7c0c5,
  inst: 0xf3f4f2, bezel: 0x2b3136, line: 0x0068b7, inst2: 0xe4e7e6,
  amber: 0x9a5a1c, yellow: 0xf2c230, coat: 0xf7f9fa, peek: 0xd8b48a
};

function mat(color, opts) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0.05 }, opts || {})); }
const glass = new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.32, depthWrite: false });
const smoked = new THREE.MeshStandardMaterial({ color: 0x1c2a36, roughness: 0.1, transparent: true, opacity: 0.75 });
glass.userData.noHover = smoked.userData.noHover = true;   // (shared by everything, so nothing lights them up when it's pointed at: js/ui/labels.js)
// Nothing real has a perfectly sharp edge: boxes and cylinders get a slim rounded one (up to 6 mm) that catches the light,
// and cylinders more sides. Light graphics keeps the plain shapes.
const PLAIN_SHAPES = typeof LIGHT !== "undefined" && LIGHT;
let boxLinks = null;   // the triangles that join a box's six faces along its edges and corners (the same for every box)
function boxGeo(w, h, d, edge) {
  const g = new THREE.BoxGeometry(w, h, d), least = Math.min(w, h, d); if (!edge && (PLAIN_SHAPES || least < 0.012 || Math.max(w, h, d) > 4)) return g;   // (nor on walls and long rails: from across the room their edge would be thinner than a pixel, and break up into dots)
  const b = edge || Math.min(0.006, least * 0.14), P = g.attributes.position, N = g.attributes.normal, S = [];
  for (let i = 0; i < 24; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)], a = n.findIndex(v => v !== 0); S.push([p.map(Math.sign), a]); P.setXYZ(i, ...p.map((v, k) => k === a ? v : v - Math.sign(v) * b)); }
  if (!boxLinks) {
    boxLinks = []; const at = (s, a) => S.findIndex(q => q[1] === a && q[0].every((v, k) => v === s[k])), v = i => new THREE.Vector3(...S[i][0].map((q, k) => q * (k === S[i][1] ? 1 : 0.8)));
    const tri = (i, j, k, out) => { const A = v(i), n = v(j).sub(A).cross(v(k).sub(A)); if (n.dot(new THREE.Vector3(...out)) < 0) boxLinks.push(i, k, j); else boxLinks.push(i, j, k); };
    for (let a = 0; a < 3; a++) for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { const B = (a + 1) % 3, C2 = (a + 2) % 3, p = [0, 0, 0], q = [0, 0, 0], o = [0, 0, 0]; p[a] = -1; q[a] = 1; p[B] = q[B] = o[B] = s1; p[C2] = q[C2] = o[C2] = s2; const i = at(p, B), j = at(q, B), k = at(q, C2), l = at(p, C2); tri(i, j, k, o); tri(i, k, l, o); }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const c = [x, y, z]; tri(at(c, 0), at(c, 1), at(c, 2), c); }
  }
  g.setIndex([...g.index.array, ...boxLinks]); g.clearGroups(); return g;
}
function cylGeo(rt, rb, h, seg) {
  seg = seg || 24; const least = Math.min(Math.max(rt, rb) * 0.4, h * 0.3); if (PLAIN_SHAPES || seg < 8 || least < 0.0015) return new THREE.CylinderGeometry(rt, rb, h, seg);
  const b = Math.min(0.005, least * 0.4), S = Math.min(64, Math.round(seg * 1.7)), rings = [[Math.max(0, rb - b), -h / 2, 0, -1], [rb, -h / 2 + b, 1, 0], [rt, h / 2 - b, 1, 0], [Math.max(0, rt - b), h / 2, 0, 1]], pos = [], nor = [], uv = [], idx = [], sl = (rb - rt) / h, k = 1 / Math.hypot(1, sl);
  rings.forEach(([r, y, out, up]) => { for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); pos.push(s * r, y, c * r); nor.push(out ? s * k : 0, out ? sl * k : up, out ? c * k : 0); uv.push(out ? i / S : 0.5 + c * 0.5, out ? y / h + 0.5 : 0.5 + s * 0.5 * up); } });
  const n = S + 1; for (let j = 0; j < 3; j++) for (let i = 0; i < S; i++) { const a = j * n + i; idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); }
  [[0, -1], [3, 1]].forEach(([j, up]) => { const c = pos.length / 3; pos.push(0, up * h / 2, 0); nor.push(0, up, 0); uv.push(0.5, 0.5); for (let i = 0; i < S; i++) { const a = j * n + i; if (up > 0) idx.push(c, a, a + 1); else idx.push(c, a + 1, a); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
function box(w, h, d, color, x, y, z, parent, opts) {
  const m = new THREE.Mesh(Array.isArray(color) ? new THREE.BoxGeometry(w, h, d) : boxGeo(w, h, d), typeof color === "object" ? color : mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  (parent || lab).add(m); return m;
}
function cyl(rt, rb, h, color, x, y, z, parent, seg, opts) {
  const m = new THREE.Mesh(cylGeo(rt, rb, h, seg), typeof color === "object" ? color : mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  (parent || lab).add(m); return m;
}
function plane(w, h, material, x, y, z, ry, parent) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z); if (ry) m.rotation.y = ry; (parent || lab).add(m); return m;
}
// something turned on a lathe: [radius, height] from the bottom of the outside up (and back down the inside, for glass)
function turned(prof, material, x, y, z, parent, seg) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), PLAIN_SHAPES ? Math.min(20, seg || 40) : seg || 40), typeof material === "object" ? material : mat(material));
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (parent || lab).add(m); return m;
}
const liquidMat = c => mat(c, { roughness: 0.12, transparent: true, opacity: 0.85 });
// the white graduations printed on glassware, facing the front
function gradMarks(r, y0, y1, n, x, y, z, parent) {
  if (PLAIN_SHAPES) return;
  const t = tex((g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = g.strokeStyle = "#fff"; g.lineWidth = 3; g.font = "600 24px sans-serif"; for (let i = 0; i <= n * 2; i++) { const q = h - 14 - i / (n * 2) * (h - 34), long = i % 2 === 0; g.beginPath(); g.moveTo(8, q); g.lineTo(long ? 66 : 40, q); g.stroke(); if (long && i) g.fillText(String(i / 2 * (n > 4 ? 50 : 100)), 74, q + 8); } }, 128, 256); t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 12, 1, true, -0.35, 0.62), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: true })); m.material.userData.noGlow = true;
  m.position.set(x, y + (y0 + y1) / 2, z); m.userData.noSample = true; (parent || lab).add(m);
}
function beaker(x, y, z, r, h, liquid, fill, parent) {
  const t = Math.min(0.006, r * 0.06), g = turned([[0, 0], [r * 0.88, 0], [r * 0.97, r * 0.03], [r, r * 0.12], [r, h * 0.92], [r * 1.02, h * 0.965], [r * 1.07, h * 0.995], [r * 1.055, h], [r - t * 0.4, h * 0.955], [r - t, h * 0.92], [r - t, r * 0.14], [r * 0.9, r * 0.06], [0, r * 0.05]], glass, x, y, z, parent); g.castShadow = false;
  if (liquid != null) { const top = h * fill, q = r - t * 1.6; turned([[0, r * 0.06], [q * 0.94, r * 0.07], [q, r * 0.15], [q, top + 0.003], [q * 0.97, top], [0, top]], liquidMat(liquid), x, y, z, parent); }
  gradMarks(r * 1.004, h * 0.16, h * 0.84, 4, x, y, z, parent);
}
function flask(x, y, z, r, liquid, parent) {
  const g = turned([[0, 0], [r * 0.9, 0], [r * 0.985, r * 0.04], [r, r * 0.12], [r * 0.96, r * 0.24], [r * 0.34, r * 1.42], [r * 0.29, r * 1.58], [r * 0.29, r * 2.22], [r * 0.33, r * 2.3], [r * 0.36, r * 2.36], [r * 0.34, r * 2.4], [r * 0.27, r * 2.33], [r * 0.25, r * 2.2], [r * 0.25, r * 1.58], [r * 0.30, r * 1.42]], glass, x, y, z, parent); g.castShadow = false;
  if (liquid != null) turned([[0, r * 0.03], [r * 0.88, r * 0.03], [r * 0.955, r * 0.12], [r * 0.92, r * 0.24], [r * 0.735, r * 0.605], [r * 0.715, r * 0.6], [0, r * 0.6]], liquidMat(liquid), x, y, z, parent);
}
// a reagent bottle: rounded shoulders, a paper label, a screw cap
function bottle(x, y, z, r, h, color, cap, parent) {
  turned([[0, 0], [r * 0.90, 0], [r * 0.98, h * 0.012], [r, h * 0.035], [r, h * 0.70], [r * 0.965, h * 0.76], [r * 0.80, h * 0.835], [r * 0.60, h * 0.885], [r * 0.52, h * 0.915], [r * 0.52, h * 1.02]], mat(color, { roughness: 0.22 }), x, y, z, parent, 32);
  cyl(r * 0.60, r * 0.60, h * 0.15, cap, x, y + h * 1.055, z, parent, 14, { roughness: 0.45 });
  if (!PLAIN_SHAPES) { const l = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.008, r * 1.008, h * 0.34, 24, 1, true), mat(0xf6f7f4, { roughness: 0.75 })); l.position.set(x, y + h * 0.38, z); const s = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.012, r * 1.012, h * 0.045, 24, 1, true), mat(cap, { roughness: 0.7 })); s.position.set(x, y + h * 0.515, z); (parent || lab).add(l, s); }
}
function tex(draw, w, h) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
const leds = [];
function led(x, y, z, color, parent) {
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshBasicMaterial({ color }));
  l.position.set(x, y, z); (parent || lab).add(l); leds.push(l); return l;
}
// An instrument module: off-white body, charcoal bezel, blue accent line.
// face: "z" (front toward +z) or "x" (front toward +x)
function module(face, cx, y, cz, w, h, d, parent, opt) {
  opt = opt || {};
  box(face === "z" ? w : d, h - 0.012, face === "z" ? d : w, C.inst, cx, y + h / 2, cz, parent);
  const fx = face === "x" ? cx + d / 2 + 0.006 : cx, fz = face === "z" ? cz + d / 2 + 0.006 : cz;
  const bw = w * 0.84;
  const bez = opt.window ? smoked : C.bezel;
  if (face === "z") {
    box(bw, h * 0.6, 0.014, bez, fx, y + h * 0.54, fz, parent);
    box(bw, 0.016, 0.016, C.line, fx, y + h * 0.17, fz, parent);
    led(fx + bw / 2 - 0.04, y + h * 0.17, fz + 0.012, opt.led || 0x3fd17a, parent);
  } else {
    box(0.014, h * 0.6, bw, bez, fx, y + h * 0.54, fz, parent);
    box(0.016, 0.016, bw, C.line, fx, y + h * 0.17, fz, parent);
    led(fx + 0.012, y + h * 0.17, fz + bw / 2 - 0.04, opt.led || 0x3fd17a, parent);
  }
  return y + h;
}

/* ---------- Tagged groups: each instrument is one (its tag, hover glow and click open it) ---------- */
const hotspots = [];
function hotGroup(key, label, anchor, parent, level) {
  const g = new THREE.Group(); g.userData.key = key; (parent || lab).add(g);
  hotspots.push({ key, label, group: g, anchor: new THREE.Vector3().copy(anchor), level: level || "up" });
  return g;
}

// shrink or grow a group about a point (the HPLC and IC are modelled full size, then scaled to fit their benches)
function scaleAbout(g, s, px, py, pz) { g.scale.setScalar(s); g.position.set(px * (1 - s), py * (1 - s), pz * (1 - s)); }

/* ---------- Canvas screens: draw(...) repaints and uploads; lcdLines is the usual two-line LCD ---------- */
const SCREEN_TEX = new Set();   // canvas screens (they glow a little, except on Light graphics: js/core/post.js)
function screenTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; SCREEN_TEX.add(t);
  const api = { c, t, draw(...a) { draw(c.getContext("2d"), w, h, ...a); t.needsUpdate = true; } }; return api;
}
function lcdLines(g, W, H, lines) {
  g.fillStyle = "#0f1a20"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#8fe6ff"; g.font = "bold 13px monospace"; lines.forEach((l, i) => g.fillText(l, 6, 17 + i * 17));
}

// merge a list of non-indexed-able geometries (position/normal/color) into one
function mergeGeos(list) {
  const parts = list.map(g => (g.index ? g.toNonIndexed() : g)), n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  parts.forEach(g => {
    const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + c) * 3); o += c;
  });
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.BufferAttribute(pos, 3)); m.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); m.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return m;
}
function paint(geo, fn) { const p = geo.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color(); for (let i = 0; i < p.count; i++) { fn(p.getX(i), p.getY(i), p.getZ(i), col); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); return geo; }
// one coloured box for mergeGeos
function modPart(list, w, h, d, x, y, z, color) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); paint(g, (px, py, pz, c) => c.setHex(color)); list.push(g); }
// fewer draw calls: inside a group, meshes that share a material become one mesh, in the group's own frame. Named meshes
// (something looks them up), meshes marked userData.keep, anything inside a group in keep (things that move), instanced
// meshes and multi-material meshes are left as they are.
function mergeByMaterial(root, keep) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m4 = new THREE.Matrix4(), groups = new Map(), found = [];
  (function walk(o) { o.children.forEach(c => { if (!(keep && keep.has(c))) { found.push(c); walk(c); } }); })(root);
  found.forEach(o => {
    if (!o.isMesh || o.isInstancedMesh || o.name || o.userData.keep || Array.isArray(o.material) || !o.geometry.attributes.normal) return;
    const names = Object.keys(o.geometry.attributes).sort().join(",");
    if (!/^(normal,position|normal,position,uv)$/.test(names)) return;
    const k = [o.material.uuid, names, o.castShadow, o.receiveShadow, o.renderOrder].join("|");
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  });
  groups.forEach(list => {
    if (list.length < 2) return;
    const uv = list[0].geometry.attributes.uv !== undefined;
    const parts = list.map(o => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)));
    const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tex2 = uv ? new Float32Array(n * 2) : null;
    let off = 0;
    parts.forEach(g => { pos.set(g.attributes.position.array, off * 3); nor.set(g.attributes.normal.array, off * 3); if (uv) tex2.set(g.attributes.uv.array, off * 2); off += g.attributes.position.count; g.dispose(); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    if (uv) geo.setAttribute("uv", new THREE.BufferAttribute(tex2, 2));
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder;
    root.add(m); list.forEach(o => o.parent.remove(o));
  });
}
// fewer draw calls still, for things seen from a distance (the assembly line's modules): a group's plain parts (opaque,
// untextured, not glowing) become one vertex-coloured mesh per finish (matte, rough or metallic), in the group's frame
const FINISH = { matte: [0.56, 0.12], rough: [0.88, 0.02], metal: [0.35, 0.6] };
function mergeByFinish(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m4 = new THREE.Matrix4(), buckets = { matte: [], rough: [], metal: [] };
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.name || Array.isArray(o.material) || !o.geometry.attributes.normal) return;
    const m = o.material;
    if (!m.isMeshStandardMaterial || m.map || m.transparent || m.vertexColors || (m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0)) return;
    buckets[m.metalness >= 0.4 ? "metal" : m.roughness >= 0.75 ? "rough" : "matte"].push(o);
  });
  Object.entries(buckets).forEach(([finish, list]) => {
    if (!list.length) return;
    const geos = list.map(o => {
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)), c = o.material.color;
      return paint(g, (x, y, z, col) => col.copy(c));
    });
    const m = new THREE.Mesh(mergeGeos(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: FINISH[finish][0], metalness: FINISH[finish][1] }));
    m.castShadow = list.some(o => o.castShadow); m.receiveShadow = true;
    root.add(m); list.forEach(o => o.parent.remove(o)); geos.forEach(g => g.dispose());
  });
}

/* ---------- NCA: bench height and palette, LC modules and solvent bottles ---------- */
const CH = { top: 1.28, wallA: 0xc3ced6, wallB: 0xe1e7ea, accent: 0x2f6fb5, body: 0xe9ecec, front: 0x2b3238, trim: 0x8b979e };
// an LC module: light body, charcoal front (or a smoked window), blue accent line, optional LCD and LED
function lcModule(parent, cx, y, cz, w, h, d, o) {
  o = o || {};
  box(w, h - 0.012, d, o.body || CH.body, cx, y + h / 2, cz, parent);
  const fz = cz + d / 2;
  box(w * 0.96, h - 0.05, 0.012, o.window ? smoked : (o.front || CH.front), cx, y + h / 2, fz + 0.006, parent);
  box(w * 0.96, 0.012, 0.014, C.line, cx, y + 0.032, fz + 0.014, parent);
  let lcd = null;
  if (o.lcd) { lcd = screenTex(120, 40, lcdLines); lcd.draw(o.lcd); plane(0.14, 0.047, new THREE.MeshBasicMaterial({ map: lcd.t }), cx - w / 2 + 0.11, y + h - 0.06, fz + 0.014, 0, parent); }
  led(cx + w / 2 - 0.05, y + h - 0.05, fz + 0.016, o.led || 0x3fd17a, parent);
  return { top: y + h, lcd };
}
const solventLabel = (txt, col) => tex((g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, 9); g.fillStyle = "#1a2228"; g.font = "bold 14px sans-serif"; g.textAlign = "center"; txt.split("\n").forEach((l, i) => g.fillText(l, w / 2, 26 + i * 15)); }, 96, 56);
function solventBottle(parent, x, y, z, r, h, liquid, label, labelCol, cap) {
  cyl(r, r, h, glass, x, y + h / 2, z, parent, 20).castShadow = false;
  cyl(r * 0.92, r * 0.92, h * 0.78, liquid, x, y + h * 0.39 + 0.004, z, parent, 20, { transparent: true, opacity: 0.5, roughness: 0.1 });
  cyl(r * 0.4, r * 0.45, h * 0.16, cap || 0x2f6fb5, x, y + h + h * 0.08, z, parent, 14, { roughness: 0.4 });
  if (label) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, h * 0.3, 20, 1, true, -0.7, 1.4), new THREE.MeshStandardMaterial({ map: solventLabel(label, labelCol), roughness: 0.6 })); m.position.set(x, y + h * 0.45, z); parent.add(m); }
  return y + h + h * 0.16;
}
function tubeAlong(parent, pts, r, material, closed) {
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!closed, "centripetal"), Math.max(20, pts.length * 14), r, 6, !!closed), material); m.castShadow = true; parent.add(m); return m;
}
