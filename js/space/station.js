/* js/space/station.js — KOGASON-1, a laboratory in orbit. The station itself is a model made in Blender, Lagrange Mk II
   (tools/station has what turns the .blend into the files loaded here, and how to do it again after changing the model). It
   comes as a few meshes, one for each thing that moves: a wheel of living quarters that turns fast enough to feel the Moon's
   gravity in it, solar wings that follow the Sun, and an arm. Each corner says what it's made of and how shaded it is. What
   isn't in the model is added here: the way in, underneath; a cargo ship at one side and a shelf for experiments at the
   other, because rooms inside lead to them; its lamps; and what the robot bumps into.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const STN = { at: new THREE.Vector3(0, 0, -60), g: null, wings: [], lamps: [],
  dock: { z: 6.1, y: 11.35 },   // the way in is a port under the arm that points along z. In its own metres it opens along z, the ring at 15: that's this far along, and this high
  spin: 0.241,                  // the wheel, in radians a second. Its floor is 27.9 m out, so that's 1.62 m/s², the Moon's gravity, from 2.3 turns a minute
  // round windows in the labs (js/space/windows.js makes them): [which side (C overhead, F underneath), how far from the middle of the hub]
  windows: { home: [["C", 8.72], ["C", 11.87], ["F", 6.62]], lcms: [["C", 4.445], ["F", 7.595], ["C", 10.745]], ic: [["C", 4.595], ["F", 7.745]], gc: [["C", 4.595], ["F", 6.695]] } };
const _U3 = new THREE.Vector3(0, 1, 0);
// a matrix that stands something made along y at a point, pointing along a direction
const spAim = (p, d, s) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromUnitVectors(_U3, new THREE.Vector3(...d).normalize()), new THREE.Vector3(s || 1, s || 1, s || 1));

/* ---------- the model ---------- */
const STN_CDN = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/";
async function stationUnzip(b) {   // (some servers have already unzipped it on the way)
  const h = new Uint8Array(b, 0, 2); if (h[0] !== 0x1f || h[1] !== 0x8b) return b;
  if (typeof DecompressionStream === "function") return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  await loadRoomScript(STN_CDN + "libs/fflate.min.js"); return fflate.gunzipSync(new Uint8Array(b)).buffer;
}
async function stationLoad() {
  if (STN.model) return; const got = f => fetch("assets/space/" + f).then(r => { if (!r.ok) throw new Error("Could not load the station"); return r; }), level = QUALITY === "high" ? "high" : LIGHT ? "light" : "medium";
  const [about, file] = await Promise.all([got("station.json").then(r => r.json()), got(`station-${level}.glb.gz`).then(r => r.arrayBuffer()), loadRoomScript(STN_CDN + "loaders/GLTFLoader.js"), loadRoomScript(STN_CDN + "libs/meshopt_decoder.js")]), glb = await stationUnzip(file);
  const from = new THREE.GLTFLoader(); from.setMeshoptDecoder(MeshoptDecoder); const { scene: S } = await new Promise((ok, no) => from.parse(glb, "", ok, no)), parts = {}; S.updateMatrixWorld(true);
  S.traverse(o => { if (!o.isMesh) return; let n = o; while (n.parent && n.parent !== S) n = n.parent; parts[n.name] = { geo: o.geometry, fit: o.matrixWorld.clone() }; }); STN.model = { about, parts };
}

/* ---------- what it's made of ---------- */
// the model's own materials, all in one: aMade says which (red), how much of the sky the corner sees (green), gives each piece a number of its own (blue) and has the light on it from the station's own windows and lamps (alpha)
const HULL_KIND = { "Gold multilayer insulation": 3, "Kapton / dark amber": 3, "Nextel / insulated hull": 4 };   // (1 mottled, 2 solar cells, 3 crumpled foil, 4 quilted cloth)
function hullMaterial(fit) {
  const L = STN.model.about.palette, n = L.length, look = L.map(p => new THREE.Vector4(...(p.glow || p.color), p.metal || 0)), wear = L.map(p => new THREE.Vector4(...(p.rough || [1, 1]), p.glow ? 0 : p.name.startsWith("Gallium") ? 2 : HULL_KIND[p.name] || (p.mottled ? 1 : 0), p.power || 0));
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide }); m.extensions = { derivatives: true };
  // (light from all round, the Earth's and the lamps', doesn't get into the corners. Nor does quite all of the Sun's: it's a lot softer than that, close to)
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <aomap_fragment>", "{ float seen = vMade.x; reflectedLight.indirectDiffuse *= seen; reflectedLight.indirectSpecular *= mix(0.25, 1.0, seen); reflectedLight.directDiffuse *= mix(0.72, 1.0, seen); reflectedLight.directSpecular *= mix(0.5, 1.0, seen); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.80, 0.56) * vMade.z * vMade.z * 10.0 * uLamps; }"); };
  return spLit(m, { key: "station" + n, uniforms: { uNoise: SPU.uNoise, uExpo: SPU.uExpo, uPal: { value: look }, uWear: { value: wear }, uFit: { value: fit } },
    vertex: [`attribute vec4 aMade; uniform vec4 uPal[${n}], uWear[${n}]; uniform mat4 uFit; varying vec4 vPal, vWear; varying vec3 vAt, vFace; varying vec3 vMade;`, "int iM = int(aMade.x * 255.0 + 0.5); vPal = uPal[iM]; vWear = uWear[iM]; vMade = aMade.yzw; vAt = (uFit * vec4(position, 1.0)).xyz; vFace = normal;"],
    head: `varying vec4 vPal, vWear; varying vec3 vAt, vFace; varying vec3 vMade; uniform sampler2D uNoise; uniform float uExpo; ${SP_HASH}`,
    main: `{ vec3 w = abs(vFace); vec2 q = w.x > max(w.y, w.z) ? vAt.zy : w.y > w.z ? vAt.xz : vAt.xy; q += vMade.y * 7.0; float fw = max(length(dFdx(vAt)), length(dFdy(vAt))) * 0.7, kind = floor(vWear.z + 0.5), high = 0.0; vec3 col = vPal.rgb; roughnessFactor = 0.6; metalnessFactor = 0.0;
      if (vWear.w > 0.0) { totalEmissiveRadiance += vPal.rgb * vWear.w * (vWear.w > 10.0 ? 0.30 * (0.25 + 0.75 * uLamps) : 0.30 * (0.55 + 0.6 * vMade.y)) / max(0.4, uExpo); col = vec3(0.02); }
      else { vec4 a = texture2D(uNoise, q * 0.21), b = texture2D(uNoise, q * 1.7 + 0.3); float n = smoothstep(0.24, 0.74, a.r * 0.7 + b.g * 0.3), near = smoothstep(0.03, 0.006, fw); roughnessFactor = mix(vWear.x, vWear.y, mix(0.5, b.r, 0.8)); metalnessFactor = vPal.a;
        if (kind > 0.5 && kind < 1.5 || kind > 3.5) { col *= mix(0.72, 1.06, n) * (0.90 + 0.18 * vMade.y); high = 0.004 * b.b * near; }
        if (kind > 3.5) { vec2 k = abs(fract(q / 0.42) - 0.5) * 0.42; float seam = 1.0 - smoothstep(0.0, 0.012 + fw, 0.21 - max(k.x, k.y)); col *= 1.0 - 0.20 * seam * near; high = (0.02 * (1.0 - pow(max(k.x, k.y) / 0.21, 6.0)) + 0.005 * b.b) * near; }
        if (kind > 2.5 && kind < 3.5) { vec4 c = texture2D(uNoise, q * 0.9), e = texture2D(uNoise, q * 2.7 + 0.2); col *= 0.8 + 0.4 * c.g; high = (0.050 * abs(c.r - 0.5) + 0.016 * abs(e.g - 0.5)) * smoothstep(0.06, 0.01, fw); }
        if (kind > 1.5 && kind < 2.5) { vec2 c = vAt.xz / 0.16, f = abs(fract(c) - 0.5); float line = smoothstep(0.5 - max(0.035, fw * 5.0), 0.5, max(f.x, f.y)) * min(1.0, 0.012 / max(fw, 0.001) + 0.15); col *= 0.75 + 0.6 * sh1(floor(c)); col = mix(col, vec3(0.34, 0.35, 0.37), line * 0.45); } }
      diffuseColor.rgb = col; vec3 vp = - vViewPosition, dx = dFdx(vp), dy = dFdy(vp), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 nn = abs(dt) * normal - sign(dt) * (dFdx(high) * r1 + dFdy(high) * r2); float l2 = dot(nn, nn); if (l2 > 1e-32 && l2 < 1e8) normal = nn * inversesqrt(l2); }` });
}
// what's been added to it. At q (metres along and across the surface) each sets col, rough, metal and high (its height, in metres, for the light to catch)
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
  Object.assign(STM, { hull: spMade("hull"), foil: spMade("foil"), cells: spMade("cells"), steel: plain("#c3c8ce", 0.34, 0.9), alloy: plain("#a9afb6", 0.5, 0.75), white: plain("#e6e8ea", 0.5, 0), dark: plain("#23272d", 0.55, 0.4), rail: plain("#e0b23c", 0.45, 0.3), copper: plain("#b06a34", 0.35, 0.9) });
  STM.tunnel = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU }, vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `varying vec3 vP; ${SP_OUT} void main() { float z = vP.z, ring = smoothstep(0.03, 0.0, abs(fract((z - 13.82) / 0.44) - 0.5) * 0.48), deep = smoothstep(15.0, 13.7, z), r = length(vP.xy); vec3 c = vec3(1.0, 0.86, 0.66) * (0.35 + 0.9 * deep) + vec3(1.0, 0.95, 0.85) * ring * 2.2; if (z < 13.72) c = vec3(1.0, 0.88, 0.70) * (1.5 - 0.7 * r) * (0.75 + 0.25 * step(0.34, abs(vP.x)) + 0.35 * step(0.45, vP.y)); gl_FragColor = spOut(c / sqrt(max(0.5, uExpo)), 1.0); }` });
}

/* ---------- its parts ---------- */
function buildHatch(parent) {
  const at = { uHatchAt: { value: new THREE.Vector3(STN.at.x, 0, STN.at.z + STN.dock.z) } }, cut = "{ vec3 hP = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz - uHatchAt; if (length(hP.xz) > 0.742) discard; }", made = (hex, rough, metal) => spLit(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness: rough, metalness: metal }), { key: "hatch", uniforms: at, head: "uniform vec3 uHatchAt;", main: cut });
  const white = made("#e3e6e8", 0.5, 0), dark = made("#23272d", 0.55, 0.4), gold = made("#e0b23c", 0.45, 0.3), steel = made("#c3c8ce", 0.34, 0.9), lit = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU, ...at }, vertexShader: "varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `varying vec3 vP; uniform vec3 uHatchAt; ${SP_OUT} void main() { if (length(vP.xz - uHatchAt.xz) > 0.742) discard; gl_FragColor = spOut(vec3(1.0, 0.86, 0.62) * 1.7 / sqrt(max(0.5, uExpo)), 1.0); }` });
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
// the port they're in, underneath the arm that points along z. It's made opening along z, as the docking room inside does, then turned to face down
function buildPort(parent) {
  const D = STN.dock, g = STN.port = new THREE.Group(), P = new LibParts(), S = lkAt(0, 0, 0, 0, Math.PI / 2), n = LIGHT ? 28 : 56;
  g.position.set(0, D.y, D.z); g.rotation.x = Math.PI / 2; parent.add(g);
  // a collar that meets the hull, bolts round its foot, the ring, twelve latches and three petals that line a ship up
  P.add(STM.white, lkTurn([[1.34, 13.05], [1.34, 13.80], [1.18, 13.98], [0.98, 14.06], [0.96, 14.55], [0.90, 14.62], [0.90, 14.95]], n, 30), S); P.add(STM.rail, lkTurn([[1.345, 13.70], [1.365, 13.71], [1.365, 13.77], [1.345, 13.78]], n, 20), S); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; P.add(STM.steel, new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6).rotateX(Math.PI / 2), lkAt(Math.cos(a) * 1.10, Math.sin(a) * 1.10, 14.03)); }
  P.add(STM.steel, lkTurn([[0.90, 14.86], [1.05, 14.90], [1.05, 15.02], [0.76, 15.06], [0.74, 14.9]], n, 24), S); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.26; P.add(STM.dark, lkBoard(0.10, 0.07, 0.10, 0.01), lkAt(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 15.05, 0, 0, a)); } [0.5, 2.6, 4.7].forEach(a => P.add(STM.white, lkBoard(0.30, 0.05, 0.42, 0.02), lkAt(Math.cos(a) * 0.93, Math.sin(a) * 0.93, 15.18, 0, 0, a + Math.PI / 2)));
  P.add(STM.tunnel, lkTurn([[0.74, 13.7], [0.74, 15.0]].reverse(), n, 30), S); P.add(STM.tunnel, new THREE.CircleGeometry(0.75, n), lkAt(0, 0, 13.71));
  P.build(g); buildHatch(g);
  // a sign on the pole in front, leaning back so it can be read from below too: the way in is under and behind it
  { const t = ctex(1024, 150, (c, w, h) => { c.fillStyle = "#0c1a20"; c.fillRect(0, 0, w, h); c.fillStyle = "#8dffd0"; c.font = "800 92px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("COME ABOARD", w / 2, h * 0.54, w * 0.74); [0.07, 0.93].forEach(x => { c.beginPath(); c.moveTo(w * x - 34, 46); c.lineTo(w * x + 34, 46); c.lineTo(w * x, 108); c.fill(); }); }), M = lkAt(0, -4.55, 9.66, 0.42), Q = new LibParts(), q = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.44), new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU, uT: { value: t } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `varying vec2 vUv; uniform sampler2D uT; ${SP_OUT} void main() { vec3 c = texture2D(uT, vUv).rgb; gl_FragColor = spOut(c * c * 1.6 / sqrt(max(0.5, uExpo)), 1.0); }` })); q.applyMatrix4(M.clone().multiply(lkAt(0, 0, 0.036))); parent.add(q);
    Q.add(STM.dark, lkBoard(3.12, 0.56, 0.06, 0.02), M); [-0.13, 0.13].forEach(y => { Q.add(STM.steel, new THREE.CylinderGeometry(0.17, 0.17, 0.07, 16), lkAt(0, -4.55 + y, 9.28)); Q.add(STM.steel, lkBoard(0.10, 0.05, 0.34, 0.01), lkAt(0, -4.55 + y, 9.47)); }); Q.build(parent); }
}
function buildStation(parent) {
  stationMaterials(); const g = STN.g = new THREE.Group(), { about, parts } = STN.model, J = about.joints, S = STN.at; g.position.copy(S); parent.add(g);
  const group = (p, at) => { const q = new THREE.Group(); q.position.set(...at); p.add(q); return q; }, skin = (p, name, side) => { const { geo, fit } = parts[name], m = hullMaterial(fit), q = new THREE.Mesh(geo, m); geo.setAttribute("aMade", geo.attributes.color); geo.deleteAttribute("color"); if (side) m.side = side; q.matrixAutoUpdate = false; q.matrix.copy(fit); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
  // the arms round the hub wrap the rooms you go into, so they aren't drawn when you're inside them. Nor is what hangs under the hub, where the rooms have their cupola (js/space/aboard.js)
  const body = STN.body = group(g, [0, 0, 0]), nose = STN.nose = group(g, [0, 0, 0]), wheel = STN.wheel = group(g, J.wheel), arm = STN.arm = group(g, J.arm), fore = STN.fore = group(arm, J.forearm.map((v, i) => v - J.arm[i]));
  skin(body, "hull", THREE.FrontSide); skin(nose, "nose"); skin(g, "frame"); skin(wheel, "wheel"); skin(arm, "arm"); skin(fore, "forearm");
  // the wings: one pair, drawn where each of the four goes
  STN.wings = about.wings.map(at => group(g, at)); const { geo, fit } = parts.wing, wings = new THREE.InstancedMesh(geo, hullMaterial(fit), STN.wings.length), wm = new THREE.Matrix4(); geo.setAttribute("aMade", geo.attributes.color); geo.deleteAttribute("color"); wings.castShadow = wings.receiveShadow = true; wings.frustumCulled = false; wings.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(wings);
  buildPort(body);

  const P = new LibParts(), rod = (m, a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); P.add(m, new THREE.CylinderGeometry(r, r, L, LIGHT ? 6 : 8, 1).translate(0, L / 2, 0), spAim(a, d)); };
  /* a shelf for experiments out in the vacuum, at the end of the GC lab: there are windows on it inside */
  { const x0 = 11.4; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([y, z]) => rod(STM.steel, [x0 - 0.6, y * 0.9, z * 0.9], [x0 + 3.4, y * 1.2, z * 1.2], 0.06)); P.add(STM.alloy, lkBoard(3.2, 0.12, 2.6, 0.02), lkAt(x0 + 1.8, -1.2, 0)); P.add(STM.alloy, lkBoard(3.2, 2.4, 0.12, 0.02), lkAt(x0 + 1.8, 0, 0));
    const R = seeded(5); for (let i = 0; i < 8; i++) P.add([STM.foil, STM.white, STM.dark, STM.alloy][i % 4], lkBoard(0.62, 0.55 + R() * 0.4, 0.5 + R() * 0.3, 0.03), lkAt(x0 + 0.7 + (i % 4) * 0.76, i < 4 ? 0.45 : -0.55, (i % 2 ? 1 : -1) * 0.42)); for (let i = 0; i < 5; i++) P.add(STM.steel, new THREE.CylinderGeometry(0.075, 0.075, 1.5, 14), lkAt(x0 + 0.7 + i * 0.5, 1.55, 0.7)); }
  /* a cargo ship at the end of the ion chromatography lab, with its round solar fans open. Inside, you can go into it */
  { const x = -10.35, M = spAim([x, 0, 0], [-1, 0, 0]); P.add(STM.steel, lkTurn([[0.7, 0], [1.0, 0], [1.0, 0.4], [1.5, 0.75], [1.54, 0.95]], 32, 24), M); P.add(STM.hull, lkTurn([[1.54, 0.95], [1.54, 5.0], [1.40, 5.2]], LIGHT ? 24 : 40, 24), M); P.add(STM.foil, lkTurn([[1.40, 5.2], [1.40, 6.3], [1.1, 6.5]], 32, 24), M); P.add(STM.copper, lkTurn([[0.2, 6.5], [0.32, 6.9], [0.55, 7.4], [0.5, 7.4], [0.26, 6.9]], 24, 50), M);
    [-1, 1].forEach(s => { rod(STM.steel, [x - 5.8, 0, s * 1.4], [x - 5.8, 0, s * 2.4], 0.06); const fan = new THREE.CircleGeometry(1.85, 30), u = fan.attributes.uv, q = fan.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i), q.getY(i)); P.add(STM.cells, fan, lkAt(x - 5.8, 0, s * 4.2, 0, -0.9)); P.add(STM.steel, new THREE.TorusGeometry(1.85, 0.05, 6, 40), lkAt(x - 5.8, 0, s * 4.2, 0, -0.9)); }); }
  P.build(g);

  /* lamps, where the model has them: red ones that blink, and floodlights that come on at night. A white strobe by the way in */
  const dot = spaceGlowTex([[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,0.65)"], [0.5, "rgba(255,255,255,0.12)"], [1, "rgba(255,255,255,0)"]]), at = { wheel, nose, frame: g, hull: body };
  const lamp = (p, [x, y, z], c, kind, size, late) => { if (!SPACEFIN.ok) c.multiplyScalar(1 / Math.max(c.r, c.g, c.b)); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.position.set(x, y, z); s.scale.setScalar(size); p.add(s); STN.lamps.push({ s, kind, late }); };
  about.lamps.forEach(l => { const red = l.kind === "navigation"; lamp(typeof l.on === "number" ? STN.wings[l.on] : at[l.on] || g, l.at, red ? new THREE.Color(6, 0.6, 0.35) : new THREE.Color(1.9, 2.6, 3), red ? 2 : 3, red ? 1.7 : 1.3, l.on === "wheel" ? 0 : 1.2); });
  lamp(body, [0, -2.9, STN.dock.z + 2.3], new THREE.Color(6, 6, 6), 1, 1.2, 0);
  // five of them light what's round them: the two on their masts, one over the way in, and two up by the truss
  [[0, -7.55, 9.28, 2.2], [0, -7.55, -9.28, 2.2], [0, -4.6, 8.1, 1], [5.5, 18.2, 5.5, 4], [-5.5, 18.2, -5.5, 4]].forEach(([x, y, z, w], i) => SPL.uFloods.value[i].set(x + S.x, y + S.y, z + S.z, w));

  /* what the robot bumps into: capsules, from one point to another, so thick. Those with a part turn with it */
  const v3 = a => new THREE.Vector3(...a), hit = (a, b, r) => SPX.solid.push({ a: v3(a).add(S), b: v3(b).add(S), r }), turn = (part, k, q, r) => SPX.solid.push({ a: new THREE.Vector3(), b: new THREE.Vector3(), r, part, k: v3(k), q: v3(q) });
  hit([0, 1.6, 0], [0, 6, 0], 3.2); hit([0, 9.4, 0], [0, 10.8, 0], 5.0); hit([0, 14, 0], [0, 25, 0], 2.7); hit([0, 27, 0], [0, 29.4, 0], 3.7); hit([0, -2, 0], [0, -11.2, 0], 2.75);   // the core, from the hub up to the engines, and down to the cupola
  hit([0, 0, -9.6], [0, 0, 9.6], 2.3); hit([-8.4, 0, 0], [8.4, 0, 0], 2.05); hit([-10.5, 0, 0], [-16.4, 0, 0], 1.6); hit([12.4, 0, 0], [13.6, 0, 0], 1.7);   // its arms, the cargo ship and the shelf
  hit([0, -2.6, 9.28], [0, -3.2, 9.28], 1.1); hit([0, -3.4, 9.28], [0, -7.5, 9.28], 0.25); hit([0, -2.6, -9.28], [0, -7.5, -9.28], 0.9); hit([0, -2.4, -11.2], [0, -8.6, -11.2], 1.65); [-1, 1].forEach(s => { hit([s * 7, -2, 0], [s * 7, -5, 0], 0.8); hit([s * 7.4, -6.1, -0.6], [s * 7.4, -6.1, 1.6], 1.8); hit([s * 3, -9, 0], [s * 4.9, -14.6, 0], 0.2); hit([0, -9, s * 3], [0, -14.6, s * 4.9], 0.2); });   // masts, telescope, dishes, aerials
  hit([0, 21.1, -39.6], [0, 21.1, 39.6], 1.6); [-1, 1].forEach(s => { for (let i = 0; i < 7; i++) hit([-7.2, 23.9, s * (2 + i * 2.8)], [7.2, 23.9, s * (2 + i * 2.8)], 1.3); hit([0, 20.9, s * 16], [s * -12.6, 20.9, s * 16], 0.4); });   // the truss, its radiators and booms
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, b = (i + 1) / 24 * Math.PI * 2; hit([Math.cos(a) * 24.6, 10.14, Math.sin(a) * 24.6], [Math.cos(b) * 24.6, 10.14, Math.sin(b) * 24.6], 3.2); }   // the wheel's rim
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; turn(wheel, [Math.cos(a) * 5, 0, Math.sin(a) * 5], [Math.cos(a) * 21, 0, Math.sin(a) * 21], 1.25); }
  STN.wings.forEach(w => [-1, 1].forEach(s => [-2.8, 0, 2.8].forEach(k => turn(w, [s * 2.4, 0, k], [s * 19.4, 0, k], 1.4)))); turn(arm, [0, 0, 0], J.forearm.map((v, i) => v - J.arm[i]), 0.6); turn(fore, [0, 0, 0], [3.6, -6.0, -2.2], 0.6);
  const moving = SPX.solid.filter(c => c.part);
  SPX.near.push({ c: v3([0, -4, 24]).add(S), r: 26, say: "KOGASON-1. The way in is underneath, by the sign" }, { c: v3([0, 10, 27]).add(S), r: 13, say: "The wheel turns 2.3 times a minute, enough to feel the Moon's gravity inside" }, { c: v3([0, 21, 36]).add(S), r: 14, say: "The solar wings turn to follow the Sun" }, { c: v3([0, -17, 0]).add(S), r: 8, say: "The observation cupola, looking straight down at the Earth" });

  const v = new THREE.Vector3();
  SPX.tick.push((dt, time) => {
    const s = ORB.sun, a = Math.atan2(s.z, s.y), t = time * 0.12; wheel.rotation.y = -(time * STN.spin) % (Math.PI * 2); STN.wings.forEach((w, i) => { w.rotation.x = a; w.updateMatrix(); wings.setMatrixAt(i, wm.multiplyMatrices(w.matrix, fit)); }); wings.instanceMatrix.needsUpdate = true;
    arm.rotation.y = -0.14 - 0.22 * Math.sin(t); fore.rotation.y = 0.30 * Math.sin(t * 1.3 + 1);
    g.updateMatrixWorld(); moving.forEach(c => { c.a.copy(c.k).applyMatrix4(c.part.matrixWorld); c.b.copy(c.q).applyMatrix4(c.part.matrixWorld); });
    const dark = SPL.uLamps.value, k = SPACEFIN.ok ? 0.6 / SPACEFIN.expo : 0.9; STN.lamps.forEach(({ s, kind, late }) => { const on = kind === 1 ? (time % 1.7 < 0.09 ? 1.6 : 0) : kind === 2 ? ((time + late) % 2.4 < 0.22 ? 1 : 0.06) : dark * 0.9; s.visible = on > 0.02; s.material.opacity = Math.min(1, on * k); });
  });
  // the shadows cover whichever is nearer: the station, or where the robot has got to
  SPX.shadeAt = at => { const d = v.copy(at).sub(S).length(); if (d < 80) at.lerp(v.copy(S).setY(S.y + 8), 1 - Math.max(0, (d - 50) / 30)); };
}
function spaceGlowTex(stops) { return ctex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, w, w); }); }
