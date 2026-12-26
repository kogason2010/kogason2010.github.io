/* instruments/lab-fume-hood/model.js — Fume hood and the simple distillation running inside it.
   Casework base, lined interior, framed sash, airflow monitor and duct; heating mantle, flask, condenser and receiver.
   The site loads this file as it is. To work on it offline, open index.html in this folder (see instruments/README.md).
   Built from the shared building blocks in js/core/helpers.js (box, cyl, plane, mat, tex, led, …). Sizes are in metres;
   +x points right, +y up and +z toward the front of the room.
   Other files use these names, so keep them as they are:
     flamTex (js/basement/basement.js)
     hoodLight, mantleMat (js/core/lights.js)
     bubbles, drip (js/lab/merge.js)
     vapGeo, vapor (js/lab/effects.js)
     updateDistill (js/lab/effects.js, js/main.js) */
"use strict";

// Fume hood: casework base, lined interior with baffle slots, framed sash raised partway, airflow monitor, duct
const HX = -2.95, HZ = -3.7, HWD = 1.8, HDP = 1.1, WS = 1.06, HTOP = 3.15;
const sashGlass = new THREE.MeshStandardMaterial({ color: 0xe6f4ff, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false });
box(HWD, 0.98, 1.0, C.cab, HX, 0.5, HZ - 0.05);
[-0.44, 0.44].forEach(dx => {
  box(0.84, 0.82, 0.015, C.cab, HX + dx, 0.52, HZ + 0.455, null, { roughness: 0.55 });
  box(0.014, 0.2, 0.03, C.steel, HX + dx + (dx < 0 ? 0.36 : -0.36), 0.66, HZ + 0.475, null, { metalness: 0.6, roughness: 0.3 });
});
const flamTex = tex((g, w, h) => { g.fillStyle = "#f2c230"; g.fillRect(0, 0, w, h); g.fillStyle = "#c23a3a"; g.font = "bold 15px sans-serif"; g.textAlign = "center"; g.fillText("FLAMMABLE", w / 2, h * 0.68); }, 128, 28);
plane(0.36, 0.08, new THREE.MeshBasicMaterial({ map: flamTex }), HX - 0.44, 0.86, HZ + 0.464);
box(HWD + 0.04, 0.06, 1.04, C.epoxy, HX, WS - 0.03, HZ - 0.05);
cyl(0.03, 0.03, HWD - 0.3, C.steel, HX, WS + 0.03, HZ + 0.49, null, 12, { metalness: 0.6, roughness: 0.3 }).rotation.z = Math.PI / 2;
[-1, 1].forEach(s => {
  const px = HX + s * (HWD / 2 - 0.07);
  box(0.14, 3.77 - WS, HDP, C.hood, px, (WS + 3.77) / 2, HZ);
  cyl(0.055, 0.055, HTOP - WS, C.hood, px, (WS + HTOP) / 2, HZ + HDP / 2 - 0.03, null, 18);
});
const liner = 0xf4f6f6;
box(HWD - 0.28, HTOP - WS, 0.04, liner, HX, (WS + HTOP) / 2, HZ - 0.5);
[WS + 0.16, (WS + HTOP) / 2, HTOP - 0.16].forEach(y => box(1.3, 0.035, 0.01, 0x3a4248, HX, y, HZ - 0.476));
box(HWD - 0.28, 0.04, HDP - 0.04, liner, HX, HTOP, HZ);
plane(HWD - 0.5, 0.22, new THREE.MeshBasicMaterial({ color: 0xf4fbff }), HX, HTOP - 0.025, HZ - 0.05).rotation.x = Math.PI / 2;
box(HWD, 0.62, HDP + 0.02, C.hood, HX, HTOP + 0.31, HZ);
box(HWD - 0.3, 0.05, 0.01, 0x3a4248, HX, HTOP + 0.12, HZ + HDP / 2 + 0.012);
// sash raised partway, sliding up behind the header
const sB = WS + 0.78, sT = HTOP + 0.05;
box(HWD - 0.3, sT - sB, 0.016, sashGlass, HX, (sB + sT) / 2, HZ + 0.515).castShadow = false;   // set just behind the header's face
box(HWD - 0.28, 0.05, 0.04, C.steel, HX, sB, HZ + 0.52, null, { metalness: 0.6, roughness: 0.3 });
[-1, 1].forEach(s => box(0.03, sT - sB, 0.035, C.steel, HX + s * (HWD / 2 - 0.15), (sB + sT) / 2, HZ + 0.52, null, { metalness: 0.6, roughness: 0.3 }));
cyl(0.018, 0.018, HWD - 0.5, C.steel, HX, sB - 0.035, HZ + 0.56, null, 10, { metalness: 0.7, roughness: 0.25 }).rotation.z = Math.PI / 2;
// airflow monitor on the right post
const monTex = tex((g, w, h) => { g.fillStyle = "#0e151b"; g.fillRect(0, 0, w, h); g.fillStyle = "#3fd17a"; g.font = "bold 22px monospace"; g.fillText("0.50", 10, 30); g.font = "12px monospace"; g.fillStyle = "#97a9b4"; g.fillText("m/s  SAFE", 10, 50); }, 96, 60);
const monX = HX + HWD / 2 - 0.07;
box(0.12, 0.2, 0.02, 0x2b3136, monX, 2.35, HZ + HDP / 2 + 0.035);
plane(0.09, 0.06, new THREE.MeshBasicMaterial({ map: monTex }), monX, 2.38, HZ + HDP / 2 + 0.046);
led(monX, 2.28, HZ + HDP / 2 + 0.05, 0x3fd17a);
// service valves on the inner right post
const hoodTaps = new Ware(); [[0x1f63c9, 0.22], [0xc23a3a, 0.34], [0x1f9a4f, 0.46]].forEach(([c, dy]) => {
  const x = HX + HWD / 2 - 0.140; hoodTaps.add("steel", bar(0.0085, 0.050, 14), INK.steel, at3(x, WS + dy, HZ - 0.2, 0, 0, Math.PI / 2)); hoodTaps.add("plastic", capGeo(0.023, 0.018, 8), c, at3(x - 0.034, WS + dy, HZ - 0.2, 0, 0, Math.PI / 2)); hoodTaps.add("steel", turnGeo([[0.022, 0], [0.022, 0.004], [0.010, 0.006]], 20), INK.steel, at3(x, WS + dy, HZ - 0.2, 0, 0, Math.PI / 2));
});
hoodTaps.done();
cyl(0.27, 0.27, 1.05, C.steel, HX, 3.77 + 0.52, HZ - 0.15, null, 24, { metalness: 0.6, roughness: 0.35 });
cyl(0.31, 0.31, 0.06, C.steel, HX, 3.8, HZ - 0.15, null, 24, { metalness: 0.6, roughness: 0.35 });
const hoodLight = new THREE.PointLight(0xf4fbff, 0.55, 2.8, 2); hoodLight.position.set(HX, HTOP - 0.25, HZ); scene.add(hoodLight);

// Simple distillation inside the hood: a round-bottomed flask in a heating mantle, a still head with a thermometer, a
// water-cooled (Liebig) condenser sloping down to an adapter, and an Erlenmeyer flask catching what comes over
const dz = HZ - 0.08, fx = HX - 0.5;
const mantleMat = new THREE.MeshStandardMaterial({ color: 0x2b2f33, emissive: 0xff5a1a, emissiveIntensity: 0.6, roughness: 0.6 });
const FR = 0.13, fcy = WS + 0.21, neckTop = fcy + FR + 0.14, headTop = neckTop + 0.17, th = -0.2, armY = neckTop + 0.1, S = new THREE.Vector3(fx + 0.06, armY, dz), L = 0.8;   // (the bubbles, the vapor and the drip below follow these)
const dir = new THREE.Vector3(Math.cos(th), Math.sin(th), 0), E = S.clone().addScaledVector(dir, L), rcvBase = WS + 0.105, tipY = E.y - 0.125;
{
  const W = new Ware(), up = (x, y) => at3(x, y - WS, 0), tilt = (k, r) => { const p = S.clone().addScaledVector(dir, k); return new THREE.Matrix4().makeRotationZ(th - Math.PI / 2).setPosition(p.x - fx, p.y - WS, 0); };   // a glass part's place, counted from the flask on the worktop; along the condenser, k from its top
  const ground = (r0, r1, len, m) => ({ part: 6, geo: turnGeo([[r0, 0], [r1, len]], 28).applyMatrix4(m) }), clip = (m, r) => { W.add("plastic", new THREE.TorusGeometry(r, 0.0034, 8, 26, 4.7), 0x2f9a56, at3(fx, WS, dz).multiply(m).multiply(at3(0, 0, 0, 0.5, Math.PI / 2))); W.add("plastic", new THREE.TorusGeometry(r * 0.94, 0.0034, 8, 26, 4.7), 0x2f9a56, at3(fx, WS, dz).multiply(m).multiply(at3(0, 0.012, 0, 0.5, Math.PI / 2))); };
  // the mantle: a spun housing, a woven heating bowl, its dial
  W.add("plastic", turnGeo([[0, 0], [0.150, 0], [0.162, 0.006], [0.168, 0.020], [0.172, 0.150], [0.168, 0.166], [0.156, 0.174], [0.146, 0.170]], 56), 0x505a60, at3(fx, WS, dz)); W.add("plastic", capGeo(0.020, 0.018, 22), INK.dark, at3(fx, WS + 0.070, dz + 0.170, 0, Math.PI / 2)); W.box("plastic", 0.0025, 0.013, 0.001, INK.white, fx, WS + 0.077, dz + 0.189); W.shade(fx, WS, dz, 0.17);
  const bowl = turned([[0.150, 0.172], [0.142, 0.150], [0.128, 0.110], [0.095, 0.075], [0.050, 0.055], [0, 0.050]], mantleMat, fx, WS, dz); bowl.material.side = THREE.DoubleSide;
  // the flask, a third full, and its neck in ground-glass joints with their clips
  const R = FR, wall = 0.0032, lvl = fcy - WS - 0.010, ball = q => { const o = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + i / 20 * (Math.PI - 0.24); o.push([Math.max(0, Math.cos(a) * (R - q)), fcy - WS + Math.sin(a) * (R - q)]); } return o; }, neck = 0.030;
  W.vessel([surface(Math.sqrt((R - wall) * (R - wall) - 0.0001) - 0.0006), { prof: [...ball(0), ...bend(ball(0)[20], [neck, fcy + FR + 0.012 - WS], -0.12, 4), [neck, fcy + FR + 0.012 - WS], [neck, neckTop - WS - 0.045]], seg: 56 }], { liquid: 0xf2e3b0, level: lvl, shape: ballShape(R - wall, fcy - WS, fcy - WS - R + wall) }, fx, WS, dz);
  const p = [tubing(neck, 0.05, up(0, neckTop - 0.05)), ground(neck + 0.0006, neck + 0.0022, 0.044, up(0, neckTop - 0.046)), tubing(0.026, headTop - neckTop, up(0, neckTop)), ground(0.0266, 0.0276, 0.034, up(0, headTop - 0.034)), { geo: turnGeo([[0, 0], [0.004, 0.002], [0.0058, 0.008], [0.0058, 0.026]], 14).applyMatrix4(up(0, headTop - 0.081)) }];
  // the side arm, the condenser's inner tube and its water jacket (rounded in at both ends, with its two hose connections), and the bent adapter
  p.push(tubing(0.0165, 0.145, tilt(-0.062)), ground(0.0172, 0.0185, 0.036, tilt(0.044)), tubing(0.0145, L - 0.10, tilt(0.06)), { geo: turnGeo([[0.0150, 0], [0.024, 0.004], [0.034, 0.014], [0.037, 0.028], [0.037, L - 0.245], [0.034, L - 0.231], [0.024, L - 0.221], [0.0150, L - 0.217]], 40).applyMatrix4(tilt(0.105)) }, ground(0.0152, 0.0170, 0.034, tilt(L - 0.052)), tubing(0.0195, 0.052, tilt(L - 0.056)));
  const E2 = E.clone().sub(new THREE.Vector3(fx, WS, dz)); p.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.012, 0.0024], [0.004, -0.004], [0.0100, -0.022], [0.0102, -0.070], [0.0102, -0.125]].map(q => new THREE.Vector3(E2.x + q[0], E2.y + q[1], 0)), false, "centripetal"), 26, 0.0135, 22) });
  const barb = (k, s) => { const o = S.clone().addScaledVector(dir, k); return [new THREE.Vector3(o.x - fx, o.y - WS + s * 0.034, 0), new THREE.Vector3(o.x - fx, o.y - WS + s * 0.072, 0)]; }, bIn = barb(L - 0.155, -1), bOut = barb(0.145, 1); [bIn, bOut].forEach(b => p.push({ geo: new THREE.TubeGeometry(new THREE.LineCurve3(...b), 1, 0.0085, 16) })); W.vessel(p, {}, fx, WS, dz);
  clip(up(0, neckTop + 0.001), 0.031); clip(tilt(0.082), 0.020); clip(tilt(L - 0.002), 0.020);
  // the thermometer's thread, and its scale; the cap it goes in through
  W.add("plastic", bar(0.0062, 0.300, 14), 0xf1efe4, at3(fx, headTop - 0.055, dz)); W.add("plastic", bar(0.0040, 0.020, 12), INK.red, at3(fx, headTop - 0.078, dz)); W.box("plastic", 0.0024, 0.150, 0.001, INK.red, fx, headTop + 0.020, dz + 0.0062, 0, 0); W.add("plastic", capGeo(0.0215, 0.026, 24), INK.blue, at3(fx, headTop - 0.004, dz)); W.label(printed("d:therm", 26, 230, (g, w, h) => { g.fillStyle = "#2b3136"; for (let i = 0; i <= 40; i++) g.fillRect(2, 4 + i * 5.5, i % 5 ? 7 : 13, 1.3); g.font = "700 9px Arial, sans-serif"; for (let i = 0; i < 8; i += 2) g.fillText(String(180 - i * 20), 1, 13 + i * 27.5); }), 0.0100, 0.185, 0.0065, fx, headTop + 0.140, dz, 0);
  // the hoses: cold water in at the bottom of the jacket and out at the top, from and to the back of the hood
  const tapX = HX + 0.55, hose = (pts, c) => W.tube("soft", pts, 0.0115, c); [[tapX, INK.blue], [tapX - 0.2, INK.grey]].forEach(([x, c]) => { W.add("steel", bar(0.012, 0.075, 16), INK.steel, at3(x, WS + 0.30, HZ - 0.480, 0, Math.PI / 2)); W.add("plastic", capGeo(0.020, 0.018, 16), c, at3(x, WS + 0.33, HZ - 0.455)); W.add("steel", bar(0.007, 0.040, 10), INK.steel, at3(x, WS + 0.265, HZ - 0.415)); });
  hose([[fx + bIn[1].x, WS + bIn[1].y + 0.024, dz], [fx + bIn[1].x, WS + bIn[1].y - 0.03, dz], [fx + bIn[1].x + 0.03, WS + 0.15, dz - 0.05], [fx + bIn[1].x + 0.08, WS + 0.035, dz - 0.15], [tapX - 0.04, WS + 0.05, HZ - 0.36], [tapX, WS + 0.15, HZ - 0.415], [tapX, WS + 0.285, HZ - 0.415]], 0xb8703a); hose([[fx + bOut[1].x, WS + bOut[1].y - 0.024, dz], [fx + bOut[1].x, WS + bOut[1].y + 0.03, dz], [fx + bOut[1].x + 0.06, WS + bOut[1].y + 0.10, dz - 0.10], [fx + bOut[1].x + 0.30, WS + bOut[1].y + 0.02, dz - 0.24], [tapX - 0.22, WS + 0.42, HZ - 0.40], [tapX - 0.2, WS + 0.285, HZ - 0.415]], 0xb8703a);
  // a lab jack under the receiver
  const jx = E.x + 0.010; W.box("steel", 0.190, 0.010, 0.160, 0x9aa4a8, jx, WS + 0.005, dz, 0, 0.002); W.box("steel", 0.190, 0.010, 0.160, 0x9aa4a8, jx, rcvBase - 0.005, dz, 0, 0.002); [-1, 1].forEach(s => [-1, 1].forEach(q => W.add("steel", boxGeo(0.168, 0.012, 0.004, 0.001), INK.steel, at3(jx, (WS + rcvBase) / 2, dz + s * 0.068, 0, 0, q * 0.47)))); W.add("steel", bar(0.0045, 0.20, 10), INK.steel, at3(jx - 0.07, (WS + rcvBase) / 2, dz, 0, 0, -Math.PI / 2)); W.add("plastic", capGeo(0.016, 0.014, 18), INK.dark, at3(jx + 0.125, (WS + rcvBase) / 2, dz, 0, 0, -Math.PI / 2)); W.shade(jx, WS, dz, 0.10);
  flask(jx, rcvBase, dz, 0.092, 0xf6fafc, W, { ml: 500, level: 0.052, tape: ["Fraction 1", "white"] });
  // two stands with their clamps, one on the flask's neck and one on the condenser
  [[fx, neckTop - 0.075, neck, 0, 0.98], [S.x + dir.x * L * 0.52, S.y + dir.y * L * 0.52, 0.037, 1, 1.15]].forEach(([x, y, r, side, h]) => { ringStand(W, x, WS, HZ - 0.38, h); clampArm(W, x, y, HZ - 0.38, dz - HZ + 0.38, r, 0); void side; });
  W.done();
}
// moving parts: boiling bubbles, a drip, rising vapor
const bubbles = [];
const bubMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0045 + (i % 3) * 0.0025, 8, 6), bubMat); lab.add(b); bubbles.push({ m: b, a: Math.random() * 6.28, r: Math.random() * 0.06, p: Math.random() }); }
const drip = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 8), new THREE.MeshStandardMaterial({ color: 0xdfeef6, roughness: 0.1, transparent: true, opacity: 0.9 }));
lab.add(drip);
const VAP_N = 70, vapPos = new Float32Array(VAP_N * 3), vapU = new Float32Array(VAP_N);
for (let i = 0; i < VAP_N; i++) vapU[i] = Math.random();
const vapPath = [new THREE.Vector3(fx, fcy + 0.02, dz), new THREE.Vector3(fx, armY + 0.02, dz), S.clone(), S.clone().addScaledVector(dir, L * 0.45)];
const vapCurve = new THREE.CatmullRomCurve3(vapPath);
const vapGeo = new THREE.BufferGeometry(); vapGeo.setAttribute("position", new THREE.BufferAttribute(vapPos, 3));
let vapor = null; // material assigned once the dot texture exists
function updateDistill(dt, time) {
  bubbles.forEach(b => {
    b.p += dt * (0.8 + b.r * 6);
    if (b.p > 1) { b.p = 0; b.a = Math.random() * 6.28; b.r = Math.random() * 0.07; }
    b.m.position.set(fx + Math.cos(b.a) * b.r, fcy - FR * 0.8 + b.p * FR * 0.85, dz + Math.sin(b.a) * b.r);
  });
  const ph = (time % 1.4) / 1.4;
  drip.visible = ph > 0.35;
  drip.position.set(E.x + 0.01, tipY - Math.pow(Math.max(0, ph - 0.35) / 0.65, 2) * (tipY - rcvBase - 0.055), dz);
  for (let i = 0; i < VAP_N; i++) {
    vapU[i] += dt * 0.18; if (vapU[i] > 1) vapU[i] = 0;
    const p = vapCurve.getPoint(vapU[i]);
    vapPos[i * 3] = p.x + Math.sin(time * 3 + i) * 0.012; vapPos[i * 3 + 1] = p.y + Math.cos(time * 2.4 + i) * 0.01; vapPos[i * 3 + 2] = p.z + Math.sin(time * 2 + i * 1.7) * 0.012;
  }
  vapGeo.attributes.position.needsUpdate = true;
}
