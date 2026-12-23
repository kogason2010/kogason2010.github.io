/* js/campus/stone.js — Weathered materials for the campus: old stone blocks, carved trim, clay tiles, oak, aged copper and
   flagstones. Each one is a standard lit material whose colour and relief are painted by its shader from where the surface
   is in the world, so nothing repeats: every block has its own colour, there's damp and moss near the ground, soot under
   the eaves and streaks below the sills. The noise it all comes from is one small texture, made here.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const STONE = { noise: null, lamp: { value: new THREE.Color(0, 0, 0) }, made: {} };   // lamp: the porch lanterns' light on the stone round them (atmosphere.js)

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
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}
const NOISE_GLSL = `
  uniform sampler2D uStone;
  float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { return texture2D(uStone, p / 32.0).g; }
  float fb(vec2 p) { return texture2D(uStone, p / 32.0).r; }
`;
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
  // clay: the colour comes from each tile, this adds the wear and some moss
  tile: `
    c = vec3(0.7 + 0.55 * fb(vWP.xz * 5.0)); c = mix(c, vec3(0.42, 0.60, 0.22), smoothstep(0.56, 0.74, fb(vWP.xz * 0.8 + 4.0)) * 0.55); H = fb(vWP.xz * 14.0) * 0.008;`,
  // green with age, browner where the rain runs down
  copper: `
    vec2 q = vec2(atan(vWP.x, vWP.z - 42.0) * 6.0, vWP.y); c = mix(vec3(0.085, 0.235, 0.19), vec3(0.20, 0.41, 0.33), fb(q * vec2(1.5, 1.0)));
    c = mix(c, vec3(0.13, 0.075, 0.035), smoothstep(0.52, 0.74, fb(vec2(q.x * 3.7, vWP.y * 0.5))) * 0.8); c *= 0.72 + 0.5 * fb(q * 3.0);`,
  // oak planks, 19 cm wide
  wood: `
    float gr = fb(vec2(p.x * 26.0, p.y * 1.3)), pl = abs(fract(p.x / 0.19) - 0.5) * 2.0; c = mix(vec3(0.10, 0.042, 0.016), vec3(0.30, 0.145, 0.058), gr);
    c *= mix(0.25, 1.0, 1.0 - smoothstep(0.90, 0.97, pl)); H = gr * 0.008 - smoothstep(0.88, 0.97, pl) * 0.012;`,
};
// the Library's years outdoors: damp and moss up from the ground, soot and streaks under the eaves, runs below the sills
const WEATHER_GLSL = `
    float y = vWP.y, damp = 1.0 - smoothstep(0.0, 1.9, y + (fb(p * 0.9 + 2.0) - 0.5) * 2.4);
    c = mix(c, c * vec3(0.40, 0.42, 0.30), damp * 0.85); c = mix(c, vec3(0.10, 0.14, 0.045), smoothstep(0.45, 0.8, damp * fb(p * 4.0)) * 0.8);
    float run = fb(vec2(p.x * 3.4, p.y * 0.22 + 3.0)), up = smoothstep(6.6, 9.1, y) * (y > 9.7 ? 0.42 : 1.0); c *= 1.0 - up * (0.18 + 0.55 * smoothstep(0.38, 0.68, run));
    float fx = mod(p.x + 16.0, 2.909) - 1.4545, sy = y < 3.0 ? 1.62 - y : 5.82 - y;
    if (sy > 0.0 && sy < 1.9 && abs(vWN.z) > 0.7) c *= 1.0 - (1.0 - smoothstep(0.45, 0.72, abs(fx))) * (1.0 - sy / 1.9) * smoothstep(0.3, 0.62, run) * 0.55;
    c *= 0.80 + 0.42 * smoothstep(0.25, 0.75, fb(p * 0.33 + 11.0));`;

// kind: one of the surfaces above. Asking again for the same one gives back the same material.
function aged(kind, opts) {
  const id = kind + (opts ? JSON.stringify(opts) : ""); if (STONE.made[id]) return STONE.made[id];
  const m = STONE.made[id] = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 0.92, metalness: 0 }, opts || {}));
  const noise = { value: stoneNoise() }, weather = kind === "blocks" || kind === "trim" ? WEATHER_GLSL : "";
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uStone: noise, uLantern: STONE.lamp });
    sh.vertexShader = "varying vec3 vWP, vWN;\n" + sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      vec4 aw = vec4(transformed, 1.0); mat3 am = mat3(modelMatrix);
      #ifdef USE_INSTANCING
        aw = instanceMatrix * aw; am = am * mat3(instanceMatrix);
      #endif
      vWP = (modelMatrix * aw).xyz; vWN = normalize(am * (objectNormal / vec3(dot(am[0], am[0]), dot(am[1], am[1]), dot(am[2], am[2]))));`);
    sh.fragmentShader = "varying vec3 vWP, vWN;\nuniform vec3 uLantern;\nfloat agedH;\n" + NOISE_GLSL + sh.fragmentShader
      // which way the surface faces decides which way its pattern lies
      .replace("#include <map_fragment>", `{ vec3 an = abs(vWN), c = vec3(1.0); vec2 p = an.y > 0.75 ? vWP.xz : an.x > an.z ? vWP.zy : vWP.xy; float H = 0.0; ${AGED_GLSL[kind]} ${weather} agedH = H; diffuseColor.rgb *= c; }`)
      // relief from the height, as a bump map does it
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a);
          vec3 bent = abs(det) * normal - sign(det) * (dFdx(agedH) * a + dFdy(agedH) * b) * 1.6; float len = length(bent); if (len > 1e-9) normal = bent / len; }`)
      // the lanterns in the Library's porch: a light only these materials know about, so nothing else pays for it
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { vec3 l = vec3(0.0, 4.1, 34.2) - vWP; float ld = length(l); totalEmissiveRadiance += diffuseColor.rgb * uLantern * max(dot(normalize(vWN), l / ld), 0.0) * pow(clamp(1.0 - ld / 17.0, 0.0, 1.0), 2.0); }`);
  };
  m.customProgramCacheKey = () => "aged-" + kind; m.userData.env = 0.45; m.userData.aged = kind;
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
