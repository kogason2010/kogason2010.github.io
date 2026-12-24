/* js/campus/stone.js — Weathered materials for the campus: old stone blocks, pale limestone, handmade brick, flaking
   plaster, carved trim, clay tiles, slate, oak, aged copper and flagstones. Each one is a standard lit material whose colour
   and relief are painted by its shader from where the surface is in the world, so nothing repeats: every block and brick has
   its own colour, there's damp and moss near the ground, soot under the eaves and streaks below the sills. The noise it all
   comes from is one small texture, made here.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// lamp: the colour of the lanterns' light on the stone round them (atmosphere.js); lamps: where they hang, and how far each reaches
const STONE = { noise: null, made: {}, lamp: { value: new THREE.Color(0, 0, 0) }, lamps: { value: [
  new THREE.Vector4(0, 4.1, 34.2, 17),        // the Library's porch
  new THREE.Vector4(30.7, 3.4, 0, 11),        // NCA's door
  new THREE.Vector4(-30.7, 3.5, 0, 11),       // Mathematics
  new THREE.Vector4(0, 2.9, -16.7, 10),       // the lab's porch
  new THREE.Vector4(-17, 2.3, -8.9, 9),       // the café's front
  new THREE.Vector4(56.9, 2.4, 32, 11),       // the gate
  new THREE.Vector4(6.8, 1.15, -6.8, 5.5),    // under the DNA sculpture
] } };

// Tileable noise, 32 cells across: red has five octaves of it (cloudy with fine grain), green just the first (soft blobs)
function stoneNoise() {
  if (STONE.noise) return STONE.noise;
  const S = 1024, sum = new Float32Array(S * S), soft = new Float32Array(S * S), R = seeded(8128);
  for (let o = 0, N = 32, amp = 0.5; o < 5; o++, N *= 2, amp *= 0.5) {
    const g = new Float32Array(N * N), step = N / S; for (let i = 0; i < g.length; i++) g[i] = R();
    const at = new Uint16Array(S), nx = new Uint16Array(S), t = new Float32Array(S);
    for (let i = 0; i < S; i++) { const f = i * step, k = Math.floor(f), u = f - k; at[i] = k; nx[i] = (k + 1) % N; t[i] = u * u * (3 - 2 * u); }
    for (let y = 0; y < S; y++) {
      const a = at[y] * N, b = nx[y] * N, v = t[y];
      for (let x = 0; x < S; x++) {
        const i = at[x], j = nx[x], u = t[x], top = g[a + i] + (g[a + j] - g[a + i]) * u, bot = g[b + i] + (g[b + j] - g[b + i]) * u, n = top + (bot - top) * v;
        sum[y * S + x] += n * amp; if (!o) soft[y * S + x] = n;
      }
    }
  }
  const px = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { px[i * 4] = sum[i] * 255; px[i * 4 + 1] = soft[i] * 255; px[i * 4 + 3] = 255; }
  const tex = STONE.noise = new THREE.DataTexture(px, S, S, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}
const NOISE_GLSL = `
  uniform sampler2D uStone;
  float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { return texture2D(uStone, p / 32.0).g; }
  float fb(vec2 p) { return texture2D(uStone, p / 32.0).r; }
`;
// handmade bricks in Flemish bond (a long one, then an end-on one), some burnt dark, in lime mortar; the fourth number is the height
const BRICK_GLSL = `
  vec4 bricks(vec2 p) {
    vec2 q = p + (vec2(vn(p * 2.1), vn(p * 2.1 + 9.0)) - 0.5) * 0.022; float ch = 0.088, row = floor(q.y / ch), u = q.x / 0.40 + row * 0.5 + (h12(vec2(row, 5.0)) - 0.5) * 0.12;
    float f = fract(u) * 0.40, end = step(0.268, f), len = mix(0.268, 0.132, end), x = f - end * 0.268; vec2 id = vec2(floor(u) * 2.0 + end, row);
    float near = 1.0 - smoothstep(0.014, 0.060, fwidth(p.x) + fwidth(p.y)), far = 1.0 - smoothstep(0.06, 0.30, fwidth(p.x) + fwidth(p.y));
    vec2 e = min(vec2(x, fract(q.y / ch) * ch), vec2(len, ch) - vec2(x, fract(q.y / ch) * ch)); float d = min(e.x, e.y) + (fb(p * 17.0) - 0.5) * 0.008, ka = h12(id), kb = h12(id + 4.4);
    vec3 c = mix(vec3(0.225, 0.062, 0.034), vec3(0.345, 0.112, 0.056), ka); c = mix(c, vec3(0.42, 0.175, 0.082), step(0.86, kb)); c = mix(c, vec3(0.105, 0.048, 0.042), step(kb, 0.10 + 0.16 * end));
    c = mix(vec3(0.275, 0.092, 0.050), c, far); c *= 0.74 + 0.5 * fb(p * 5.0 + id); vec3 lime = vec3(0.37, 0.315, 0.235) * (0.55 + 0.6 * fb(p * 12.0));
    c = mix(mix(c, lime, 0.17), mix(lime, c, smoothstep(0.004, 0.011, d)), near);
    return vec4(c, (smoothstep(0.0, 0.016, d) * 0.010 + fb(p * 26.0) * 0.004 + ka * 0.003) * near);
  }`;
// What each surface looks like at p, metres across it. Each sets c, its colour, and H, its height in metres (for the relief).
const AGED_GLSL = {
  // squared blocks in courses of different heights, each block its own length and colour, pitted, in sandy mortar
  blocks: `
    vec2 q = p + (vec2(vn(p * 1.3), vn(p * 1.3 + 9.0)) - 0.5) * 0.06;
    float yy = q.y / 0.40 + sin(q.y * 1.9) * 0.32 + sin(q.y * 4.3 + 1.0) * 0.11, row = floor(yy), ch = 0.40 / (1.0 + 0.243 * cos(q.y * 1.9) + 0.189 * cos(q.y * 4.3 + 1.0));
    float bw = 0.62 + 0.5 * h12(vec2(row, 8.0)), bu = q.x / bw + h12(vec2(row, 3.0)) * 7.0, bend = bu * 2.1 + row * 1.7; bu += 0.22 * sin(bend);
    float bs = bw / (1.0 + 0.46 * cos(bend));
    vec2 id = vec2(floor(bu), row), e = vec2(fract(bu) * bs, fract(yy) * ch); e = min(e, vec2(bs, ch) - e);
    float d = min(e.x, e.y); if (e.x < 0.08 && e.y < 0.08) d = 0.08 - length(vec2(0.08) - e);
    d += (fb(p * 7.0) - 0.5) * 0.022;
    float near = 1.0 - smoothstep(0.03, 0.14, fwidth(p.x) + fwidth(p.y)), ka = h12(id), kb = h12(id + 7.7);
    c = mix(vec3(0.42, 0.275, 0.135), vec3(0.57, 0.41, 0.235), ka); c = mix(c, vec3(0.37, 0.20, 0.11), step(0.84, kb) * 0.8); c = mix(c, vec3(0.46, 0.375, 0.265), step(kb, 0.2) * 0.85);
    float pit = fb(p * 22.0 + id * 5.0); c *= 0.74 + 0.46 * fb(p * 3.1 + id * 3.0); c *= 1.0 - 0.35 * smoothstep(0.62, 0.75, pit) * near;
    float jt = smoothstep(0.006, 0.030, d); vec3 mortar = vec3(0.40, 0.315, 0.20) * (0.45 + 0.5 * fb(p * 14.0));
    c = mix(mortar, c, mix(0.9, jt, near)); c *= mix(1.0, 0.80 + 0.20 * smoothstep(0.02, 0.075, d), near);
    H = (smoothstep(0.0, 0.060, d) * 0.020 + fb(p * 6.0 + id) * 0.016 + pit * 0.006 + ka * 0.006) * near;`,
  // old brick walls
  brick: `
    vec4 b = bricks(p); c = b.rgb; H = b.a; c = mix(c, vec3(0.36, 0.30, 0.24), smoothstep(0.62, 0.80, fb(p * 0.7 + 21.0)) * 0.30);`,
  // pale limestone in big, even blocks with fine joints; the ground floor is cut with deep ones (rustication)
  lime: `
    float cut = step(p.y, uCut), ch = 0.52, bw = 1.04, row = floor(p.y / ch), u = p.x / bw + row * 0.5; vec2 id = vec2(floor(u), row), e = vec2(fract(u) * bw, fract(p.y / ch) * ch); e = min(e, vec2(bw, ch) - e);
    float d = min(e.x, e.y) + (fb(p * 9.0) - 0.5) * 0.010, near = 1.0 - smoothstep(0.03, 0.16, fwidth(p.x) + fwidth(p.y)), ka = h12(id);
    c = mix(vec3(0.285, 0.238, 0.170), vec3(0.395, 0.338, 0.250), ka); c = mix(c, vec3(0.35, 0.275, 0.185), step(0.84, h12(id + 2.2)) * 0.7); c *= 0.76 + 0.44 * fb(p * 2.7 + id * 3.0);
    c *= 1.0 - 0.25 * smoothstep(0.62, 0.75, fb(p * 19.0 + id)) * near; float w = mix(0.012, 0.040, cut); c = mix(c * 0.45, c, mix(mix(0.95, 0.86, cut), smoothstep(w * 0.4, w, d), near));
    H = (smoothstep(0.0, w * 1.4, d) * mix(0.007, 0.030, cut) + fb(p * 7.0 + id) * 0.010) * near;`,
  // lime plaster: patchy, cracked, and gone in places, down to the brick
  plaster: `
    float big = fb(p * 0.9 + 3.0), fine = fb(p * 7.0); c = mix(vec3(0.47, 0.355, 0.215), vec3(0.62, 0.50, 0.335), smoothstep(0.25, 0.75, big)); c *= 0.80 + 0.36 * fine;
    float crack = abs(fb(p * 1.6 + 7.0) - 0.5), near = 1.0 - smoothstep(0.02, 0.10, fwidth(p.x) + fwidth(p.y)); c *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.006, crack)) * smoothstep(0.45, 0.6, fb(p * 0.6 + 1.0)) * near;
    float low = 1.0 - smoothstep(0.8, 2.6, vWP.y), gone = smoothstep(0.0, 0.035, fb(p * 0.75 + 13.0) + (fine - 0.5) * 0.16 + low * 0.075 - 0.665); vec4 b = bricks(p);
    H = mix(0.030 + fine * 0.010, b.a, gone); c = mix(c * (1.0 - 0.35 * smoothstep(0.0, 1.0, gone * (1.0 - gone) * 4.0)), b.rgb, gone);`,
  // smoother, paler dressed stone: sills, arches, columns, kerbs
  trim: `
    c = mix(vec3(0.40, 0.30, 0.185), vec3(0.55, 0.43, 0.285), fb(p * 1.7)); c *= 0.86 + 0.26 * fb(p * vec2(5.0, 14.0)); H = fb(p * 11.0) * 0.010;`,
  // the same, cleaner and greyer, without the Library's weather: planters, plinths, the trim on NCA
  dressed: `
    c = mix(vec3(0.36, 0.30, 0.225), vec3(0.49, 0.42, 0.325), fb(p * 1.7)); c *= 0.80 + 0.36 * fb(p * vec2(5.0, 9.0)); c *= 0.86 + 0.28 * fb(p * 0.8 + 3.0); H = fb(p * 11.0) * 0.010;`,
  // irregular paving with soil and moss in the joints
  flag: `
    vec2 w = vWP.xz, q = w * 1.55 + (vec2(vn(w * 2.0), vn(w * 2.0 + 5.0)) - 0.5) * 0.35, ip = floor(q), fp = fract(q), id = vec2(0.0); float d1 = 9.0, d2 = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j)), o = vec2(h12(ip + g), h12(ip + g + 31.0)) * 0.8 + 0.1; float dd = length(g + o - fp);
      if (dd < d1) { d2 = d1; d1 = dd; id = ip + g; } else if (dd < d2) d2 = dd;
    }
    float gap = d2 - d1, near = 1.0 - smoothstep(0.05, 0.5, fwidth(w.x) + fwidth(w.y));
    c = mix(vec3(0.25, 0.195, 0.13), vec3(0.41, 0.33, 0.23), h12(id)); c = mix(c, vec3(0.42, 0.31, 0.22), step(0.8, h12(id + 3.0)) * 0.7); c *= 0.74 + 0.5 * fb(w * 4.0 + id * 2.0);
    float jt = smoothstep(0.02, 0.09, gap + (fb(w * 11.0) - 0.5) * 0.09); vec3 soil = mix(vec3(0.115, 0.085, 0.050), vec3(0.055, 0.090, 0.024), smoothstep(0.35, 0.6, fb(w * 1.3))) * (0.5 + fb(w * 16.0)); c *= 1.0 - 0.3 * smoothstep(0.60, 0.74, fb(w * 21.0 + id)) * near;
    c = mix(soil, c, mix(0.82, jt, near)); H = (smoothstep(0.0, 0.16, gap) * 0.020 + fb(w * 9.0) * 0.012) * near;`,
  // small granite setts in rows, polished by wheels, soil and moss between them
  setts: `
    vec2 w = vWP.xz + (vec2(vn(vWP.xz * 1.7), vn(vWP.xz * 1.7 + 5.0)) - 0.5) * 0.07; float ch = 0.155, row = floor(w.y / ch), bw = 0.175 + 0.05 * h12(vec2(row, 2.0)), u = w.x / bw + h12(vec2(row, 9.0)) * 5.0;
    vec2 id = vec2(floor(u), row), e = vec2(fract(u) * bw, fract(w.y / ch) * ch); e = min(e, vec2(bw, ch) - e); float d = min(e.x, e.y); if (e.x < 0.035 && e.y < 0.035) d = 0.035 - length(vec2(0.035) - e); d += (fb(w * 17.0) - 0.5) * 0.012;
    float near = 1.0 - smoothstep(0.03, 0.13, fwidth(w.x) + fwidth(w.y)), ka = h12(id), kb = h12(id + 6.1);
    c = mix(vec3(0.125, 0.108, 0.090), vec3(0.235, 0.200, 0.160), ka); c = mix(c, vec3(0.235, 0.155, 0.115), step(0.84, kb) * 0.7); c = mix(c, vec3(0.105, 0.110, 0.115), step(kb, 0.16) * 0.7); c *= 0.72 + 0.56 * fb(w * 3.0 + id);
    float jt = smoothstep(0.002, 0.018, d); vec3 soil = mix(vec3(0.055, 0.043, 0.028), vec3(0.050, 0.075, 0.022), smoothstep(0.42, 0.62, fb(w * 0.7))) * (0.6 + 0.8 * fb(w * 15.0));
    c = mix(soil, c, mix(0.80, jt, near)); c *= 1.0 - 0.42 * smoothstep(0.60, 0.78, fb(w * 0.31 + 5.0)); c *= 0.80 + 0.45 * fb(w * 0.13); H = (smoothstep(0.0, 0.034, d) * 0.020 + fb(w * 9.0) * 0.006) * near;`,
  // clay: the colour comes from each tile, this adds the wear and some moss
  tile: `
    c = vec3(0.7 + 0.55 * fb(vWP.xz * 5.0)); c = mix(c, vec3(0.42, 0.60, 0.22), smoothstep(0.56, 0.74, fb(vWP.xz * 0.8 + 4.0)) * 0.55); H = fb(vWP.xz * 14.0) * 0.008;`,
  // slate: split faces, a little lichen
  slate: `
    c = vec3(0.62 + 0.70 * fb(vWP.xz * 6.0)); c = mix(c, vec3(1.9, 1.9, 1.0), smoothstep(0.60, 0.76, fb(vWP.xz * 1.1 + 8.0)) * 0.42); H = fb(vWP.xz * vec2(9.0, 21.0)) * 0.006;`,
  // green with age, browner where the rain runs down
  copper: `
    vec2 q = vec2(atan(vWP.x - uMid.x, vWP.z - uMid.y) * 6.0, vWP.y); c = mix(vec3(0.085, 0.235, 0.19), vec3(0.20, 0.41, 0.33), fb(q * vec2(1.5, 1.0)));
    c = mix(c, vec3(0.13, 0.075, 0.035), smoothstep(0.52, 0.74, fb(vec2(q.x * 3.7, vWP.y * 0.5))) * 0.8); c *= 0.72 + 0.5 * fb(q * 3.0);`,
  // painted planks, the paint worn through to the wood along the grain
  paint: `
    float gr = fb(vec2(p.x * 24.0, p.y * 1.4)), pl = abs(fract(p.x / 0.13) - 0.5) * 2.0; c = vec3(0.45 + 0.85 * gr); c = mix(c, vec3(2.6, 1.0, 0.45), smoothstep(0.62, 0.78, gr + 0.12 * fb(p * 3.0)) * 0.7);
    c *= mix(0.4, 1.0, 1.0 - smoothstep(0.88, 0.97, pl)); H = gr * 0.004 - smoothstep(0.88, 0.97, pl) * 0.010;`,
  // old oak beams, silvered and dark, split along the grain
  beam: `
    float gr = fb(vec2(p.x * 9.0 + p.y * 2.0, p.y * 2.2 - p.x)), fine = fb(p * vec2(31.0, 23.0)); c = mix(vec3(0.050, 0.034, 0.024), vec3(0.150, 0.108, 0.074), gr); c *= 0.7 + 0.6 * fine; H = gr * 0.010 + fine * 0.004;`,
  // the fountain's limestone, worn by water: dark and wet by the pool and under the lips, white with lime where it dries,
  // green at the waterline; its rim is jointed. agedW: how wet
  fount: `
    float rad = length(vWP.xz), y = vWP.y; vec2 q = vec2(atan(vWP.z, vWP.x) * max(rad, 0.4), y); if (abs(vWN.y) > 0.8) q = vWP.xz;
    c = mix(vec3(0.33, 0.265, 0.185), vec3(0.50, 0.42, 0.31), fb(q * 1.6)); c *= 0.70 + 0.55 * fb(q * vec2(5.0, 4.0)); c = mix(c, vec3(0.30, 0.30, 0.22), smoothstep(0.58, 0.74, fb(q * 2.3 + 7.0)) * 0.5);
    float runs = fb(vec2(q.x * 5.0, y * 0.5)), lipA = smoothstep(2.05, 2.50, y) * (1.0 - smoothstep(2.50, 2.60, y)), lipB = smoothstep(3.15, 3.38, y) * (1.0 - smoothstep(3.38, 3.46, y));
    float pool = (1.0 - smoothstep(0.50, 0.72 + 0.35 * runs, y)) * (1.0 - smoothstep(3.36, 3.44, rad)); agedW = clamp(max(pool, max(lipA, lipB) * smoothstep(0.30, 0.62, runs) + (1.0 - smoothstep(0.9, 2.0, y)) * smoothstep(0.42, 0.7, runs) * step(rad, 1.6)), 0.0, 1.0);
    c = mix(c, vec3(0.62, 0.58, 0.50), smoothstep(0.60, 0.80, runs) * (1.0 - agedW) * step(rad, 3.4) * 0.45); c = mix(c, c * vec3(0.46, 0.45, 0.42), agedW);
    float line = 1.0 - smoothstep(0.0, 0.10 + 0.10 * runs, abs(y - 0.53)); c = mix(c, vec3(0.075, 0.105, 0.035), line * step(rad, 3.38) * 0.75); c = mix(c, vec3(0.10, 0.12, 0.045), (1.0 - smoothstep(0.02, 0.22, y)) * smoothstep(0.35, 0.6, fb(q * 3.0)) * 0.8);
    float ang = atan(vWP.z, vWP.x), seg = abs(fract(ang * 2.546479) - 0.5) * 2.467; float jt = smoothstep(0.004, 0.012, seg + (fb(q * 9.0) - 0.5) * 0.006); if (rad > 3.2) c *= mix(0.42, 1.0, jt);
    if (rad > 3.6 && rad < 3.76) c *= 1.0 - 0.42 * smoothstep(0.17, 0.21, y) * (1.0 - smoothstep(0.40, 0.45, y)) * (1.0 - smoothstep(0.0, 0.75, abs(cos(ang * 36.0))));   // shadow between the carved lobes
    if (rad > 0.35 && rad < 1.5 && y > 2.05 && y < 2.50) c *= 1.0 - 0.45 * smoothstep(0.45, 0.9, rad) * (1.0 - smoothstep(0.0, 0.8, abs(cos(ang * 12.0)))); if (rad > 0.2 && rad < 0.75 && y > 3.13 && y < 3.40) c *= 1.0 - 0.45 * smoothstep(0.2, 0.45, rad) * (1.0 - smoothstep(0.0, 0.8, abs(cos(ang * 7.0))));
    c *= mix(1.0, 0.62, (1.0 - smoothstep(0.0, 0.5, y - 0.12)) * step(3.3, rad) * 0.6); H = fb(q * 6.0) * 0.010 + fb(q * 23.0) * 0.004;`,
  // teak left out of doors: grain along the slat, silvered in patches (colour only, so it can lie any way)
  teak: `
    float gr = fb(vec2(vWP.x * 3.0 + vWP.z * 3.0, vWP.y * 9.0) + fb(vWP.xz * 1.3) * 2.0), fine = fb(vWP.xz * 23.0); c = mix(vec3(0.155, 0.080, 0.036), vec3(0.330, 0.190, 0.095), gr); c = mix(c, vec3(0.30, 0.255, 0.195), smoothstep(0.42, 0.72, fb(vWP.xz * 0.9 + 3.0)) * 0.55); c *= 0.76 + 0.48 * fine; H = fine * 0.0025;`,
  // bronze: brown-gold where hands and weather polish it, green in the damp places
  bronze: `
    float n1 = fb(vWP.xz * 2.1 + vWP.y * 1.3), n2 = fb(vec2(vWP.x + vWP.z, vWP.y * 0.6) * 5.0); c = mix(vec3(0.34, 0.185, 0.070), vec3(0.62, 0.38, 0.155), n2); c = mix(c, vec3(0.125, 0.30, 0.235), smoothstep(0.56, 0.80, n1 + 0.18 * n2) * 0.62); c *= 0.75 + 0.5 * fb(p * 11.0); H = fb(p * 13.0) * 0.0015;`,
  // oak planks, 19 cm wide
  wood: `
    float gr = fb(vec2(p.x * 26.0, p.y * 1.3)), pl = abs(fract(p.x / 0.19) - 0.5) * 2.0; c = mix(vec3(0.10, 0.042, 0.016), vec3(0.30, 0.145, 0.058), gr);
    c *= mix(0.25, 1.0, 1.0 - smoothstep(0.90, 0.97, pl)); H = gr * 0.008 - smoothstep(0.88, 0.97, pl) * 0.012;`,
};
// years outdoors: damp and moss up from the ground, soot and streaks under the eaves, runs below the sills. Where those are
// comes from the building (its `place`, below): uEave, uSill (up to three rows), uBay (how far apart the windows are and
// where they start, on the walls that face z, then on those that face x)
const WEATHER_GLSL = `
    float y = vWP.y, damp = 1.0 - smoothstep(0.0, 1.9, y + (fb(p * 0.9 + 2.0) - 0.5) * 2.4);
    c = mix(c, c * vec3(0.40, 0.42, 0.30), damp * 0.85); c = mix(c, vec3(0.10, 0.14, 0.045), smoothstep(0.45, 0.8, damp * fb(p * 4.0)) * 0.8);
    float run = fb(vec2(p.x * 3.4, p.y * 0.22 + 3.0)), up = smoothstep(uEave - 2.8, uEave - 0.3, y) * (y > uEave + 0.3 ? 0.42 : 1.0); c *= 1.0 - up * (0.18 + 0.55 * smoothstep(0.38, 0.68, run));
    vec2 bay = abs(vWN.z) > 0.7 ? uBay.xy : uBay.zw; float sy = y < uSill.x ? uSill.x - y : y < uSill.y ? uSill.y - y : uSill.z - y, fx = mod(p.x - bay.y, max(bay.x, 0.01)) - bay.x * 0.5;
    if (sy > 0.0 && sy < 1.9 && bay.x > 0.0 && abs(vWN.y) < 0.3) c *= 1.0 - (1.0 - smoothstep(0.45, 0.72, abs(fx))) * (1.0 - sy / 1.9) * smoothstep(0.3, 0.62, run) * 0.55;
    c *= 0.80 + 0.42 * smoothstep(0.25, 0.75, fb(p * 0.33 + 11.0));`;

// kind: one of the surfaces above; place: the building it's on, { id, eave, sills, bay, cut, mid } (cut: how high the deep
// joints of limestone go; mid: the middle of a dome). Asking again for the same one gives back the same material.
const NOWHERE = { id: "" };
function aged(kind, opts, place) {
  const at = place || NOWHERE, id = kind + at.id + (opts ? JSON.stringify(opts) : ""); if (STONE.made[id]) return STONE.made[id];
  const m = STONE.made[id] = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 0.92, metalness: 0 }, opts || {}));
  const noise = { value: stoneNoise() }, weather = /blocks|trim|brick|lime|plaster/.test(kind) ? WEATHER_GLSL : "", V4 = a => new THREE.Vector4(...a), sills = at.sills || [];
  const where = { uEave: { value: at.eave || 99 }, uSill: { value: new THREE.Vector3(sills[0] || -9, sills[1] || -9, sills[2] || -9) }, uBay: { value: V4(at.bay || [0, 0, 0, 0]) }, uCut: { value: at.cut || -9 }, uMid: { value: new THREE.Vector2(...(at.mid || [0, 0])) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, where, { uStone: noise, uLantern: STONE.lamp, uLamps: STONE.lamps, uTime: FX.wind });
    sh.vertexShader = "varying vec3 vWP, vWN;\n" + sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      vec4 aw = vec4(transformed, 1.0); mat3 am = mat3(modelMatrix);
      #ifdef USE_INSTANCING
        aw = instanceMatrix * aw; am = am * mat3(instanceMatrix);
      #endif
      vWP = (modelMatrix * aw).xyz; vWN = normalize(am * (objectNormal / vec3(dot(am[0], am[0]), dot(am[1], am[1]), dot(am[2], am[2]))));`);
    sh.fragmentShader = `varying vec3 vWP, vWN;
uniform vec3 uLantern, uSill; uniform vec4 uBay, uLamps[${STONE.lamps.value.length}]; uniform float uEave, uCut; uniform vec2 uMid;
float agedH, agedW = 0.0;
` + (kind === "fount" ? "uniform float uTime;\n" : "") + NOISE_GLSL + (/brick|plaster/.test(kind) ? BRICK_GLSL : "") + "\n" + sh.fragmentShader
      // which way the surface faces decides which way its pattern lies
      .replace("#include <map_fragment>", `{ vec3 an = abs(vWN), c = vec3(1.0); vec2 p = an.y > 0.75 ? vWP.xz : an.x > an.z ? vWP.zy : vWP.xy; float H = 0.0; ${AGED_GLSL[kind]} ${weather} agedH = H; diffuseColor.rgb *= c; }`)
      // relief from the height, as a bump map does it
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a);
          vec3 bent = abs(det) * normal - sign(det) * (dFdx(agedH) * a + dFdy(agedH) * b) * 1.6; float len = length(bent); if (len > 1e-9) normal = bent / len; }`)
      // the lanterns by the doors: lights only these materials know about, so nothing else pays for them
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { float lit = 0.0; vec3 facing = normalize(vWN); for (int i = 0; i < ${STONE.lamps.value.length}; i++) { vec3 l = uLamps[i].xyz - vWP; float ld = length(l); lit += max(dot(facing, l / ld), 0.0) * pow(clamp(1.0 - ld / uLamps[i].w, 0.0, 1.0), 2.0); } totalEmissiveRadiance += diffuseColor.rgb * uLantern * lit; }`);
    // on the fountain: wet stone shines, and light thrown up by the pool plays over it (brighter at night, from the lamps in the water)
    if (kind === "fount") sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.22, agedW);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { float rad = length(vWP.xz); vec2 q = vWP.xz * 0.9 + vWP.y * vec2(0.5, 0.35); float a = fb(q * 1.5 + vec2(uTime * 0.11, uTime * 0.07)), b = fb(q * 1.2 - vec2(uTime * 0.09, uTime * 0.12) + 4.0), net = pow(max(0.0, 1.0 - abs(a - b) * 6.5), 4.0), dark = step(3.0, uLantern.r);
          float up = smoothstep(0.25, -0.7, vWN.y) + 0.45 * (1.0 - abs(vWN.y)), near = exp(-max(0.0, vWP.y - 0.5) * mix(0.75, 1.0, dark)) * (1.0 - smoothstep(3.25, 3.4, rad)) * step(0.4, vWP.y); totalEmissiveRadiance += diffuseColor.rgb * near * up * mix(vec3(0.75, 0.62, 0.42) * net, vec3(0.10, 0.75, 0.80) * (0.7 + 1.8 * net), dark); }`);
  };
  m.customProgramCacheKey = () => "aged-" + kind; m.userData.env = 0.45; m.userData.aged = id;
  return m;
}
// a unit block with worn, rounded edges (r: how round, as a share of its size); a plain one on Light graphics
function wornBox(r) {
  if (LIGHT) return new THREE.BoxGeometry(1, 1, 1);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, at = [-0.5, -0.5 + r * 0.8, 0.5 - r * 0.8, 0.5], v = new THREE.Vector3(), q = new THREE.Vector3(), k = 0.5 - r;
  const f = x => at[Math.round((x + 0.5) * 3)];
  for (let i = 0; i < P.count; i++) {
    v.set(f(P.getX(i)), f(P.getY(i)), f(P.getZ(i))); q.copy(v).clampScalar(-k, k);
    v.sub(q).normalize(); N.setXYZ(i, v.x, v.y, v.z); q.addScaledVector(v, r); P.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
}
