/* js/space/windows.js — The round windows in the station's labs, and the daylight that comes in by them. What you see through
   them is what's really there: the Earth, the stars, the wheel going round. The Sun is where it is outside, so its beams cross the
   labs as the station goes round, turn gold as it sets, and go out on the night side. js/space/cabin.js puts the light on
   things; this works out where each beam lands, draws the beam in the air, and the dust that shows in it.
   Where the windows are is in js/space/station.js, because they're in the outside too.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const WIN = { list: [], deep: 0.30, r: 0.37, beams: [], dust: null };
const winRack = (mod, s) => { let best = 0; for (let i = 1; i < mod.n; i++) if (Math.abs(rackS(mod, i) - s) < Math.abs(rackS(mod, best) - s)) best = i; return best; };
const winTaken = mod => (STN.windows[mod.id] || []).map(([side, s]) => side + winRack(mod, s));
// c: the middle of the glass, m: the way out through it, both in the station's own metres
function winAdd(mod, c, m, r) { WIN.list.push({ mod, c, m, r, on: 0, d: 0, hit: new THREE.Vector3(), t: 1 }); }
let winGlass = null;
function winPane(g, M, r) {
  winGlass = winGlass || cabLit(new THREE.MeshStandardMaterial({ color: 0x9fb6c2, roughness: 0.04, transparent: true, opacity: 0.4, depthWrite: false }), { key: "pane", head: "", main: "{ float e = 1.0 - abs(dot(normal, normalize(vViewPosition))); diffuseColor.a = 0.05 + 0.55 * e * e * e * e; }" });
  const q = new THREE.Mesh(new THREE.CircleGeometry(r, LIGHT ? 24 : 48), winGlass); q.applyMatrix4(M); q.renderOrder = 6; q.receiveShadow = false; g.add(q);
}
// a window where a rack would be: a white panel, a round opening that narrows toward the glass, a ring to hold on to
function winBay(mod, side, i) {
  const M = CABM, P = mod.P, B = wallAt(mod, side, rackS(mod, i)), S = LIGHT ? 28 : 64, r = WIN.r, on = (m, q, N) => P.add(m, q, N ? B.clone().multiply(N) : B.clone()), face = q => q.rotateX(Math.PI / 2);
  { const o = new THREE.Shape(); o.moveTo(-0.515, -0.90); o.lineTo(0.515, -0.90); o.lineTo(0.515, 0.90); o.lineTo(-0.515, 0.90); o.closePath(); const h = new THREE.Path(); h.absarc(0, 0, r * 1.22, 0, Math.PI * 2, true); o.holes.push(h); on(M.white, lkPlate(o, 0.05, 0, S)); }
  on(M.white, face(lkTurn([[r * 1.20, 0.0], [r * 1.02, -WIN.deep]], S, 40))); on(M.steel, face(lkTurn([[r * 1.01, -WIN.deep + 0.035], [r * 1.06, -WIN.deep + 0.035], [r * 1.06, -WIN.deep], [r * 0.98, -WIN.deep]].reverse(), S, 20)));
  on(M.grey, face(lkTurn([[r * 1.34, 0], [r * 1.34, 0.014], [r * 1.30, 0.022], [r * 1.22, 0.022], [r * 1.19, 0.012], [r * 1.19, 0]], S, 30))); for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2; on(M.steel, face(new THREE.CylinderGeometry(0.008, 0.008, 0.010, 6)), lkAt(Math.cos(a) * r * 1.265, Math.sin(a) * r * 1.265, 0.026)); }
  { const Q = new LibParts(); [-1, 1].forEach(s => { cabRail(Q, [-0.30, s * 0.63, 0], [0.30, s * 0.63, 0]); Q.board(M.cloth, 0.92, 0.17, 0.03, 0, s * 0.785, 0.008, { e: 0.010 }); }); Q.add(M.labels, cabLabel(15, 0.12), lkAt(0.40, -0.56, 0.0015)); Q.by.forEach((l, m) => l.forEach(q => on(m, q))); }
  const Z = new THREE.Vector3(0, 0, 1).transformDirection(B), c = new THREE.Vector3(0, 0, -WIN.deep).applyMatrix4(B); winPane(mod.g, B.clone().multiply(lkAt(0, 0, -WIN.deep)), r); winAdd(mod, c, Z.negate(), r);
}
// the end of the GC lab: two windows on the experiments left out in the vacuum, and between them the small hatch they're passed out through
function winEnd(mod) {
  const M = CABM, P = mod.P, s = mod.s1 + 0.05, r = 0.31, X = 0.47, Y = 0.22, S = LIGHT ? 28 : 56, W = hatchM(mod, s, false), o = cabOct(CAB.W + 0.03, 0.30), on = (m, q, N) => P.add(m, q, N ? W.clone().multiply(N) : W.clone()), face = q => q.rotateX(Math.PI / 2);
  [-1, 1].forEach(k => { const h = new THREE.Path(); h.absarc(k * X, Y, r * 1.12, 0, Math.PI * 2, true); o.holes.push(h); }); on(M.white, lkPlate(o, 0.10, 0.05, S));
  [-1, 1].forEach(k => { const N = lkAt(k * X, Y, 0); on(M.white, face(lkTurn([[r * 1.12, 0.05], [r * 1.01, -0.22]], S, 40)), N); on(M.grey, face(lkTurn([[r * 1.30, 0.05], [r * 1.30, 0.064], [r * 1.24, 0.072], [r * 1.12, 0.072], [r * 1.10, 0.05]], S, 30)), N); for (let q = 0; q < 12; q++) { const a = (q + 0.5) / 12 * Math.PI * 2; on(M.steel, face(new THREE.CylinderGeometry(0.007, 0.007, 0.010, 6)), lkAt(k * X + Math.cos(a) * r * 1.20, Y + Math.sin(a) * r * 1.20, 0.076)); }
    winPane(mod.g, W.clone().multiply(lkAt(k * X, Y, -0.22)), r); winAdd(mod, new THREE.Vector3(k * X, Y, -0.22).applyMatrix4(W), new THREE.Vector3(...mod.dir), r); });
  // the airlock for experiments: a round door with a wheel
  { const N = lkAt(0, -0.56, 0.05), at = (m, q, L) => on(m, q, L ? N.clone().multiply(L) : N); at(M.steel, face(lkTurn([[0.33, 0], [0.33, 0.05], [0.27, 0.06], [0.27, 0]], S, 30))); at(M.white, face(lkTurn([[0.27, 0.02], [0.24, 0.05], [0.10, 0.075], [0.0, 0.075]], S, 30))); at(M.rail, new THREE.TorusGeometry(0.13, 0.011, 8, 36), lkAt(0, 0, 0.13)); [0, 2.094, 4.189].forEach(a => at(M.rail, cabBar([0, 0, 0.075], [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.13], 0.008))); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; at(M.steel, lkBoard(0.06, 0.035, 0.03, 0.005), lkAt(Math.cos(a) * 0.285, Math.sin(a) * 0.285, 0.055, 0, 0, a)); } }
  { const Q = new LibParts(); [-1, 1].forEach(k => cabRail(Q, [k * 0.98, -0.25, 0.05], [k * 0.98, 0.45, 0.05])); cabRail(Q, [-0.25, 0.82, 0.05], [0.25, 0.82, 0.05]); Q.by.forEach((l, m) => l.forEach(q => on(m, q))); }
  stiTag("stn_shelf", "Experiments outside", W, mod, 0, 0.66, 0.10, [0, 0, 0, 1.8, 1.6]);
}

/* ---------- the beams ---------- */
function winBeams(parent) {
  if (LIGHT) return; const n = 40, pos = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; pos.push(Math.cos(a), Math.sin(a), 0, Math.cos(a), Math.sin(a), 1); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
  for (let i = 0; i < 3; i++) {
    const u = { uC: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3() }, uL: { value: 1 }, uCol: { value: new THREE.Color() } };
    // each side of the tube is as bright as the depth of lit air behind it: most through the middle, nothing at the edge
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...SPU, ...u, uSunAt: { value: ORB.sun } },
      vertexShader: "uniform vec3 uC, uU, uV, uD; uniform float uL; varying vec3 vP, vN; varying float vS; void main() { vec3 o = uU * position.x + uV * position.y; vN = o; vS = position.z; vec4 w = modelMatrix * vec4(uC + o + uD * uL * position.z, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `varying vec3 vP, vN; varying float vS; uniform vec3 uCol, uD, uSunAt; uniform float uL; uniform float uTime; uniform sampler2D uNoise; ${SP_OUT} void main() { vec3 V = normalize(vP - cameraPosition), a = V - uD * dot(V, uD); float across = length(a), f = max(0.0, dot(normalize(vN - uD * dot(vN, uD)), a / max(across, 0.02))); float n = texture2D(uNoise, vP.xz * 0.35 + vP.y * 0.21 + uTime * 0.004).r * 0.6 + texture2D(uNoise, vP.zy * 0.9 - uTime * 0.007).g * 0.4;
        float k = f * f * (0.55 + 0.9 * n) / max(0.25, across) * smoothstep(0.0, 0.06, vS) * (1.0 - 0.45 * vS) * (0.7 + 1.5 * pow(max(0.0, dot(V, uSunAt)), 6.0)); gl_FragColor = spOut(uCol * k, 1.0); }` });
    const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.visible = false; q.renderOrder = 7; parent.add(q); WIN.beams.push({ q, u });
  }
  // dust, that only shows while it's in the nearest beam
  const N = 130, R = seeded(77), a = new Float32Array(N * 3), b = new Float32Array(N); for (let i = 0; i < N; i++) { const t = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.92; a.set([Math.cos(t) * r, Math.sin(t) * r, R()], i * 3); b[i] = R(); }
  const d = new THREE.BufferGeometry(), u = WIN.beams[0].u; d.setAttribute("position", new THREE.BufferAttribute(a, 3)); d.setAttribute("aT", new THREE.BufferAttribute(b, 1));
  WIN.dust = new THREE.Points(d, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...SPU, ...u, uPx: SPX.px },
    vertexShader: "attribute float aT; uniform vec3 uC, uU, uV, uD; uniform float uL, uTime, uPx; varying float vK; void main() { float w = aT * 6.283; vec2 q = position.xy * 0.92 + 0.07 * vec2(sin(uTime * (0.10 + 0.13 * aT) + w * 3.0), cos(uTime * (0.09 + 0.11 * aT) + w * 5.0)); float z = fract(position.z + uTime * 0.004 * (aT - 0.5)); vec4 v = modelViewMatrix * vec4(uC + uU * q.x + uV * q.y + uD * uL * z, 1.0); vK = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.5 + 1.9 * aT) + w * 7.0), 3.0)) * smoothstep(1.0, 0.85, length(q)) * smoothstep(0.0, 0.08, z) * smoothstep(1.0, 0.92, z); gl_PointSize = clamp((2.6 + 3.2 * aT) * uPx / max(0.25, -v.z), 1.0, 9.0); gl_Position = projectionMatrix * v; }",
    fragmentShader: `varying float vK; uniform vec3 uCol; ${SP_OUT} void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; gl_FragColor = spOut(uCol * vK * 9.0 * max(0.0, exp(-dot(q, q) * 3.0) - 0.05), 1.0); }` })); WIN.dust.frustumCulled = false; WIN.dust.visible = false; WIN.dust.renderOrder = 8; parent.add(WIN.dust);
}
// where the middle of a beam meets the far wall: out of the round window, along d
function winHit(w, d) {
  const x = w.mod.dir[0] !== 0, c = w.c, u = x ? "z" : "x", a = x ? "x" : "z", sign = w.mod.dir[0] + w.mod.dir[2], W = CAB.W; let t = 9; [u, "y"].forEach(k => { if (Math.abs(d[k]) > 1e-4) { const q = ((d[k] > 0 ? W : -W) - c[k]) / d[k]; if (q > 0.35) t = Math.min(t, q); } });
  if (Math.abs(d[a]) > 1e-4) [2.42, w.mod.s1].forEach(e => { const q = (e * sign - c[a]) / d[a]; if (q > 0.35) t = Math.min(t, q); }); w.t = t; w.hit.copy(c).addScaledVector(d, t);
}
const _wd = new THREE.Vector3(), _wc = new THREE.Vector3();
// each frame, aboard: the nearest windows light the rooms; a window that has just become one of them comes on gently
function windowsLight(dt, now) {
  const U = CAB_U, eye = _wc.copy(camera.position).sub(STN.at), s = ORB.sun, sunNow = SPX.sunNow; U.uCabSun.value.setRGB(1, 0.955, 0.90).multiply(sunNow).multiplyScalar(6.6); _wd.copy(s).negate();
  WIN.list.forEach(w => { w.d = w.mod.g.visible ? w.c.distanceTo(eye) : 1e6; }); WIN.list.sort((a, b) => a.d - b.d);
  // the slots: a window keeps its own until it's no longer one of the nearest and has faded
  const slots = WIN.slots || (WIN.slots = Array(CAB_WIN).fill(null)), want = WIN.list.slice(0, CAB_WIN).filter(w => w.d < 14); want.forEach(w => { if (slots.includes(w)) return; const i = slots.findIndex(q => !q || (!want.includes(q) && q.on <= 0.01)); if (i >= 0) { slots[i] = w; w.on = 0; } });
  slots.forEach((w, i) => { const A = U.uWinA.value[i], B = U.uWinB.value[i], C = U.uWinC.value[i]; if (!w) { B.w = 0; return; } w.on += ((want.includes(w) ? 1 : 0) - w.on) * (now ? 1 : Math.min(1, dt * 5)); if (!w.mod.g.visible) w.on = 0; const ms = w.m.dot(s); winHit(w, _wd); w.lit = Math.max(0, ms) * w.on;
    A.set(w.c.x, w.c.y, w.c.z, w.r); B.set(w.m.x, w.m.y, w.m.z, w.on < 0.004 ? 0 : w.on); C.set(w.hit.x + s.x * 0.12, w.hit.y + s.y * 0.12, w.hit.z + s.z * 0.12, ms > 0.02 ? w.r * w.r * ms * 0.62 : 0); });
  const lit = slots.filter(w => w && w.m.dot(s) > 0.10 && w.on > 0.02).sort((a, b) => a.d - b.d), bright = Math.max(sunNow.r, sunNow.g, sunNow.b); WIN.beams.forEach(({ q, u }, i) => { const w = lit[i]; q.visible = !!w && bright > 0.01; if (!q.visible) return; const ms = w.m.dot(s);
    // the part of the opening the beam gets through: its middle moves over, and it's narrower the way it leans
    const lean = _wd.copy(s).addScaledVector(w.m, -ms), k = WIN.deep / ms, off = lean.length() * k; u.uC.value.copy(w.c).addScaledVector(s, -k * 0.35); const h = Math.max(1e-4, lean.length()), half = Math.max(0.10, Math.min(w.r, (w.r * 2.2 - off) / 2)); u.uU.value.copy(h > 0.01 ? lean.divideScalar(h) : lean.set(1, 0, 0).addScaledVector(w.m, -w.m.x).normalize()); u.uV.value.crossVectors(w.m, u.uU.value).normalize().multiplyScalar(w.r * 0.97); u.uC.value.addScaledVector(u.uU.value, (w.r - half) * (off > 0.2 * w.r ? 1 : 0)); u.uU.value.multiplyScalar(half * 0.97); u.uD.value.copy(s).negate(); u.uL.value = Math.max(0.2, w.t - k * 0.35); // (from inside a beam you hardly see it: it's what's lit that shows)
    const c = _wd.copy(eye).sub(w.c), out = c.addScaledVector(s, -c.dot(s)).length() / w.r; u.uCol.value.copy(U.uCabSun.value).multiplyScalar(0.075 * w.on * Math.min(1, ms * 3) * (0.12 + 0.88 * THREE.MathUtils.smoothstep(out, 0.9, 2.0))); });
  if (WIN.dust) WIN.dust.visible = WIN.beams[0].q.visible && lit[0].d < 6;
  // what's between the light and the walls: the robot, and whoever of the crew is nearest
  const b = U.uCabBot.value; b[0].set(SP.p.x - STN.at.x, SP.p.y - STN.at.y, SP.p.z - STN.at.z, 0.135); const near = STI.crew && STI.crew.length ? STI.crew.reduce((a, c) => c.at.distanceToSquared(eye) < a.at.distanceToSquared(eye) ? c : a) : null; if (near && near.g.visible) b[1].set(near.at.x, near.at.y, near.at.z, 0.19); else b[1].set(0, 90, 0, 0.01);
}
