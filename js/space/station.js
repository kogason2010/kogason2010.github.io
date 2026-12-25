/* js/space/station.js — KOGASON-1, a laboratory in orbit, at its full size: a hub with four laboratories round it, a truss
   60 m long above, and eight solar wings. As on a real station the wings turn on the truss to follow the Sun all the way
   round the orbit, the cupola looks down at the Earth, the radiators are kept away from the Sun's side, and the lamps come
   on at night. A crew capsule is docked in front and a cargo ship at the side.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const STN = { at: new THREE.Vector3(0, 0, -60), g: null, wings: [], lamps: [],
  // round windows in the labs, seen from both sides (js/space/windows.js has the inside of them): [which side (C overhead, F underneath), how far from the middle of the hub]
  windows: { home: [["C", 8.72], ["C", 11.87], ["F", 6.62]], lcms: [["C", 4.445], ["F", 7.595], ["C", 10.745]], ic: [["C", 4.595], ["F", 7.745]], gc: [["C", 4.595], ["F", 6.695]] } };
const _U3 = new THREE.Vector3(0, 1, 0);
// a matrix that stands something made along y at a point, pointing along a direction
const spAim = (p, d, s) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromUnitVectors(_U3, new THREE.Vector3(...d).normalize()), new THREE.Vector3(s || 1, s || 1, s || 1));

/* ---------- what it's made of ---------- */
// at q (metres along and across the surface) each sets col, rough, metal and high (its height, in metres, for the light to catch)
const SP_HASH = "float sh1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }";
const SP_KIND = {
  // white cloth over panels, each a little different, with seams and rows of fasteners
  hull: `vec2 size = vec2(1.16, 0.88), p = q / size; p.x += 0.5 * mod(floor(p.y), 2.0); vec2 id = floor(p), e = (0.5 - abs(fract(p) - 0.5)) * size; float t = sh1(id), d = min(e.x, e.y), w = max(0.007, fw), seam = (1.0 - smoothstep(0.0, w * 1.6, d)) * min(1.0, 0.012 / w), n = texture2D(uNoise, q * 0.37).r, m = texture2D(uNoise, q * 1.9 + 0.3).g;
    col = vec3(0.62, 0.63, 0.64) * (0.90 + 0.14 * t) * (0.90 + 0.20 * n); if (t > 0.94) col = vec3(0.34, 0.35, 0.37); else if (t < 0.035) { col = vec3(0.62, 0.44, 0.17); metal = 0.7; rough = 0.35; }
    vec2 k = abs(fract(q / 0.145) - 0.5) * 0.145; float pin = (1.0 - smoothstep(0.008, 0.012, length(k))) * step(abs(d - 0.06), 0.03) * smoothstep(0.02, 0.006, fw); col *= 1.0 - 0.55 * seam - 0.35 * pin; rough = metal > 0.5 ? 0.35 : 0.62; high = -0.006 * seam + 0.006 * m * smoothstep(0.03, 0.006, fw) + 0.003 * n;`,
  // gold foil, crumpled
  foil: `vec4 a = texture2D(uNoise, q * 0.9), b = texture2D(uNoise, q * 2.7 + 0.2); col = vec3(0.86, 0.56, 0.19) * (0.8 + 0.4 * a.g); metal = 0.92; rough = 0.24 + 0.2 * b.b; high = 0.055 * abs(a.r - 0.5) + 0.018 * abs(b.g - 0.5);`,
  // solar cells on one side of the wing, amber film on the other
  cells: `vec2 c = q / 0.17, f = abs(fract(c) - 0.5); float line = smoothstep(0.5 - max(0.035, fw * 5.0), 0.5, max(f.x, f.y)) * min(1.0, 0.012 / max(fw, 0.001) + 0.25), fold = smoothstep(0.03 + fw, 0.0, abs(fract(q.y / 1.02) - 0.5) * 1.02), t = sh1(floor(c)); high = 0.0;
    if (gl_FrontFacing) { col = mix(vec3(0.010, 0.014, 0.050), vec3(0.030, 0.014, 0.060), t) * (0.8 + 0.5 * texture2D(uNoise, q * 0.1).r); col = mix(col, vec3(0.34, 0.33, 0.32), line * 0.55); col = mix(col, vec3(0.42, 0.26, 0.08), fold * 0.8); metal = 0.12; rough = 0.40 + 0.14 * t; }
    else { col = vec3(0.62, 0.30, 0.075) * (0.75 + 0.3 * t) * (1.0 - 0.45 * line) * (1.0 - 0.3 * fold); metal = 0.1; rough = 0.45; glow = vec3(0.62, 0.24, 0.03) * uSunHere * 0.055 * (1.0 - 0.7 * line); }`,
  // white radiator panels, finely ribbed
  ribs: `vec2 p = q / vec2(3.1, 1.5), e = (0.5 - abs(fract(p) - 0.5)) * vec2(3.1, 1.5); float d = min(e.x, e.y), rib = abs(fract(q.x / 0.13) - 0.5) * 2.0; col = vec3(0.84, 0.85, 0.86) * (0.93 + 0.1 * sh1(floor(p))) * (1.0 - 0.5 * (1.0 - smoothstep(0.02, 0.03 + fw, d))); rough = 0.38; high = 0.012 * rib * smoothstep(0.10, 0.02, fw);`,
  // black heat tiles
  tiles: `vec2 p = q / 0.3; p.x += 0.5 * mod(floor(p.y), 2.0); vec2 e = 0.5 - abs(fract(p) - 0.5); float d = min(e.x, e.y); col = vec3(0.020, 0.021, 0.024) * (0.7 + 0.8 * sh1(floor(p))) + 0.03 * (1.0 - smoothstep(0.02, 0.04 + fw * 2.0, d)); rough = 0.55; high = 0.004 * smoothstep(0.0, 0.06, d);`,
};
function spMade(kind, o) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, side: kind === "cells" ? THREE.DoubleSide : THREE.FrontSide, ...(o || {}) }); m.extensions = { derivatives: true };
  return spLit(m, { key: kind, uniforms: { uNoise: SPU.uNoise, uSunHere: { value: SPX.sunNow } }, vertex: ["varying vec2 vS;", "vS = uv;"], head: `varying vec2 vS; uniform sampler2D uNoise; uniform vec3 uSunHere; ${SP_HASH}`,
    main: `{ vec2 q = vS; float fw = max(length(dFdx(q)), length(dFdy(q))) * 0.7, rough = 0.5, metal = 0.0, high = 0.0; vec3 col = vec3(0.7), glow = vec3(0.0); ${SP_KIND[kind]}
      diffuseColor.rgb = col; roughnessFactor = rough; metalnessFactor = metal; totalEmissiveRadiance += glow; vec3 vp = - vViewPosition, dx = dFdx(vp), dy = dFdy(vp), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 nn = abs(dt) * normal - sign(dt) * (dFdx(high) * r1 + dFdy(high) * r2); float l2 = dot(nn, nn); if (l2 > 1e-32 && l2 < 1e8) normal = nn * inversesqrt(l2); }` });
}
const STM = {};
function stationMaterials() {
  const plain = (c, rough, metal) => { const k = new THREE.Color(c).convertSRGBToLinear(); return spLit(new THREE.MeshStandardMaterial({ color: k, roughness: rough, metalness: metal })); };
  Object.assign(STM, { hull: spMade("hull"), foil: spMade("foil"), cells: spMade("cells"), ribs: spMade("ribs"), tiles: spMade("tiles"), steel: plain("#c3c8ce", 0.34, 0.9), alloy: plain("#a9afb6", 0.5, 0.75), white: plain("#e6e8ea", 0.5, 0), dark: plain("#23272d", 0.55, 0.4), rail: plain("#e0b23c", 0.45, 0.3), copper: plain("#b06a34", 0.35, 0.9), glass: plain("#0a0f16", 0.06, 0.1),
    // rooms with their lights on, seen through a window
    room: new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU, uLamps: SPL.uLamps }, vertexShader: "varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -v.xyz; gl_Position = projectionMatrix * v; }",
      fragmentShader: `varying vec2 vUv; varying vec3 vN, vV; uniform float uLamps; ${SP_OUT} ${SP_HASH} void main() { vec3 vn = normalize(vN), vv = normalize(vV); vec2 q = vUv - 0.5 + (vv.xy - vn.xy * dot(vv, vn)) * 0.35; vec3 c = vec3(1.0, 0.78, 0.52) * (1.05 - 0.9 * dot(q, q)); vec2 p = q * vec2(7.0, 5.0), f = fract(p); float t = sh1(floor(p) + 3.0); c *= 1.0 - 0.45 * smoothstep(0.62, 0.70, abs(q.x) * 2.2) * step(0.1, f.y); if (t > 0.84 && abs(q.x) > 0.18) c = mix(c, vec3(0.45, 0.80, 0.95), 0.75 * smoothstep(0.5, 0.36, max(abs(f.x - 0.5), abs(f.y - 0.5)))); c *= 1.0 - 0.35 * smoothstep(0.03, 0.0, abs(q.y + 0.28)); float e = 1.0 - max(0.0, dot(normalize(vN), normalize(vV))); gl_FragColor = spOut(c * mix(1.15, 0.85, uLamps) * (1.0 - 0.5 * e) + vec3(0.2, 0.3, 0.45) * pow(e, 4.0), 1.0); }` }),
  });
}

/* ---------- its parts ---------- */
// a pressurised module: from p along d, L long, r round. o: windows [[along, round (degrees), size]], rails (angles), bands
function stnModule(P, p, d, L, r, o) {
  o = o || {}; const M = spAim(p, d), S = LIGHT ? 20 : 40, put = (m, g, N) => P.add(m, N ? g.applyMatrix4(N).applyMatrix4(M) : g.applyMatrix4(M));
  put(STM.hull, lkTurn([[r * 0.46, 0.30], [r * 0.93, 0.95], [r, 1.12], [r, L - 1.12], [r * 0.93, L - 0.95], [r * 0.46, L - 0.30]], S, 30));
  [[0, 1], [L, -1]].forEach(([y, s]) => { put(STM.steel, lkTurn(s > 0 ? [[r * 0.36, 0], [r * 0.50, 0], [r * 0.50, 0.34], [r * 0.40, 0.34]] : [[r * 0.40, L - 0.34], [r * 0.50, L - 0.34], [r * 0.50, L], [r * 0.36, L]], S, 20)); });
  (o.bands || [1.25, L / 2, L - 1.25]).forEach(y => put(STM.alloy, lkTurn([[r, y - 0.07], [r + 0.055, y - 0.05], [r + 0.055, y + 0.05], [r, y + 0.07]], S, 20)));
  (o.rails || [35, 145, 215, 325]).forEach(a => { const t = a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); for (let y = 1.7; y < L - 2.6; y += 2.3) { put(STM.rail, new THREE.CylinderGeometry(0.022, 0.022, 1.7, 6), lkAt(c * (r + 0.13), y + 0.85, s * (r + 0.13))); [0.06, 1.64].forEach(k => put(STM.rail, boxGeo(0.14, 0.05, 0.05), lkAt(c * (r + 0.06), y + k, s * (r + 0.06), -t))); } });
  (o.windows || []).forEach(([y, a, w]) => { const t = a * Math.PI / 180, N = lkAt(Math.cos(t) * (r - 0.03), y, Math.sin(t) * (r - 0.03), -t, 0, -Math.PI / 2); put(STM.steel, lkTurn([[w, 0], [w + 0.11, 0], [w + 0.11, 0.09], [w + 0.05, 0.13], [w, 0.10]], 24, 30), N); put(STM.room, new THREE.CircleGeometry(w, 24).rotateX(-Math.PI / 2), N.clone().multiply(lkAt(0, 0.06, 0))); });
  // boxes, pipes and vents stowed on the outside
  const R = seeded(o.seed || 7); for (let i = 0; i < (LIGHT ? 6 : 14); i++) { const a = R() * 360, t = a * Math.PI / 180, y = 1.5 + R() * (L - 3), w = 0.25 + R() * 0.5, h = 0.2 + R() * 0.5; if ((o.windows || []).some(q => Math.abs(q[0] - y) < 0.9 && Math.abs((q[1] - a + 540) % 360 - 180) < 26) || (o.clear && o.clear(a, y))) continue; put([STM.white, STM.alloy, STM.foil, STM.dark][R() * 4 | 0], lkBoard(0.16 + R() * 0.2, h, w, 0.02), lkAt(Math.cos(t) * (r + 0.05), y, Math.sin(t) * (r + 0.05), -t)); }
  if (!LIGHT) for (let i = 0; i < 3; i++) { const t = ([54, 122, 300][i] + R() * 6) * Math.PI / 180;   // (clear of the lettering)
    put(STM.steel, new THREE.CylinderGeometry(0.035, 0.035, L - 2.6, 8), lkAt(Math.cos(t) * (r + 0.06), L / 2, Math.sin(t) * (r + 0.06))); }
}
// lettering that follows the hull: centred at height y along a module, at an angle round it
function stnName(parent, text, M, r, y, a, long, tall, o) {
  o = o || {}; const W = 1024, H = Math.round(W * tall / long), t = ctex(W, H, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = o.ink || "#1b2733"; g.font = `800 ${h * 0.74 | 0}px 'Bricolage Grotesque', 'Segoe UI', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; const k = Math.min(1, w * 0.96 / g.measureText(text).width); g.save(); g.translate(w / 2, h / 2); g.scale(k, 1); g.fillText(text, 0, h * 0.03); g.restore(); });
  const half = tall / 2 / r, c = a * Math.PI / 180, n = 10, g = lkSheet(1, n, (u, v) => { const q = c + (v - 0.5) * 2 * half * (o.flip ? -1 : 1), s = (u - 0.5) * long * (o.flip ? -1 : 1); return [Math.cos(q) * (r + 0.012), y + s, Math.sin(q) * (r + 0.012)]; });
  const m = spLit(new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false })), q = new THREE.Mesh(g.applyMatrix4(M), m); q.receiveShadow = true; q.renderOrder = 1; q.userData.keep = true; parent.add(q); return q;
}
// the outer hatch: two half circles just inside the docking ring, that slide apart into its wall (js/space/aboard.js moves them). What's in the wall isn't drawn
function buildHatch(parent) {
  const at = { uHatchAt: { value: STN.at } }, cut = "{ vec3 hP = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz - uHatchAt; if (length(hP.xy) > 0.742) discard; }", made = (hex, rough, metal) => spLit(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness: rough, metalness: metal }), { key: "hatch", uniforms: at, head: "uniform vec3 uHatchAt;", main: cut });
  const white = made("#e3e6e8", 0.5, 0), dark = made("#23272d", 0.55, 0.4), gold = made("#e0b23c", 0.45, 0.3), steel = made("#c3c8ce", 0.34, 0.9), lit = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU, ...at }, vertexShader: "varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `varying vec3 vP; uniform vec3 uHatchAt; ${SP_OUT} void main() { if (length(vP.xy - uHatchAt.xy) > 0.742) discard; gl_FragColor = spOut(vec3(1.0, 0.86, 0.62) * 1.7 / sqrt(max(0.5, uExpo)), 1.0); }` });
  const g = new THREE.Group(); g.position.z = 14.80; parent.add(g);
  const [L, R] = [-1, 1].map(s => {
    const P = new LibParts(), q = new THREE.Group(), o = new THREE.Shape(), n = LIGHT ? 16 : 36; o.moveTo(s * 0.004, -0.75); o.lineTo(s * 0.004, 0.75); o.absarc(0, 0, 0.75, Math.PI / 2, s > 0 ? -Math.PI / 2 : Math.PI * 1.5, s > 0); o.closePath(); P.add(white, lkPlate(o, 0.07, 0.035, n));
    // a round window in each half, a bar to hold, stripes along the join, and ribs
    P.add(steel, lkTurn([[0.135, 0], [0.175, 0], [0.175, 0.018], [0.150, 0.026], [0.135, 0.014]], n, 30).rotateX(Math.PI / 2), lkAt(s * 0.36, 0.14, 0.035)); P.add(lit, new THREE.CircleGeometry(0.137, n), lkAt(s * 0.36, 0.14, 0.041)); P.add(dark, lkBoard(0.012, 1.46, 0.012, 0), lkAt(s * 0.012, 0, 0.034));
    for (let i = 0; i < 9; i++) P.add(i % 2 ? dark : gold, lkBoard(0.055, 0.075, 0.006, 0), lkAt(s * 0.052, -0.30 + i * 0.075, 0.036)); P.add(gold, new THREE.CylinderGeometry(0.014, 0.014, 0.30, 8).rotateZ(Math.PI / 2), lkAt(s * 0.34, -0.22, 0.085)); [-0.13, 0.13].forEach(x => P.add(steel, new THREE.CylinderGeometry(0.012, 0.012, 0.055, 8).rotateX(Math.PI / 2), lkAt(s * 0.34 + x, -0.22, 0.058))); [0.42, -0.42].forEach(y => P.add(steel, lkBoard(0.46, 0.022, 0.014, 0.003), lkAt(s * 0.33, y, 0.038)));
    P.build(q); g.add(q); return q;
  });
  STN.hatch = { L, R, k: 0 };
}
function buildStation(parent) {
  stationMaterials(); const g = STN.g = new THREE.Group(); g.position.copy(STN.at); parent.add(g);
  const body = STN.body = new THREE.Group(), SKIN = new LibParts(); g.add(body);   // (what wraps the rooms: it isn't drawn when you're inside them, js/space/aboard.js)
  const P = new LibParts(), T = 5.4, seg = LIGHT ? 6 : 8, rod = (m, a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); P.add(m, new THREE.CylinderGeometry(r, r, L, seg, 1).translate(0, L / 2, 0), spAim(a, d)); };

  /* the hub, and four laboratories round it */
  SKIN.add(STM.hull, lkTurn([[1.0, -2.55], [2.0, -2.0], [2.35, -1.5], [2.35, 1.5], [2.0, 2.0], [1.0, 2.55]], LIGHT ? 20 : 40, 30)); [-1.6, 0, 1.6].forEach(y => SKIN.add(STM.alloy, lkTurn([[2.35, y - 0.08], [2.41, y - 0.05], [2.41, y + 0.05], [2.35, y + 0.08]], 40, 20)));
  const labs = [["LC·MS LAB", [0, 0, -2.4], [0, 0, -1], 10.2, 21, "lcms"], ["ION CHROMATOGRAPHY", [-2.4, 0, 0], [-1, 0, 0], 8.4, 33, "ic"], ["GC · SPECTROSCOPY", [2.4, 0, 0], [1, 0, 0], 8.4, 45, "gc"], ["KOGASON-1", [0, 0, 2.4], [0, 0, 1], 11.5, 57, "home"]];
  labs.forEach(([name, p, d, L, seed, id], i) => {
    const M = spAim(p, d), back = M.clone().invert(), round = up => { const v = new THREE.Vector3(0, up, 0).transformDirection(back); return Math.atan2(v.z, v.x) * 180 / Math.PI; };
    stnModule(SKIN, p, d, L, 2.15, { seed, bands: [1.25, L - 1.25], windows: [...STN.windows[id].map(([side, s]) => [s - 2.4, round(side === "C" ? 1 : -1), 0.38]), [L * 0.30, i > 1 ? 160 : 20, 0.30], [L * 0.72, i > 1 ? 200 : 340, 0.30], [L * 0.30, i > 1 ? 340 : 200, 0.26], [L * 0.72, i > 1 ? 20 : 160, 0.26]], clear: (a, y) => [0, 90, 180, 270].some(k => Math.abs((k - a + 540) % 360 - 180) < 34) });
    // its name, on whichever sides of it can be read the right way up
    [0, 90, 180, 270].forEach(a => { const t = a * Math.PI / 180, out = new THREE.Vector3(Math.cos(t), 0, Math.sin(t)).transformDirection(M), along = new THREE.Vector3(0, 1, 0).transformDirection(M); if (Math.abs(out.y) > 0.9 && out.y < 0) return; const up = Math.abs(out.y) > 0.9 ? (Math.abs(along.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, -1)) : new THREE.Vector3(0, 1, 0); const top = Math.abs(out.y) > 0.9 && id !== "lcms"; stnName(body, name, M, 2.15, top ? (id === "home" ? 3.3 : 5.0) : L / 2, a, top ? 4.2 : name.length > 12 ? 5.5 : 5.2, top ? (id === "home" ? 0.85 : 0.53) : name.length > 12 ? 0.70 : 1.05, { flip: STN_FLIP(out, along, up) }); });   // (on top, clear of the windows)
  });
  // behind the last: tanks in gold foil, and engines
  [[1.08, 1.08], [-1.08, 1.08], [1.08, -1.08], [-1.08, -1.08]].forEach(([x, y]) => { SKIN.add(STM.foil, new THREE.SphereGeometry(0.60, LIGHT ? 12 : 24, LIGHT ? 8 : 16), lkAt(x, y, 13.95)); }); [[1.42, 0], [-1.42, 0]].forEach(([x, y]) => { SKIN.add(STM.copper, lkTurn([[0.12, 0], [0.15, 0.18], [0.29, 0.54], [0.36, 0.84], [0.33, 0.84], [0.26, 0.54], [0.10, 0.18]], 20, 60), spAim([x, y, 13.9], [0, 0, 1])); });
  // between them the way in: a docking port with its hatch open and the lights on (js/space/aboard.js)
  { const S = lkAt(0, 0, 0, 0, Math.PI / 2), n = LIGHT ? 28 : 56; SKIN.add(STM.white, lkTurn([[0.96, 13.4], [0.96, 14.55], [0.90, 14.62], [0.90, 14.95]], n, 30), S); SKIN.add(STM.steel, lkTurn([[0.90, 14.86], [1.05, 14.90], [1.05, 15.02], [0.76, 15.06], [0.74, 14.9]], n, 24), S); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.26; SKIN.add(STM.dark, lkBoard(0.10, 0.07, 0.10, 0.01), lkAt(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 15.05, 0, 0, a)); } [0.5, 2.6, 4.7].forEach(a => SKIN.add(STM.white, lkBoard(0.30, 0.05, 0.42, 0.02), lkAt(Math.cos(a) * 0.93, Math.sin(a) * 0.93, 15.18, 0, 0, a + Math.PI / 2)));
    STM.tunnel = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU }, vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `varying vec3 vP; ${SP_OUT} void main() { float z = vP.z, ring = smoothstep(0.03, 0.0, abs(fract((z - 13.6) / 0.48) - 0.5) * 0.48), deep = smoothstep(15.0, 13.4, z), r = length(vP.xy); vec3 c = vec3(1.0, 0.86, 0.66) * (0.35 + 0.9 * deep) + vec3(1.0, 0.95, 0.85) * ring * 2.2; if (z < 13.42) c = vec3(1.0, 0.88, 0.70) * (1.5 - 0.7 * r) * (0.75 + 0.25 * step(0.34, abs(vP.x)) + 0.35 * step(0.45, vP.y)); gl_FragColor = spOut(c / sqrt(max(0.5, uExpo)), 1.0); }` });
    SKIN.add(STM.tunnel, lkTurn([[0.74, 13.4], [0.74, 15.0]].reverse(), n, 30), S); SKIN.add(STM.tunnel, new THREE.CircleGeometry(0.75, n), lkAt(0, 0, 13.41)); }
  buildHatch(body);
  { const t = ctex(1024, 150, (c, w, h) => { c.fillStyle = "#0c1a20"; c.fillRect(0, 0, w, h); c.fillStyle = "#8dffd0"; c.font = "800 104px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("COME ABOARD", w / 2, h * 0.54); }), q = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.293), new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU, uT: { value: t } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `varying vec2 vUv; uniform sampler2D uT; ${SP_OUT} void main() { vec3 c = texture2D(uT, vUv).rgb; gl_FragColor = spOut(c * c * 1.6 / sqrt(max(0.5, uExpo)), 1.0); }` })); q.position.set(0, 1.42, 14.92); g.add(q); SKIN.add(STM.dark, lkBoard(2.1, 0.38, 0.06, 0.02), lkAt(0, 1.42, 14.88)); [-0.7, 0.7].forEach(x => rod(STM.steel, [x, 1.25, 14.85], [x * 0.9, 0.8, 14.2], 0.03)); }

  /* the cupola, under the hub: seven windows on the Earth */
  { const r0 = 1.28, r1 = 0.72, y0 = -2.75, y1 = -3.75, N = 6; SKIN.add(STM.white, lkTurn([[r0, y0 - 0.02], [r0 + 0.10, y0 + 0.02], [r0 + 0.10, y0 + 0.42], [1.23, y0 + 0.5]], 24, 30));
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, A = [Math.cos(a) * r0, y0, Math.sin(a) * r0], B = [Math.cos(b) * r0, y0, Math.sin(b) * r0], C = [Math.cos(a) * r1, y1, Math.sin(a) * r1], D = [Math.cos(b) * r1, y1, Math.sin(b) * r1]; rod(STM.white, A, C, 0.075); rod(STM.white, C, D, 0.075); rod(STM.white, A, B, 0.075); SKIN.add(STM.room, lkSheet(1, 1, (u, v) => [0, 1, 2].map(k => (A[k] * (1 - u) + B[k] * u) * (1 - v) + (C[k] * (1 - u) + D[k] * u) * v))); }
    SKIN.add(STM.room, new THREE.CircleGeometry(r1, 6).rotateX(Math.PI / 2), lkAt(0, y1, 0)); }

  /* the truss, above, with its boxes and cable trays */
  { const L = 30, w = 1.1, n = 25, step = L * 2 / n, C = [[w, w], [w, -w], [-w, -w], [-w, w]]; C.forEach(([y, z]) => rod(STM.steel, [-L, T + y, z], [L, T + y, z], 0.085));
    for (let i = 0; i <= n; i++) { const x = -L + i * step; C.forEach(([y, z], k) => { const [y2, z2] = C[(k + 1) % 4]; rod(STM.alloy, [x, T + y, z], [x, T + y2, z2], 0.05); if (i < n) rod(STM.alloy, i % 2 ? [x, T + y, z] : [x, T + y2, z2], i % 2 ? [x + step, T + y2, z2] : [x + step, T + y, z], 0.04); }); }
    const R = seeded(88); for (let i = 0; i < (LIGHT ? 14 : 34); i++) { const x = -27 + R() * 54, side = R() < 0.5; if (Math.abs(Math.abs(x) - 18.5) < 1.6 || Math.abs(Math.abs(x) - 27.5) < 1.6) continue; P.add([STM.white, STM.foil, STM.alloy, STM.dark, STM.white][R() * 5 | 0], lkBoard(0.6 + R() * 1.1, 0.4 + R() * 0.8, 0.4 + R() * 0.6, 0.03), lkAt(x, T + (side ? (R() - 0.5) * 1.2 : 1.2 * (R() < 0.5 ? 1 : -1)), side ? 1.2 * (R() < 0.5 ? 1 : -1) : (R() - 0.5) * 1.2)); }
    P.add(STM.dark, boxGeo(L * 2 - 2, 0.09, 0.42), lkAt(0, T + 0.2, -w - 0.12)); [-0.16, 0.16].forEach(z => P.add(STM.rail, boxGeo(L * 2 - 1, 0.05, 0.05), lkAt(0, T - w - 0.12, z * 4)));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => rod(STM.steel, [x * 1.3, 1.95, z * 0.9], [x * 1.0, T - w, z * w], 0.10)); P.add(STM.white, lkTurn([[0.8, 2.4], [0.8, T - w]], 24, 30)); [-L, L].forEach(x => P.add(STM.white, lkBoard(0.18, 2.6, 2.6, 0.04), lkAt(x, T, 0))); }

  /* radiators, edge on to the way the Sun goes round */
  [-9.6, 9.6].forEach(x => { for (let k = -1; k <= 1; k++) { P.add(STM.ribs, lkBoard(3.0, 0.06, 9.4, 0), lkAt(x + k * 3.2, T - 0.9 - 4.7 * 0.17, 6.2, 0, 0.17)); [-1.35, 1.35].forEach(q => rod(STM.steel, [x + k * 3.2 + q, T - 0.95, 1.5], [x + k * 3.2 + q, T - 2.6, 10.8], 0.045)); } P.add(STM.white, lkBoard(9.4, 0.5, 0.7, 0.05), lkAt(x, T - 0.8, 1.5)); });

  /* a dish to talk to the ground through, and masts */
  { const M = lkAt(-4.4, T + 2.6, 0.4, 0.6, -0.5); P.add(STM.white, lkTurn([[0.02, 0], [0.45, 0.07], [0.85, 0.27], [1.15, 0.52], [1.19, 0.52], [0.88, 0.22], [0.46, 0.0], [0.02, -0.08]], 32, 50), M); [0, 1, 2].forEach(i => { const a = i * 2.094; P.add(STM.steel, new THREE.CylinderGeometry(0.02, 0.02, 1.35, 6), M.clone().multiply(spAim([Math.cos(a) * 0.45, 0.6, Math.sin(a) * 0.45], [-Math.cos(a) * 0.75, 1, -Math.sin(a) * 0.75]))); }); P.add(STM.dark, new THREE.CylinderGeometry(0.12, 0.08, 0.25, 12), M.clone().multiply(lkAt(0, 1.2, 0))); rod(STM.steel, [-4.4, T + 1.1, 0.2], [-4.4, T + 2.6, 0.4], 0.08);
    rod(STM.steel, [6, T + 1.1, 0], [6.4, T + 5.2, 0.5], 0.04); rod(STM.steel, [0, 0, -14.6], [0, 0, -14.6 + 0.01], 0.02); }

  /* a shelf for experiments out in the vacuum, at the end of the GC lab */
  { const x0 = 11.4; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([y, z]) => rod(STM.steel, [x0 - 0.6, y * 0.9, z * 0.9], [x0 + 3.4, y * 1.2, z * 1.2], 0.06)); P.add(STM.alloy, lkBoard(3.2, 0.12, 2.6, 0.02), lkAt(x0 + 1.8, -1.2, 0)); P.add(STM.alloy, lkBoard(3.2, 2.4, 0.12, 0.02), lkAt(x0 + 1.8, 0, 0));
    const R = seeded(5); for (let i = 0; i < 8; i++) P.add([STM.foil, STM.white, STM.dark, STM.alloy][i % 4], lkBoard(0.62, 0.55 + R() * 0.4, 0.5 + R() * 0.3, 0.03), lkAt(x0 + 0.7 + (i % 4) * 0.76, i < 4 ? 0.45 : -0.55, (i % 2 ? 1 : -1) * 0.42)); for (let i = 0; i < 5; i++) P.add(STM.steel, new THREE.CylinderGeometry(0.075, 0.075, 1.5, 14), lkAt(x0 + 0.7 + i * 0.5, 1.55, 0.7)); }

  /* the crew's capsule, in front: a white cone with a black heat shield, and a trunk covered in solar cells */
  { const z = -12.62, M = spAim([0, 0, z], [0, 0, -1]); P.add(STM.steel, lkTurn([[0.78, 0], [0.86, 0], [0.86, 0.35], [0.74, 0.35]], 32, 20), M); P.add(STM.white, lkTurn([[0.78, 0.35], [1.02, 0.75], [1.30, 1.40], [1.72, 2.75], [1.86, 3.25], [1.86, 3.42]], LIGHT ? 24 : 48, 24), M); P.add(STM.tiles, lkTurn([[1.86, 3.42], [1.88, 3.50], [1.84, 3.72]], 48, 20), M); P.add(STM.cells, lkTurn([[1.80, 3.76], [1.80, 5.7]], 40, 20, 0, Math.PI), M); P.add(STM.white, lkTurn([[1.80, 3.76], [1.80, 5.7]], 40, 20, Math.PI, Math.PI * 2), M); P.add(STM.dark, new THREE.CircleGeometry(1.8, 32).rotateX(-Math.PI / 2), M.clone().multiply(lkAt(0, 5.7, 0)));
    [30, 75, 105, 150].forEach(a => { const t = a * Math.PI / 180, y = 1.9, r = 1.455, N = M.clone().multiply(lkAt(Math.cos(t) * r, y, Math.sin(t) * r, -t, 0, -Math.PI / 2 + 0.30)); P.add(STM.steel, lkTurn([[0.19, 0], [0.25, 0], [0.25, 0.04], [0.19, 0.05]], 20, 30), N); P.add(STM.room, new THREE.CircleGeometry(0.19, 20).rotateX(-Math.PI / 2), N.clone().multiply(lkAt(0, 0.03, 0))); });
    [0, 180].forEach(a => { const t = a * Math.PI / 180; for (let k = 0; k < 2; k++) P.add(STM.dark, lkBoard(0.14, 0.62, 0.36, 0.04), M.clone().multiply(lkAt(Math.cos(t) * 1.74, 2.6, (k - 0.5) * 0.7 + Math.sin(t) * 1.74, -t, 0, 0.30))); }); }
  /* a cargo ship, on the far side, with its round solar fans open */
  { const x = -10.82, M = spAim([x, 0, 0], [-1, 0, 0]); P.add(STM.steel, lkTurn([[0.7, 0], [1.0, 0], [1.0, 0.4], [1.5, 0.75], [1.54, 0.95]], 32, 24), M); P.add(STM.hull, lkTurn([[1.54, 0.95], [1.54, 5.0], [1.40, 5.2]], LIGHT ? 24 : 40, 24), M); P.add(STM.foil, lkTurn([[1.40, 5.2], [1.40, 6.3], [1.1, 6.5]], 32, 24), M); P.add(STM.copper, lkTurn([[0.2, 6.5], [0.32, 6.9], [0.55, 7.4], [0.5, 7.4], [0.26, 6.9]], 24, 50), M);
    [-1, 1].forEach(s => { rod(STM.steel, [x - 5.8, 0, s * 1.4], [x - 5.8, 0, s * 2.4], 0.06); const fan = new THREE.CircleGeometry(1.85, 30), u = fan.attributes.uv, q = fan.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i), q.getY(i)); P.add(STM.cells, fan, lkAt(x - 5.8, 0, s * 4.2, 0, -0.9)); P.add(STM.steel, new THREE.TorusGeometry(1.85, 0.05, 6, 40), lkAt(x - 5.8, 0, s * 4.2, 0, -0.9)); }); }

  P.build(g).forEach(m => { m.userData.cull = true; }); SKIN.build(body).forEach(m => { m.userData.cull = true; });

  /* the wings, each on its own gimbal */
  { const W = new LibParts(), blanket = lkSheet(1, 1, (u, v) => [(u - 0.5) * 3.5, (v - 0.5) * 14.6, 0], 3.5, 14.6), put = (m, q, M) => W.add(m, q, M), bar = (m, a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); W.add(m, new THREE.CylinderGeometry(r, r, L, 6, 1).translate(0, L / 2, 0), spAim(a, d)); };
    [-1, 1].forEach(s => {
      [-2.0, 2.0].forEach(x => { put(STM.cells, blanket.clone(), lkAt(x, s * 9.6, 0)); put(STM.white, lkBoard(3.6, 0.34, 0.30, 0.03), lkAt(x, s * 2.15, 0)); put(STM.alloy, lkBoard(3.6, 0.16, 0.16, 0.02), lkAt(x, s * 17.0, 0)); [-1.76, 1.76].forEach(e => bar(STM.steel, [x + e, s * 2.2, 0], [x + e, s * 17.0, 0], 0.014)); });
      const n = LIGHT ? 8 : 18, c = [0, 1, 2].map(i => [Math.cos(i * 2.094) * 0.2, Math.sin(i * 2.094) * 0.2]); c.forEach(([x, z]) => bar(STM.steel, [x, s * 1.5, z], [x, s * 17.2, z], 0.022)); for (let i = 0; i < n; i++) { const y = 1.6 + i / n * 15.4, y2 = 1.6 + (i + 1) / n * 15.4; c.forEach(([x, z], k) => { const e = c[(k + 1) % 3]; bar(STM.steel, [x, s * y, z], [e[0], s * y2, e[1]], 0.013); }); } put(STM.white, lkTurn([[0.42, 0], [0.42, 1.1], [0.30, 1.5]], 20, 30), lkAt(0, s > 0 ? 0.7 : -0.7, 0, 0, s > 0 ? 0 : Math.PI));
      bar(STM.white, [-3.8, s * 2.15, -0.1], [3.8, s * 2.15, -0.1], 0.08); });
    put(STM.alloy, lkTurn([[1.25, -0.7], [1.45, -0.6], [1.45, 0.6], [1.25, 0.7]], 32, 20), lkAt(0, 0, 0, 0, 0, Math.PI / 2));
    const at = [-27.5, -18.5, 18.5, 27.5].map(x => { const w = new THREE.Group(); w.position.set(x, T, 0); g.add(w); STN.wings.push(w); return w; }); W.build(at).forEach(m => { m.userData.cull = true; });
    [-27.5, -18.5, 18.5, 27.5].forEach((x, i) => [-1, 1].forEach(s => [-2, 2].forEach(k => { const c = { a: new THREE.Vector3(), b: new THREE.Vector3(), r: 1.5, wing: i, k: [k, s * 3.4, 0], q: [k, s * 15.6, 0] }; SPX.solid.push(c); }))); }

  /* the arm, folded over the LC·MS lab, moving a sample canister about */
  { const arm = STN.arm = new THREE.Group(); arm.position.set(3.0, T + 1.1, -0.6); g.add(arm); const J = STN.joints = []; let top = arm; [[0, 5.6], [0, 5.6], [0, 1.0]].forEach(([, L], i) => { const j = new THREE.Group(); top.add(j); J.push(j); const Q = new LibParts(); Q.add(STM.dark, new THREE.CylinderGeometry(0.30, 0.30, 0.7, 20).rotateZ(Math.PI / 2)); Q.add(STM.white, lkTurn([[0.17, 0.1], [0.20, 0.3], [0.17, 0.6], [0.17, L - 0.5], [0.20, L - 0.25], [0.17, L]], 20, 30)); if (i < 2) { Q.add(STM.steel, lkTurn([[0.18, L / 2 - 0.06], [0.215, L / 2 - 0.03], [0.215, L / 2 + 0.03], [0.18, L / 2 + 0.06]], 20, 30)); [0.3, 0.7].forEach(k => Q.add(STM.rail, boxGeo(0.05, 0.6, 0.05), lkAt(0.24, L * k, 0))); } else { Q.add(STM.steel, new THREE.CylinderGeometry(0.26, 0.20, 0.4, 20), lkAt(0, L + 0.1, 0)); Q.add(STM.foil, lkTurn([[0.05, L + 0.3], [0.55, L + 0.34], [0.60, L + 0.5], [0.60, L + 1.7], [0.52, L + 1.85], [0.05, L + 1.9]], 28, 40)); [0.6, 1.5].forEach(k => Q.add(STM.steel, lkTurn([[0.60, L + k], [0.64, L + k + 0.02], [0.64, L + k + 0.10], [0.60, L + k + 0.12]], 28, 30))); } Q.build(j).forEach(m => { m.userData.cull = true; }); const next = new THREE.Group(); next.position.y = L; j.add(next); top = next; }); }

  /* lamps: red to port, green to starboard, a white strobe; and floodlights that come on at night */
  const dot = spaceGlowTex([[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,0.65)"], [0.5, "rgba(255,255,255,0.12)"], [1, "rgba(255,255,255,0)"]]);
  STN.lamps = [[-30.2, T + 1.3, 0, 0xff2a20, 0], [30.2, T + 1.3, 0, 0x2aff5a, 0], [0, 2.9, 13.6, 0xffffff, 1], [-4.4, T + 4.1, 0.6, 0xff4030, 2], [6.4, T + 5.3, 0.5, 0xff4030, 2]].map(([x, y, z, c, kind]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(c).multiplyScalar(6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.position.set(x, y, z); s.scale.setScalar(1.5); g.add(s); return { s, kind }; });
  const floods = [[-7, T - 1.4, 2.6], [7, T - 1.4, 2.6], [3.4, T - 1.4, -6], [-3.4, T - 1.4, -6], [0, -4.4, 6]]; floods.forEach(([x, y, z], i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(1, 0.86, 0.66).multiplyScalar(3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.position.set(x, y, z); s.scale.setScalar(1.1); g.add(s); STN.lamps.push({ s, kind: 3 }); SPL.uFloods.value[i].set(x + STN.at.x, y + STN.at.y, z + STN.at.z, 1); });

  /* what the robot bumps into */
  const S = STN.at, hit = (a, b, r) => SPX.solid.push({ a: new THREE.Vector3(...a).add(S), b: new THREE.Vector3(...b).add(S), r }); hit([0, 0, -12.2], [0, 0, 12.4], 2.35); hit([-17.6, 0, 0], [10.6, 0, 0], 2.35); hit([12, 0, 0], [15, 0, 0], 1.6); hit([0, 0, -13], [0, 0, -18.8], 1.9); hit([0, -2, 0], [0, -3.4, 0], 1.3); hit([-30, T, 0], [30, T, 0], 1.6); hit([0, 2, 0], [0, 4.6, 0], 1.4); [-1, 1].forEach(s => [-1, 0, 1].forEach(k => hit([s * 9.6 + k * 3.2, T - 1, 2], [s * 9.6 + k * 3.2, T - 2.5, 10.6], 1.5)));
  SPX.near.push({ c: S.clone().add(new THREE.Vector3(0, 2, 20)), r: 26, say: "KOGASON-1. Its wings turn to follow the Sun" }, { c: S.clone().add(new THREE.Vector3(0, -6, 0)), r: 7, say: "The cupola: seven windows on the Earth" });
  const v = new THREE.Vector3(); STN.pose = [0.5, 0.9, -1.6, 0.3];
  SPX.tick.push((dt, time) => {
    const s = ORB.sun, a = Math.atan2(-s.y, s.z), b = Math.asin(Math.max(-1, Math.min(1, s.x))); STN.wings.forEach(w => { w.rotation.set(a, b, 0); w.updateMatrixWorld(); });
    SPX.solid.forEach(c => { if (c.wing == null) return; const m = STN.wings[c.wing].matrixWorld; c.a.set(...c.k).applyMatrix4(m); c.b.set(...c.q).applyMatrix4(m); });
    const t = time * 0.12, J = STN.joints; J[0].rotation.set(-0.62 + 0.14 * Math.sin(t), -0.15 + 0.35 * Math.sin(t * 0.7), 0, "YXZ"); J[1].rotation.x = -1.05 + 0.22 * Math.sin(t * 1.3 + 1); J[2].rotation.x = -0.9 + 0.3 * Math.sin(t * 0.9 + 2);
    const dark = SPL.uLamps.value, k = 1 / SPACEFIN.expo; STN.lamps.forEach(({ s, kind }) => { const on = kind === 0 ? 0.8 : kind === 1 ? (time % 1.7 < 0.09 ? 1.6 : 0) : kind === 2 ? (time % 2.4 < 0.16 ? 1 : 0.05) : dark * 0.9; s.visible = on > 0.02; s.material.opacity = Math.min(1, on * 0.6 * k); });
  });
  // the shadows cover whichever is nearer: the station, or where the robot has got to
  SPX.shadeAt = at => { const d = v.copy(at).sub(S).length(); if (d < 70) at.lerp(S, 1 - Math.max(0, (d - 40) / 30)); };
}
// whether lettering that runs along the module has to be turned round to read the right way up
const STN_FLIP = (out, along, up) => up.clone().cross(out).dot(along) < 0;
function spaceGlowTex(stops) { return ctex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, w, w); }); }
