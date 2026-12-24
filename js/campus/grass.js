/* js/campus/grass.js — The lawn: single blades of grass round the robot, swaying in the wind and parting as it drives through,
   with small yellow flowers.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// Two rings of blades travel with the robot: fine ones close by, wider ones further out. Each blade has a fixed place on a
// tile that repeats, so the grass stays put as the rings move over it. How many, by level: blades in each ring; `wide`
// makes fewer blades wider so the ground stays covered.
const LAWN = {
  high: { near: [260000, 8], far: [300000, 30], wide: 1, flowers: 5600 },
  medium: { near: [110000, 7], far: [130000, 28], wide: 1.45, flowers: 3200 },
  light: { near: [36000, 6], far: [46000, 22], wide: 2.1, flowers: 1400 },
  share: 1, rings: [],
};
// draw only part of the blades (they're in no particular order, so the lawn just thins); atmosphere.js asks when frames run long
function thinLawn(share) { LAWN.share = share; LAWN.rings.forEach(r => { r.geo.instanceCount = Math.round(r.n * share); }); }

function buildGrass() {
  // where grass may grow: white is lawn. Its edges are roughened by noise in the shader, so it creeps over the paths a little
  const K = 8, S = 128 * K, mask = canvasOf(S, S), g = mask.getContext("2d"), X = v => (v + 64) * K;
  g.fillStyle = "#fff"; g.fillRect(0, 0, S, S); g.fillStyle = g.strokeStyle = "#000";
  const rect = b => g.fillRect(X(b[0]) - 2, X(b[1]) - 2, (b[2] - b[0]) * K + 4, (b[3] - b[1]) * K + 4), disc = (x, z, r) => { g.beginPath(); g.arc(X(x), X(z), r * K, 0, 7); g.fill(); };
  CAMPUS.paths.forEach(p => { g.lineWidth = p[4] * 0.62 * K; g.beginPath(); g.moveTo(X(p[0]), X(p[1])); g.lineTo(X(p[2]), X(p[3])); g.stroke(); });
  CAMPUS.boxes.forEach(rect); CAMPUS.lots.forEach(rect); CAMPUS.mulch.forEach(m => rect(m.box));
  CAMPUS.circles.forEach(c => { if (!/tree|lamp|shrub/.test(c[3])) disc(c[0], c[1], c[2] + 0.1); });
  CAMPUS.gardens.forEach(c => disc(c[0], c[1], c[2] * 0.72)); disc(0, 0, 11.7); disc(-30, 30, 11.2); g.fillRect(X(-23), X(-9.5), 11 * K, 6 * K);
  g.fillRect(X(YARD.x1), X(GATE.z - GATE.half - 0.1), 22 * K, (GATE.half * 2 + 0.2) * K);   // the way out to the lane
  [[0, -WB], [0, WB], [-WB, 0], [WB, 0]].forEach(([x, z]) => g.fillRect(X(x - (z ? WB : 1.0)), X(z - (x ? WB : 1.0)), (z ? WB * 2 : 2.0) * K, (x ? WB * 2 : 2.0) * K));   // under the hedge
  const maskTex = new THREE.CanvasTexture(mask); maskTex.flipY = false;
  // soft, tileable colour-variation noise (blurred random grid, wrapped)
  const noiseTex = ctex(128, 128, (g, w) => {
    const N = 16, cell = [...Array(N * N)].map(() => Math.random()), img = g.createImageData(w, w), sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
      const fx = x / w * N, fy = y / w * N, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0), C = (i, j) => cell[((j + N) % N) * N + ((i + N) % N)];
      const v = (C(x0, y0) * (1 - tx) + C(x0 + 1, y0) * tx) * (1 - ty) + (C(x0, y0 + 1) * (1 - tx) + C(x0 + 1, y0 + 1) * tx) * ty, k = (y * w + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v * 255; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, true);
  FX.grassU = { uCenter: { value: new THREE.Vector2() }, uMask: { value: maskTex }, uNoise: { value: noiseTex }, uPush: { value: new THREE.Vector3(0, 0, 1) } };
  FX.grass = new THREE.Group(); world.add(FX.grass);
  const L = LAWN[QUALITY];
  // close up a blade is seven points, so it curves; further out a single triangle is enough
  ring(L.near, 0.0065 * L.wide, 0, [-1, 0, 0, 1, 0, 0, -0.82, 0.4, 0, 0.82, 0.4, 0, -0.5, 0.75, 0, 0.5, 0.75, 0, 0, 1, 0], [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
  ring(L.far, 0.021 * L.wide, L.near[1] - 2, [-1, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]);
  function ring([n, half], width, inner, points, index) {
    const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setIndex(index);
    const at = new Float32Array(n * 2), rnd4 = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { at[i * 2] = Math.random() * half * 2; at[i * 2 + 1] = Math.random() * half * 2; rnd4[i * 4] = Math.random(); rnd4[i * 4 + 1] = Math.random() * 6.283; rnd4[i * 4 + 2] = Math.random(); rnd4[i * 4 + 3] = Math.random(); }
    geo.setAttribute("aAt", new THREE.InstancedBufferAttribute(at, 2)); geo.setAttribute("aRnd", new THREE.InstancedBufferAttribute(rnd4, 4)); geo.instanceCount = Math.round(n * LAWN.share);
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), f = v => v.toFixed(4);
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, FX.grassU, { uWind: FX.wind });
      sh.vertexShader = "attribute vec2 aAt; attribute vec4 aRnd; uniform vec2 uCenter; uniform sampler2D uMask, uNoise; uniform vec3 uPush; uniform float uWind; varying float vUp, vOwn, vPatch;\n" + sh.vertexShader
        .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(vec3(cos(aRnd.y) * 0.55, 1.0, sin(aRnd.y) * 0.55));")
        .replace("#include <begin_vertex>", `
          vec2 gp = uCenter - ${f(half)} + mod(aAt - (uCenter - ${f(half)}), ${f(half * 2)}); float away = length(gp - uCenter);
          float n = texture2D(uNoise, gp * 0.05).r, n2 = texture2D(uNoise, gp * 0.31 + 0.37).r;
          float grows = smoothstep(0.45, 0.75, texture2D(uMask, (gp + (vec2(n2, n) - 0.5) * 0.9 + 64.0) / 128.0).r);
          float s = grows * (1.0 - smoothstep(${f(half * 0.8)}, ${f(half)}, away)) * step(${f(inner)}, away + aRnd.w * 2.0) * (0.55 + 0.5 * aRnd.x + 0.5 * n);
          float ca = cos(aRnd.y), sa = sin(aRnd.y), y = position.y, tall = 0.17 * s, wide = position.x * ${width.toFixed(5)} * step(0.01, s);
          float sway = (sin(uWind * 1.6 + dot(gp, vec2(0.31, 0.27)) + n * 5.5) * 0.6 + sin(uWind * 3.1 + aRnd.z * 6.0) * 0.2) * 0.25;
          vec2 lean = vec2(-sa, ca) * (0.25 + 0.75 * aRnd.z) + vec2(sway, sway * 0.6);
          vec2 off = gp - uPush.xy; float near = length(off), wake = 1.48 * uPush.z;                     // it parts round the robot
          if (near < wake) { lean += off / max(near, 0.001) * (wake - near) * 3.0; tall *= mix(0.25, 1.0, smoothstep(0.32, 1.0, near / wake)); }
          vec3 transformed = vec3(gp.x + ca * wide + lean.x * tall * y * y, tall * y * (1.0 - 0.3 * y * y * aRnd.z), gp.y + sa * wide + lean.y * tall * y * y);
          vUp = y; vOwn = aRnd.w; vPatch = n;`);
      sh.fragmentShader = "#undef DOUBLE_SIDED\nvarying float vUp, vOwn, vPatch;\n" + sh.fragmentShader.replace("#include <color_fragment>", `
        vec3 tip = mix(vec3(0.17, 0.33, 0.06), vec3(0.42, 0.50, 0.10), smoothstep(0.25, 0.8, vPatch * 0.6 + vOwn * 0.4)); if (vOwn > 0.97) tip = vec3(0.6, 0.5, 0.22);   // a dry one here and there
        diffuseColor.rgb = mix(vec3(0.016, 0.040, 0.014), tip, pow(max(vUp, 0.0), 1.35));`);
    };
    m.customProgramCacheKey = () => "lawn" + half + "_" + width;
    const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.receiveShadow = true; FX.grass.add(mesh); LAWN.rings.push({ geo, n });
  }
  // flowers, wherever there's lawn
  const px = g.getImageData(0, 0, S, S).data, lawnAt = (x, z) => px[(Math.round(X(z)) * S + Math.round(X(x))) * 4] > 200, R = seeded(31415), M = new THREE.Matrix4(); let k = 0;
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.017, 6, 4), new THREE.MeshLambertMaterial({ color: 0xffb000, emissive: 0x2a1800 }), L.flowers);
  for (let i = 0; i < L.flowers * 1.7 && k < L.flowers; i++) { const x = (R() - 0.5) * 90, z = (R() - 0.5) * 90; if (!lawnAt(x, z)) continue; const s = 0.7 + R() * 0.7; fl.setMatrixAt(k++, M.makeScale(s, s * 0.55, s).setPosition(x, 0.10 + R() * 0.07, z)); }
  fl.count = k; FX.grass.add(fl);
}
