/* js/core/benchware.js — What stands beside the glassware on a lab bench: pipettes and their tips, a stirrer, racks,
   a balance, clamps and stands, gloves and wipes, notebooks, binders, cartons, carboys and stools.
   Each is a function that adds itself to a Ware (js/core/glassware.js), so a whole bench of them is drawn in a few goes.
   Everything is built facing the front (+z), standing on y = 0, about a third over life size like the rooms' benches, and
   then placed: (W, x, y, z, turn, …). Shared by the site and the offline instrument viewer.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const INK = { dark: 0x24292d, grey: 0x8c969b, light: 0xe6e9e7, white: 0xf4f5f2, steel: 0xb4bcc0, blue: 0x1f6fb5, red: 0xc23a3a, yellow: 0xe8b92a, green: 0x2f8f56, orange: 0xe07a2a, card: 0xc79a66 };
const bar = (r, h, n) => turnGeo([[0, 0], [r * 0.9, 0], [r, r * 0.12], [r, h - r * 0.12], [r * 0.9, h], [0, h]], n || 16);   // a rod with its ends just rounded off
const put = (W, x, y, z, turn, make) => W.within(at3(x, y, z, turn), make);

/* ---------- books and paper ---------- */
// a ring binder, its spine to the front: w thick, h high, d deep
function binder(W, x, y, z, turn, color, title, w, h, d) {
  put(W, x, y, z, turn, () => {
    const t = 0.0045; W.box("plastic", w, h, t, color, 0, h / 2, d / 2 - t / 2, 0, 0.0015); [-1, 1].forEach(s => W.box("plastic", t, h, d - t, color, s * (w / 2 - t / 2), h / 2, -t / 2, 0, 0.0015)); W.box("soft", w - t * 3.4, h - 0.030, d - 0.050, 0xf0eee6, 0, h / 2 - 0.003, -0.008, 0, 0.001);
    W.label(printed("b:" + title, 90, 250, (g, a, b) => { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, a, b); g.fillStyle = "#" + new THREE.Color(color).getHexString(); g.fillRect(0, 0, a, 26); g.fillRect(0, b - 12, a, 12); g.save(); g.translate(a / 2, b / 2 + 6); g.rotate(-Math.PI / 2); g.fillStyle = "#1c2226"; g.textAlign = "center"; const l = title.split("\n"); l.forEach((s, i) => fitText(g, s, 0, (i - (l.length - 1) / 2) * 30 + 10, b - 56, i ? 20 : 27, i ? 500 : 700)); g.restore(); }), w * 0.72, Math.min(h * 0.58, w * 0.72 * 250 / 90), 0, 0, h * 0.60, d / 2 + 0.0006, 0);
    if (FINE) { W.add("steel", new THREE.TorusGeometry(w * 0.17, 0.0022, 8, 24), INK.steel, at3(0, h * 0.15, d / 2 + 0.0006)); W.add("soft", new THREE.CircleGeometry(w * 0.17, 20), 0x14181a, at3(0, h * 0.15, d / 2 + 0.0004)); }
  });
}
// a bound notebook lying on the bench, open at today's page, with a pen beside it
function notebook(W, x, y, z, turn, color, closed) {
  put(W, x, y, z, turn, () => {
    const w = 0.20, d = 0.265; W.shade(0, 0, 0, closed ? 0.095 : 0.165, 0.5, 0.115); if (closed) { W.box("soft", w, 0.022, d, color, 0, 0.011, 0, 0, 0.002); W.box("soft", w - 0.004, 0.016, d - 0.005, 0xf0eee6, 0.004, 0.011, 0, 0, 0.001); W.box("soft", 0.008, 0.0232, d, INK.dark, -w / 2 + 0.016, 0.011, 0, 0, 0.001); W.label(printed("n:cover", 160, 90, (g, a, b) => { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, a, b); g.fillStyle = "#1c2226"; g.textAlign = "center"; fitText(g, "LAB NOTEBOOK", a / 2, 34, a - 18, 21); g.font = "400 15px Arial, sans-serif"; g.fillText("Method development", a / 2, 60); g.fillRect(20, 74, a - 40, 1.5); }), 0.105, 0.059, 0, 0.012, 0.0226, -0.04, 0, -Math.PI / 2); return; }
    W.box("soft", w * 2 + 0.01, 0.004, d + 0.008, color, 0, 0.002, 0, 0, 0.001); [-1, 1].forEach(s => { const g = new THREE.PlaneGeometry(w, d, FINE ? 12 : 2, 1), P = g.attributes.position, uv = g.attributes.uv, c = printed("n:page" + s, 200, 265, (g2, a, b) => { g2.fillStyle = "#f7f5ec"; g2.fillRect(0, 0, a, b); g2.fillStyle = "#b9cfe0"; for (let i = 0; i < 24; i++) g2.fillRect(8, 26 + i * 10, a - 16, 0.8); g2.fillStyle = "#1c2a5a"; g2.strokeStyle = "#1c2a5a"; g2.lineWidth = 1.3; let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 22; i++) { if (s > 0 && i > 7 && i < 17) continue; let px = 14 + (i % 5 ? 0 : 6); const end = a - 20 - R() * 60; while (px < end) { const l = 6 + R() * 17; g2.beginPath(); g2.moveTo(px, 33 + i * 10); for (let t = 0; t < l; t += 2.4) g2.lineTo(px + t, 31.5 + i * 10 - R() * 5); g2.stroke(); px += l + 5; } }
        if (s > 0) { g2.strokeRect(22, 110, a - 44, 82); g2.beginPath(); for (let i = 0; i <= 150; i++) { const t = i / 150, v = [[0.2, 0.35], [0.42, 0.9], [0.58, 0.55], [0.8, 0.25]].reduce((m, [c2, h]) => m + h * Math.exp(-Math.pow((t - c2) / 0.018, 2)), 0.02); g2.lineTo(24 + t * (a - 48), 188 - v * 70); } g2.stroke(); g2.font = "600 11px 'Bradley Hand', 'Comic Sans MS', cursive"; g2.fillText("caffeine", 84, 120); } }), curve = u => 0.0075 + 0.0085 * Math.pow(Math.sin(Math.min(1, u * 1.25) * Math.PI / 2), 0.6) - 0.004 * u * u;
      if (!c) return; for (let i = 0; i < P.count; i++) { const u = Math.max(0, s * P.getX(i) / w + 0.5); P.setZ(i, curve(u)); uv.setXY(i, c[0] + uv.getX(i) * (c[2] - c[0]), c[1] + uv.getY(i) * (c[3] - c[1])); } g.computeVertexNormals(); g.rotateX(-Math.PI / 2); g.translate(s * w / 2, 0.005, 0); W.box("soft", w - 0.006, 0.010, d - 0.003, 0xece9df, s * w / 2, 0.008, 0, 0, 0.001); W.parts.label.push([g.applyMatrix4(W.M).translate(0, 0.002, 0)]); });
  });
}
function pen(W, x, y, z, turn, color) { put(W, x, y, z, turn, () => { const m = at3(0, 0.0055, 0, 0, 0, Math.PI / 2); W.add("plastic", turnGeo([[0, -0.085], [0.0012, -0.085], [0.0030, -0.072], [0.0052, -0.066], [0.0052, 0.020], [0, 0.020]], 12), INK.white, m); W.add("plastic", turnGeo([[0.0058, 0.018], [0.0060, 0.020], [0.0060, 0.075], [0.0050, 0.080], [0, 0.080]], 12), color, m); W.box("plastic", 0.034, 0.0016, 0.004, color, -0.052, 0.0118, 0); }); }

/* ---------- pipetting ---------- */
// one air-displacement pipette, hanging by its hook: m places the middle of its handle
function pipette(W, m, color, vol) {
  W.within(m, () => {
    W.add("plastic", turnGeo([[0, 0.150], [0.0105, 0.150], [0.0120, 0.146], [0.0120, 0.136], [0.0050, 0.134], [0.0044, 0.110], [0, 0.110]].reverse(), 20), color); W.add("plastic", turnGeo([[0, -0.070], [0.0135, -0.070], [0.0150, -0.030], [0.0165, 0.030], [0.0185, 0.075], [0.0180, 0.100], [0.0135, 0.111], [0, 0.112]], 24, (a, y, r) => [r * (1 + 0.10 * Math.cos(2 * a)), y]), INK.white);
    W.add("plastic", turnGeo([[0, -0.205], [0.0042, -0.205], [0.0050, -0.180], [0.0080, -0.120], [0.0110, -0.071], [0, -0.071]], 18), 0xd8dcda); W.add("plastic", turnGeo([[0.0060, -0.178], [0.0072, -0.176], [0.0128, -0.090], [0.0128, -0.070], [0.0105, -0.070]], 18), color);
    W.box("plastic", 0.013, 0.012, 0.030, INK.white, 0, 0.092, -0.026); W.box("plastic", 0.011, 0.020, 0.006, INK.white, 0, 0.084, -0.042); W.box("plastic", 0.010, 0.013, 0.010, color, 0, 0.118, 0.012);   // the hook it hangs by, and the button that throws the tip off
    W.label(printed("p:" + vol, 40, 104, (g, w, h) => { g.fillStyle = "#15191c"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2f4f2"; g.textAlign = "center"; g.font = "700 27px 'Courier New', monospace"; [...String(vol)].forEach((c, i) => g.fillText(c, w / 2, 27 + i * 25)); }), 0.0105, 0.027, 0, 0, 0.040, 0.0202, 0);
  });
}
// a stand of them: a weighted foot, a post, and a round head with a place for each
function pipetteStand(W, x, y, z, turn, list) {
  put(W, x, y, z, turn, () => W.within(new THREE.Matrix4().makeScale(0.84, 0.84, 0.84), () => {
    W.shade(0, 0, 0, 0.095); W.add("plastic", turnGeo([[0, 0], [0.092, 0], [0.096, 0.004], [0.094, 0.012], [0.060, 0.018], [0.020, 0.024], [0, 0.024]], 40), 0xdfe3e2, null); W.add("steel", bar(0.0095, 0.385, 18), INK.steel, at3(0, 0.02, 0)); W.add("plastic", turnGeo([[0, 0.350], [0.052, 0.350], [0.060, 0.354], [0.060, 0.372], [0.052, 0.377], [0, 0.377]], 36), 0xdfe3e2); W.add("plastic", turnGeo([[0, 0.404], [0.013, 0.404], [0.017, 0.412], [0.013, 0.424], [0, 0.426]], 18), INK.dark);
    list.forEach(([c, v], i) => { const a = (i - (list.length - 1) / 2) * 0.88, r = 0.092; pipette(W, at3(Math.sin(a) * r, 0.275, Math.cos(a) * r, a), c, v); });
  }));
}
// a box of 96 tips, its lid open
function tipBox(W, x, y, z, turn, color, used) {
  put(W, x, y, z, turn, () => {
    const w = 0.165, d = 0.115, h = 0.066; W.shade(0, 0, 0, w * 0.5, 0.7, d * 0.5); W.box("plastic", w, h, d, 0xdfe5e6, 0, h / 2, 0, 0, 0.006); W.box("plastic", w - 0.010, 0.004, d - 0.010, color, 0, h + 0.002, 0, 0, 0.0015); W.box("plastic", w + 0.002, 0.010, d + 0.002, color, 0, h - 0.007, 0, 0, 0.003);
    const tip = turnGeo([[0.0036, 0], [0.0038, 0.013], [0.0030, 0.013], [0, 0.0125]], FINE ? 8 : 5); for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) { const px = (i - 5.5) * 0.0125, pz = (j - 3.5) * 0.0125; if (i * 8 + j < (used || 0)) { if (FINE) W.add("soft", new THREE.CircleGeometry(0.0036, 8), 0x1a1e20, at3(px, h + 0.0044, pz, 0, -Math.PI / 2)); } else W.add("plastic", tip.clone(), 0xeaf0ee, at3(px, h + 0.004, pz)); }
    const lid = []; [[w, 0.0022, 0.040, 0, 0.020, -d], [w, 0.0022, 0.040, 0, 0.020, 0], [0.0022, d, 0.040, w / 2, 0.020, -d / 2], [0.0022, d, 0.040, -w / 2, 0.020, -d / 2], [w, d, 0.0022, 0, 0.040, -d / 2]].forEach(([a, b, c, px, py, pz]) => lid.push({ part: 5, geo: new THREE.BoxGeometry(a, c, b).translate(px, py, pz) })); W.vessel(lid, {}, 0, 0, 0); W.glass[W.glass.length - 1].applyMatrix4(new THREE.Matrix4().copy(W.M).multiply(at3(0, h + 0.002, -d / 2 - 0.001, 0, -1.75)).multiply(at3(0, 0, d)).multiply(W.M.clone().invert()));
  });
}

/* ---------- racks ---------- */
// a rack of test tubes: liquids is a list of [colour or null, how full]
function tubeRack(W, x, y, z, turn, color, tubes) {
  put(W, x, y, z, turn, () => {
    const p = 0.036, w = tubes.length * p + 0.024, d = 0.062, r = 0.0115, h = 0.165; W.shade(0, 0, 0, w * 0.45, 0.8, d * 0.6); [-1, 1].forEach(s => W.box("plastic", 0.006, 0.105, d, color, s * (w / 2 - 0.003), 0.0525, 0, 0, 0.0015)); [0.010, 0.052, 0.098].forEach(q => { [-1, 1].forEach(s => W.box("plastic", w - 0.010, 0.005, 0.016, color, 0, q, s * (d / 2 - 0.008), 0, 0.001)); for (let i = 0; i <= tubes.length; i++) if (q > 0.02) W.box("plastic", 0.0075, 0.005, d - 0.030, color, (i - tubes.length / 2) * p, q, 0, 0, 0.001); if (q < 0.02) W.box("plastic", w - 0.010, 0.005, d - 0.030, color, 0, q, 0, 0, 0.001); });
    W.together(() => tubes.forEach(([c, f], i) => { const t = 0.0011, q = r - t, L = 0.012 + h * 0.8 * (f || 0), parts = [{ prof: [[q, 0.0018], [q * 0.8, 0.0002], [0, 0]], part: 1, seg: 18 }]; parts.push({ prof: [[0, 0], ...[0.25, 0.5, 0.75].map(k => [r * Math.sin(k * Math.PI / 2), r * (1 - Math.cos(k * Math.PI / 2))]), [r, r], [r, h], [r * 1.10, h + 0.001], [r * 1.10, h + 0.003], [r * 0.95, h + 0.0035]], seg: 22 }); W.vessel(parts, { liquid: c, level: L, shape: [q * q, 0, 0, 0.004] }, (i - (tubes.length - 1) / 2) * p, 0.0125, 0); }));
  });
}
// a rack of autosampler vials, nx by nz, s times life size: caps(i) gives each its colour (null leaves the hole empty)
function vialRack(W, x, y, z, turn, nx, nz, s, caps, color, liquids) {
  put(W, x, y, z, turn, () => {
    const p = 0.0152 * s, w = nx * p + 0.006 * s, d = nz * p + 0.006 * s, h = 0.019 * s; W.shade(0, 0, 0, w * 0.45, 0.8, d * 0.45); W.box("plastic", w, h, d, color || 0x2b5f8f, 0, h / 2, 0, 0, 0.0022 * s);
    W.together(() => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const c = caps(i, j), px = (i - (nx - 1) / 2) * p, pz = (j - (nz - 1) / 2) * p; W.add("soft", new THREE.CircleGeometry(0.0067 * s, 12), 0x14181a, at3(px, h + 0.0004, pz, 0, -Math.PI / 2)); if (c === null) continue; vial(px, h * 0.35, pz, s, liquids ? liquids(i, j) : 0xeef6fa, c, W, { bare: true }); } });
  });
}

/* ---------- stirring, weighing, holding ---------- */
// a stirring hotplate: a ceramic top, two knobs, a lit reading
function stirrer(W, x, y, z, turn, reading) {
  put(W, x, y, z, turn, () => {
    W.shade(0, 0, 0.01, 0.105, 1, 0.13); W.box("plastic", 0.215, 0.066, 0.215, 0xe3e7e7, 0, 0.043, 0, 0, 0.010); W.add("plastic", boxGeo(0.215, 0.058, 0.070, 0.010), 0xe3e7e7, at3(0, 0.036, 0.128, 0, -0.10)); W.box("plastic", 0.170, 0.010, 0.170, 0x6e787d, 0, 0.079, -0.012, 0, 0.002); W.box("plastic", 0.190, 0.010, 0.190, INK.white, 0, 0.089, -0.012, 0, 0.003); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => W.add("soft", bar(0.011, 0.011, 12), INK.dark, at3(a * 0.085, 0, b * 0.09)));
    const face = at3(0, 0.040, 0.1635, 0, -0.10); W.within(face, () => { [[-0.066, "°C"], [0.066, "rpm"]].forEach(([k, u]) => { W.add("plastic", capGeo(0.0175, 0.016, 22), INK.dark, at3(k, -0.002, 0, 0, Math.PI / 2)); W.box("plastic", 0.0022, 0.012, 0.001, INK.white, k + 0.004, 0.006, 0.0162, 0, 0); W.label(enamelDark("u" + u, 40, 18, (g, w) => { g.textAlign = "center"; g.font = "700 15px Arial, sans-serif"; g.fillText(u, w / 2, 14); }), 0.020, 0.009, 0, k, -0.024, 0.0005, 0); }); W.box("plastic", 0.066, 0.030, 0.003, 0x12181c, 0, 0.001, 0, 0, 0.001); });
    if (reading) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.060, 0.0245), litText(reading, 150, 62, "#ff8a5a")); s.applyMatrix4(new THREE.Matrix4().copy(W.M).multiply(face).multiply(at3(0, 0.001, 0.0019))); W.parent.add(s); }
  });
}
const enamelDark = (key, w, h, draw) => printed("d:" + key, w, h, (g, W, H) => { g.fillStyle = "#2b3136"; draw(g, W, H); });
// a small lit display: lines of text on near-black
const litText = (txt, w, h, col) => { const s = screenTex(w * 2, h * 2, g => { g.save(); g.scale(2, 2); g.fillStyle = "#0b1114"; g.fillRect(0, 0, w, h); g.fillStyle = col; g.textAlign = "center"; const l = txt.split("\n"); l.forEach((t, i) => { fitText(g, t, w / 2, h / l.length * (i + 0.72), w - 12, Math.round(h / l.length * (l.length > 1 ? 0.66 : 0.60)), 700, "'Courier New', monospace"); }); g.restore(); }); s.draw(); return new THREE.MeshBasicMaterial({ map: s.t }); };
/* An analytical balance with a glass draft shield: s scales it, reading is what its display says (a material, or text).
   o: { load: something on the pan (W, y) } */
function balance(W, x, y, z, turn, s, reading, o) {
  put(W, x, y, z, turn, () => W.within(new THREE.Matrix4().makeScale(s, s, s), () => {
    const w = 0.215, white = 0xeef0ee, top = 0.300, back = -0.140, front = 0.070; W.shade(0, 0, 0.01, w * 0.5, 1, 0.19); [[-1, -1], [1, -1], [0, 1]].forEach(([a, b]) => W.add("soft", bar(0.012, 0.010, 14), INK.dark, at3(a * 0.085, 0, b * 0.14)));
    W.box("plastic", w, 0.062, 0.235, white, 0, 0.040, -0.035, 0, 0.008); W.add("plastic", boxGeo(w, 0.036, 0.105, 0.008), white, at3(0, 0.030, 0.130, 0, 0.20)); W.box("plastic", w * 0.98, 0.262, 0.060, white, 0, 0.190, back - 0.030, 0, 0.008); W.box("steel", w - 0.024, 0.003, front - back - 0.010, 0xc4cccf, 0, 0.0725, (front + back) / 2, 0, 0.001);
    W.add("steel", turnGeo([[0, 0.0890], [0.043, 0.0890], [0.046, 0.0900], [0.046, 0.0912], [0.043, 0.0918], [0, 0.0914]], 44), INK.steel, at3(0, 0, -0.035)); W.add("steel", bar(0.007, 0.018, 14), INK.steel, at3(0, 0.0725, -0.035)); W.add("steel", new THREE.TorusGeometry(0.056, 0.0018, 8, 44), INK.steel, at3(0, 0.080, -0.035, 0, Math.PI / 2));
    const e = 0.0045, pane = (a, b, c, px, py, pz) => ({ part: 5, geo: new THREE.BoxGeometry(a, b, c).translate(px, py, pz) }), mid = (front + back) / 2, H = top - 0.074, cy = 0.074 + H / 2; W.vessel([pane(0.003, H, front - back, -w / 2 + 0.006, cy, mid), pane(0.003, H, front - back, w / 2 - 0.006, cy, mid), pane(w - 0.012, H, 0.003, 0, cy, front - 0.002), pane(w - 0.012, 0.003, front - back, 0, top - 0.002, mid)], {}, 0, 0, 0);
    [[-1, 1], [1, 1]].forEach(([a]) => { W.box("steel", e, H, e, 0xc4cccf, a * (w / 2 - e / 2), cy, front - e / 2, 0, 0.0008); W.box("steel", e, e, front - back, 0xc4cccf, a * (w / 2 - e / 2), top, mid, 0, 0.0008); W.box("plastic", 0.008, 0.055, 0.010, INK.dark, a * (w / 2 + 0.002), cy, front - 0.030, 0, 0.002); }); W.box("steel", w, e, e, 0xc4cccf, 0, top, front - e / 2, 0, 0.0008); W.box("plastic", 0.050, 0.008, 0.012, INK.dark, 0, top + 0.005, mid, 0, 0.002);
    const deck = at3(0, 0.0445, 0.134, 0, 0.20 - Math.PI / 2 + Math.PI / 2); W.within(deck, () => { W.box("plastic", 0.108, 0.003, 0.046, 0x12181c, -0.030, 0.0045, -0.006, 0, 0.001); [0, 1, 2, 3].forEach(i => W.box("plastic", 0.017, 0.003, 0.012, i ? 0xd5dada : INK.blue, 0.046 + (i % 2) * 0.026, 0.0045, -0.016 + (i >> 1) * 0.020, 0, 0.001)); W.label(enamelDark("bal", 150, 18, g => { g.font = "600 13px Arial, sans-serif"; g.fillText("Max 220 g   d = 0.01 mg", 2, 13); }), 0.086, 0.0103, 0, -0.040, 0.0042, 0.028, 0, -Math.PI / 2); });
    const m = typeof reading === "string" ? litText(reading, 150, 58, "#9fe8ff") : reading; if (m) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.100, 0.0385), m); q.applyMatrix4(new THREE.Matrix4().copy(W.M).multiply(deck).multiply(at3(-0.030, 0.0064, -0.006, 0, -Math.PI / 2))); W.parent.add(q); }
    if (o && o.load) o.load(W, 0.0918);
  }));
}
// a sheet of weighing paper, creased, with a little heap of powder on it: for the pan
const weighing = color => (W, y) => { const g = new THREE.PlaneGeometry(0.052, 0.052, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.0022 * (Math.abs(p.getX(i)) + Math.abs(p.getY(i))) / 0.026); g.computeVertexNormals(); W.add("soft", g, 0xf4f2ea, at3(0, y + 0.0008, -0.035, 0.6, -Math.PI / 2)); W.add("soft", turnGeo([[0.013, 0], [0.009, 0.0022], [0.004, 0.0048], [0, 0.0056]], 18, (a, q, r) => [r * (1 + 0.12 * Math.sin(3 * a + 1)), q]), color, at3(0, y + 0.0012, -0.035)); };
// a stand to clamp things to: a flat foot with its rod at the back
function ringStand(W, x, y, z, h) { W.shade(x, y, z + 0.05, 0.10, 0.8, 0.09); W.box("plastic", 0.20, 0.013, 0.135, 0x4a5459, x, y + 0.0065, z + 0.045, 0, 0.003); W.add("steel", bar(0.0075, h, 16), INK.steel, at3(x, y + 0.012, z)); W.add("steel", turnGeo([[0, 0], [0.013, 0], [0.013, 0.010], [0, 0.010]], 6), INK.steel, at3(x, y + 0.013, z)); }
// a clamp from the rod at (x, y, z) reaching forward by len to hold something of radius r, tilt turning its jaws
function clampArm(W, x, y, z, len, r, tilt) {
  W.box("steel", 0.026, 0.040, 0.030, 0x8f999e, x, y, z, 0, 0.004); [[-0.021, 0.010, 0], [0.021, -0.010, 0]].forEach(([a, b]) => { W.add("steel", bar(0.0036, 0.022, 10), INK.steel, at3(x + (a > 0 ? 0.010 : -0.032), y + b, z, 0, 0, -Math.PI / 2)); W.add("plastic", boxGeo(0.003, 0.018, 0.007, 0.001), INK.steel, at3(x + a * 1.55, y + b, z)); });
  W.add("steel", bar(0.0050, len - r - 0.004, 12), INK.steel, at3(x, y, z + 0.004, 0, Math.PI / 2)); const c = z + len; W.within(at3(x, y, c, 0, 0, tilt || 0), () => { W.box("steel", 0.030, 0.016, 0.018, 0x8f999e, 0, 0, -r - 0.018, 0, 0.003); W.add("steel", bar(0.0036, 0.034, 10), INK.steel, at3(0.012, 0, -r - 0.018, 0, 0, -Math.PI / 2)); W.box("steel", 0.003, 0.010, 0.022, INK.steel, 0.048, 0, -r - 0.018, 0, 0.001);
    [-1, 1].forEach(s => { const n = 9, pts = []; for (let i = 0; i <= n; i++) { const a = Math.PI - s * (0.12 + i / n * 1.95), q = r + 0.0065; pts.push([Math.sin(a) * q, 0, Math.cos(a) * q]); } W.tube("steel", pts, 0.0045, 0x8f999e); W.tube("soft", pts.slice(3).map(p => [p[0] * (r + 0.002) / (r + 0.0065), 0, p[2] * (r + 0.002) / (r + 0.0065)]), 0.0042, 0xb0392f); }); });
}

/* ---------- supplies ---------- */
// a carton of nitrile gloves with one coming out
function gloveBox(W, x, y, z, turn, size, color) {
  put(W, x, y, z, turn, () => {
    const w = 0.29, h = 0.105, d = 0.150; W.shade(0, 0, 0, w * 0.47, 1, d * 0.5); W.box("soft", w, h, d, 0xf2f4f4, 0, h / 2, 0, 0, 0.0025); const c = "#" + new THREE.Color(color).getHexString();
    W.label(printed("g:" + size, 232, 84, (g, a, b) => { g.fillStyle = "#f7f9f9"; g.fillRect(0, 0, a, b); g.fillStyle = c; g.fillRect(0, 0, a, 22); g.beginPath(); g.moveTo(150, b); g.lineTo(200, 22); g.lineTo(a, 22); g.lineTo(a, b); g.fill(); g.fillStyle = "#fff"; g.font = "700 14px Arial, sans-serif"; g.fillText("NITRILE GLOVES", 9, 16); g.fillStyle = "#1c2a34"; g.font = "700 22px Arial, sans-serif"; g.fillText("Powder-free", 9, 50); g.font = "400 12px Arial, sans-serif"; g.fillText("100 gloves · single use", 9, 69); g.fillStyle = "#fff"; g.font = "700 32px Arial, sans-serif"; g.textAlign = "center"; g.fillText(size, a - 26, 64); }), w - 0.004, h - 0.004, 0, 0, h / 2, d / 2 + 0.0006, 0);
    W.add("soft", new THREE.CircleGeometry(1, 28), 0x1c2226, at3(0, h + 0.0006, 0, 0, -Math.PI / 2).multiply(new THREE.Matrix4().makeScale(0.070, 0.030, 1))); W.add("soft", turnGeo([[0.040, 0], [0.034, 0.010], [0.030, 0.022], [0.022, 0.032], [0.008, 0.038], [0, 0.037]], 26, (a, q, r) => [r * (1 + 0.30 * Math.sin(3 * a + q * 90) * 0.5 + 0.16 * Math.sin(5 * a + 2)), q * (1 + 0.25 * Math.sin(2 * a))]), color, at3(0.004, h - 0.004, 0).multiply(new THREE.Matrix4().makeScale(1.25, 1, 0.62)));
  });
}
// a carton of lab wipes, the next one standing up
function wipes(W, x, y, z, turn) {
  put(W, x, y, z, turn, () => {
    const w = 0.150, h = 0.112, d = 0.155; W.shade(0, 0, 0, w * 0.5); W.box("soft", w, h, d, 0x2f7f6a, 0, h / 2, 0, 0, 0.0025); W.label(printed("lw", 150, 112, (g, a, b) => { g.fillStyle = "#2f8f76"; g.fillRect(0, 0, a, b); g.fillStyle = "#f4f6f2"; g.beginPath(); g.moveTo(0, b * 0.62); g.quadraticCurveTo(a * 0.4, b * 0.42, a, b * 0.70); g.lineTo(a, b); g.lineTo(0, b); g.fill(); g.textAlign = "center"; g.font = "700 25px Arial, sans-serif"; g.fillText("LAB WIPES", a / 2, 38); g.fillStyle = "#1f5f4e"; g.font = "600 12px Arial, sans-serif"; g.fillText("Low lint · delicate task", a / 2, 92); }), w - 0.003, h - 0.003, 0, 0, h / 2, d / 2 + 0.0006, 0);
    W.add("soft", new THREE.CircleGeometry(1, 24), 0x1c2226, at3(0, h + 0.0006, 0, 0, -Math.PI / 2).multiply(new THREE.Matrix4().makeScale(0.052, 0.018, 1))); const g = new THREE.PlaneGeometry(0.088, 0.062, FINE ? 16 : 5, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.044, v = p.getY(i) / 0.062 + 0.5; p.setXYZ(i, p.getX(i) * (0.55 + 0.45 * v), p.getY(i) + 0.031 - 0.018 * u * u * v, Math.sin(u * 7) * 0.007 * v + 0.006 * Math.cos(u * 3) * v); } g.computeVertexNormals(); const b = g.clone(); b.index.array.reverse(); const nb = b.attributes.normal; for (let i = 0; i < nb.count; i++) nb.setXYZ(i, -nb.getX(i), -nb.getY(i), -nb.getZ(i)); [g, b].forEach(q => W.add("soft", q, 0xfafaf6, at3(0, h, 0)));
  });
}
// a cardboard carton, taped shut, with a label
function carton(W, x, y, z, turn, w, h, d, title) {
  put(W, x, y, z, turn, () => {
    W.shade(0, 0, 0, w * 0.5, 1, d * 0.5); W.box("soft", w, h, d, INK.card, 0, h / 2, 0, 0, 0.002); W.box("soft", w * 1.001, 0.0008, 0.0022, 0x8a6338, 0, h + 0.0002, 0, 0, 0); W.box("plastic", w * 0.998, 0.0010, 0.044, 0xd8b98a, 0, h + 0.0003, 0, 0, 0); [-1, 1].forEach(s => W.box("plastic", 0.0010, h * 0.26, 0.044, 0xd8b98a, s * (w / 2 + 0.0003), h * 0.87, 0, 0, 0));
    W.label(printed("k:" + title, 200, 116, (g, a, b) => { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, a, b); g.fillStyle = "#1f5fa8"; g.fillRect(0, 0, a, 24); g.fillStyle = "#fff"; g.font = "700 14px Arial, sans-serif"; g.fillText("KOGASON", 8, 17); g.fillStyle = "#15191c"; const l = title.split("\n"); fitText(g, l[0], 8, 50, a - 16, 22); if (l[1]) { g.fillStyle = "#4a5258"; fitText(g, l[1], 8, 69, a - 16, 14, 400); } g.fillStyle = "#15191c"; let px = 8; for (let i = 0; i < 38; i++) { const q = 1 + (i * 7 + title.length) % 3; g.fillRect(px, 80, q, 28); px += q + 1 + (i * 3) % 2; } }), Math.min(w * 0.55, h * 0.62 * 200 / 116), Math.min(w * 0.55, h * 0.62 * 200 / 116) * 116 / 200, 0, -w * 0.14, h * 0.52, d / 2 + 0.0008, 0);
    W.label(printed("up", 60, 60, g => { g.fillStyle = "#3a2716"; [16, 44].forEach(q => { g.beginPath(); g.moveTo(q, 6); g.lineTo(q + 12, 24); g.lineTo(q + 4, 24); g.lineTo(q + 4, 46); g.lineTo(q - 4, 46); g.lineTo(q - 4, 24); g.lineTo(q - 12, 24); g.fill(); }); g.fillRect(4, 50, 52, 4); }), h * 0.30, h * 0.30, 0, w * 0.33, h * 0.48, d / 2 + 0.0008, 0);
  });
}
// a slim box an LC column comes in
function columnBox(W, x, y, z, turn, color, title) { put(W, x, y, z, turn, () => { const w = 0.19, h = 0.058, d = 0.235, c = "#" + new THREE.Color(color).getHexString(); W.shade(0, 0, 0, w * 0.48, 0.8, d * 0.48); W.box("soft", w, h, d, INK.white, 0, h / 2, 0, 0, 0.002); W.box("soft", w + 0.0012, h + 0.0012, d * 0.30, color, 0, h / 2, -d * 0.35, 0, 0.002); W.label(printed("cb:" + title, 190, 54, (g, a, b) => { g.fillStyle = "#f8f9f7"; g.fillRect(0, 0, a, b); g.fillStyle = c; g.fillRect(0, 0, 10, b); const l = title.split("\n"); g.fillStyle = "#15191c"; fitText(g, l[0], 20, 24, a - 28, 20); g.fillStyle = "#4a5258"; fitText(g, l[1] || "", 20, 43, a - 28, 14, 400); }), w - 0.006, h - 0.006, 0, 0, h / 2, d / 2 + 0.0006, 0); }); }
// a carboy for solvent waste: a heavy plastic bottle with a handle, a level you can just see through it, and a cap with a line in
function carboy(W, x, y, z, turn, r, h, o) {
  o = o || {}; put(W, x, y, z, turn, () => {
    W.shade(0, 0, 0, r); const L = h * (o.fill || 0.4); W.add("plastic", turnGeo([[0, 0.003], [r * 0.80, 0.003], [r * 0.92, 0], [r, r * 0.10], [r, L]], 44), o.dark || 0xd9cfae); W.add("plastic", turnGeo([[r, L], [r, h * 0.66], [r * 0.985, h * 0.70], ...bend([r * 0.985, h * 0.70], [r * 0.34, h * 0.90], 0.14, 7), [r * 0.34, h * 0.90], [r * 0.34, h * 0.96]], 44), 0xeceee6);
    [0.20, 0.44, 0.62].forEach(q => W.add("plastic", turnGeo([[r * 0.995, h * q - 0.004], [r * 1.012, h * q], [r * 0.995, h * q + 0.004]], 44), q * h < L ? 0xd3c9a8 : 0xe6e8e0)); W.tube("plastic", [[r * 0.34, h * 0.93, 0], [r * 0.62, h * 0.965, 0], [r * 0.86, h * 0.90, 0], [r * 0.90, h * 0.76, 0]], r * 0.085, 0xe6e8e0, at3(0, 0, 0, 0.6)); W.add("plastic", capGeo(r * 0.40, h * 0.10), o.cap === undefined ? INK.red : o.cap, at3(0, h * 0.93, 0));
    [[-0.16, 0.05], [0.14, -0.06]].forEach(([a, b]) => W.add("plastic", turnGeo([[0, 0], [0.009, 0], [0.009, 0.012], [0.005, 0.018], [0, 0.018]], 6), INK.dark, at3(a * r, h * 1.03, b * r)));
    if (o.label !== null) { const [a, b, k] = o.label || ["HAZARDOUS WASTE", "Acetonitrile · methanol · water", [2, 7]]; W.label(printed("hw:" + a + b, 210, 150, (g, w, q) => { g.fillStyle = "#f6d44a"; g.fillRect(0, 0, w, q); g.fillStyle = "#c8202a"; g.fillRect(0, 0, w, 34); g.fillStyle = "#fff"; g.textAlign = "center"; fitText(g, a, w / 2, 25, w - 14, 22); g.fillStyle = "#15191c"; fitText(g, b, w / 2, 54, w - 16, 14, 600); k.forEach((n, i) => hazard(g, n, w / 2 + (i - (k.length - 1) / 2) * 58, 90, 50)); g.font = "400 12px Arial, sans-serif"; g.fillText("Keep closed · vent to exhaust", w / 2, 140); }), r * 1.6, r * 1.6 * 150 / 210, r * 1.004, 0, h * 0.33, 0, 0); }
  });
}
// a coffee mug
function mug(W, x, y, z, turn, color, s) { put(W, x, y, z, turn, () => W.within(new THREE.Matrix4().makeScale(s, s, s), () => { W.shade(0, 0, 0, 0.040); W.add("plastic", turnGeo([[0, 0.003], [0.030, 0.003], [0.033, 0], [0.038, 0.006], [0.040, 0.020], [0.040, 0.090], [0.0392, 0.0925], [0.0378, 0.0925], [0.0368, 0.090], [0.0368, 0.072]], 40), color); W.add("plastic", turnGeo([[0.0368, 0.074], [0.034, 0.0725], [0, 0.0725]], 32), 0x2e1a10); W.tube("plastic", [[0.038, 0.076, 0], [0.056, 0.078, 0], [0.066, 0.062, 0], [0.064, 0.040, 0], [0.052, 0.024, 0], [0.037, 0.022, 0]], 0.0058, color); })); }

/* ---------- a lab stool: a padded seat, a gas lift, a foot ring, and five legs on glides ---------- */
function labStool(x, z, r, turn, parent) {
  const P = parent || lab, steel = { metalness: 0.85, roughness: 0.22 }, pad = mat(0x23282c, { roughness: 0.62 });
  turned([[0, 0.865], [r * 0.93, 0.865], [r * 0.99, 0.875], [r, 0.895], [r * 0.985, 0.925], [r * 0.93, 0.943], [r * 0.80, 0.948], [0, 0.942]], pad, x, 0, z, P, 40);
  turned([[0, 0.835], [r * 0.60, 0.838], [r * 0.80, 0.852], [r * 0.80, 0.866]], mat(0x3a4248, { roughness: 0.5 }), x, 0, z, P, 28);
  cyl(0.017, 0.017, 0.34, C.steel, x, 0.68, z, P, 14, steel); turned([[0.0, 0.06], [0.040, 0.06], [0.034, 0.10], [0.028, 0.14], [0.028, 0.53], [0.022, 0.55], [0, 0.55]], mat(0x2b3136, { roughness: 0.4, metalness: 0.3 }), x, 0, z, P, 20);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, 0.0095, FINE ? 10 : 6, FINE ? 48 : 24), mat(C.steel, steel)); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.36, z); ring.castShadow = true; P.add(ring);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, sp = cyl(0.006, 0.006, r * 0.80, C.steel, x + Math.cos(a) * r * 0.41, 0.36, z + Math.sin(a) * r * 0.41, P, 8, steel); sp.rotation.set(0, -a, Math.PI / 2, "YXZ"); }
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 + (turn || 0), L = r * 1.06, leg = box(L, 0.022, 0.034, C.steel, x + Math.cos(a) * L / 2, 0.062, z + Math.sin(a) * L / 2, P, steel); leg.rotation.set(0, -a, -0.10, "YXZ"); cyl(0.017, 0.020, 0.036, 0x15181a, x + Math.cos(a) * L * 0.96, 0.018, z + Math.sin(a) * L * 0.96, P, 14, { roughness: 0.7 }); }
}

/* ---------- a keyboard and a mouse ---------- */
function keyboard(W, x, y, z, turn, body, keys) {
  put(W, x, y, z, turn, () => {
    const w = 0.52, d = 0.165; W.shade(0, 0, 0, w * 0.44, 0.8, d * 0.5); W.within(at3(0, 0.006, 0, 0, 0.07), () => {
      W.box("plastic", w, 0.014, d, body, 0, 0.004, 0, 0, 0.003); if (!FINE) { W.box("plastic", w - 0.02, 0.006, d - 0.02, keys, 0, 0.013, 0); return; }
      const u = 0.0262, k = (px, r, n) => W.box("plastic", u * n - 0.0032, 0.007, u - 0.0032, keys, px + u * n / 2, 0.0135, (r - 2.5) * u * 1.02 + 0.001, 0, 0.0016), x0 = -w / 2 + 0.011; for (let i = 0; i < 14; i++) k(x0 + i * u * 1.075, 0, 1);
      [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25], [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75], [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]].forEach((row, r) => { let q = x0; row.forEach(n => { k(q, r + 1, n); q += n * u; }); }); [[1, 1], [1, 2], [1, 3]].forEach(([, r]) => [0, 1, 2].forEach(i => k(x0 + (15.35 + i) * u, r, 1))); [0, 1, 2].forEach(i => k(x0 + (15.35 + i) * u, 5, 1)); k(x0 + 16.35 * u, 4, 1);
    });
  });
}
function mouse(W, x, y, z, turn, color) { put(W, x, y, z, turn, () => { W.shade(0, 0, 0, 0.032, 0.8, 0.052); const g = turnGeo([[0, 0], [0.9, 0], [1, 0.10], [0.98, 0.36], [0.82, 0.68], [0.52, 0.92], [0.2, 0.995], [0, 1]], 28), p = g.attributes.position; g.scale(0.034, 0.038, 0.058); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - 0.28 * Math.max(0, -p.getZ(i) / 0.058))); g.computeVertexNormals(); W.add("plastic", g, color); W.add("soft", new THREE.TorusGeometry(0.0062, 0.0030, 8, 16), INK.grey, at3(0, 0.0225, -0.034, Math.PI / 2)); }); }
// an LC column: a steel tube with a hexagonal fitting at each end, a printed sleeve, and a plug in each end. It lies along z
function lcColumn(W, m, len, r, color, title) {
  W.within(m, () => {
    const Z = at3(0, 0, -len / 2, 0, Math.PI / 2); W.add("steel", bar(r, len, 20), INK.steel, Z.clone()); [0, 1].forEach(e => { const q = e ? len - 0.026 : 0; W.add("steel", turnGeo([[0, 0], [r * 1.5, 0], [r * 1.62, 0.002], [r * 1.62, 0.020], [r * 1.5, 0.026], [0, 0.026]], 6), 0xc6ced2, Z.clone().multiply(at3(0, q, 0))); W.add("plastic", bar(r * 0.55, 0.018, 12), color, Z.clone().multiply(at3(0, e ? len - 0.002 : -0.016, 0))); });
    const c = printed("col:" + title, 170, 60, (g, w, h) => { g.fillStyle = "#f8f9f7"; g.fillRect(0, 0, w, h); g.fillStyle = "#" + new THREE.Color(color).getHexString(); g.fillRect(0, 0, w, 9); g.fillRect(0, h - 5, w, 5); const l = title.split("\n"); g.fillStyle = "#15191c"; fitText(g, l[0], 8, 29, w - 14, 18); g.fillStyle = "#4a5258"; fitText(g, l[1] || "", 8, 47, w - 14, 13, 400); }), h = len * 0.46, g = new THREE.CylinderGeometry(r * 1.015, r * 1.015, h, 20, 1, true, -1.5, 3.0), uv = g.attributes.uv; if (c) { for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, c[0] + v * (c[2] - c[0]), c[1] + (1 - u) * (c[3] - c[1])); } W.parts.label.push([g.applyMatrix4(at3(0, 0, 0, 0, Math.PI / 2)).applyMatrix4(W.M)]); }   // (the print runs along the column, readable from above)
  });
}
// a rubber bucket for carrying one glass bottle by its handle
function carrier(W, x, y, z, turn, color, of, cap) {
  put(W, x, y, z, turn, () => {
    W.shade(0, 0, 0, 0.098); W.add("soft", turnGeo([[0, 0], [0.082, 0], [0.087, 0.004], [0.099, 0.200], [0.104, 0.203], [0.104, 0.212], [0.096, 0.212], [0.094, 0.195], [0.083, 0.012], [0, 0.012]], 44), color); W.tube("soft", [[-0.100, 0.200, 0], [-0.103, 0.31, 0], [-0.075, 0.415, 0], [0, 0.445, 0], [0.075, 0.415, 0], [0.103, 0.31, 0], [0.100, 0.200, 0]], 0.0080, color);
    bottle(0, 0.013, 0, 0.074, 0.300, 0xe8eef1, cap, W, { of, fill: 0.8 }); W.label(printed("car" + color, 150, 60, (g, w, h) => { g.fillStyle = "#f8f9f7"; g.fillRect(0, 0, w, h); g.fillStyle = "#15191c"; g.textAlign = "center"; g.font = "700 18px Arial, sans-serif"; g.fillText("BOTTLE CARRIER", w / 2, 26, w - 10); g.font = "400 13px Arial, sans-serif"; g.fillText("One bottle · two hands", w / 2, 46); }), 0.115, 0.046, 0.0965, 0, 0.105, 0.0, 0);
  });
}

/* A gas cylinder: a drawn steel body with rounded shoulders, a valve with its handwheel, and either a regulator (its two gauges to the
   front) or a plain fitting. r, h: across and up to the shoulder; o: { band: the shoulder's colour, label: [name, more], reg } */
function gasCylinder(W, x, y, z, turn, r, h, color, o) {
  put(W, x, y, z, turn, () => {
    const s = r * 0.95, top = h + s; W.shade(0, 0, 0, r); const dome = (a, b) => { const p = []; for (let i = a; i <= b; i++) { const t = i / 10 * Math.PI / 2; p.push([Math.max(0.030, r * Math.cos(t)), h + s * Math.sin(t)]); } return p; };
    W.add("plastic", turnGeo([[0, 0.004], [r * 0.70, 0.004], [r * 0.90, 0], [r * 0.985, r * 0.08], [r, r * 0.22], [r, h]], 48), color); W.add("plastic", turnGeo(dome(0, 10), 48), o.band || color); W.add("steel", turnGeo([[0.036, 0], [0.038, 0.006], [0.038, 0.026], [0.030, 0.032], [0, 0.032]], 28), 0x8f999e, at3(0, top - 0.012, 0));
    const v = top + 0.018, brass = 0xc79a4a; W.add("steel", bar(0.017, 0.085, 20), brass, at3(0, v - 0.004, 0)); W.add("steel", turnGeo([[0, 0], [0.019, 0], [0.019, 0.016], [0, 0.016]], 6), brass, at3(0, v + 0.012, 0)); W.add("steel", bar(0.0125, 0.050, 18), brass, at3(0, v + 0.040, 0, 0, Math.PI / 2)); W.add("steel", bar(0.0045, 0.024, 10), INK.steel, at3(0, v + 0.080, 0));
    W.add("plastic", new THREE.TorusGeometry(0.031, 0.0062, FINE ? 10 : 6, FINE ? 36 : 14), o.wheel || 0x2f8f56, at3(0, v + 0.100, 0, 0, Math.PI / 2)); [0, 1, 2].forEach(i => W.add("plastic", boxGeo(0.058, 0.007, 0.009, 0.002), o.wheel || 0x2f8f56, at3(0, v + 0.100, 0, i * Math.PI / 3)));
    W.add("steel", turnGeo([[0, 0], [0.017, 0], [0.017, 0.018], [0, 0.018]], 6), INK.steel, at3(0, v + 0.040, 0.040, 0, Math.PI / 2));
    if (o.reg) {   // a two-stage look: the body with its adjusting knob, and gauges for the cylinder and for the line
      const q = v + 0.040; W.add("steel", bar(0.0085, 0.050, 14), brass, at3(0, q, 0.055, 0, Math.PI / 2)); W.add("steel", turnGeo([[0, 0], [0.031, 0], [0.036, 0.006], [0.036, 0.020], [0.030, 0.030], [0.020, 0.036], [0, 0.036]], 36), brass, at3(0, q, 0.098, 0, Math.PI / 2)); W.add("plastic", capGeo(0.019, 0.034, 20), INK.dark, at3(0, q, 0.134, 0, Math.PI / 2));
      [[-1, "bar", 250, 0.68], [1, "bar", 16, 0.30]].forEach(([k, u, max, f]) => { W.add("steel", bar(0.0055, 0.045, 10), brass, at3(k * 0.024, q + 0.014, 0.112, 0, 0, -k * 0.75)); const gx = k * 0.066, gy = q + 0.062, face = printed("gz" + max, 72, 72, (g, w) => { g.fillStyle = "#fafbf9"; g.beginPath(); g.arc(36, 36, 35, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = "#15191c"; g.lineWidth = 2; g.textAlign = "center"; g.font = "600 9px Arial, sans-serif"; for (let i = 0; i <= 10; i++) { const a = 2.36 + i / 10 * 4.71; g.beginPath(); g.moveTo(36 + Math.cos(a) * 31, 36 + Math.sin(a) * 31); g.lineTo(36 + Math.cos(a) * (i % 5 ? 27 : 24), 36 + Math.sin(a) * (i % 5 ? 27 : 24)); g.stroke(); } g.fillText(u, 36, 52); g.fillText(String(max), 50, 61); g.fillText("0", 22, 61); const a = 2.36 + f * 4.71; g.lineWidth = 3; g.beginPath(); g.moveTo(36 - Math.cos(a) * 6, 36 - Math.sin(a) * 6); g.lineTo(36 + Math.cos(a) * 25, 36 + Math.sin(a) * 25); g.stroke(); g.beginPath(); g.arc(36, 36, 4, 0, 7); g.fill(); });
        W.add("steel", turnGeo([[0, 0], [0.030, 0], [0.033, 0.004], [0.033, 0.018], [0.0305, 0.021], [0.029, 0.018], [0, 0.017]], 36), INK.steel, at3(gx, gy, 0.104, 0, Math.PI / 2)); W.label(face, 0.057, 0.057, 0, gx, gy, 0.1225, 0); });
    }
    const [name, more] = o.label; W.label(printed("gas:" + name, 230, 170, (g, w, k) => { g.fillStyle = "#fbfbf8"; g.fillRect(0, 0, w, k); g.fillStyle = "#1f7a4a"; g.fillRect(0, 0, w, 32); g.fillStyle = "#fff"; g.font = "700 16px Arial, sans-serif"; g.fillText("COMPRESSED GAS", 10, 22); g.fillStyle = "#15191c"; fitText(g, name, 10, 74, w - 20, 40); fitText(g, more, 10, 98, w - 20, 16, 600); hazard(g, 4, 38, 136, 52); g.fillStyle = "#c8202a"; g.font = "700 14px Arial, sans-serif"; g.fillText("WARNING", 74, 128); g.fillStyle = "#4a5258"; g.font = "400 12px Arial, sans-serif"; g.fillText("Contains gas under pressure", 74, 144, w - 82); g.fillText("Secure upright", 74, 159); }), r * 1.9, r * 1.9 * 170 / 230, r + 0.0008, 0, h * 0.72, 0, 0);
  });
}
