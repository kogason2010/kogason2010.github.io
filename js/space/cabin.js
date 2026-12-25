/* js/space/cabin.js — What the inside of the station is made of, and how it's lit. Every lab has a strip of white lamps
   along each upper corner and dim ones along the floor, the hub has a ring overhead, and the Earth shines up through the
   cupola and the windows underfoot, blue by day. Sunlight comes in by the windows too, and what it lands on lights the
   rest (js/space/windows.js says which windows, and where). Because the lamps run the whole length of a lab and a window
   is a circle, all of it can be worked out exactly at every point, which costs little and needs no shadow maps.
   Everything is in the station's own metres: the labs lie along x and z, and y is up.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const CAB = { lamp: { value: new THREE.Color() }, earth: { value: new THREE.Color() }, on: { value: 0 }, W: 1.22 };   // W: from the middle of a lab to its walls
const CAB_WIN = LIGHT ? 2 : 5;   // how many windows light the rooms at once: the nearest ones
const CAB_GLSL = `
uniform vec3 uCabLamp, uCabEarth, uCabAt, uCabSun, uCabSunAt; uniform vec4 uWinA[${CAB_WIN}], uWinB[${CAB_WIN}], uWinC[${CAB_WIN}], uCabBot[2];
// the robots, as flattened balls: how much of the light from round about they keep off, and whether they're between here and the Sun
float cabShade(vec3 p, vec3 n) { float k = 1.0; for (int i = 0; i < 2; i ++) { vec3 l = uCabBot[i].xyz - p; float d2 = dot(l, l) + 0.0004, r = uCabBot[i].w; k *= 1.0 - 0.72 * clamp(dot(n, l) / sqrt(d2), 0.0, 1.0) * r * r / (d2 + r * r * 0.15); } return k; }
float cabClear(vec3 p, vec3 s) { float k = 1.0; for (int i = 0; i < 2; i ++) { vec3 q = i == 0 ? vec3(1.0, 2.7, 1.0) : vec3(1.0, 0.42, 1.0), l = (uCabBot[i].xyz - p) * q, v = s * q; float t = dot(l, v) / dot(v, v), r = uCabBot[i].w; if (t > 0.0) k *= smoothstep(r * 0.90, r * 1.10, length(l - v * t)); } return k; }
// daylight: A is the middle of a window and how wide it is, B which way it faces and how much it counts, C where its sunbeam lands and how strongly that lights the room
vec3 cabDay(vec3 p, vec3 n) {
  vec3 o = vec3(0.0); float ns = max(0.0, dot(n, uCabSunAt)), sun = 0.0, bounce = 0.0, earth = 0.0;
  for (int i = 0; i < ${CAB_WIN}; i ++) {
    float on = uWinB[i].w; if (on <= 0.0) continue; vec3 m = uWinB[i].xyz, l = uWinA[i].xyz - p; float r = uWinA[i].w, d2 = dot(l, l) + 0.04, to = inversesqrt(d2), ml = dot(m, l);
    earth += on * r * r * clamp(0.30 - 0.70 * m.y, 0.0, 1.0) * max(0.0, dot(n, l) * to * 0.85 + 0.15) * max(0.0, ml * to) / d2;
    float ms = dot(m, uCabSunAt);
    if (ms > 0.02 && ns > 0.0 && ml > 0.0) { float t = ml / ms, e = 0.0047 * t + 0.004, deep = ${(0.30).toFixed(2)} / ms; vec3 q = uCabSunAt * t - l; float a = 1.0 - smoothstep(r - e, r + e, length(q)); if (t > deep) a *= 1.0 - smoothstep(r * 1.2 - e, r * 1.2 + e, length(q - uCabSunAt * deep + m * 0.30)); sun += on * a * smoothstep(5.2, 4.4, t); }
    vec3 b = uWinC[i].xyz - p; float b2 = dot(b, b); bounce += on * uWinC[i].w * max(0.0, dot(n, b) / sqrt(b2 + 0.01) * 0.75 + 0.25) / (b2 + 0.30);
  }
  if (p.y < -2.2 && ns > 0.0) { float h = max(0.05, length(uCabSunAt.xz)); vec2 w = uCabSunAt.xz / h; float b = dot(p.xz, w), L = -b + sqrt(max(0.0, b * b - dot(p.xz, p.xz) + 1.35)); sun += smoothstep(-2.64, -2.70, p.y + L * uCabSunAt.y / h) * smoothstep(0.0, 0.12, L); }   // (in the cupola, all round)
  if (sun > 0.0) sun *= cabClear(p, uCabSunAt);
  return uCabSun * (sun * ns + bounce) + uCabEarth * earth * 1.25; }
float cabLine(vec2 s, vec2 q, vec2 m) { vec2 d = s - q; float r = sqrt(dot(d, d) + 0.02); return max(0.0, dot(m, d) / r * 0.88 + 0.12) / r; }
vec3 cabLight(vec3 p, vec3 n) {   // how bright a white thing would look at p, facing n
  bool ax = abs(p.x) > abs(p.z); vec2 q = ax ? p.zy : p.xy, m = ax ? n.zy : n.xy; float arm = smoothstep(1.7, 2.6, max(abs(p.x), abs(p.z)));
  float up = cabLine(vec2(-1.06, 1.06), q, m) + cabLine(vec2(1.06, 1.06), q, m), low = cabLine(vec2(-1.06, -1.06), q, m) + cabLine(vec2(1.06, -1.06), q, m), face = 0.5 - 0.5 * dot(m, q) / (length(q) + 0.05), deep = max(max(abs(q.x), abs(q.y)) - 1.20, 0.0);
  float tube = (0.53 * up + 0.05 * low + 0.13 * mix(0.3, 1.0, face)) * (0.22 + 0.78 * exp(-deep * 3.4));
  if (deep > 0.0 && abs(q.x) > abs(q.y)) tube += smoothstep(0.0, 0.08, deep) * (0.34 * cabLine(vec2(sign(q.x) * 1.30, 0.88), q, m) + 0.16);   // (the strip over an open bay, which lights what stands in it)
  vec3 l = vec3(0.0, 1.15, 0.0) - p; float r2 = dot(l, l), room = 1.15 * max(0.0, dot(n, l) / sqrt(r2) * 0.8 + 0.2) / (r2 * 0.55 + 0.8) + 0.30 + 0.06 * n.y; room *= mix(1.0, 0.30, smoothstep(-1.2, -2.3, p.y));
  vec3 k = vec3(0.0, -2.3, 0.0) - p; float d2 = dot(k, k), d = sqrt(d2), up2 = max(0.0, dot(n, k) / d * 0.9 + 0.1) * max(0.0, -k.y / d) * 1.5 / (d2 * 0.5 + 0.7), dome = smoothstep(-1.3, -2.4, p.y);
  return (uCabLamp * mix(room, tube, arm) + uCabEarth * mix(up2 * smoothstep(3.4, 1.4, length(p.xz)), 0.5 - 0.5 * n.y, dome)) * cabShade(p, n) + cabDay(p, n); }
float cabStreak(vec2 s, vec2 q, vec2 r, float rough) { vec2 d = s - q; float L = length(d), w = 0.055 / max(L, 0.1), k = w + rough * rough * 1.1, c = 1.0 - dot(r, d) / L; return exp(-c * 2.0 / (k * k)) * w / k; }
vec3 cabAround(vec3 p, vec3 r, float rough) {   // and what a polished one would show, looking along r
  bool ax = abs(p.x) > abs(p.z); vec2 q = ax ? p.zy : p.xy, m = ax ? r.zy : r.xy; float across = length(m), arm = smoothstep(1.7, 2.6, max(abs(p.x), abs(p.z))); m /= max(across, 0.05);
  float s = cabStreak(vec2(-1.06, 1.06), q, m, rough) + cabStreak(vec2(1.06, 1.06), q, m, rough), room = 0.34 + 0.16 * r.y, ring; vec3 l = normalize(vec3(0.0, 1.15, 0.0) - p); float k = 0.16 + rough * 0.7; ring = exp(-(1.0 - dot(r, l)) * 2.0 / (k * k)) * 0.16 / k;
  return uCabLamp * (room + mix(ring * 3.0, s * 3.4 * smoothstep(0.0, 0.3, across), arm)) + uCabEarth * smoothstep(0.55, 0.95, -r.y) * smoothstep(1.6, 0.6, length(p.xz)) * 0.8; }`;
const _v4 = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4(0, 90, 0, 0)) });
const CAB_U = { uCabLamp: CAB.lamp, uCabEarth: CAB.earth, uCabAt: { value: STN.at }, uCabSun: { value: new THREE.Color(0, 0, 0) }, uCabSunAt: { value: ORB.sun }, uWinA: _v4(CAB_WIN), uWinB: _v4(CAB_WIN), uWinC: _v4(CAB_WIN), uCabBot: _v4(2) };

// a material lit by the cabin alone. o: { key, uniforms, head, main } as for spLit (js/space/light.js), and first: what the material did to its own shader before
function cabLit(m, o) {
  o = o || {}; m.userData.space = true; m.extensions = { derivatives: true };
  m.onBeforeCompile = (s, r) => {
    if (o.first) o.first.call(m, s, r); Object.assign(s.uniforms, CAB_U, o.uniforms || {}); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvS = uv;");
    let f = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vS;\n" + CAB_GLSL + (o.head || "")).replace("#include <lights_fragment_begin>", `
      GeometricContext geometry; geometry.position = - vViewPosition; geometry.normal = normal; geometry.viewDir = normalize( vViewPosition );
      vec3 cN = inverseTransformDirection( normal, viewMatrix ), cV = inverseTransformDirection( geometry.viewDir, viewMatrix ), cP = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz - uCabAt;
      vec3 iblIrradiance = vec3( 0.0 ), irradiance = PI * cabLight( cP, cN ), radiance = cabAround( cP, reflect( - cV, cN ), material.specularRoughness ), clearcoatRadiance = vec3( 0.0 );`).replace("#include <lights_fragment_maps>", "");
    if (o.main) f = f.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + o.main); s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => "cabin" + (o.key || ""); m.needsUpdate = true; return m;
}
const CAB_KIND = {
  // painted metal, handled a good deal
  panel: `float n = texture2D(uNoise, q * 0.6).r, g = texture2D(uNoise, q * 3.1).b; col *= 0.95 + 0.08 * n; rough = 0.40 + 0.14 * n; high = 0.0006 * g * near;`,
  // quilted white cloth
  cloth: `vec2 s = q / 0.115, e = 0.5 - abs(fract(s) - 0.5); float d = min(e.x, e.y), puff = smoothstep(0.0, 0.42, d), n = texture2D(uNoise, q * 1.7).r, w = texture2D(uNoise, q * 9.0).b; col *= (0.80 + 0.20 * puff) * (0.92 + 0.12 * n) * (1.0 - 0.10 * w * near); rough = 0.88; high = (0.011 * puff + 0.012 * n) * smoothstep(0.050, 0.020, fw);`,
  // woven stowage bags, creased
  bag: `float n = texture2D(uNoise, q * 0.9).r, k = abs(texture2D(uNoise, q * 1.4 + 0.3).g - 0.5); vec2 t = fract(q / 0.006); float w = mix(0.5, step(0.5, t.x) * 0.5 + step(0.5, t.y) * 0.5, near * near); col *= (0.88 + 0.24 * w) * (0.86 + 0.24 * n); rough = 0.92; high = 0.05 * n + 0.04 * k;`,
  // the outside of a spacesuit: close-woven, a little creased
  suit: `float n = texture2D(uNoise, q * 1.1).r, k = abs(texture2D(uNoise, q * vec2(1.5, 3.0) + 0.3).g - 0.5), w = texture2D(uNoise, q * 16.0).b; col *= (0.90 + 0.16 * n) * (1.0 - 0.07 * w * near) * (1.0 - 0.35 * smoothstep(0.10, 0.0, k)); rough = 0.84; high = (0.030 * n + 0.030 * k) * smoothstep(0.050, 0.020, fw);`,
  // sheet metal drilled with rows of holes, for the air to go through
  grille: `vec2 c = q / 0.026; c.x += 0.5 * mod(floor(c.y), 2.0); float r = length(fract(c) - 0.5), hole = mix(0.32, smoothstep(0.33, 0.27, r), near); col *= 1.0 - 0.93 * hole; rough = 0.45;`,
  // a leaf: pale along its middle and at its foot, darker between the veins
  leaf: `float x = abs(q.x - 0.5) * 2.0, rib = smoothstep(0.10, 0.02, x) * (1.0 - q.y * 0.7), vein = smoothstep(0.10, 0.0, abs(fract(q.y * 6.0 - x * 1.6) - 0.5)) * smoothstep(0.02, 0.2, x), n = texture2D(uNoise, q * 0.7).r; col = mix(vec3(0.46, 0.56, 0.24), col, smoothstep(0.02, 0.50, q.y + x * 0.25)); col = mix(col, vec3(0.62, 0.70, 0.42), rib * 0.75 + vein * 0.16) * (0.70 + 0.55 * n); rough = 0.42; high = 0.004 * vein + 0.006 * n;`,
  // brushed metal
  brushed: `float a = texture2D(uNoise, vec2(q.x * 0.7, q.y * 9.0)).a; col *= 0.86 + 0.26 * a; rough = 0.30 + 0.16 * a; metal = 0.92;`,
};
function cabMade(kind, hex, o) {
  return cabLit(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), ...(o || {}) }), { key: kind, uniforms: { uNoise: SPU.uNoise }, head: "uniform sampler2D uNoise;",
    main: `{ vec2 q = vS; float fw = max(length(dFdx(q)), length(dFdy(q))), near = smoothstep(0.012, 0.002, fw), rough = 0.5, metal = 0.0, high = 0.0; vec3 col = diffuseColor.rgb; ${CAB_KIND[kind]}
      diffuseColor.rgb = col; roughnessFactor = rough; metalnessFactor = metal; vec3 vp = - vViewPosition, dx = dFdx(vp), dy = dFdy(vp), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 nn = abs(dt) * normal - sign(dt) * (dFdx(high) * r1 + dFdy(high) * r2); float l2 = dot(nn, nn); if (l2 > 1e-32 && l2 < 1e8) normal = nn * inversesqrt(l2); }` });
}
const cabPlain = (hex, rough, metal, o) => cabLit(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).convertSRGBToLinear(), roughness: rough, metalness: metal || 0, ...(o || {}) }));
// things that give light: lamps (a colour) and screens (a picture). k: how brightly
const CAB_VERT = "varying vec2 vUv; void main() { vUv = uv; vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * p; }";
const cabGlow = (hex, k, o) => new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU, uC: { value: new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(k) } }, vertexShader: CAB_VERT, fragmentShader: `varying vec2 vUv; uniform vec3 uC; ${SP_OUT} void main() { gl_FragColor = spOut(uC, 1.0); }`, ...(o || {}) });
const cabScreen = (t, k, o) => new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU, uT: { value: t }, uK: { value: k == null ? 1.5 : k } }, vertexShader: CAB_VERT, fragmentShader: `varying vec2 vUv; uniform sampler2D uT; uniform float uK; ${SP_OUT} void main() { vec3 c = texture2D(uT, vUv).rgb; gl_FragColor = spOut(c * c * uK, 1.0); }`, ...(o || {}) });
// printed on: lettering and labels
const cabPrint = t => cabLit(new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { key: "print" });

const CABM = {};
function cabinMaterials() {
  Object.assign(CABM, {
    white: cabMade("panel", "#e9edf0"), warm: cabMade("panel", "#d9d9d4"), grey: cabMade("panel", "#a9afb3"), slate: cabMade("panel", "#3b444c"), cloth: cabMade("cloth", "#dfe1e0"), bag: cabMade("bag", "#cfccc2"), bagBlue: cabMade("bag", "#5a7391"), grille: cabMade("grille", "#d4d8da"), steel: cabMade("brushed", "#c9ced2"),
    dark: cabPlain("#1b2026", 0.5, 0.2), black: cabPlain("#07090b", 0.35, 0.1), rail: cabPlain("#2f6db3", 0.32, 0.55), gold: cabPlain("#d9a441", 0.26, 0.95), copper: cabPlain("#b5703c", 0.32, 0.9), strap: cabPlain("#39424b", 0.85), orange: cabPlain("#d9752b", 0.6), duct: cabPlain("#dcdfe0", 0.62), paper: cabPlain("#f4f1e6", 0.8), green: cabPlain("#3f8f5e", 0.5), red: cabPlain("#b33a34", 0.5),
    lamp: cabGlow("#f4f9ff", 3.4), foot: cabGlow("#cfe6ff", 0.9), ledG: cabGlow("#46ff9a", 1.8), ledA: cabGlow("#ffb84a", 1.8), ledB: cabGlow("#59c8ff", 1.8),
  });
  return CABM;
}
// each frame, aboard: how bright the lamps are (the lights button dims them), and what the Earth is sending up
function cabinLight(dt) {
  const dim = CAB.dim = CAB.dim == null ? (night ? 0.16 : 1) : CAB.dim + ((night ? 0.16 : 1) - CAB.dim) * Math.min(1, dt * 3), e = SPL.uShine.value;
  CAB.lamp.value.setRGB(0.90, 0.97, 1.06).multiplyScalar(1.36 * dim); CAB.earth.value.setRGB(e.r * 1.0 + 0.004, e.g * 1.0 + 0.006, e.b * 1.0 + 0.010);
}
