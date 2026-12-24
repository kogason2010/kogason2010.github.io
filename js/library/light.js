/* js/library/light.js — The light in the library. Sunlight comes in low through the high windows and is cut by their bars
   (real shadows, from js/core/shadows.js). Everything softer (the sky in the windows, the ring of lamps, the lamps on the
   bookcases and desks, and what bounces off the walls, floor and dome) is worked out once by js/library/bake.js and read
   from three small textures by every material. The reading lamps are added on top, exactly: from any point it's simple to
   tell which lamp is nearest, because the desks stand in a ring. Polished things reflect the room itself, from a picture
   taken in the middle of it.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LIB_ON = renderer.capabilities.isWebGL2;   // (older browsers get plain lamps instead)
const LIB_AIR = { R: 18.4, H: 25, N: LIGHT ? [36, 48, 7] : [52, 68, 10], done: false, ms: 0, job: null };
const LIB_SUN = new THREE.Vector3(0.70, 0.50, -0.70).normalize(), LIB_MOON = new THREE.Vector3(-0.72, 0.52, -0.66).normalize();   // where they stand: the same sides of the building as outside, a little higher
const LIB_DAY = { sky: [12.5, 15.7, 20], ring: [9.5, 6.6, 3.7], shelf: [38, 25.5, 13.5], desk: [5.5, 3.7, 1.9], lamp: [4.0, 2.7, 1.35], sun: [10.5, 7.4, 4.2], bounce: [9.0, 6.4, 3.8], floor: [0.050, 0.046, 0.040], expo: 0.95 };
const LIB_NIGHT = { sky: [0.5, 0.85, 1.7], ring: [10.5, 7.0, 3.5], shelf: [38, 24, 11.5], desk: [8, 5.2, 2.4], lamp: [6.5, 4.3, 2.0], sun: [0.5, 0.8, 1.6], bounce: [0.14, 0.24, 0.45], floor: [0.012, 0.014, 0.022], expo: 1.1 };
const LBU = {   // shared by every material in the library
  uAir: { value: null }, uTop: { value: new THREE.Vector4(1, 1, 1, 1) }, uDirA: { value: null }, uDirB: { value: null }, uReady: { value: 0 }, uSky: { value: new THREE.Color() }, uRing: { value: new THREE.Color() }, uShelf: { value: new THREE.Color() }, uDeskL: { value: new THREE.Color() }, uLampL: { value: new THREE.Color() },
  uRoom: { value: null }, uFloorL: { value: new THREE.Color() }, uSpot: { value: new THREE.Vector4(0, 0.3, 0, 2) }, uSpotL: { value: new THREE.Color() }, uMirror: { value: 0 }, uMirrorTex: { value: null }, uMirrorM: { value: new THREE.Matrix4() },
};
let libNight = -1;   // 0 by day, 1 with the lights off

const LIB_LIGHT_GLSL = `
precision highp sampler3D;
varying vec3 vLibP; varying vec2 vLibQ;
uniform sampler3D uAir, uDirA, uDirB; uniform samplerCube uRoom; uniform float uReady; uniform vec4 uTop; uniform vec3 uSky, uRing, uShelf, uDeskL, uLampL, uFloorL, uSpotL; uniform vec4 uSpot; uniform sampler2D uNoise;
// the soft light at p, for a surface facing n: the bays are all alike, and each is the mirror of itself down the middle
vec3 libAir(vec3 p, vec3 n) {
  p += n * 0.17; float a = atan(p.z, p.x), r = length(p.xz), f = a - floor(a / 0.78539816 + 0.5) * 0.78539816, s = f < 0.0 ? -1.0 : 1.0;
  vec3 q = vec3(r / ${LIB_AIR.R.toFixed(2)}, p.y / ${LIB_AIR.H.toFixed(2)}, abs(f) / 0.39269908), e = vec3(p.x, 0.0, p.z) / max(r, 0.001), l = vec3(dot(n, e), n.y, dot(n, vec3(-e.z, 0.0, e.x)) * s);
  vec4 g = texture(uAir, q); g *= g * uTop; vec2 w = max(vec2(0.10), 1.0 + 2.0 * vec2(dot(texture(uDirA, q).xyz * 2.0 - 1.0, l), dot(texture(uDirB, q).xyz * 2.0 - 1.0, l)));
  vec3 c = uFloorL * (0.7 + 0.3 * n.y) + g.x * w.x * uSky + w.y * (g.y * uRing + g.z * uShelf + g.w * uDeskL);
  vec3 d = uSpot.xyz - p; float dd = dot(d, d); d /= sqrt(dd); c += uSpotL * max(0.0, dot(n, d) * 0.75 + 0.25) * max(0.0, -d.y * 0.9 + 0.1) / (dd + uSpot.w * uSpot.w);   // where the sun lands, and lights what's round it
  return mix((uSky * 0.010 + uShelf * 0.010 + uRing * 0.012) * (0.75 + 0.25 * n.y), c, uReady);
}
// the reading lamps: two on each desk, sixteen spokes of desks but for the two by the doors. Each lights what's under its shade
vec3 libLamps(vec3 p, vec3 n) {
  if (p.y > 2.6) return vec3(0.0); float a = atan(p.z, p.x), c = (floor(a / 0.39269908) + 0.5) * 0.39269908; if (abs(c + 1.5707963) < 0.3) return vec3(0.0);
  vec2 d = vec2(cos(c), sin(c)), t = vec2(-d.y, d.x); float along = dot(p.xz, d), across = dot(p.xz, t), sum = 0.0; vec3 nl = vec3(dot(n.xz, d), n.y, dot(n.xz, t)); if (along < 4.9 || along > 12.4) return vec3(0.0);
  float desk = along < 8.5 ? 6.9 : 10.1;
  for (int i = 0; i < 2; i ++) {
    vec3 l = vec3(desk + (i == 0 ? -0.7 : 0.7) - along, 1.205 - p.y, -across); float dd = dot(l, l), id = inversesqrt(dd); l *= id;
    float down = smoothstep(0.16, 0.62, l.y), under = p.y < 0.79 ? smoothstep(0.42, 0.75, abs(across) * 0.385 / max(0.4, 1.205 - p.y)) + smoothstep(1.2, 1.6, abs(along - desk)) : 1.0;   // (the desk top is in the way of what's beneath it)
    sum += max(0.0, dot(nl, l)) * (down * min(1.0, under) + 0.012 * step(0.0, -l.y)) / (dd + 0.035);
  }
  return uLampL * sum * 0.16;
}
// a reflection as seen from p, looked up in a picture taken from the middle of the room: where the ray meets the wall, the floor or the dome
vec3 libInRoom(vec3 r) {
  float A = dot(r.xz, r.xz) + 1e-5, B = dot(vLibP.xz, r.xz), C = dot(vLibP.xz, vLibP.xz) - 210.0, t = (-B + sqrt(max(0.0, B * B - A * C))) / A; float y = r.y > 0.0 ? (19.5 - vLibP.y) / r.y : vLibP.y / max(1e-4, -r.y);
  return vLibP + r * max(0.05, min(t, y)) - vec3(0.0, 4.2, 0.0);
}
// how the room looks in a surface this rough: its smaller and smaller copies are blurrier and blurrier
vec3 libShine(vec3 r, float rough) { return textureLod(uRoom, libInRoom(r), clamp(${LIGHT ? "7.4" : "8.4"} + 2.0 * log2(max(rough, 0.05)), 0.0, ${LIGHT ? "6.0" : "7.0"})).rgb; }`;
// what a material does with it. o.surf: GLSL from js/library/kit.js that works out the surface itself (else its own colour and maps are kept)
function libLit(m, o) {
  if (!LIB_ON || !m.isMeshStandardMaterial || m.userData.libLit) return m; o = o || {}; m.userData.libLit = true; const was = m.onBeforeCompile, own = m.hasOwnProperty("onBeforeCompile"), wasKey = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    if (own) was.call(m, sh, r); Object.assign(sh.uniforms, LBU, { uNoise: LIB_NOISE });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLibP; varying vec2 vLibQ;" + (o.vhead || "")).replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 lp = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nlp = instanceMatrix * lp;\n#endif\nvLibP = ( modelMatrix * lp ).xyz; vLibQ = uv; " + (o.vmain || "") + " }");
    let f = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + LIB_LIGHT_GLSL + (o.head || ""));
    if (o.surf) f = f.replace("#include <map_fragment>", `vec3 col = diffuseColor.rgb; float rough = roughness, metal = metalness, bump = 0.0; { vec2 q = ${o.at || "vLibQ"}; ${o.surf} } diffuseColor.rgb *= col;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp( rough, 0.05, 1.0 );").replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal;");
    if (o.bump) f = f.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition ), a = cross( py, normal ), b = cross( normal, px ); float det = dot( px, a ), near = clamp( 0.012 / max( length( px ), 1e-6 ), 0.0, 1.0 ); normal = normalize( abs( det ) * normal - sign( det ) * near * ( dFdx( bump ) * a + dFdy( bump ) * b ) ); }`);
    f = f.replace("#include <lights_fragment_maps>", `{ vec3 ln = normalize( inverseTransformDirection( geometry.normal, viewMatrix ) ), soft = libAir( vLibP, ln ); irradiance += PI * ( soft + libLamps( vLibP, ln ) );
          float lum = dot( soft, vec3( 0.3, 0.6, 0.1 ) ); ${o.dull ? "radiance = soft * 0.6;" : "radiance = libShine( inverseTransformDirection( normalize( mix( reflect( - geometry.viewDir, geometry.normal ), geometry.normal, material.specularRoughness * material.specularRoughness ) ), viewMatrix ), material.specularRoughness );"} radiance *= mix( 0.30, 1.0, smoothstep( 0.0, dot( uShelf * 0.010 + uSky * 0.010 + uRing * 0.012, vec3( 0.3, 0.6, 0.1 ) ) * 1.2, lum ) ); ${o.mirror ? "float glossy = 1.0; " + o.mirror : ""} }`);
    if (o.after) f = f.replace("#include <aomap_fragment>", o.after + "\n#include <aomap_fragment>");
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => "lib" + (o.key || "") + (o.dull ? "d" : "") + (o.bump ? "b" : "") + (own ? wasKey + was.toString().length : ""); m.needsUpdate = true; return m;
}

/* ---- working it out ---- */
// the lights, as points: 0 the sky in the windows, 1 the ring of lamps and the lights along the foot of the dome, 2 the bookcases' lamps, 3 the desks
function libSources() {   // (only half a bay is worked out, the one at angle 0: the bays far from it are lit by fewer, stronger points)
  const S = [], add = (g, a, r, t, y, out, up, size, round) => { const c = Math.cos(a), s = Math.sin(a), x = c * r - s * t, z = s * r + c * t; S.push([g, x, y, z, c * out, up, s * out, size, round ? 1 : 0]); };
  for (let k = 0; k < 8; k++) {
    const a = libBayAngle(k), W = LIB_WIN, close = Math.cos(a) > 0.6, nx = LIGHT ? 2 : 3, ny = 2, nc = close ? 4 : 2, row = (n, w) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * w);
    if (!close) [-1, 1].forEach(q => add(0, a, W.r - 0.25, q * W.w * 0.2, (W.y0 + W.top) / 2 - 0.12 + q * 0.76, -1, 0, W.w * (W.top - W.y0) * 0.4)); else row(nx, W.w * 0.86).forEach(t => row(ny, (W.top - W.y0) * 0.86).forEach(y => add(0, a, W.r - 0.25, t, (W.y0 + W.top) / 2 - 0.12 + y, -1, 0, W.w * (W.top - W.y0) * 0.8 / nx / ny)));
    row(nc, 10.5).forEach(t => add(1, a, 14.2, t, LIB.H + 0.85, -0.35, 0.93, 6 / nc));
    row(close ? 3 : 1, Math.PI / 4).forEach(b => { const n = close ? 3 : 1; S.push([1, Math.cos(a + b) * LIB_RING.r, LIB_RING.y + 0.2, Math.sin(a + b) * LIB_RING.r, 0, 0, 0, 1.26 / n, 1]); });
    if (close) { [-1.7, 0, 1.7].forEach(t => add(2, a, 17.0, t, 4.35, 0.45, -0.89, 1.5)); [-1.6, 1.6].forEach(t => add(2, a, 15.6, t, 3.9, -0.2, -0.98, 0.7)); [-1.4, 1.4].forEach(t => add(2, a, 15.5, t, 9.25, 0.4, -0.9, 0.55)); } else { add(2, a, 15.6, 0, 3.9, -0.2, -0.98, 1.4); add(2, a, 15.5, 0, 9.25, 0.4, -0.9, 1.1); }
    S.push([3, Math.cos(a + Math.PI / 8) * 4.8, 3.2, Math.sin(a + Math.PI / 8) * 4.8, 0, 0, 0, 0.35, 1]);
  }
  for (let j = 0; j < 16; j++) { const a = (j + 0.5) / 16 * Math.PI * 2, close = Math.cos(a) > 0.6; (close ? [6.2, 7.6, 9.4, 10.8] : [6.9, 10.1]).forEach(r => add(3, a, r, 0, 0.9, 0, 1, close ? 0.55 : 1.1)); }
  return S;
}
// everything that stands still and is big enough to matter
function libParts() {
  // (every bay is like the one at angle 0, so of what stands round the edge only what's in or beside that one is needed)
  const parts = [], m = new THREE.Matrix4(), c = new THREE.Vector3(), needed = g => { if (!g.boundingSphere) g.computeBoundingSphere(); c.copy(g.boundingSphere.center).applyMatrix4(m); return Math.hypot(c.x, c.z) < 3 || Math.abs(Math.atan2(c.z, c.x) - 0.19) < 0.28; }; library.updateMatrixWorld(true);
  library.traverse(o => {
    if (!o.isMesh || !o.userData.solid) return; const g = o.geometry, M = [];
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) { if (o.isInstancedMesh) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld); if (needed(g)) M.push(...m.elements); }
    if (M.length) parts.push({ P: g.attributes.position.array, ix: g.index && g.index.array, m: new Float32Array(M) });
  });
  return parts;
}
function libBake() {
  if (!LIB_ON) return; const A = LIB_AIR, job = { R: A.R, H: A.H, N: A.N, G: LIGHT ? 0.14 : 0.1, S: libSources(), parts: libParts(), rays: LIGHT ? 26 : 38 }, src = "js/library/bake.js";
  const here = () => { const s = document.createElement("script"); s.src = src; s.onload = () => { A.job = window.libWork(job); }; document.head.appendChild(s); };
  try { const w = new Worker(src); w.onmessage = e => { libBaked(e.data); w.terminate(); }; w.onerror = () => { w.terminate(); if (!A.done && !A.job) here(); }; w.postMessage(job); } catch (err) { here(); }
}
// the loading card waits for it, but not for long: if it's late, the light comes up when it's ready
async function libSettle(at) {
  const A = LIB_AIR, t = performance.now(), most = 9000; if (!LIB_ON) return;
  while (!A.done && performance.now() - t < most) { at(Math.min(0.95, (performance.now() - t) / 5000)); libPump(12); await new Promise(r => setTimeout(r, 40)); }
  if (A.done) { LBU.uReady.value = 1; LIB_SEEN.stale = true; }
}
const libPump = ms => { const A = LIB_AIR, t = performance.now(); while (A.job && performance.now() - t < ms) { const r = A.job.next(); if (r.done) { A.job = null; libBaked(r.value); } } };   // (only where it couldn't be done in the background)
function libBaked(r) {
  const [a, b, c] = LIB_AIR.N, deep = px => { const t = new THREE.DataTexture3D(px, a, b, c); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  LBU.uTop.value.set(...r.top); LBU.uAir.value = deep(r.air); LBU.uDirA.value = deep(r.da); LBU.uDirB.value = deep(r.db); LIB_AIR.done = true; LIB_AIR.ms = r.ms || 0;
}

/* ---- the room, as polished things see it ---- */
// Six small pictures from the middle of the room: all at once the first time, and one a frame when the lights have changed
const LIB_SEEN = { rt: null, next: null, cam: null, side: 0, stale: true };
function libLook() {
  const S = LIB_SEEN, gl = renderer.getContext(), wide = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"), make = () => new THREE.WebGLCubeRenderTarget(LIGHT ? 128 : 256, { type: wide ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), first = !S.rt;
  if (first) { S.cam = new THREE.CubeCamera(0.3, 60, make()); S.cam.position.set(0, 4.2, 0); S.cam.updateMatrixWorld(); S.next = S.cam.renderTarget; }
  if (S.stale) { S.side = 0; S.stale = false; }
  const T = renderer.getRenderTarget(), tm = renderer.toneMapping, A = renderer.shadowMap.autoUpdate, hid = [...LIBLIFE.live, LIBFX.centre].filter(o => o && o.visible), clear = renderer.autoClear;
  hid.forEach(o => { o.visible = false; }); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false; renderer.autoClear = true;
  do { S.next.texture.generateMipmaps = S.side === 5; renderer.setRenderTarget(S.next, S.side); renderer.render(scene, S.cam.children[S.side]); } while (++S.side < 6 && first);
  if (S.side === 6) { const was = S.rt; S.rt = S.next; S.next = was || make(); LBU.uRoom.value = S.rt.texture; }
  renderer.shadowMap.autoUpdate = A; hid.forEach(o => { o.visible = true; }); renderer.toneMapping = tm; renderer.setRenderTarget(T); renderer.autoClear = clear;
}

/* ---- each frame ---- */
function libLight(dt) {
  if (!LIB_ON) return false;
  const A = LIB_AIR; if (A.job) libPump(LIGHT ? 5 : 8);
  if (A.done && LBU.uReady.value < 1) { LBU.uReady.value = Math.min(1, LBU.uReady.value + dt / 0.8); LIB_SEEN.stale = true; }
  // the lights come up and go down over half a second
  const want = night ? 1 : 0, was = libNight; if (libNight < 0) libNight = want; libNight += Math.sign(want - libNight) * Math.min(Math.abs(want - libNight), dt / 0.6); if (libNight !== was) LIB_SEEN.stale = true;
  const k = libNight * libNight * (3 - 2 * libNight), mix = (u, n) => LBU[u].value.setRGB(...LIB_DAY[n]).lerp(_libC.setRGB(...LIB_NIGHT[n]), k); mix("uSky", "sky"); mix("uRing", "ring"); mix("uShelf", "shelf"); mix("uDeskL", "desk"); mix("uLampL", "lamp"); mix("uFloorL", "floor"); mix("uSpotL", "bounce");
  // the sun by day and the moon by night, from their own sides; they change over while it's dark in between
  const moon = libNight > 0.5, D = moon ? LIB_MOON : LIB_SUN, dim = Math.abs(1 - 2 * k); hemi.intensity = fill.intensity = 0; sun.color.setRGB(...(moon ? LIB_NIGHT : LIB_DAY).sun); sun.intensity = dim; LBU.uSpotL.value.multiplyScalar(dim);
  if (LIBFX.sunFrom !== D) { LIBFX.sunFrom = D; sun.target.position.set(0, 7, 0); sun.position.copy(sun.target.position).addScaledVector(D, 40); staleShadows(); const s = libSunPatch(D); LBU.uSpot.value.set(s.x, 0.25, s.z, 2.2); }
  LIBFX.glow.forEach(([m, d, n]) => { m.color.setRGB(...d).lerp(_libC.setRGB(...n), k); }); if (LIBFX.pane) { LIBFX.pane.uniforms.uNight.value = k; LIBFX.pane.uniforms.uTime.value += dt; }
  return true;
}
const _libC = new THREE.Color();
// where the light through the window that faces it most squarely lands
function libSunPatch(D) { const k = Math.round(Math.atan2(D.z, D.x) / (Math.PI / 4)), a = k * Math.PI / 4, y = (LIB_WIN.y0 + LIB_WIN.top) / 2 - 0.4, t = y / D.y; return { x: Math.cos(a) * LIB_WIN.r - D.x * t, z: Math.sin(a) * LIB_WIN.r - D.z * t }; }
