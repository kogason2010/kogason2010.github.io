/* js/campus/grass.js — The lawn: single blades of grass round the robot, swaying in the wind and parting as it drives through,
   with small yellow flowers.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// Two rings of blades travel with the view, round a point in front of the camera and near the robot: fine ones close by,
// wider ones further out. Each blade has a fixed place on a
// tile that repeats, so the grass stays put as the rings move over it. How many, by level: blades in each ring; `wide`
// makes fewer blades wider so the ground stays covered.
const LAWN = {
  high: { near: [260000, 8], far: [300000, 30], wide: 1, flowers: 5600 },
  medium: { near: [110000, 7], far: [130000, 28], wide: 1.45, flowers: 3200 },
  light: { near: [36000, 6], far: [46000, 22], wide: 2.1, flowers: 1400 },
  share: 1, rings: [], sums: null, at: new THREE.Vector2(),   // at: the middle of the rings
};
// draw only part of the blades (they're in no particular order, so the lawn just thins); atmosphere.js asks when frames run long
function thinLawn(share) { LAWN.share = share; LAWN.rings.forEach(r => r.geos.forEach(g => { g.geo.instanceCount = Math.round(r.n * g.share * share); })); }
// Each ring is laid in squares. A square is drawn if it's in view, within the ring, and there's lawn in it. (The tile
// repeats round the middle, so a square on its edge can be in two places, or four at a corner: it's drawn if any of them is seen.)
const _lawnBox = new THREE.Box3(), _lawnEye = new THREE.Vector3(), _lawnFwd = new THREE.Vector3();
function lawnIn(x0, z0, x1, z1) {
  const S = LAWN.sums, i0 = Math.max(0, Math.floor(x0 + 63)), j0 = Math.max(0, Math.floor(z0 + 63)), i1 = Math.min(128, Math.ceil(x1 + 65)), j1 = Math.min(128, Math.ceil(z1 + 65)); if (i1 <= i0 || j1 <= j0) return false;
  return S[j1 * 129 + i1] - S[j0 * 129 + i1] - S[j1 * 129 + i0] + S[j0 * 129 + i0] > 0;
}
function cullLawn() {
  const cam = _lawnEye.setFromMatrixPosition(camera.matrixWorld), half = LAWN.rings[0].half, f = camera.getWorldDirection(_lawnFwd), ahead = half * 0.72 / Math.max(0.05, Math.hypot(f.x, f.z));
  LAWN.at.set(cam.x + f.x * ahead - DRV.x, cam.z + f.z * ahead - DRV.z).clampLength(0, half * 0.5); LAWN.at.x += DRV.x; LAWN.at.y += DRV.z;
  const cx = LAWN.at.x, cz = LAWN.at.y, scale = renderer.domElement.height * camera.projectionMatrix.elements[5] / 2;
  LAWN.rings.forEach(r => {
    const w = r.half * 2, bx = cx - r.half, bz = cz - r.half, x = bx + (((r.x - bx) % w) + w) % w, z = bz + (((r.z - bz) % w) + w) % w; let seen = false, near = 1e9;
    for (let k = 0; k < 4; k++) {
      const x0 = Math.max(bx, x - (k & 1 ? w : 0)), z0 = Math.max(bz, z - (k & 2 ? w : 0)), x1 = Math.min(bx + w, x - (k & 1 ? w : 0) + r.cell), z1 = Math.min(bz + w, z - (k & 2 ? w : 0) + r.cell); if (x1 <= x0 || z1 <= z0) continue;
      const nx = Math.max(x0 - cx, 0, cx - x1), nz = Math.max(z0 - cz, 0, cz - z1), fx = Math.max(cx - x0, x1 - cx), fz = Math.max(cz - z0, z1 - cz);
      if (nx * nx + nz * nz > r.half * r.half || fx * fx + fz * fz < Math.pow(Math.max(0, r.inner - 2), 2) || !lawnIn(x0, z0, x1, z1)) continue;
      _lawnBox.min.set(x0 - 0.2, 0, z0 - 0.2); _lawnBox.max.set(x1 + 0.2, 0.35, z1 + 0.2); if (_frustum.intersectsBox(_lawnBox)) { seen = true; near = Math.min(near, Math.hypot(Math.max(x0 - cam.x, 0, cam.x - x1), cam.y, Math.max(z0 - cam.z, 0, cam.z - z1))); }
    }
    r.mesh.visible = seen || CULL.off; if (seen) r.mesh.geometry = r.geos.find(g => r.width * scale / near >= g.px || !g.px).geo; if (CULL.off) r.mesh.geometry = r.geos[0].geo;
  });
}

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
  FX.grassU = { uCenter: { value: LAWN.at }, uMask: { value: maskTex }, uNoise: { value: noiseTex }, uPush: { value: new THREE.Vector3(0, 0, 1) } };
  FX.grass = new THREE.Group(); world.add(FX.grass);
  const L = LAWN[QUALITY];
  // Close up a blade is seven points, so it curves; as it gets thinner on the screen, five, then a single triangle, and
  // fewer of them, each wider, so the ground stays as covered. shapes: [least width in pixels, how many are drawn, points, triangles]
  const wide = (k, p) => p.map((v, i) => (i % 3 ? v : v * k));
  ring(L.near, 0.0065 * L.wide, 0, [
    [2.6, 1, [-1, 0, 0, 1, 0, 0, -0.82, 0.4, 0, 0.82, 0.4, 0, -0.5, 0.75, 0, 0.5, 0.75, 0, 0, 1, 0], [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]],
    [1.5, 0.72, wide(1.5, [-1, 0, 0, 1, 0, 0, -0.68, 0.58, 0, 0.68, 0.58, 0, 0, 1, 0]), [0, 1, 2, 1, 3, 2, 2, 3, 4]],
    [0, 0.55, wide(2.15, [-1, 0, 0, 1, 0, 0, 0, 1, 0]), [0, 1, 2]]]);
  ring(L.far, 0.021 * L.wide, L.near[1] - 2, [[2, 1, [-1, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]], [0, 0.62, wide(1.6, [-1, 0, 0, 1, 0, 0, 0, 1, 0]), [0, 1, 2]]]);
  function ring([n, half], width, inner, shapes) {
    const forms = shapes.map(([px, share, points, index]) => ({ px, share, blade: new THREE.Float32BufferAttribute(points, 3), up: new THREE.Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3), order: new THREE.Uint16BufferAttribute(index, 1) }));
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
      if (LENS.ok) sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n\tgl_FragColor.a = 0.0;");   // (js/campus/finish.js: no contact shade on the blades)
      sh.fragmentShader = "#undef DOUBLE_SIDED\nvarying float vUp, vOwn, vPatch;\n" + sh.fragmentShader.replace("#include <color_fragment>", `
        vec3 tip = mix(vec3(0.17, 0.33, 0.06), vec3(0.42, 0.50, 0.10), smoothstep(0.25, 0.8, vPatch * 0.6 + vOwn * 0.4)); if (vOwn > 0.97) tip = vec3(0.6, 0.5, 0.22);   // a dry one here and there
        diffuseColor.rgb = mix(vec3(0.016, 0.040, 0.014), tip, pow(max(vUp, 0.0), 1.35));`);
    };
    m.customProgramCacheKey = () => "lawn" + half + "_" + width;
    const K = half > 12 ? 9 : 7, cell = half * 2 / K, each = Math.round(n / (K * K));
    for (let k = 0; k < K * K; k++) {
      const x = (k % K) * cell, z = ((k / K) | 0) * cell, at = new Float32Array(each * 2), rnd4 = new Float32Array(each * 4);
      for (let i = 0; i < each; i++) { at[i * 2] = x + Math.random() * cell; at[i * 2 + 1] = z + Math.random() * cell; rnd4[i * 4] = Math.random(); rnd4[i * 4 + 1] = Math.random() * 6.283; rnd4[i * 4 + 2] = Math.random(); rnd4[i * 4 + 3] = Math.random(); }
      const A = new THREE.InstancedBufferAttribute(at, 2), B = new THREE.InstancedBufferAttribute(rnd4, 4), geos = forms.map(f => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", f.blade); g.setAttribute("normal", f.up); g.setIndex(f.order); g.setAttribute("aAt", A); g.setAttribute("aRnd", B); g.instanceCount = Math.round(each * f.share * LAWN.share); return { geo: g, px: f.px, share: f.share }; });
      const mesh = new THREE.Mesh(geos[0].geo, m); mesh.frustumCulled = false; mesh.receiveShadow = true; FX.grass.add(mesh); LAWN.rings.push({ geos, n: each, mesh, x, z, cell, half, inner, width: width * 2 });
    }
  }
  // flowers, wherever there's lawn
  const px = g.getImageData(0, 0, S, S).data, lawnAt = (x, z) => px[(Math.round(X(z)) * S + Math.round(X(x))) * 4] > 200, R = seeded(31415), M = new THREE.Matrix4(); let k = 0;
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.017, 6, 4), new THREE.MeshLambertMaterial({ color: 0xffb000, emissive: 0x2a1800 }), L.flowers);
  for (let i = 0; i < L.flowers * 1.7 && k < L.flowers; i++) { const x = (R() - 0.5) * 90, z = (R() - 0.5) * 90; if (!lawnAt(x, z)) continue; const s = 0.7 + R() * 0.7; fl.setMatrixAt(k++, M.makeScale(s, s * 0.55, s).setPosition(x, 0.10 + R() * 0.07, z)); }
  fl.count = k; FX.grass.add(fl);
  const plainer = new THREE.OctahedronGeometry(0.019); byArea(fl, 9).forEach(o => bySize(o, 0.034, [[6, o.geometry], [1.1, plainer]]));   // (from 30 m off they're smaller than a pixel)
  // how much lawn there is in any rectangle of whole metres: running totals
  LAWN.sums = new Uint32Array(129 * 129); for (let j = 0; j < 128; j++) { let row = 0; for (let i = 0; i < 128; i++) { let any = 0; for (let b = 1; b < K && !any; b += 2) for (let a = 1; a < K; a += 2) if (px[((j * K + b) * S + i * K + a) * 4] > 60) { any = 1; break; } row += any; LAWN.sums[(j + 1) * 129 + i + 1] = LAWN.sums[j * 129 + i + 1] + row; } }
}
