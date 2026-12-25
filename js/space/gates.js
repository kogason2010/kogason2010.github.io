/* js/space/gates.js — Eight gates to fly through, on a course that goes right round the station, out past the ends of its
   wings, in front of the capsule and back underneath. A line of lights runs on to the next one. When you've been through all
   eight there's a shower of meteors: from up here you look down on them, burning up in the air 100 km above the ground, as
   the crews of real stations do. One goes by now and then on the night side too.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const SPGATE = { r: 3.4, list: [[9, -3.5, -19], [22, 5, -34], [42, -1, -57], [25, -13, -86], [0, -7, -93], [-27, 9, -85], [-44, 1, -52], [-18, -15, -30]], ends: [[0, -2, 14], [0, -6, -4]], next: 0, lights: null, beads: null, burst: [] };
function buildGates(parent) {
  const v = a => new THREE.Vector3(...a), curve = SPGATE.curve = new THREE.CatmullRomCurve3([v(SPGATE.ends[0]), ...SPGATE.list.map(v), v(SPGATE.ends[1])], false, "catmullrom", 0.5), N = SPGATE.list.length, at = [], r = SPGATE.r;
  SPGATE.list.forEach((p, i) => { const t = (i + 1) / (N + 1), c = v(p), n = curve.getTangent(t).normalize(), g = new THREE.Object3D(); g.position.copy(c); g.lookAt(c.clone().add(n)); g.updateMatrix(); at.push(g.matrix.clone()); SPX.rings.push({ c, n, done: false, side: 0, t: 0 }); });
  // the hoop: twelve plates with light showing between them, and three pods that keep it in its place
  const P = new LibParts(), S = LIGHT ? 6 : 14, plate = (a0, a1, prof, mat_) => P.add(mat_, lkTurn(prof, Math.round((LIGHT ? 40 : 96) * (a1 - a0) / 6.283) / LK.d + 2, 30, a0, a1).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.035, b = (i + 1) / 12 * Math.PI * 2 - 0.035; plate(a, b, [[r + 0.02, -0.20], [r + 0.10, -0.28], [r + 0.30, -0.25], [r + 0.38, -0.12], [r + 0.38, 0.12], [r + 0.30, 0.25], [r + 0.10, 0.28], [r + 0.02, 0.20]], i % 4 === 0 ? STM.alloy : STM.white); plate(a, b, [[r + 0.02, 0.20], [r + 0.05, 0.10], [r + 0.05, -0.10], [r + 0.02, -0.20]], STM.dark); }
  [90, 210, 330].forEach(d => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), M = lkAt(c * (r + 0.72), s * (r + 0.72), 0, 0, 0, a - Math.PI / 2); P.add(STM.dark, lkBoard(0.9, 0.66, 0.74, 0.08), M); P.add(STM.foil, lkBoard(0.5, 0.42, 0.90, 0.05), M.clone().multiply(lkAt(0, 0.08, 0))); [-1, 1].forEach(q => { P.add(STM.steel, lkTurn([[0.05, 0], [0.09, 0.05], [0.13, 0.20], [0.11, 0.20], [0.04, 0.03]], 14, 50), M.clone().multiply(lkAt(q * 0.44, 0.1, 0, 0, 0, -q * Math.PI / 2))); P.add(STM.rail, boxGeo(0.05, 0.4, 0.05), M.clone().multiply(lkAt(q * 0.3, -0.42, 0.3))); }); });
  P.repeat(parent, at, { shadow: true }).forEach(m => { m.frustumCulled = false; });
  // the light round the inside, and a thin film across the middle
  const strip = new THREE.InstancedMesh(new THREE.TorusGeometry(r + 0.045, 0.045, 8, LIGHT ? 48 : 128), new THREE.MeshBasicMaterial({ toneMapped: false }), N); at.forEach((m, i) => { strip.setMatrixAt(i, m); strip.setColorAt(i, new THREE.Color(1, 1, 1)); }); strip.frustumCulled = false; parent.add(strip); SPGATE.lights = strip;
  const film = new THREE.PlaneGeometry(1, 1); at.forEach((m, i) => {
    const q = new THREE.Mesh(film, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...SPU, uC: { value: new THREE.Color() }, uGo: { value: 0 }, uHit: { value: 9 } },
      vertexShader: "varying vec2 vP; varying vec3 vN, vV; void main() { vP = position.xy * 11.0; vec4 v = modelViewMatrix * vec4(position.xy * 11.0, 0.0, 1.0); vN = normalMatrix * vec3(0.0, 0.0, 1.0); vV = -v.xyz; gl_Position = projectionMatrix * v; }",
      fragmentShader: `float sq(float x) { return x * x; } varying vec2 vP; varying vec3 vN, vV; uniform vec3 uC; uniform float uTime, uGo, uHit; uniform sampler2D uNoise; ${SP_OUT}
        void main() { float d = length(vP), clear_ = smoothstep(1.0, 9.0, length(vV)), R = ${r.toFixed(2)}, a = atan(vP.y, vP.x); vec2 q = vP * 0.11; float n = texture2D(uNoise, q + vec2(uTime * 0.013, -uTime * 0.009)).r, m = texture2D(uNoise, q * 2.3 - uTime * 0.017).g;
          float in_ = smoothstep(R, R - 0.06, d), film = in_ * (0.004 + 0.085 * pow(d / R, 9.0) + 0.035 * smoothstep(0.035, 0.0, abs(n - m * 0.5 - 0.27)) * (0.3 + d / R)), out_ = exp(-sq((d - R - 0.05) / 0.32)) * 0.20 + exp(-max(0.0, d - R) * 2.2) * step(R, d) * 0.05;
          float wave = fract(uTime * 0.45), ripple = uGo * in_ * exp(-sq((d - R * (1.0 - wave)) / 0.10)) * 0.16 * wave; float hit = exp(-sq((d - uHit * 9.0) / (0.25 + uHit))) * exp(-uHit * 2.6) * 0.9 * smoothstep(5.4, 3.8, d);
          gl_FragColor = spOut(uC * (film * (0.7 + 0.9 * uGo) + out_ * (0.6 + 0.7 * uGo) + ripple + hit) * clear_ / max(0.4, uExpo), 1.0); }` }));
    m.decompose(q.position, q.quaternion, q.scale); q.renderOrder = 6; parent.add(q); SPX.rings[i].film = q.material.uniforms; });
  // the lights that show the way
  const L = curve.getLength(), n = Math.floor(L / 2.6), B = new Float32Array(n * 3), K = new Float32Array(n), p = new THREE.Vector3(); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, t = curve.getUtoTmapping(u); curve.getPoint(t, p).toArray(B, i * 3); K[i] = t * (N + 1) - 1; if (SPGATE.list.some(q => p.distanceTo(v(q)) < 1.2)) K[i] = -99; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(B, 3)); g.setAttribute("aK", new THREE.BufferAttribute(K, 1));
  SPGATE.beads = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...SPU, uNext: { value: 0 }, uH: { value: 800 } },
    vertexShader: "attribute float aK; uniform float uNext, uTime, uH; varying float vA; void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); float d = uNext - aK, on = aK > -90.0 ? smoothstep(1.02, 0.96, d) * smoothstep(-0.6, 0.1, d) : 0.0, run = pow(0.5 + 0.5 * sin((aK * 7.0 - uTime * 1.3) * 6.2832 * 0.5), 6.0); vA = on * (0.55 + run) * smoothstep(6.0, 12.0, -v.z); gl_PointSize = clamp(uH * 0.30 / max(1.0, -v.z), 2.0, 26.0) * (vA > 0.002 ? 1.0 : 0.0); gl_Position = vA > 0.002 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0); }",
    fragmentShader: `varying float vA; ${SP_OUT} void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); gl_FragColor = spOut(vec3(0.25, 1.0, 0.86) * vA * (exp(-d * 4.0) * 0.8 + exp(-d * 30.0) * 2.0) / max(0.4, uExpo), 1.0); }` })); SPGATE.beads.frustumCulled = false; SPGATE.beads.renderOrder = 6; parent.add(SPGATE.beads);

  buildMeteors(parent);
  const c = new THREE.Color(), d = new THREE.Vector3(); SPX.gatesReset = () => { SPGATE.next = 0; SPX.rings.forEach(q => { q.done = false; q.side = 0; q.film.uHit.value = 9; }); METEOR.shower = 0; };
  SPX.tick.push((dt, time) => {
    SPX.rings.forEach((q, i) => {
      d.copy(SP.p).sub(q.c); const side = Math.sign(d.dot(q.n)), next = i === SPGATE.next;
      if (!q.done && q.side && side && side !== q.side && d.length() < r) {   // count each the first time you pass through its middle, from either side
        q.done = true; q.film.uHit.value = 0; SP.rings++; spaceHudSync(); camShake = 0.1; while (SPGATE.next < N && SPX.rings[SPGATE.next].done) SPGATE.next++;
        if (SP.rings === N) { toast("All eight gates! Now look down"); METEOR.shower = 45; } else toast(`Gate ${SP.rings} of ${N}`);
      }
      if (side) q.side = side; q.film.uHit.value += dt; const go = next ? 0.72 + 0.28 * Math.sin(time * 4) : 0, k = 1 / Math.max(0.4, SPACEFIN.expo); q.film.uGo.value = go;
      if (q.done) c.setRGB(1.0, 0.62, 0.20); else c.setRGB(0.22, 0.95, 0.82); q.film.uC.value.copy(c); strip.setColorAt(i, c.multiplyScalar((q.done ? 0.9 : 0.75 + 1.5 * go) * k));
    });
    strip.instanceColor.needsUpdate = true; const u = SPGATE.beads.material.uniforms; u.uNext.value += (SPGATE.next - u.uNext.value) * Math.min(1, dt * 3); u.uH.value = SPX.px ? SPX.px.value * 900 : 900;
  });
}

/* ---------- meteors, from above ---------- */
const METEOR = { list: [], wait: 6, shower: 0, mesh: null };
function buildMeteors(parent) {
  const N = 14, P = new Float32Array(N * 12), U = new Float32Array(N * 8), A = new Float32Array(N * 4), X = []; for (let i = 0; i < N; i++) { U.set([0, 0, 1, 0, 0, 1, 1, 1], i * 8); const a = i * 4; X.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); METEOR.list.push({ t: 9, life: 1, a: new THREE.Vector3(), d: new THREE.Vector3(), long: 10, hue: 0 }); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setAttribute("aLight", new THREE.BufferAttribute(A, 1)); g.setIndex(X);
  const m = METEOR.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...SPU }, vertexShader: "attribute float aLight; varying float vL; varying vec2 vUv; void main() { vUv = uv; vL = aLight; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vUv; varying float vL; ${SP_OUT} void main() { float x = vUv.x * 2.0 - 1.0, t = clamp(vUv.y, 0.0, 1.0), k = max(0.0, t - 0.93) / 0.07, w = (0.08 + 0.92 * t * t) * sqrt(max(0.02, 1.0 - k * k)), a = exp(-x * x / (w * w * 0.10)) * t * t * smoothstep(1.0, 0.985, t); gl_FragColor = spOut(mix(vec3(0.25, 1.0, 0.55), vec3(1.0, 0.92, 0.80), t * t * t * t) * a * vL, 1.0); }` })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; parent.add(m);   // (green: oxygen in the air, and magnesium in the stone)
  const R = Math.random, up = new THREE.Vector3(), side = new THREE.Vector3(), head = new THREE.Vector3(), tail = new THREE.Vector3(), eye = new THREE.Vector3();
  SPX.tick.push(dt => {
    METEOR.wait -= dt; METEOR.shower = Math.max(0, METEOR.shower - dt); let any = false;
    if (METEOR.wait <= 0 && (METEOR.shower > 0 || ORB.sun.y < -0.05)) {
      METEOR.wait = METEOR.shower > 0 ? 0.25 + R() * 0.6 : 5 + R() * 9; const q = METEOR.list.find(k => k.t > k.life);
      if (q) { const a = SP.h + CAM.yaw + (R() - 0.5) * 1.5, far = 0.06 + R() * 0.24; up.set(Math.cos(a) * Math.sin(far), Math.cos(far), -Math.sin(a) * Math.sin(far)); q.a.copy(up).multiplyScalar(EARTH.R + 17).add(EARTH.c); const b = 1.1 + (R() - 0.5) * 0.7; q.d.set(Math.cos(b), 0, Math.sin(b)); q.d.addScaledVector(up, -q.d.dot(up) - 0.42 - R() * 0.3).normalize(); q.long = 9 + R() * 16; q.life = 0.5 + R() * 0.9; q.t = 0; q.big = 0.5 + Math.pow(R(), 4) * 3; }
    } else if (METEOR.wait <= 0) METEOR.wait = 3;
    METEOR.list.forEach((q, i) => {
      q.t += dt; const k = q.t / q.life, on = k < 1.25; for (let j = 0; j < 4; j++) A[i * 4 + j] = 0; if (!on) return; any = true;
      head.copy(q.a).addScaledVector(q.d, Math.min(1, k) * q.long); tail.copy(q.a).addScaledVector(q.d, Math.max(0, k - 0.45) * q.long); eye.copy(head).sub(camera.position); side.crossVectors(q.d, eye).normalize().multiplyScalar(eye.length() * 0.0030 * (0.7 + q.big * 0.3));
      [[tail, -1], [tail, 1], [head, -1], [head, 1]].forEach(([p, s], j) => { P[i * 12 + j * 3] = p.x + side.x * s; P[i * 12 + j * 3 + 1] = p.y + side.y * s; P[i * 12 + j * 3 + 2] = p.z + side.z * s; A[i * 4 + j] = (1.6 + q.big * 2.2) * Math.min(1, k * 6) * Math.min(1, (1.25 - k) * 3) * (k > 0.8 && k < 0.95 ? 1.8 : 1) / Math.max(0.6, SPACEFIN.expo); });
    });
    m.visible = any; if (any) { g.attributes.position.needsUpdate = g.attributes.aLight.needsUpdate = true; }
  });
}
