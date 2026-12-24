/* instruments/lab-robot-vacuum/model.js — The robot vacuum and its charging dock.
   js/lab/robot.js drives it: floor map, route planning, messes, cleaning and docking.
   The site loads this file as it is. To work on it offline, open index.html in this folder (see instruments/README.md).
   Built from the shared building blocks in js/core/helpers.js (box, cyl, plane, mat, tex, led, …). Sizes are in metres;
   +x points right, +y up and +z toward the front of the room.
   Other files use these names, so keep them as they are:
     bot (js/lab/robot.js, js/lab/merge.js, js/ui/labels.js, js/campus/gameplay.js, js/space/space.js)
     BOT_R (js/lab/robot.js, js/campus/drive.js)
     botLight, brush, turret (js/lab/robot.js, js/campus/gameplay.js, js/space/space.js)
     DOCK, dockLed (js/lab/robot.js)
     dock (js/lab/merge.js) */
"use strict";

/* ---------- Robot vacuum: an original little cleaner that tours the open floor ---------- */
const bot = new THREE.Group(); lab.add(bot);
const BOT_R = 0.24;
const botLight = new THREE.MeshBasicMaterial({ color: 0x3fe0d0 });   // its eyes and the ring on its lid (robot.js changes the colour)
// How finely it's made follows the graphics level, and its printed lid follows the screen's sharpness
const VAC_FINE = !(typeof LIGHT !== "undefined" && LIGHT), VAC_SEG = VAC_FINE ? 80 : 40;
const VAC = (() => {
  const c = hex => new THREE.Color(hex).convertSRGBToLinear();        // the colour as a colour picker shows it
  return {
    body: mat(c(0x24292e), { roughness: 0.32, metalness: 0.35 }), dark: mat(c(0x0d1012), { roughness: 0.62, metalness: 0.1 }), rubber: mat(c(0x111213), { roughness: 0.92, metalness: 0 }),
    pearl: mat(c(0xdfe3e4), { roughness: 0.22, metalness: 0.05 }), black: mat(c(0x030405), { roughness: 0.06, metalness: 0.1 }), steel: mat(c(0xc3c9cd), { roughness: 0.22, metalness: 1 }),
    accent: mat(c(0x0b6fc2), { roughness: 0.3, metalness: 0.1 }), lamp: mat(c(0xfff3dc), { roughness: 0.15, emissive: c(0xffe9c4), emissiveIntensity: 0.55 }), beam: new THREE.MeshBasicMaterial({ color: 0x9ff3ea }),
  };
})();
Object.values(VAC).forEach(m => { m.userData.trueColor = true; });   // (js/lab/light.js leaves these colours as they are)
// a shape turned about its axis: points [radius, height] going up the outside and in over the top; two the same make a
// sharp edge. from / turn: only part of the way round (0 is +z, a quarter turn is +x, its front)
function vacTurn(pts, material, parent, from, turn, seg) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg || (turn ? Math.max(8, Math.round(VAC_SEG * turn / 6.283)) : VAC_SEG), from || 0, turn || Math.PI * 2), material);
  m.castShadow = m.receiveShadow = true; (parent || bot).add(m); return m;
}
// a ring lying flat, or part of one from angle a to b
function vacRing(r, t, y, material, parent, a, b) {
  const g = new THREE.TorusGeometry(r, t, VAC_FINE ? 8 : 6, Math.max(8, Math.round(VAC_SEG * ((b || 6.283) - (a || 0)) / 6.283)), (b || Math.PI * 2) - (a || 0)); if (a) g.rotateZ(a); g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.position.y = y; (parent || bot).add(m); return m;
}

// underneath: a dark chassis clear of the floor, two sprung wheels with treads, a caster at the front
vacTurn([[0, 0.021], [0.205, 0.021], [0.226, 0.028], [0.231, 0.036]], VAC.dark);
[-1, 1].forEach(s => {
  const w = new THREE.Group(); w.position.set(-0.02, 0.036, s * 0.17); w.rotation.x = Math.PI / 2; bot.add(w);
  vacTurn([[0, -0.016], [0.027, -0.016], [0.034, -0.012], [0.034, 0.012], [0.027, 0.016], [0, 0.016]], VAC.rubber, w, 0, 0, 28);
  if (VAC_FINE) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, t = box(0.005, 0.026, 0.004, VAC.rubber, Math.cos(a) * 0.0345, 0, Math.sin(a) * 0.0345, w); t.rotation.y = -a; }
});
{ const c = new THREE.Mesh(new THREE.SphereGeometry(0.018, 18, 12), VAC.steel); c.position.set(0.17, 0.02, 0); bot.add(c); }

// the body: graphite, a fine groove round it, then the pearl lid, its edge rolled over
vacTurn([[0.229, 0.030], [0.2345, 0.034], [0.2365, 0.042], [0.2375, 0.070], [0.2375, 0.0745], [0.2355, 0.0752], [0.2355, 0.0772], [0.2373, 0.078], [0.2362, 0.090], [0.2325, 0.0975], [0.2275, 0.0995], [0.2225, 0.0995]], VAC.body);
const vacLidTex = tex((g, w, h) => {
  // the lid from above; +x (the front) is to the right. Brushed rings, a seam round the dust bin, two buttons and the name
  g.scale(w / 1000, h / 1000); g.fillStyle = "#e3e7e8"; g.fillRect(0, 0, 1000, 1000); g.translate(500, 500);
  const arc = (r, a, b, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(0, 0, r, a, b); g.stroke(); };
  for (let r = 150; r < 325; r += 1.6) { const k = Math.random(); arc(r, 0, 7, k < 0.5 ? "rgba(255,255,255," + (0.16 * k * 2) + ")" : "rgba(70,84,94," + (0.10 * (k - 0.5) * 2) + ")", 1.2); }
  arc(326, 0, 7, "rgba(40,50,58,0.55)", 2.2); arc(328.6, 0, 7, "rgba(255,255,255,0.8)", 1.6);
  const a0 = Math.PI - 0.72, a1 = Math.PI + 0.72;                       // the dust bin's door, at the back
  g.strokeStyle = "rgba(38,48,56,0.75)"; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 462, a0, a1); g.arc(0, 0, 352, a1, a0, true); g.closePath(); g.stroke();
  g.fillStyle = "rgba(38,48,56,0.62)"; g.save(); g.rotate(Math.PI); g.translate(407, 0); g.beginPath(); if (g.roundRect) g.roundRect(-13, -44, 26, 88, 13); else g.rect(-13, -44, 26, 88); g.fill(); g.restore();
  g.fillStyle = "#2a3238"; g.textAlign = "center"; g.textBaseline = "middle";
  // the name, curving round the right-hand side; the small print opposite
  const round = (txt, r, mid, font, gap, flip) => { g.font = font; const W = [...txt].map(ch => g.measureText(ch).width + gap), T = W.reduce((x, y) => x + y, 0); let s = -T / 2; [...txt].forEach((ch, i) => { const a = mid + (flip ? -1 : 1) * (s + W[i] / 2) / r; s += W[i]; g.save(); g.rotate(a); g.translate(r, 0); g.rotate(flip ? -Math.PI / 2 : Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); }); };
  round("KOGASON", 408, Math.PI / 2, "700 46px 'Segoe UI', Roboto, Helvetica, Arial, sans-serif", 12, true);
  g.fillStyle = "rgba(42,50,56,0.7)"; round("LAB FLOOR ROBOT", 408, -Math.PI / 2, "600 21px 'Segoe UI', Roboto, Helvetica, Arial, sans-serif", 6);
  // power and home, by the two buttons at the front
  [[-0.17, 0], [0.17, 1]].forEach(([a, k]) => { g.save(); g.rotate(a); g.translate(404, 0); g.rotate(Math.PI / 2); g.strokeStyle = "#2a3238"; g.lineWidth = 4.5; g.lineCap = g.lineJoin = "round"; g.beginPath(); if (k) { g.moveTo(-15, 1); g.lineTo(0, -13); g.lineTo(15, 1); g.moveTo(-10, -1); g.lineTo(-10, 13); g.lineTo(10, 13); g.lineTo(10, -1); } else { g.arc(0, 2, 13, -Math.PI / 2 + 0.6, Math.PI * 1.5 - 0.6); g.moveTo(0, -15); g.lineTo(0, 0); } g.stroke(); g.restore(); });
}, VAC_FINE ? 1024 * Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1))) : 512, VAC_FINE ? 1024 * Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1))) : 512);
vacLidTex.anisotropy = 8;
const vacLid = vacTurn([[0.2235, 0.0985], [0.2255, 0.1025], [0.2240, 0.1070], [0.2195, 0.1098], [0.2120, 0.1108], [0.1560, 0.1116]], new THREE.MeshStandardMaterial({ map: vacLidTex, roughness: 0.24, metalness: 0.05 }));
const vacLidIn = vacTurn([[0.1480, 0.1112], [0.1470, 0.1122], [0.0700, 0.1130], [0.0, 0.1130]], vacLid.material);
[vacLid, vacLidIn].forEach(m => { const P = m.geometry.attributes.position, U = m.geometry.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) / 0.456, 0.5 - P.getZ(i) / 0.456); });
// the light ring, sunk in a dark channel
vacTurn([[0.1562, 0.1118], [0.1545, 0.1090], [0.1500, 0.1090], [0.1478, 0.1118]], VAC.dark);
vacRing(0.1520, 0.0026, 0.1108, botLight);
[-0.17, 0.17].forEach(a => vacTurn([[0.0165, 0.1100], [0.0165, 0.1114], [0.0155, 0.1120], [0.0140, 0.1118]], VAC.steel, null, 0, 0, 24).position.set(Math.cos(a) * 0.1842, 0, Math.sin(a) * 0.1842));

// the bumper: half the way round the front, standing a little proud, with a black glass window its eyes look out of
const VAC_FRONT = Math.PI / 2, VAC_HALF = Math.PI * 0.49;
{
  const pr = [[0.2385, 0.0315], [0.2435, 0.0325], [0.2462, 0.0365], [0.2470, 0.0440], [0.2470, 0.0735], [0.2455, 0.0800], [0.2415, 0.0835], [0.2385, 0.0840]];
  vacTurn(pr, VAC.body, null, VAC_FRONT - VAC_HALF, VAC_HALF * 2);
  const end = new THREE.Shape(pr.map(p => new THREE.Vector2(p[0], p[1])));
  [-1, 1].forEach(s => { const a = VAC_FRONT + s * VAC_HALF, m = new THREE.Mesh(new THREE.ShapeGeometry(end), new THREE.MeshStandardMaterial({ color: VAC.body.color, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide })); m.rotation.y = a - Math.PI / 2; bot.add(m); });
  vacTurn([[0.2440, 0.0330], [0.2480, 0.0345], [0.2492, 0.0370], [0.2480, 0.0395], [0.2440, 0.0410]], VAC.rubber, null, VAC_FRONT - VAC_HALF, VAC_HALF * 2);   // a soft strip, so it doesn't mark the furniture
  vacTurn([[0.2468, 0.0440], [0.2482, 0.0452], [0.2486, 0.0475], [0.2486, 0.0725], [0.2482, 0.0748], [0.2468, 0.0760]], VAC.black, null, VAC_FRONT - 0.78, 1.56);
}
// put something on the bumper's face, a turned from straight ahead
const vacNose = (m, a, r, y) => { m.position.set(Math.cos(a) * r, y, -Math.sin(a) * r); m.rotation.y = a; bot.add(m); return m; };
[-0.17, 0.17].forEach(a => {   // the eyes
  const sh = new THREE.Shape(), w = 0.0062, h = 0.0100; sh.absarc(0, h - w, w, 0, Math.PI); sh.absarc(0, w - h, w, Math.PI, Math.PI * 2);
  vacNose(new THREE.Mesh(new THREE.ShapeGeometry(sh, 12).rotateY(Math.PI / 2), botLight), a, 0.2491, 0.0600);
});
[-0.55, 0.55].forEach(a => {   // a headlamp each side
  vacNose(new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.003, 24).rotateZ(-Math.PI / 2), VAC.steel), a, 0.2484, 0.0600); vacNose(new THREE.Mesh(new THREE.CylinderGeometry(0.0082, 0.0082, 0.0036, 24).rotateZ(-Math.PI / 2), VAC.lamp), a, 0.2487, 0.0600);
});
if (VAC_FINE) [-0.36, 0.36].forEach(a => vacNose(new THREE.Mesh(new THREE.SphereGeometry(0.0042, 14, 10), VAC.steel), a, 0.2478, 0.0600));   // range sensors

// the back: a slotted outlet for the air, and two charging contacts
for (let i = 0; i < (VAC_FINE ? 11 : 5); i++) { const a = Math.PI + (i - (VAC_FINE ? 5 : 2)) * (VAC_FINE ? 0.052 : 0.11); const m = box(0.004, 0.022, 0.0055, VAC.dark, Math.cos(a) * 0.2368, 0.057, -Math.sin(a) * 0.2368, bot); m.rotation.y = a; }
[-0.44, 0.44].forEach(a => { const m = box(0.004, 0.016, 0.022, VAC.steel, -Math.cos(a) * 0.2362, 0.055, Math.sin(a) * 0.2362, bot); m.rotation.y = a; });
vacRing(0.2374, 0.0016, 0.0762, VAC.accent);

// the side brush: three soft arms, each ending in a fan of bristles
const brush = new THREE.Group(); brush.position.set(BOT_R * 0.6, 0.014, -BOT_R * 0.6); bot.add(brush);
{
  const parts = [], arm = new THREE.Color(0x1a1d20).convertSRGBToLinear(), hair = new THREE.Color(0x98a2a8).convertSRGBToLinear(), tip = new THREE.Color(0x0b6fc2).convertSRGBToLinear();
  const put = (g, c) => { paint(g, (x, y, z, q) => q.copy(typeof c === "function" ? c(x, z) : c)); parts.push(g); };
  put(new THREE.CylinderGeometry(0.017, 0.019, 0.010, 20), arm); put(new THREE.CylinderGeometry(0.0060, 0.0060, 0.0125, 6), hair);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094, turn = g => g.rotateY(-a);
    put(turn(new THREE.BoxGeometry(0.044, 0.006, 0.011).translate(0.032, 0, 0)), arm);
    const n = VAC_FINE ? 11 : 5; for (let k = 0; k < n; k++) { const f = (k / (n - 1) - 0.5), g = new THREE.CylinderGeometry(0.0007, 0.0010, 0.066, 4).rotateZ(-Math.PI / 2 - 0.10).translate(0.033, 0, 0).rotateY(-f * 0.62).translate(0.052, 0, f * 0.008); put(turn(g), (x, z) => Math.hypot(x, z) > 0.098 ? tip : hair); }
  }
  const m = new THREE.Mesh(mergeGeos(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); m.castShadow = true; brush.add(m);
}

// the range-finder: a cap on posts, and inside it the part that turns, looking around with a beam out and a lens for its echo
const VAC_TUR = -0.02;
vacTurn([[0.0660, 0.1120], [0.0640, 0.1180], [0.0600, 0.1205], [0.0540, 0.1210], [0.0540, 0.1195], [0, 0.1195]], VAC.body, null).position.x = VAC_TUR;
for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; cyl(0.0032, 0.0032, 0.024, VAC.steel, VAC_TUR + Math.cos(a) * 0.0530, 0.1325, Math.sin(a) * 0.0530, bot, 10); }
vacTurn([[0.0540, 0.1440], [0.0590, 0.1444], [0.0606, 0.1462], [0.0604, 0.1490], [0.0580, 0.1512], [0.0520, 0.1524], [0.0440, 0.1526], [0.0430, 0.1518], [0, 0.1518]], VAC.pearl, null).position.x = VAC_TUR;
vacRing(0.0350, 0.0011, 0.1520, VAC.accent).position.x = VAC_TUR;
const turret = new THREE.Group(); turret.position.set(VAC_TUR, 0.132, 0); bot.add(turret);
vacTurn([[0, -0.0115], [0.0440, -0.0115], [0.0452, -0.0100], [0.0452, 0.0100], [0.0440, 0.0115], [0, 0.0115]], VAC.dark, turret, 0, 0, 40);
box(0.006, 0.0150, 0.0480, VAC.black, 0.0432, 0, 0, turret);
[[-0.0125, 0.0050, VAC.beam], [0.0110, 0.0066, VAC.steel]].forEach(([z, r, m]) => { const c = cyl(r, r, 0.0030, m, 0.0464, 0, z, turret, 20); c.rotation.z = Math.PI / 2; c.castShadow = false; });

// Charging dock in the back corner past the HPLC bench: the robot noses in to charge and backs out to work
const DOCK = { x: 3.6, z: -3.8, h: Math.PI / 2 };
const dock = new THREE.Group(); dock.position.set(DOCK.x, 0, DOCK.z); dock.rotation.y = DOCK.h; dock.userData.noNav = true; lab.add(dock);
const dockLed = new THREE.MeshBasicMaterial({ color: 0x4fe07a });
{
  // a rounded upright shape, d deep and w wide, from y0 to y1; its edges eased by e
  const pillar = (d, w, r, y0, y1, e, x, m) => {
    const sh = new THREE.Shape(), a = d / 2 - e, b = w / 2 - e, q = Math.max(0.002, r - e); sh.moveTo(-a + q, -b); sh.lineTo(a - q, -b); sh.absarc(a - q, -b + q, q, -Math.PI / 2, 0); sh.lineTo(a, b - q); sh.absarc(a - q, b - q, q, 0, Math.PI / 2); sh.lineTo(-a + q, b); sh.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI); sh.lineTo(-a, -b + q); sh.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0 - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: VAC_FINE ? 4 : 1, curveSegments: VAC_FINE ? 10 : 4 }).rotateX(-Math.PI / 2).translate(x, y0 + e, 0), o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; dock.add(o); return o;
  };
  const X = BOT_R + 0.054;
  pillar(0.092, 0.40, 0.030, 0.012, 0.215, 0.006, X, VAC.body); pillar(0.088, 0.396, 0.029, 0.217, 0.335, 0.010, X, VAC.pearl);   // the base, and the bag's lid
  pillar(0.300, 0.36, 0.030, 0, 0.0095, 0.003, BOT_R - 0.115, VAC.dark);                                                                // the ramp
  if (VAC_FINE) for (let i = 0; i < 9; i++) box(0.004, 0.0024, 0.30, VAC.rubber, BOT_R - 0.235 + i * 0.016, 0.0100, 0, dock);
  pillar(0.012, 0.30, 0.005, 0.100, 0.196, 0.003, X - 0.045, VAC.black);                                                                // a black glass front
  const t = tex((g, w, h) => { g.fillStyle = "#050708"; g.fillRect(0, 0, w, h); g.fillStyle = "#e6eef0"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 " + h * 0.30 + "px 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"; g.fillText("K O G A S O N", w / 2, h * 0.34); g.fillStyle = "rgba(180,210,218,0.75)"; g.font = "600 " + h * 0.15 + "px 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"; g.fillText("CHARGE  ·  EMPTY  ·  DRY", w / 2, h * 0.72); }, VAC_FINE ? 1024 : 256, VAC_FINE ? 256 : 64); t.anisotropy = 8;
  plane(0.24, 0.06, new THREE.MeshStandardMaterial({ map: t, roughness: 0.08 }), X - 0.0515, 0.156, 0, -Math.PI / 2, dock);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0035, 0.13), dockLed); bar.position.set(X - 0.0515, 0.114, 0); dock.add(bar);
  [-0.07, 0.07].forEach(s => box(0.050, 0.003, 0.022, VAC.steel, BOT_R - 0.045, 0.0110, s, dock));
  vacTurn([[0.034, 0.336], [0.034, 0.339], [0.032, 0.340], [0.026, 0.3385], [0, 0.3385]], VAC.steel, dock, 0, 0, 32).position.set(X, 0, 0.12);
  const lead = tubeAlong(dock, [[X, 0.05, 0.19], [X + 0.012, 0.022, 0.23], [X + 0.03, 0.012, 0.29], [X + 0.02, 0.008, 0.37]].map(p => new THREE.Vector3(...p)), 0.0045, VAC.rubber); lead.castShadow = false;
}
