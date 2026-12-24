/* js/campus/fountain.js — The fountain in the middle of the plaza. A carved stone basin; four stone dolphins, heads down
   and tails up, holding a scalloped bowl; a smaller bowl above, and on top a bronze buckyball (C60: sixty atoms, twelve
   pentagons, twenty hexagons). Water spills from the notches in the bowls, spouts from the dolphins and arcs in from the
   rim. The pool's surface is one shader: it bends the light from the mosaic below, mirrors the sky and the stone above,
   and ripples out from wherever water lands. Lit from under the water at night.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const POOL = { y: 0.50, r: 3.30, floor: 0.12, lip: [1.455, 2.51, 24], top: [0.72, 3.42, 14], lands: 1.90 };   // lip, top: each bowl's edge (radius, height, notches); lands: where the big bowl's water comes down
const RIM_JETS = { n: 8, from: 3.42, to: 2.35, y0: 0.72, up: 0.95 }, SPOUTS = { n: 4, from: 1.36, to: 2.05, y0: 0.83, up: 0.06 };   // jets from the rim, and from the dolphins' mouths: where they start and land, how high they arc

// Two things every bit of the water needs: the sky it mirrors (as js/campus/sky.js paints it, without the clouds), and fog
const WATER_GLSL = `
  uniform float uTime, uNight; uniform vec3 uSun; varying vec3 vWP, vWN; varying vec2 vUv;
  #include <fog_pars_fragment>
  vec3 heaven(vec3 d) {
    float y = max(d.y, 0.0), s = max(dot(d, normalize(uSun)), 0.0); vec3 c;
    if (uNight < 0.5) { c = mix(vec3(1.25, 0.86, 0.54), vec3(0.62, 0.74, 0.86), smoothstep(0.0, 0.20, y)); c = mix(c, vec3(0.13, 0.34, 0.74), smoothstep(0.10, 0.75, y)); c += vec3(1.1, 0.55, 0.22) * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.8); }
    else { c = mix(vec3(0.95, 0.42, 0.30), vec3(0.20, 0.17, 0.42), smoothstep(0.0, 0.22, y)); c = mix(c, vec3(0.012, 0.028, 0.11), smoothstep(0.12, 0.7, y)); c *= 0.8; }
    return c * mix(0.30, 1.0, smoothstep(0.02, 0.16, d.y));   // (trees and buildings along the horizon)
  }`;
const WATER_VS = `varying vec3 vWP, vWN; varying vec2 vUv;
#include <fog_pars_vertex>
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWP = w.xyz; vWN = normalize(mat3(modelMatrix) * normal); vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`;
const WATER_END = `
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`;
// The surface of a pool of radius uR lying on a floor uDeep below. Rings run out from where water lands: from the sheet at
// uRing, from uN.x jets landing at uAt.x and uN.y more at uAt.y
const POOL_FS = WATER_GLSL + `
  uniform sampler2D uMosaic, uWaves, uNet, uStone; uniform float uR, uDeep, uRing, uBig; uniform vec2 uN, uAt;
  vec2 bend; float froth;
  // one landing place: a ripple's slope there, dying away with distance, and the churn in the middle of it
  void drop(vec2 p, vec2 at, float size, float ph) { vec2 d = p - at; float l = max(length(d), 0.001), w = cos(l * 21.0 - uTime * 8.0 + ph) * exp(-l * 2.3) * smoothstep(0.0, 0.10, l); bend += d / l * w * size; froth = max(froth, (1.0 - smoothstep(0.02, 0.20 * size + 0.05, l)) * 0.95); }
  void ring(vec2 p, float n, float r, float turn, float size) { float a = atan(p.y, p.x), s = 6.2831853 / n, k = floor((a - turn) / s + 0.5); for (float j = -1.0; j < 1.5; j++) { float q = (k + j) * s + turn; drop(p, vec2(cos(q), sin(q)) * r, size, (k + j) * 2.4); } }
  void main() {
    vec2 p = vWP.xz; float r = length(p); bend = vec2(0.0); froth = 0.0; vec3 V = normalize(cameraPosition - vWP);
    float d = r - uRing, w = cos(abs(d) * 17.0 - uTime * 6.0 + 0.8 * sin(atan(p.y, p.x) * 24.0)) * exp(-abs(d) * 1.4); bend += p / max(r, 0.01) * sign(d) * w * 0.55 * smoothstep(0.0, 0.08, abs(d));
    if (uBig > 0.5) { ring(p, uN.x, uAt.x, 0.3926991, 0.9); ring(p, uN.y, uAt.y, 0.7853982, 1.1); }
    vec2 g = (texture2D(uWaves, p * 0.55 + uTime * vec2(0.045, 0.030)).xy - 0.5) + (texture2D(uWaves, p * 0.83 - uTime * vec2(0.030, 0.052)).xy - 0.5); bend = bend * 0.13 + g * 0.24;
    vec3 N = normalize(vec3(-bend.x, 1.0, -bend.y));
    // down through the water to the floor: the pattern there, the light dancing on it, and the water's own colour
    vec3 T = refract(-V, N, 0.75); float path = uDeep / max(-T.y, 0.2); vec2 f = p + T.xz * path; float fr = length(f), wall = smoothstep(uR - 0.02, uR + 0.02, fr); f *= min(1.0, uR / fr);
    float net = texture2D(uNet, f * 0.46 + uTime * vec2(0.026, 0.017) + bend * 0.10).r * texture2D(uNet, f * 0.39 - uTime * vec2(0.021, 0.028) + 0.37).r; net = pow(net, 1.1) * 3.2;
    vec3 bed = uBig > 0.5 ? texture2D(uMosaic, f / (2.0 * uR) + 0.5).rgb : vec3(0.36, 0.32, 0.22) * (0.7 + 0.5 * texture2D(uStone, f * 0.12).r); bed = mix(bed, vec3(0.20, 0.17, 0.10), wall);
    float shade = uBig > 0.5 ? 1.0 - 0.62 * (1.0 - smoothstep(0.75, 1.75, length(f))) : 0.9;
    vec3 day = bed * shade * (vec3(0.36, 0.38, 0.40) + vec3(1.70, 1.28, 0.82) * net), night = bed * vec3(0.16, 0.95, 1.05) * (0.55 + 1.5 * net) * (uBig > 0.5 ? 0.55 + 0.9 * exp(-pow(length(f) - 2.75, 2.0) * 5.0) : 0.35); vec3 c = mix(day, night, uNight) * exp(-path * vec3(1.05, 0.30, 0.20)) + mix(vec3(0.010, 0.040, 0.042), vec3(0.0, 0.020, 0.026), uNight) * path;
    // up to the sky, or to the bowl and the column standing over the pool
    vec3 M = reflect(-V, N); M.y = abs(M.y) + 0.004; vec3 sky = heaven(normalize(M));
    if (uBig > 0.5) { float t = 1.70 / M.y; float under = 1.0 - smoothstep(1.25, 1.55, length(p + M.xz * t)); vec2 m = normalize(M.xz + 1e-4); float near = length(p - m * dot(p, m)), ahead = step(dot(p, m), 0.0), h = length(p) * M.y / max(length(M.xz), 0.001); float post = (1.0 - smoothstep(0.42, 0.85, near)) * ahead * (1.0 - smoothstep(1.6, 2.1, h)); sky = mix(sky, mix(vec3(0.20, 0.165, 0.12), vec3(0.015, 0.09, 0.105), uNight), max(under, post) * 0.92); }
    float F = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0); c = mix(c, sky, min(1.0, F * 1.15));
    c += (uNight > 0.5 ? vec3(0.35, 0.40, 0.6) : vec3(6.0, 4.4, 2.6)) * pow(max(dot(reflect(-V, N), normalize(uSun)), 0.0), 420.0);
    // white water
    float n = texture2D(uStone, p * 0.62 + uTime * vec2(0.05, -0.03)).r * texture2D(uStone, p * 0.47 - uTime * vec2(0.04, 0.05)).r * 2.6, crown = exp(-d * d / (uBig > 0.5 ? 0.030 : 0.010)); float white = smoothstep(0.50, 0.92, n * max(crown, froth)) + smoothstep(0.62, 1.0, n * exp(-d * d / 0.16)) * 0.35 + smoothstep(uR - 0.05, uR, r) * 0.12;
    c = mix(c, mix(vec3(0.92, 0.93, 0.92), vec3(0.16, 0.62, 0.66), uNight), clamp(white, 0.0, 0.92)); gl_FragColor = vec4(c, 1.0);
` + WATER_END;
// Falling water. uv.y runs from 0, where it leaves the stone, to 1 where it lands, and it gathers speed on the way, so the
// pattern in it stretches. uStrands: how many cords it falls in (0: a single jet, as wide as the mesh); it frays lower down
const FALL_FS = WATER_GLSL + `
  uniform sampler2D uStreak; uniform float uStrands, uSpeed, uLong, uAlpha; uniform vec3 uLamp;
  void main() {
    float f = clamp(vUv.y, 0.0, 1.0), age = sqrt(f + 0.02), a, side = 0.0;
    if (uStrands > 0.5) { float x = vUv.x * uStrands, k = floor(x), q = (fract(x) - 0.5) * 2.0; float wob = (texture2D(uStreak, vec2(k * 0.137, age * 0.5 - uTime * uSpeed * 0.35)).r - 0.4) * 0.45 * f; q += wob; float wide = mix(0.82, 0.24, pow(f, 0.6));
      float veil = (1.0 - smoothstep(0.06, 0.40, f)) * 0.55; side = clamp(q / wide, -1.0, 1.0); float cord = 1.0 - smoothstep(0.55, 1.0, abs(q) / wide); float s = texture2D(uStreak, vec2(x * 0.21, age * uLong - uTime * uSpeed)).r, s2 = texture2D(uStreak, vec2(x * 0.09 + 0.3, age * uLong * 0.6 - uTime * uSpeed * 0.62)).r;
      a = cord * mix(0.80, 0.30 + 0.9 * s, f) * mix(1.0, smoothstep(0.10, 0.45, s * 0.7 + s2 * 0.6), smoothstep(0.35, 0.85, f)) + veil * (0.25 + 0.75 * s) * (1.0 - cord); }
    else { float s = texture2D(uStreak, vec2(vUv.x * 0.5 + 0.1, age * uLong - uTime * uSpeed)).r, s2 = texture2D(uStreak, vec2(vUv.x + 0.4, age * uLong * 0.5 - uTime * uSpeed * 0.55)).r; a = mix(0.85, 0.25 + s, f) * mix(1.0, smoothstep(0.12, 0.5, s * 0.6 + s2 * 0.7), smoothstep(0.45, 1.0, f)); }
    vec3 V = normalize(cameraPosition - vWP), N = normalize(vWN); if (dot(N, V) < 0.0) N = -N; vec3 across = normalize(vec3(-N.z, 0.001, N.x)); N = normalize(N + across * side * 1.1 + vec3(0.0, (texture2D(uStreak, vec2(vUv.x * 3.0, age * 0.8 - uTime * uSpeed * 0.7)).r - 0.4) * 0.5, 0.0));
    float F = 0.06 + 0.94 * pow(1.0 - abs(dot(N, V)), 3.0); vec3 M = reflect(-V, N), sky = heaven(vec3(M.x, abs(M.y), M.z)); float glint = pow(max(dot(M, normalize(uSun)), 0.0), 40.0), thru = pow(max(dot(-V, normalize(uSun)), 0.0), 5.0);
    vec3 c = mix(vec3(0.42, 0.50, 0.54), sky, 0.30 + 0.70 * F) + vec3(3.2, 2.3, 1.3) * glint * (1.0 - uNight) + vec3(1.2, 0.85, 0.5) * thru * (1.0 - uNight); c = mix(c, vec3(0.05, 0.09, 0.14) + sky * F * 0.6 + uLamp * (0.35 + 0.95 * smoothstep(0.1, 1.0, f)), uNight);
    gl_FragColor = vec4(c, clamp(a * (0.34 + 0.66 * F) * uAlpha + glint * 0.3 * a, 0.0, 1.0));
` + WATER_END;
// drops: spray round the buckyball, off the sheets where they land and under each jet, and a little mist. All worked out here
const SPRAY_VS = `attribute vec4 aSeed; uniform float uTime, uScale; varying float vA;
  void main() {
    float kind = aSeed.x, a = aSeed.y, q = aSeed.z, k = aSeed.w, t = fract(uTime * (kind > 4.5 ? 0.16 : 0.95) * k + q), s = floor(uTime * (kind > 4.5 ? 0.16 : 0.95) * k + q); float j = fract(sin(s * 12.9898 + q * 78.233) * 43758.5453), size = 0.009 + 0.013 * j; vec3 p = vec3(0.0);
    if (kind < 0.5) { float r = (0.10 + 0.55 * j) * t; p = vec3(cos(a) * r, 4.86 + 1.4 * j * t - 3.6 * t * t, sin(a) * r); }
    else if (kind < 1.5) { float r = ${POOL.lands.toFixed(2)} + (j - 0.5) * 0.16 + (q - 0.45) * 0.55 * t; p = vec3(cos(a) * r, 0.50 + (0.9 + 1.0 * j) * t - 1.75 * t * t, sin(a) * r); }
    else if (kind < 2.5) { float w = (floor(q * ${RIM_JETS.n}.0) + 0.5) * ${(6.2831853 / RIM_JETS.n).toFixed(6)}, r = 0.30 * t * j; p = vec3(cos(w) * ${RIM_JETS.to.toFixed(2)} + cos(a) * r, 0.50 + (0.8 + 0.9 * j) * t - 1.6 * t * t, sin(w) * ${RIM_JETS.to.toFixed(2)} + sin(a) * r); }
    else if (kind < 3.5) { float r = 0.96 + (j - 0.5) * 0.1 + (q - 0.5) * 0.25 * t; p = vec3(cos(a) * r, 2.50 + 0.75 * t - 1.0 * t * t, sin(a) * r); size *= 0.8; }
    else if (kind < 4.5) { float w = floor(q * 24.0) / 24.0 * 6.2831853, y = t * t, r = mix(1.47, ${POOL.lands.toFixed(2)}, t); p = vec3(cos(w + (j - 0.5) * 0.05) * r, 2.5 - 2.0 * y, sin(w + (j - 0.5) * 0.05) * r); size *= 0.9; }
    else { float r = ${POOL.lands.toFixed(2)} + (j - 0.5) * 0.7; p = vec3(cos(a) * r + 0.35 * t, 0.62 + 0.75 * t, sin(a) * r); size = 0.42 + 0.35 * j; }
    vA = kind > 4.5 ? 0.055 * sin(t * 3.14159) : 0.9 * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.85, 1.0, t)); if (p.y < 0.49) vA = 0.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(1.2, size * uScale / -mv.z);
  }`;
const SPRAY_FS = `uniform vec3 uCol; varying float vA; void main() { vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0; float a = vA * (1.0 - smoothstep(0.25, 1.0, r)); if (a < 0.01) discard; gl_FragColor = vec4(uCol * (0.8 + 0.5 * (0.5 - q.y)), a);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`;

function buildFountain(waterN) {
  const R = seeded(8128), FT = FX.fountain = { u: { uNight: { value: 0 }, uTime: FX.wind, uSun: { value: SUN_DIR } } }, PI = Math.PI, stone = aged("fount", { roughness: 0.86 }), bronze = aged("bronze", { roughness: 0.42, metalness: 0.7 }), fine = LIGHT ? 0.5 : 1, rocks = [], metal = [];
  bronze.userData.env = 0.6;
  // turned stone, then carved: carve(angle, height, radius) scales the radius
  const turned = (pts, seg, y, carve) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), Math.round(seg * fine)); if (carve) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), h = P.getY(i), z = P.getZ(i), k = carve(Math.atan2(z, x), h, Math.hypot(x, z)); P.setXYZ(i, x * k, h, z * k); } g.computeVertexNormals(); const N = g.attributes.normal, n = pts.length; for (let j = 0; j < n; j++) { const a = j, b = N.count - n + j, m = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, m.x, m.y, m.z); N.setXYZ(b, m.x, m.y, m.z); } } g.translate(0, y, 0); rocks.push(g); return g; };
  const bump = (x, a, b) => (x <= a || x >= b ? 0 : Math.sin((x - a) / (b - a) * PI)), lobes = (a, n) => Math.pow(Math.abs(Math.cos(a * n / 2)), 0.75);

  /* the basin: a step, a wall carved in rounded lobes between two mouldings, a broad rim to sit on */
  const wallPts = [[3.94, 0], [3.94, 0.055], [3.90, 0.075], [3.70, 0.08], [3.70, 0.105], [3.735, 0.13], [3.735, 0.155], [3.67, 0.175], ...[0.20, 0.23, 0.26, 0.29, 0.32, 0.35, 0.38, 0.41].map(y => [3.66 + 0.02 * Math.sin((y - 0.2) / 0.21 * PI), y]), [3.68, 0.435], [3.74, 0.45], [3.75, 0.475], [3.80, 0.50], [3.885, 0.52], [3.91, 0.55], [3.90, 0.585], [3.85, 0.61], [3.60, 0.625], [3.36, 0.615], [3.305, 0.58], [3.295, 0.53], [3.30, 0.10]];
  turned(wallPts, 448, 0, (a, y, r) => (r > 3.6 ? 1 + 0.026 * lobes(a, 72) * Math.pow(bump(y, 0.17, 0.44), 0.45) : 1));
  // eight blocks in the wall, each with a bronze shell on top that the jet comes from
  for (let k = 0; k < RIM_JETS.n; k++) {
    const a = (k + 0.5) / RIM_JETS.n * 2 * PI, T = new THREE.Matrix4().makeRotationY(-a + PI / 2), block = (w, h, d, y, r) => rocks.push(new THREE.BoxGeometry(w, h, d).translate(0, y, r).applyMatrix4(T)); block(0.50, 0.32, 0.20, 0.31, 3.69); block(0.36, 0.20, 0.03, 0.31, 3.80); block(0.58, 0.06, 0.22, 0.13, 3.71); block(0.60, 0.13, 0.66, 0.575, 3.60);
    { const g = new THREE.SphereGeometry(0.10, 14, 10); g.scale(1, 1, 0.32).translate(0, 0.31, 3.815); rocks.push(g.applyMatrix4(T)); }
    // (a bronze flower for each: eight petals round the nozzle)
    for (let q = 0; q < 8; q++) metal.push(new THREE.SphereGeometry(1, 7, 5).scale(0.026, 0.009, 0.052).translate(0, 0, 0.055).rotateX(-0.45).rotateY(q * PI / 4).rotateX(-0.62).translate(0, 0.668, 3.44).applyMatrix4(T)); metal.push(new THREE.SphereGeometry(0.045, 14, 8).scale(1, 0.7, 1).translate(0, 0.655, 3.445).applyMatrix4(T));
    metal.push(new THREE.CylinderGeometry(0.022, 0.030, 0.10, 12).rotateX(-0.62).translate(0, 0.695, 3.415).applyMatrix4(T));
  }

  /* the middle: an eight-sided plinth, a fluted column with a collar of leaves, the two bowls */
  turned([[1.22, 0], [1.22, 0.26], [1.18, 0.31], [1.08, 0.34], [1.05, 0.40], [1.05, 0.56], [1.09, 0.60], [1.09, 0.65], [1.0, 0.70], [0.55, 0.73], [0.2, 0.74]], 8 / fine, 0.12, null).rotateY(PI / 8);
  { const g = rocks.pop().toNonIndexed(); g.computeVertexNormals(); rocks.push(g); }   // (with sharp edges)
  const leafy = (a, y) => 1 + 0.16 * bump(y, 0.98, 1.38) * Math.pow(Math.abs(Math.cos(a * 4)), 0.6) * (0.75 + 0.25 * Math.cos(a * 32));
  turned([[0.50, 0], [0.50, 0.06], [0.42, 0.10], [0.36, 0.16], [0.30, 0.22], [0.27, 0.30], ...[0.36, 0.5, 0.64, 0.78, 0.9].map(y => [0.255 - (y - 0.36) * 0.02, y]), [0.27, 0.96], [0.31, 1.0], [0.30, 1.06], [0.30, 1.14], [0.33, 1.22], [0.40, 1.29], [0.46, 1.33], [0.40, 1.38], [0.36, 1.42]], 160, 0.84, (a, y) => (y > 0.3 && y < 0.95 ? 1 + 0.055 * Math.cos(a * 14) : leafy(a, y)));
  const bowl = (pts, y, n, seg) => { const top = Math.max(...pts.map(p => p[1])), wide = Math.max(...pts.map(p => p[0])); return turned(pts, seg, y, (a, h, r) => { const t = r / wide, under = h < top * 0.86 ? 1 + 0.050 * lobes(a, n) * Math.pow(bump(t, 0.25, 0.99), 0.6) : 1, lip = h > top * 0.80 && r > wide * 0.86 ? 1 + 0.026 * Math.cos(a * n) : 1; return under * lip; }); };
  bowl([[0.30, 0], [0.50, 0.02], [0.75, 0.065], [0.98, 0.125], [1.16, 0.20], [1.30, 0.285], [1.40, 0.37], [1.445, 0.43], [1.455, 0.465], [1.43, 0.485], [1.37, 0.485], [1.32, 0.45], [1.18, 0.33], [0.9, 0.24], [0.45, 0.20], [0.15, 0.20]], 2.05, 24, 288);
  turned([[0.28, 0], [0.28, 0.08], [0.20, 0.13], [0.145, 0.20], [0.125, 0.30], ...[0.42, 0.54, 0.64].map(y => [0.12, y]), [0.14, 0.70], [0.19, 0.74], [0.18, 0.79], [0.24, 0.86], [0.24, 0.90]], 80, 2.25, (a, y) => (y > 0.2 && y < 0.68 ? 1 + 0.07 * Math.cos(a * 10) : 1));
  bowl([[0.14, 0], [0.30, 0.02], [0.46, 0.07], [0.59, 0.145], [0.67, 0.215], [0.71, 0.265], [0.72, 0.29], [0.70, 0.305], [0.655, 0.30], [0.62, 0.27], [0.45, 0.185], [0.2, 0.15], [0.06, 0.15]], 3.13, 14, 168);
  turned([[0.13, 0], [0.13, 0.05], [0.075, 0.09], [0.06, 0.17], [0.085, 0.22], [0.11, 0.25], [0.05, 0.28]], 32, 3.26, null);

  /* the dolphins, as old stonemasons drew them: a round brow, a beak, scales, a crest down the back, a tail curled under the bowl */
  for (let k = 0; k < SPOUTS.n; k++) dolphin(new THREE.Matrix4().makeRotationY(-(k + 0.5) / SPOUTS.n * 2 * PI));
  function dolphin(T) {
    const keys = [[1.33, 0.835, 0.050, 0.060], [1.26, 0.865, 0.072, 0.085], [1.17, 0.915, 0.130, 0.125], [1.05, 0.985, 0.185, 0.160], [0.91, 1.045, 0.198, 0.172], [0.77, 1.14, 0.185, 0.165], [0.66, 1.29, 0.158, 0.145], [0.61, 1.47, 0.128, 0.120], [0.63, 1.65, 0.098, 0.096], [0.71, 1.81, 0.070, 0.074], [0.83, 1.925, 0.046, 0.056], [0.95, 1.985, 0.028, 0.044]];
    const line = new THREE.CatmullRomCurve3(keys.map(q => V(q[0], q[1], 0))), h = keyed(keys.map((q, i) => [i / (keys.length - 1), q[2]])), w = keyed(keys.map((q, i) => [i / (keys.length - 1), q[3]])), n = Math.round(110 * fine), M = Math.round(16 * fine) * 2, pos = [], ix = [], p = V(0, 0, 0), t = V(0, 0, 0);
    for (let i = 0; i <= n; i++) { const u = i / n; line.getPoint(u, p); line.getTangent(u, t); const nx = -t.y, ny = t.x;   // (nx, ny): across the body in its own plane, toward its back
      for (let j = 0; j < M; j++) { const a = j / M * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), scale = u > 0.34 && u < 0.90 ? 0.017 * Math.pow(Math.abs(Math.sin(u * 62 + (j % 2) * 1.57)), 0.7) * Math.min(1, (u - 0.34) * 12, (0.9 - u) * 10) * (0.35 + 0.65 * Math.abs(sa)) : 0, brow = 0.030 * Math.exp(-Math.pow((u - 0.235) / 0.05, 2)) * Math.max(0, -ca), lips = 0.012 * Math.exp(-Math.pow((u - 0.02) / 0.02, 2)), hh = h(u) + scale + lips, ww = w(u) + scale + lips; pos.push(p.x - nx * ca * (hh + brow), p.y - ny * ca * (hh + brow), sa * ww); if (i) { const A = (i - 1) * M + j, B = (i - 1) * M + (j + 1) % M; ix.push(A, A + M, B, B, A + M, B + M); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals();
    { const N = g.attributes.normal, C = V(0, 0, 0); line.getPoint(0.4, C); const i = Math.round(0.4 * n) * M; if ((g.attributes.position.getX(i) - C.x) * N.getX(i) + (g.attributes.position.getY(i) - C.y) * N.getY(i) < 0) { const I = g.index.array; for (let q = 0; q < I.length; q += 3) { const s = I[q]; I[q] = I[q + 1]; I[q + 1] = s; } g.computeVertexNormals(); } }
    const add = (q, x, y, z, rx, ry, rz) => rocks.push(q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z)).applyMatrix4(T)); rocks.push(g.applyMatrix4(T));
    // a carved fin: a curved leaf with ribs, thick at its root
    const fin = (len, wide, bend, nu, nv) => { nu = nu || 9; nv = nv || 6; const P = [], I = []; [1, -1].forEach(s => { const b = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv * 2 - 1, e = Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.4))) * (0.35 + 0.65 * Math.sin(Math.min(1, u * 1.7 + 0.25) * PI / 2)); P.push(u * len, v * wide * e + bend * u * u * len, s * (0.020 * (1 - u) + 0.006 + 0.005 * Math.cos(v * 12))); if (i && j) { const a = b + (j - 1) * (nu + 1) + i - 1, c = a + nu + 1; if (s > 0) I.push(a, a + 1, c, a + 1, c + 1, c); else I.push(a, c, a + 1, a + 1, c, c + 1); } } }); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); q.setIndex(I); q.computeVertexNormals(); return q; };
    [-1, 1].forEach(s => {
      add(fin(0.34, 0.10, -0.25 * s), 0.93, 0.96, s * 0.13, s * 0.5, -s * 0.95 + PI * 0, -2.55); add(fin(0.30, 0.095, 0.28 * s), 0.95, 1.985, s * 0.02, 0, -s * 0.85, 0.25);
      add(new THREE.SphereGeometry(0.032, 12, 9), 1.13, 1.015, s * 0.122); add(new THREE.TorusGeometry(0.043, 0.015, 7, 16), 1.13, 1.018, s * 0.120, 0, s * 0.45, 0);
      rocks.push(wire([V(1.335, 0.830, s * 0.045), V(1.27, 0.848, s * 0.083), V(1.18, 0.880, s * 0.128), V(1.09, 0.925, s * 0.158), V(1.04, 0.975, s * 0.168)], 0.013, false, 6).applyMatrix4(T)); rocks.push(wire([V(1.33, 0.862, s * 0.040), V(1.25, 0.905, s * 0.078), V(1.18, 0.965, s * 0.100)], 0.010, false, 6).applyMatrix4(T));
    });
    for (let i = 0; i < 9; i++) { const u = 0.30 + i * 0.066; line.getPoint(u, p); line.getTangent(u, t); const nx = t.y, ny = -t.x, s = 0.085 * Math.sin((i + 1) / 10 * PI) + 0.03, b = h(u) * 0.9; add(fin(s * 1.5, s * 0.75, 0.5, 5, 3), p.x + nx * b * -1, p.y + ny * b * -1, 0, 0, 0, Math.atan2(-ny, -nx) + 0.5); }
  }

  /* the buckyball: a point a third of the way along each edge of an icosahedron, from both ends */
  { const f = (1 + Math.sqrt(5)) / 2, ico = [[0, 1, f], [0, 1, -f], [0, -1, f], [0, -1, -f], [1, f, 0], [1, -f, 0], [-1, f, 0], [-1, -f, 0], [f, 0, 1], [f, 0, -1], [-f, 0, 1], [-f, 0, -1]].map(v => V(...v)), near = (a, b) => a !== b && a.distanceTo(b) < 2.1, atoms = [], size = 0.235, y = 3.79;
    ico.forEach((a, i) => ico.forEach((b, j) => { if (near(a, b)) atoms.push({ i, j, p: a.clone().multiplyScalar(2).add(b).divideScalar(3) }); })); const k = size / atoms[0].p.length(); atoms.forEach(q => q.p.multiplyScalar(k)); const bond = atoms[0].p.distanceTo(atoms.find(q => q.i === atoms[0].j && q.j === atoms[0].i).p);
    atoms.forEach((q, i) => { metal.push(new THREE.SphereGeometry(0.0185, 8, 6).translate(q.p.x, q.p.y + y, q.p.z)); atoms.forEach((s, j) => { if (j > i && q.p.distanceTo(s.p) < bond * 1.05) { const g = new THREE.CylinderGeometry(0.0105, 0.0105, bond, 7, 1, true), d = s.p.clone().sub(q.p).normalize(); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d))); const c = q.p.clone().add(s.p).multiplyScalar(0.5); metal.push(g.translate(c.x, c.y + y, c.z)); } }); }); }
  [[rocks, stone], [metal, bronze]].forEach(([list, m]) => { const g = joinGeos(list.map(q => { if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); return q; })), o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.userData.keep = true; world.add(o); });

  /* the water: the pool and the two bowls */
  const size = LIGHT ? 512 : 1024, mosaic = ctex(size, size, (g, w) => {   // a floor of six-sided tiles, like a sheet of graphene: blues, a gold ring, a white and gold border
    g.fillStyle = "#26444a"; g.fillRect(0, 0, w, w); const t = w / 86, blues = ["#17506e", "#1d6280", "#123f58", "#27748a", "#1f6a74", "#195a66"], dy = t * 1.5, dx = t * Math.sqrt(3);
    for (let j = -1; j * dy < w + t; j++) for (let i = -1; i * dx < w + t; i++) { const x = i * dx + (j % 2 ? dx / 2 : 0), y = j * dy, r = Math.hypot(x - w / 2, y - w / 2) / (w / 2), a = Math.atan2(y - w / 2, x - w / 2), wave = 0.80 + 0.045 * Math.sin(a * 12); let c = blues[(R() * 6) | 0]; if (r > 0.93) c = R() < 0.5 ? "#e6dfc8" : "#d6cba8"; else if (r > 0.90) c = "#c7973a"; else if (Math.abs(r - wave) < 0.026) c = "#dfe6dc"; else if (Math.abs(r - wave) < 0.044) c = "#c99a3c"; else if (r > 0.52 && r < 0.555) c = "#d8b354"; else if (r > 0.60 && r < 0.72 && Math.abs(Math.sin(a * 6)) > 0.93) c = "#cfe0d8"; else if (r < 0.5) c = ["#25788a", "#2f8790", "#1f6a80"][(R() * 3) | 0]; if (R() < 0.04) c = "#58a09c"; g.fillStyle = c; g.beginPath(); for (let q = 0; q < 6; q++) { const b = q * PI / 3 + PI / 6; g[q ? "lineTo" : "moveTo"](x + Math.cos(b) * t * 0.90, y + Math.sin(b) * t * 0.90); } g.fill(); }
    for (let i = 0; i < 46; i++) { const a = R() * 6.283, r = (0.45 + 0.42 * R()) * w / 2; g.fillStyle = R() < 0.5 ? "#d9b45e" : "#b98a5a"; g.beginPath(); g.arc(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r, w * 0.0042, 0, 7); g.fill(); }   // coins, for luck
  });
  const cw = 128, cells = Array.from({ length: 24 }, () => [R() * cw, R() * cw]), net = greyTex(cw, cw, (x, y) => { let d1 = 1e9, d2 = 1e9; cells.forEach(([px, py]) => { for (const ox of [-cw, 0, cw]) for (const oy of [-cw, 0, cw]) { const d = Math.hypot(x - px - ox, y - py - oy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } }); return 0.22 + 0.78 * Math.pow(1 - THREE.MathUtils.smoothstep(d2 - d1, 0, 9), 2); }).tex;
  const shader = (fs, u, o) => { const m = new THREE.ShaderMaterial(Object.assign({ vertexShader: WATER_VS, fragmentShader: fs, fog: true, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), FT.u, u) }, o || {})); return m; }, val = v => ({ value: v });
  [[POOL.r, POOL.y, POOL.y - POOL.floor, POOL.lands, 1], [1.345, 2.505, 0.13, 0.96, 0], [0.635, 3.415, 0.09, 0.30, 0]].forEach(([r, y, deep, ring, big]) => {
    const o = flat(new THREE.CircleGeometry(r, 96), shader(POOL_FS, { uMosaic: val(mosaic), uWaves: val(waterN), uNet: val(net), uStone: val(stoneNoise()), uR: val(r), uDeep: val(deep), uRing: val(ring), uBig: val(big), uN: val(new THREE.Vector2(RIM_JETS.n, SPOUTS.n)), uAt: val(new THREE.Vector2(RIM_JETS.to, SPOUTS.to)) }), 0, y, 0); o.userData.keep = true; o.receiveShadow = false;
  });

  /* the water: sheets and jets */
  const streak = (() => { const c = canvasOf(128, 256), g = c.getContext("2d"); g.fillStyle = "#111"; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 420; i++) { const x = R() * 128, y = R() * 256, l = 10 + R() * 70, w = 1 + R() * 3; g.strokeStyle = `rgba(255,255,255,${(0.15 + R() * 0.6).toFixed(2)})`; g.lineWidth = w; [-128, 0, 128].forEach(p => [-256, 0, 256].forEach(o => { g.beginPath(); g.moveTo(x + p, y + o); g.lineTo(x + p, y + o + l); g.stroke(); })); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const falling = (geo, strands, speed, long, alpha, lamp) => { const o = new THREE.Mesh(geo, shader(FALL_FS, { uStreak: val(streak), uStrands: val(strands), uSpeed: val(speed), uLong: val(long), uAlpha: val(alpha), uLamp: val(new THREE.Color(...lamp)) }, { transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.renderOrder = 2; o.userData.keep = true; world.add(o); return o; };
  // a curtain from a bowl's edge: v follows the drop from 0 to 1
  const curtain = (r0, y0, r1, y1, seg) => { const n = 18, pos = [], uv = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= seg; i++) { const f = j / n, a = i / seg * 2 * PI, r = r0 + (r1 - r0) * Math.sqrt(f); pos.push(Math.cos(a) * r, y0 - (y0 - y1) * f, Math.sin(a) * r); uv.push(i / seg, f); if (i && j) { const A = (j - 1) * (seg + 1) + i - 1, B = A + seg + 1; ix.push(A, A + 1, B, A + 1, B + 1, B); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const cyan = [0.07, 0.46, 0.50]; falling(curtain(POOL.lip[0] + 0.015, POOL.lip[1], POOL.lands, POOL.y, Math.round(192 * fine)), POOL.lip[2], 1.5, 1.6, 1.0, cyan); falling(curtain(POOL.top[0] + 0.01, POOL.top[1], 0.96, 2.505, Math.round(112 * fine)), POOL.top[2], 1.3, 1.1, 1.0, cyan);
  // jets: a tube along the arc, a little fatter where it lands; u round it, v along it
  const jet = (pts, r0, r1) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 1, 7, false), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const v = U.getX(i), r = r0 + (r1 - r0) * v; P.setXYZ(i, P.getX(i) - N.getX(i) * (1 - r), P.getY(i) - N.getY(i) * (1 - r), P.getZ(i) - N.getZ(i) * (1 - r)); U.setXY(i, U.getY(i), v); } return g; };
  const arc = (J, turn, k) => { const a = (k + turn) / J.n * 2 * PI, pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, r = J.from + (J.to - J.from) * t, y = J.y0 + (POOL.y - J.y0) * t + J.up * 4 * t * (1 - t); pts.push(V(Math.cos(a) * r, y, Math.sin(a) * r)); } return pts; };
  falling(joinGeos(Array.from({ length: RIM_JETS.n }, (_, k) => jet(arc(RIM_JETS, 0.5, k), 0.020, 0.034))), 0, 1.7, 2.0, 1.25, cyan); falling(joinGeos(Array.from({ length: SPOUTS.n }, (_, k) => jet(arc(SPOUTS, 0.5, k), 0.034, 0.055))), 0, 1.4, 1.0, 1.25, cyan);
  falling(joinGeos([jet([V(0, 3.82, 0), V(0.004, 4.2, 0), V(-0.003, 4.6, 0.003), V(0, 4.92, 0)], 0.020, 0.040), jet([V(0, 4.92, 0), V(0.05, 4.93, 0.01), V(0.11, 4.7, 0.02), V(0.16, 4.25, 0.03), V(0.20, 3.45, 0.04)], 0.018, 0.028), jet([V(0, 4.92, 0), V(-0.04, 4.94, 0.03), V(-0.08, 4.7, 0.08), V(-0.12, 4.25, 0.12), V(-0.15, 3.45, 0.16)], 0.018, 0.028), jet([V(0, 4.92, 0), V(0.01, 4.94, -0.05), V(0.02, 4.7, -0.11), V(0.03, 4.25, -0.16), V(0.04, 3.45, -0.21)], 0.018, 0.028)]), 0, 1.5, 1.4, 1.1, [0.08, 0.40, 0.44]);

  /* spray */
  { const share = LIGHT ? 0.4 : 1, kinds = [[0, 220], [1, 620], [2, 260], [3, 160], [4, 420], [5, 46]], seeds = []; kinds.forEach(([k, n]) => { for (let i = 0; i < n * share; i++) seeds.push(k, R() * 6.283, R(), 0.8 + R() * 0.4); }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(seeds.length / 4 * 3), 3)); g.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 4));
    FX.jets = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: SPRAY_VS, fragmentShader: SPRAY_FS, transparent: true, depthWrite: false, uniforms: { uTime: FX.wind, uScale: val(400), uCol: val(new THREE.Color()) } })); g.boundingSphere = new THREE.Sphere(V(0, 2.5, 0), 4.5); FX.jets.renderOrder = 3; world.add(FX.jets); }
  CAMPUS.circles.push([0, 0, 3.95, "fountain"]); fountainNight(false);
}
// by night, lamps under the water light the floor, the falling water and the stone above
function fountainNight(on) { const FT = FX.fountain; if (!FT) return; FT.u.uNight.value = on ? 1 : 0; FT.u.uSun.value = on ? MOON_DIR : SUN_DIR; FX.jets.material.uniforms.uCol.value.setRGB(...(on ? [0.12, 0.50, 0.55] : [1.05, 1.02, 0.98])); }
// per frame: the water runs by itself (its shaders share the campus's clock); the pond's ducks, and the size of the spray
function updateFountain(dt, time) { if (!FX.fountain) return; updatePond(dt, time); FX.jets.material.uniforms.uScale.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5]; }
