/* js/space/inside.js — The rooms inside KOGASON-1: a hub with the cupola below it, and four labs lined with racks on all four
   sides, as on a real station, where there's no floor to speak of. The Nexera IC, the HPLC and the TOC analyzer are copies
   of the ones in the lab on the ground. What each thing says is in js/space/aboard.js, with where the facts come from.
   Built the first time you go aboard. Everything here is in the station's own metres (see js/space/cabin.js).
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// live: the exhibits that can be worked; loose: what drifts; crew: who's about (the scripts that fill these in may arrive in any order, so they do nothing until buildInside() calls them)
const STI = { g: null, built: false, tags: [], tick: [], live: {}, loose: [], crew: [], doors: [], mods: [
  { id: "home", dir: [0, 0, 1], s1: 12.9, n: 9, name: "KOGASON-1", ink: "#1f9c8c" },
  { id: "lcms", dir: [0, 0, -1], s1: 11.7, n: 8, name: "LC·MS LAB", ink: "#a23a52" },
  { id: "ic", dir: [-1, 0, 0], s1: 9.9, n: 6, name: "ION CHROMATOGRAPHY", ink: "#2f8a56" },
  { id: "gc", dir: [1, 0, 0], s1: 9.9, n: 6, name: "GC · SPECTROSCOPY", ink: "#c0702c" },
] };
const RACK = { w: 1.05, h: 1.84, s0: 2.44 };
// where something on a wall goes: which lab, which side (R, L, F floor, C ceiling), how far along, how far up it, how far out
function wallAt(mod, side, s, v, z) {
  const a = new THREE.Vector3(...mod.dir), y = new THREE.Vector3(0, 1, 0), b = y.clone().cross(a), Z = side === "R" ? b.clone().negate() : side === "L" ? b.clone() : side === "F" ? y.clone() : y.clone().negate(), Y = side === "R" || side === "L" ? y.clone() : Z.clone().cross(a), X = Y.clone().cross(Z);
  return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(a.multiplyScalar(s).addScaledVector(Z, -CAB.W + (z || 0)).addScaledVector(Y, v || 0));
}
const rackS = (mod, i) => { const free = mod.s1 - RACK.s0 - mod.n * RACK.w; return RACK.s0 + free / 2 + (i + 0.5) * RACK.w; };
const cabFace = (w, h, u0, v0, u1, v1) => lkGeo([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [u0 || 0, v0 || 0, u1 == null ? 1 : u1, v0 || 0, u1 == null ? 1 : u1, v1 == null ? 1 : v1, u0 || 0, v1 == null ? 1 : v1], [0, 1, 2, 0, 2, 3]);
const cabBar = (a, b, r, n) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); return new THREE.CylinderGeometry(r, r, L, n || (LIGHT ? 6 : 10), 1).translate(0, L / 2, 0).applyMatrix4(spAim(a, d)); };
const cabPipe = (pts, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n || 40, r, LIGHT ? 4 : 7);
// a handrail: a blue bar on two feet
const cabRail = (P, a, b) => { P.add(CABM.rail, cabBar([a[0], a[1], a[2] + 0.055], [b[0], b[1], b[2] + 0.055], 0.0135)); [a, b].forEach(p => { P.add(CABM.rail, cabBar(p, [p[0], p[1], p[2] + 0.06], 0.012)); P.add(CABM.steel, lkBoard(0.05, 0.05, 0.012, 0.003), lkAt(p[0], p[1], p[2] + 0.004)); }); };
// a square with its corners taken off, half as wide as w, and one with round corners
const cabOct = (w, c) => { const s = new THREE.Shape(); s.moveTo(-w + c, -w); [[w - c, -w], [w, -w + c], [w, w - c], [w - c, w], [-w + c, w], [-w, w - c], [-w, -w + c]].forEach(p => s.lineTo(...p)); s.closePath(); return s; };
const cabRound = (P, w, r) => { P.moveTo(-w + r, -w); P.lineTo(w - r, -w); P.absarc(w - r, -w + r, r, -Math.PI / 2, 0, false); P.lineTo(w, w - r); P.absarc(w - r, w - r, r, 0, Math.PI / 2, false); P.lineTo(-w + r, w); P.absarc(-w + r, w - r, r, Math.PI / 2, Math.PI, false); P.lineTo(-w, -w + r); P.absarc(-w + r, -w + r, r, Math.PI, Math.PI * 1.5, false); return P; };

/* ---------- pictures: labels, screens, signs ---------- */
const STI_FONT = "'IBM Plex Mono', ui-monospace, monospace", STI_SANS = "'Bricolage Grotesque', 'Segoe UI', sans-serif";
// sixteen little labels on one sheet
function stiLabels() {
  const words = ["COLUMNS C18", "VIALS 2 mL", "SAMPLES 04", "SPARE LAMP", "PEEK TUBING", "FERRULES", "BUFFER pH 7", "GLOVES M", "STANDARDS", "FILTERS 0.2", "LINERS", "SEPTA", "SEALS", "DATA LOG", "TOOLS", "CREW ONLY"];
  return ctex(512, 512, g => { g.clearRect(0, 0, 512, 512); words.forEach((w, i) => { const x = i % 4 * 128, y = (i >> 2) * 128; g.fillStyle = i === 15 ? "#e9c65a" : "#fbfaf5"; g.fillRect(x + 4, y + 34, 120, 60); g.fillStyle = "#20262b"; g.font = `600 15px ${STI_FONT}`; g.textAlign = "left"; g.fillText(w, x + 10, y + 56, 108); let b = x + 10; const R = seeded(i + 3); while (b < x + 96) { const k = 1 + (R() * 3 | 0); g.fillRect(b, y + 66, k, 20); b += k + 1 + (R() * 3 | 0); } }); });
}
const cabLabel = (i, w) => cabFace(w, w * 0.5, (i % 4 * 128 + 4) / 512, 1 - ((i >> 2) * 128 + 94) / 512, (i % 4 * 128 + 124) / 512, 1 - ((i >> 2) * 128 + 34) / 512);
// a chromatogram on a screen. peaks: [[when, how tall, how wide], …], 0 to 1
function stiTrace(title, foot, peaks, ink) {
  return ctex(512, 320, (g, w, h) => {
    g.fillStyle = "#071018"; g.fillRect(0, 0, w, h); g.fillStyle = "#0e1c28"; g.fillRect(0, 0, w, 40); g.font = `600 20px ${STI_FONT}`; g.fillStyle = "#dcecf5"; g.fillText(title, 14, 27); g.fillStyle = ink; g.beginPath(); g.arc(w - 22, 20, 6, 0, 7); g.fill();
    g.strokeStyle = "#1c3242"; g.lineWidth = 1; for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(34 + i * 76, 56); g.lineTo(34 + i * 76, h - 52); g.stroke(); } for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(34, 56 + i * 53); g.lineTo(w - 20, 56 + i * 53); g.stroke(); }
    const y = t => peaks.reduce((a, [c, k, s]) => a + k * Math.exp(-Math.pow((t - c) / s, 2) / 2), 0.02), Y = t => h - 54 - y(t) * 196; g.beginPath(); for (let i = 0; i <= 458; i++) g[i ? "lineTo" : "moveTo"](34 + i, Y(i / 458)); g.strokeStyle = ink; g.lineWidth = 3; g.stroke(); g.lineTo(492, h - 52); g.lineTo(34, h - 52); g.globalAlpha = 0.16; g.fillStyle = ink; g.fill(); g.globalAlpha = 1; g.fillStyle = "#8fb0c4"; g.font = `500 16px ${STI_FONT}`; g.fillText(foot, 14, h - 18);
  });
}
const stiSign = (text, ink, w, h, o) => ctex(1024, Math.round(1024 * h / w), (g, W, H) => { o = o || {}; g.clearRect(0, 0, W, H); if (o.back) { g.fillStyle = o.back; g.beginPath(); g.rect(0, 0, W, H); g.fill(); } g.fillStyle = ink; let F = H * (o.size || 0.62); g.font = `800 ${F | 0}px ${STI_SANS}`; const k = Math.min(1, W * 0.94 / g.measureText(text).width); F *= k; g.font = `800 ${F | 0}px ${STI_SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, H * 0.54); });

/* ---------- the racks: seven kinds, each 1.04 m by 1.84 m, facing you ---------- */
const RACKS = {
  frame(P) { [-1, 1].forEach(s => { P.board(CABM.white, 0.04, RACK.h, 0.14, s * 0.503, 0, -0.07, { e: 0.006 }); P.board(CABM.white, 1.046, 0.036, 0.14, 0, s * (RACK.h / 2 - 0.018), -0.07, { e: 0.006 }); }); P.board(CABM.dark, 0.97, 1.78, 0.02, 0, 0, -0.14); },
  lockers(P, R) { RACKS.frame(P); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { const x = (i - 0.5) * 0.476, y = (j - 1.5) * 0.440, out = R() * 0.010, s = i ? -1 : 1; P.board(R() < 0.2 ? CABM.warm : CABM.white, 0.466, 0.430, 0.05, x, y, -0.030 + out, { e: 0.012 }); P.board(CABM.dark, 0.082, 0.044, 0.008, x + s * 0.165, y - 0.13, -0.004 + out); P.board(CABM.steel, 0.056, 0.020, 0.018, x + s * 0.165, y - 0.13, 0.004 + out, { e: 0.004 }); P.add(CABM.labels, cabLabel(R() * 15 | 0, 0.13), lkAt(x - s * 0.13, y + 0.145, -0.0035 + out)); if (R() < 0.3) P.board(CABM.strap, 0.05, 0.05, 0.003, x + (R() - 0.5) * 0.2, y, -0.003 + out); } cabRail(P, [-0.503, -0.55, 0], [-0.503, 0.55, 0]); },
  drawers(P, R) { RACKS.frame(P); let y = -0.875; [0.36, 0.30, 0.22, 0.22, 0.30, 0.34].forEach((h, k) => { const c = y + h / 2; y += h + 0.004; P.board(k % 3 === 1 ? CABM.grey : CABM.white, 0.945, h - 0.012, 0.06, 0, c, -0.034, { e: 0.010 }); if (h > 0.25) { cabRail(P, [-0.24, c, -0.006], [0.24, c, -0.006]); } else { P.board(CABM.grille, 0.42, h * 0.55, 0.004, 0.20, c, -0.002, { e: 0 }); [0, 1, 2].forEach(i => { P.add([CABM.ledG, CABM.ledB, CABM.ledA][(i + k) % 3], new THREE.CylinderGeometry(0.0065, 0.0065, 0.006, 10).rotateX(Math.PI / 2), lkAt(-0.40 + i * 0.035, c + 0.03, -0.002)); }); P.board(CABM.dark, 0.13, 0.035, 0.006, -0.36, c - 0.03, -0.003); } P.add(CABM.labels, cabLabel(R() * 15 | 0, 0.11), lkAt(-0.38, c + (h > 0.25 ? h * 0.28 : -0.07), -0.0025)); }); },
  bags(P, R) { RACKS.frame(P); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = (i - 0.5) * 0.482, y = (j - 1) * 0.592, m = R() < 0.24 ? CABM.bagBlue : CABM.bag, t = 0.20 + R() * 0.05; P.add(m, stiBag(0.462, 0.560, t, R() * 9), lkAt(x, y, -0.05, 0, 0, (R() - 0.5) * 0.02)); [-0.12, 0.12].forEach(q => { P.add(CABM.strap, lkSheet(1, 10, (u, v) => { const a = v * 2 - 1; return [x + q + (u - 0.5) * 0.034, y + a * 0.292, -0.045 + (t * 0.5 + 0.012) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(a), 5)), 0.45)]; }, 0.03, 0.6)); }); P.board(CABM.steel, 0.052, 0.034, 0.010, x - 0.12, y + 0.05, t * 0.5 - 0.028, { e: 0.003 }); P.add(CABM.labels, cabLabel(R() * 15 | 0, 0.12), lkAt(x, y - 0.15, t * 0.5 - 0.036)); } },
  screens(P, R, k) { RACKS.frame(P); P.board(CABM.slate, 0.95, 0.70, 0.03, 0, 0.53, -0.05, { e: 0.004 }); [-0.235, 0.235].forEach((x, i) => { P.board(CABM.black, 0.445, 0.300, 0.035, x, 0.60, -0.026, { e: 0.012 }); P.add(CABM["screen" + ((k || 0) + i) % 4], cabFace(0.415, 0.262), lkAt(x, 0.604, -0.0075)); }); for (let i = 0; i < 9; i++) { P.add(CABM.steel, lkTurn([[0.004, 0.026], [0.013, 0.026], [0.015, 0.004], [0.018, 0]].reverse(), 14, 30).rotateX(Math.PI / 2), lkAt(-0.40 + i * 0.1, 0.30, -0.034)); P.add(i % 4 === 1 ? CABM.ledA : CABM.ledG, cabFace(0.012, 0.006), lkAt(-0.40 + i * 0.1, 0.345, -0.034)); }
    P.board(CABM.grey, 0.86, 0.035, 0.26, 0, 0.13, 0.08, { e: 0.010 }); P.board(CABM.black, 0.46, 0.012, 0.16, -0.06, 0.154, 0.095, { e: 0.004 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) P.board(CABM.slate, 0.030, 0.007, 0.030, -0.262 + i * 0.0365, 0.163, 0.042 + j * 0.036, { e: 0 }); P.board(CABM.white, 0.945, 0.44, 0.05, 0, -0.14, -0.03, { e: 0.010 }); P.board(CABM.grille, 0.80, 0.26, 0.004, 0, -0.14, -0.004, { e: 0 }); P.board(CABM.white, 0.945, 0.50, 0.05, 0, -0.625, -0.03, { e: 0.010 }); cabRail(P, [-0.3, -0.45, -0.005], [0.3, -0.45, -0.005]);
    const c = (a, b, m, y) => P.add(m, cabPipe([[a, 0.29, -0.02], [a + 0.02, 0.20, 0.10], [(a + b) / 2, y, 0.07], [b, -0.30, 0.0]], 0.0065, 20)); c(-0.40, -0.33, CABM.orange, -0.05); c(-0.30, -0.27, CABM.rail, 0.0); c(0.40, 0.36, CABM.black, -0.08); },
  air(P, R) { RACKS.frame(P); P.board(CABM.white, 0.945, 0.86, 0.05, 0, 0.46, -0.03, { e: 0.010 }); P.add(CABM.grille, new THREE.CircleGeometry(0.33, LIGHT ? 20 : 44), lkAt(0, 0.46, -0.0035)); P.add(CABM.steel, lkTurn([[0.36, 0], [0.36, 0.022], [0.33, 0.026], [0.325, 0]], 48, 30).rotateX(Math.PI / 2), lkAt(0, 0.46, -0.005)); P.board(CABM.white, 0.945, 0.86, 0.05, 0, -0.46, -0.03, { e: 0.010 });
    [-0.30, -0.18].forEach((x, i) => { P.add(i ? CABM.rail : CABM.steel, cabPipe([[x, -0.10, 0.0], [x, -0.12, 0.05], [x, -0.80, 0.05], [x, -0.82, 0.0]], 0.020, 24)); [-0.3, -0.62].forEach(y => P.board(CABM.steel, 0.07, 0.03, 0.02, x, y, 0.036, { e: 0.004 })); }); P.add(CABM.black, lkTurn([[0.085, 0], [0.085, 0.03], [0.07, 0.036], [0.01, 0.036]], 28, 30).rotateX(Math.PI / 2), lkAt(0.18, -0.34, -0.005)); P.add(CABM.dial, cabFace(0.13, 0.13), lkAt(0.18, -0.34, 0.0325)); P.add(CABM.dial, cabFace(0.13, 0.13), lkAt(0.18, -0.60, 0.0325)); P.add(CABM.black, lkTurn([[0.085, 0], [0.085, 0.03], [0.07, 0.036], [0.01, 0.036]], 28, 30).rotateX(Math.PI / 2), lkAt(0.18, -0.60, -0.005)); },
  plain(P, R) { RACKS.frame(P); P.board(CABM.cloth, 0.945, 1.76, 0.05, 0, 0, -0.03, { e: 0.018 }); cabRail(P, [-0.32, 0.36, -0.004], [0.32, 0.36, -0.004]); cabRail(P, [-0.32, -0.36, -0.004], [0.32, -0.36, -0.004]); if (R() < 0.7) P.board(CABM.paper, 0.15, 0.21, 0.002, 0.18, 0.06, -0.002, { e: 0, rz: 0.04 }); },
};
// a soft bag, fatter in the middle
function stiBag(w, h, d, seed) {
  const n = LIGHT ? 6 : 12, g = new THREE.BoxGeometry(w, h, d, n, n, 4), p = g.attributes.position, uv = new Float32Array(p.count * 2), v = new THREE.Vector3(); g.clearGroups();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.abs(v.x) / (w / 2), b = Math.abs(v.y) / (h / 2), round = Math.pow(Math.max(0, 1 - Math.pow(a, 4)) * Math.max(0, 1 - Math.pow(b, 4)), 0.35); uv[i * 2] = v.x + v.z + seed; uv[i * 2 + 1] = v.y + seed * 0.7; v.z *= 0.25 + 0.75 * round; v.x *= 1 - 0.03 * b * b; v.y *= 1 - 0.03 * a * a; v.z += (texNoise(v.x * 9 + seed, v.y * 9) - 0.5) * 0.03 * round; p.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const texNoise = (x, y) => fbm(x, y, 1.7, 2);

/* ---------- copies of the instruments in the lab on the ground ---------- */
// turned to face you, standing on y = 0 in the middle. Its materials are its own, lit by the cabin
function labCopy(src, turn, tall) {
  const root = new THREE.Group(), it = src.clone(true), own = new Map(), one = m => {
    if (own.has(m)) return own.get(m); let q; if (m.isMeshStandardMaterial) { q = new THREE.MeshStandardMaterial(); ["map", "roughness", "metalness", "emissiveIntensity", "emissiveMap", "transparent", "opacity", "side", "depthWrite", "alphaTest"].forEach(k => { if (m[k] != null) q[k] = m[k]; }); q.color.copy(m.color); q.emissive.copy(m.emissive); cabLit(q, { key: "copy" }); } else { q = m.clone(); if (q.color) q.color.multiplyScalar(1.35); } own.set(m, q); return q; };
  it.traverse(o => { if (!o.isMesh) return; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); o.castShadow = o.receiveShadow = false; o.visible = true; }); it.visible = true;
  const spin = new THREE.Group(); spin.add(it); spin.rotation.y = turn; root.add(spin); root.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(root); const k = tall / (b.max.y - b.min.y); root.scale.setScalar(k); spin.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); root.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(root); root.userData.size = b.getSize(new THREE.Vector3()); if (typeof mergeStatic === "function") mergeStatic(it, new Set()); return root;
}

/* ---------- the rooms ---------- */
function buildInside(parent) {
  cabinMaterials(); const g = STI.g = new THREE.Group(); g.position.copy(STN.at); g.visible = false; parent.add(g); const M = CABM;
  M.labels = cabPrint(stiLabels()); M.dial = cabPrint(ctex(128, 128, c => { c.fillStyle = "#f7f6f0"; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.strokeStyle = "#20262b"; c.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = (0.75 + i * 0.15) * Math.PI; c.beginPath(); c.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); c.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); c.stroke(); } c.strokeStyle = "#c8392f"; c.lineWidth = 5; c.beginPath(); c.moveTo(64, 64); c.lineTo(94, 38); c.stroke(); }));
  [["ANIONS · CONDUCTIVITY", "F  Cl  NO2  Br  NO3  PO4  SO4", [[0.14, 0.5, 0.012], [0.24, 0.95, 0.013], [0.32, 0.42, 0.014], [0.44, 0.5, 0.016], [0.54, 0.62, 0.018], [0.74, 0.35, 0.022], [0.88, 0.7, 0.024]], "#5fe3a1"], ["TOTAL ION CURRENT", "ESI negative · 400-2000 m/z", [[0.22, 0.3, 0.02], [0.41, 0.9, 0.016], [0.47, 0.36, 0.014], [0.70, 0.55, 0.02]], "#ff8fa3"], ["OVEN PROGRAM · GC", "40 °C, then 10 °C a minute", [[0.10, 0.9, 0.006], [0.18, 0.4, 0.007], [0.27, 0.66, 0.008], [0.35, 0.3, 0.008], [0.46, 0.82, 0.009], [0.60, 0.48, 0.010], [0.71, 0.7, 0.011], [0.86, 0.3, 0.013]], "#ffc06a"], ["CABIN AIR", "CO2 · O2 · humidity: nominal", [[0.3, 0.25, 0.2], [0.75, 0.3, 0.16]], "#74c8ff"]].forEach((s, i) => { M["screen" + i] = cabScreen(stiTrace(...s), 1.7); });
  STI.mods.forEach((mod, k) => buildLab(mod, k)); buildHub(); buildDock(); buildHomeThings(); buildLcmsThings(); buildIcThings(); buildGcThings(); buildLiving(); buildDoors(); winBeams(g); STI.built = true;
}
// bays left open for something bigger than a rack: [side, first, how many]
const STI_BAYS = { home: [["R", 5, 2], ["L", 3, 2], ["L", 6, 1], ["R", 7, 2], ["R", 3, 1]], lcms: [["R", 1, 2], ["L", 2, 3], ["R", 5, 2]], ic: [["R", 2, 2]], gc: [["L", 1, 2], ["R", 3, 2]] };
const bayOf = (mod, k) => { const [side, i, n] = STI_BAYS[mod.id][k]; return wallAt(mod, side, (rackS(mod, i) + rackS(mod, i + n - 1)) / 2); };
function buildLab(mod, k) {
  const g = mod.g = new THREE.Group(); STI.g.add(g); const M = CABM, R = seeded(400 + k * 31), P = mod.P = new LibParts(), kinds = ["lockers", "drawers", "bags", "screens", "air", "plain", "lockers"], put = {}, taken = new Set(); STI_BAYS[mod.id].forEach(([side, i, n]) => { for (let j = 0; j < n; j++) taken.add(side + (i + j)); }); winTaken(mod).forEach(k => { taken.add(k); winBay(mod, k[0], +k.slice(1)); });
  let last = ""; ["R", "L", "F", "C"].forEach(side => { for (let i = 0; i < mod.n; i++) { if (taken.has(side + i)) continue; let kind; do kind = side === "F" || side === "C" ? ["lockers", "bags", "plain", "air", "drawers"][R() * 5 | 0] : kinds[R() * 6 | 0]; while (kind === last); last = kind; (mod.kinds = mod.kinds || {})[side + i] = kind; (put[kind] = put[kind] || []).push(wallAt(mod, side, rackS(mod, i))); } });
  const mid = new THREE.Vector3(...mod.dir).multiplyScalar((RACK.s0 + mod.s1) / 2), wide = (mod.s1 - RACK.s0) / 2 + 1.9;
  Object.entries(put).forEach(([kind, at]) => { const Q = new LibParts(); RACKS[kind](Q, seeded(70 + k * 9 + kind.length), k); Q.repeat(g, at, { shadow: false }).forEach(m => { m.geometry.boundingSphere = new THREE.Sphere(mid, wide); m.frustumCulled = true; m.receiveShadow = false; }); });
  // the corners between the racks: lamps above, cables and a line of light below, and cloth where the racks stop short of the ends
  const L = mod.s1 - RACK.s0, sm = (mod.s1 + RACK.s0) / 2, end = (L - mod.n * RACK.w) / 2, W = CAB.W, corner = (up, s) => { const a = new THREE.Vector3(...mod.dir), y = new THREE.Vector3(0, up, 0), b = new THREE.Vector3(0, 1, 0).cross(a).multiplyScalar(s), Z = b.clone().add(y).normalize().negate(), X = a.clone(), Y = Z.clone().cross(X); return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(a.multiplyScalar(sm).addScaledVector(b, (W + 0.92) / 2).addScaledVector(y, (W + 0.92) / 2)); };
  [-1, 1].forEach(s => {
    const U = corner(1, s), D = corner(-1, s), on = (mm, geo, x, y, z) => P.add(mm, geo, U.clone().multiply(lkAt(x, y, z))), under = (mm, geo, x, y, z) => P.add(mm, geo, D.clone().multiply(lkAt(x, y, z)));
    on(M.white, lkBoard(L, 0.10, 0.10, 0.012), 0, -0.166, -0.045); on(M.white, lkBoard(L, 0.10, 0.10, 0.012), 0, 0.166, -0.045); on(M.grey, lkBoard(L, 0.26, 0.02, 0), 0, 0, -0.085);
    for (let i = 0; i < mod.n; i++) { const x = rackS(mod, i) - sm; on(M.lamp, cabFace(0.92, 0.115), x, 0, -0.050); on(M.steel, lkBoard(0.05, 0.225, 0.045, 0.006), x + RACK.w / 2, 0, -0.045); }
    under(M.slate, lkBoard(L, 0.62, 0.03, 0.004), 0, 0, -0.115); on(M.dark, lkBoard(L, 0.64, 0.02, 0), 0, 0, -0.115); under(M.foot, cabFace(L - 0.1, 0.014), 0, -0.150 * s, -0.082);
    [[-0.09, 0.024, M.black], [-0.03, 0.017, M.orange], [0.012, 0.020, M.black], [0.058, 0.014, M.rail], [0.095, 0.022, M.strap]].forEach(([y, r, mm], j) => { const pts = []; for (let i = 0; i <= 12; i++) pts.push([(i / 12 - 0.5) * (L - 0.08), y + (R() - 0.5) * 0.016, -0.085 + r + (i % 3 === 1 ? 0.012 : 0)]); under(mm, cabPipe(pts, r, LIGHT ? 16 : 48), 0, 0, 0); }); for (let i = 0; i < mod.n; i++) under(M.white, lkBoard(0.05, 0.30, 0.058, 0.008), rackS(mod, i) - sm + RACK.w / 2, 0, -0.052);
  });
  if (end > 0.03) ["R", "L", "F", "C"].forEach(side => [RACK.s0 + end / 2, mod.s1 - end / 2].forEach(s => P.add(M.cloth, lkBoard(end - 0.01, RACK.h, 0.05, 0.012), wallAt(mod, side, s, 0, -0.03))));
  // the wall at the hub end, with its hatch, and what's written over it on both sides
  const H = STI.hubParts = STI.hubParts || new LibParts(); bulkhead(H, mod, 2.36, 0.10, true, true); const a = new THREE.Vector3(...mod.dir), sign = (text, s, back, w, h, y, o) => { const q = new THREE.Mesh(cabFace(w, h), cabPrint(stiSign(text, o && o.ink || mod.ink, w, h, o))), m = new THREE.Matrix4(), Z = a.clone().multiplyScalar(back ? 1 : -1); m.makeBasis(new THREE.Vector3(0, 1, 0).cross(Z), new THREE.Vector3(0, 1, 0), Z).setPosition(a.clone().multiplyScalar(s).add(new THREE.Vector3(0, y, 0))); q.applyMatrix4(m); q.renderOrder = 1; return q; };
  STI.signs = STI.signs || []; const over = sign(mod.name, 2.293, false, 1.60, 0.26, 0.965, { size: 0.74 }); STI.signs.push(over); g.add(sign("HUB", 2.427, true, 0.62, 0.26, 0.965, { size: 0.74, ink: "#3b4650" }));
  // a stripe of the lab's own colour round its hatch and along its floor
  const paint = mod.paint = cabPlain(mod.ink, 0.45); [2.300, 2.422].forEach((s, i) => { const q = lkPlate((() => { const o = cabRound(new THREE.Shape(), 0.800, 0.24); o.holes.push(cabRound(new THREE.Path(), 0.745, 0.20)); return o; })(), 0.012, 0.012, 8); H.add(paint, q, hatchM(mod, s, i === 1)); });   // (these belong to the hub: they're seen from it even when the lab behind isn't drawn)
  if (mod.id === "gc") winEnd(mod); else if (mod.id === "ic") buildHold(mod); else if (mod.id !== "home") { bulkhead(P, mod, mod.s1 + 0.05, 0.10, false); farHatch(P, mod); }
}
const hatchM = (mod, s, out) => { const a = new THREE.Vector3(...mod.dir), Z = a.clone().multiplyScalar(out ? 1 : -1), Y = new THREE.Vector3(0, 1, 0); return new THREE.Matrix4().makeBasis(Y.clone().cross(Z), Y, Z).setPosition(a.multiplyScalar(s)); };
// a wall across a lab, open: with a hole to go through
function bulkhead(P, mod, s, thick, open, square) {
  const M = CABM, o = cabOct(CAB.W + 0.03, square ? 0.01 : 0.30); if (open) o.holes.push(cabRound(new THREE.Path(), 0.68, 0.17)); P.add(M.white, lkPlate(o, thick, thick / 2, 8), hatchM(mod, s, true)); if (!open) return;
  const r = cabRound(new THREE.Shape(), 0.745, 0.20); r.holes.push(cabRound(new THREE.Path(), 0.665, 0.155)); P.add(M.steel, lkPlate(r, thick + 0.07, thick / 2 + 0.035, 10), hatchM(mod, s, true));
  [[-0.93, -0.35, -0.93, 0.35], [0.93, -0.35, 0.93, 0.35]].forEach(([x, y, x2, y2]) => [true, false].forEach(f => { const Q = new LibParts(); cabRail(Q, [x, y, thick / 2], [x2, y2, thick / 2]); Q.by.forEach((l, m) => l.forEach(q => P.add(m, q, hatchM(mod, s, f)))); }));
}
// the closed hatch at the far end, with a round window
function farHatch(P, mod) {
  const M = CABM, H = hatchM(mod, mod.s1, false), on = (m, q, N) => P.add(m, q, N ? H.clone().multiply(N) : H), ring = (r0, r1, z0, z1) => lkTurn([[r1, z0], [r1, z1], [r0, z1 + 0.004], [r0, z0]], LIGHT ? 28 : 60, 30).rotateX(Math.PI / 2);
  on(M.grey, ring(0.70, 0.80, 0, 0.055)); on(M.white, lkTurn([[0.70, 0.0], [0.68, 0.03], [0.40, 0.085], [0.17, 0.095]], LIGHT ? 28 : 60, 30).rotateX(Math.PI / 2)); on(M.steel, ring(0.13, 0.18, 0.085, 0.115)); on(M.black, new THREE.CircleGeometry(0.135, 28), lkAt(0, 0, 0.094));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39, c = Math.cos(a), s = Math.sin(a); on(M.steel, lkBoard(0.09, 0.05, 0.035, 0.006), lkAt(c * 0.665, s * 0.665, 0.055, 0, 0, a)); on(M.dark, cabBar([c * 0.22, s * 0.22, 0.100], [c * 0.63, s * 0.63, 0.062], 0.011)); }
  on(M.rail, new THREE.TorusGeometry(0.235, 0.016, 8, 40), lkAt(0, 0, 0.145)); [0, 2.094, 4.189].forEach(a => on(M.rail, cabBar([0.16 * Math.cos(a), 0.16 * Math.sin(a), 0.11], [0.235 * Math.cos(a), 0.235 * Math.sin(a), 0.145], 0.010)));
}

/* ---------- the hub ---------- */
function buildHub() {
  const g = STI.hub = new THREE.Group(); STI.g.add(g); const M = CABM, P = STI.hubParts, R = seeded(9), A = 2.31, B = 1.25, oct = (w, c, hole) => { const s = cabOct(w, c); if (hole) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); } return s; };
  P.add(M.white, lkPlate(oct(A, A - B, 1.03), 0.08, 0, 48), lkAt(0, -1.22, 0, 0, -Math.PI / 2)); P.add(M.white, lkPlate(oct(A, A - B), 0.05, 0, 12), lkAt(0, 1.22, 0, 0, Math.PI / 2));
  // four walls between the hatches: a rack in each
  [["lockers", 45], ["screens", 135], ["bags", 225], ["air", 315]].forEach(([kind, deg], i) => { const t = deg * Math.PI / 180, d = (A + B) / Math.SQRT2, N = lkAt(-Math.sin(t) * d, 0, -Math.cos(t) * d, t), Q = new LibParts(); RACKS[kind](Q, seeded(30 + i), 1 + i); Q.by.forEach((l, m) => l.forEach(q => P.add(m, q, N))); [-1, 1].forEach(s => P.add(M.cloth, lkBoard(0.23, 2.44, 0.05, 0.016), N.clone().multiply(lkAt(s * 0.645, 0, -0.04)))); [-1, 1].forEach(s => P.add(M.white, lkBoard(1.06, 0.30, 0.05, 0.012), N.clone().multiply(lkAt(0, s * 1.07, -0.04)))); P.add(M.dark, lkBoard(1.72, 2.56, 0.02, 0), N.clone().multiply(lkAt(0, 0, -0.17))); });
  // seams on the floor, and an arrow to each lab in its own colour
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; P.add(M.dark, lkBoard(0.95, 0.004, 0.008, 0), lkAt(Math.cos(a) * 1.62, -1.2175, Math.sin(a) * 1.62, -a)); }
  STI.mods.forEach(m => { const [x, , z] = m.dir; P.add(m.paint, lkBoard(x ? 0.92 : 0.10, 0.004, x ? 0.10 : 0.92, 0), lkAt(x * 1.72, -1.2175, z * 1.72)); [-1, 1].forEach(s => { const u = (-x + s * z) * 0.7071, v = (-z + s * x) * 0.7071; P.add(m.paint, lkBoard(0.10, 0.004, 0.32, 0), lkAt(x * 2.19 + u * 0.12, -1.2170, z * 2.19 + v * 0.12, Math.atan2(u, v))); }); });
  // overhead: a ring of lamps round a hatch that leads up to the truss
  P.add(M.white, lkTurn([[1.16, 0], [1.16, 0.10], [1.02, 0.13], [0.96, 0.06], [0.96, 0]], LIGHT ? 32 : 72, 30).rotateX(Math.PI), lkAt(0, 1.22, 0)); P.add(M.lamp, new THREE.RingGeometry(0.985, 1.10, LIGHT ? 32 : 72).rotateX(Math.PI / 2), lkAt(0, 1.083, 0)); { const H = lkAt(0, 1.22, 0, 0, Math.PI / 2); P.add(M.grey, lkTurn([[0.74, 0], [0.74, 0.05], [0.66, 0.055], [0.66, 0]], 56, 30).rotateX(Math.PI / 2), H); P.add(M.white, lkTurn([[0.66, 0.0], [0.62, 0.03], [0.2, 0.07], [0.01, 0.07]], 56, 30).rotateX(Math.PI / 2), H); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; P.add(M.steel, cabBar([Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.08], [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.05], 0.012), H); } }
  // down into the cupola: a collar, a rail to hold on to, and the frames between the windows
  P.add(M.rail, lkTurn([[1.03, 0], [1.12, 0], [1.12, 0.03], [1.03, 0.04]], LIGHT ? 32 : 72, 30), lkAt(0, -1.22, 0)); P.add(M.white, lkTurn([[1.03, -1.20], [1.03, -1.55], [1.16, -2.0], [1.20, -2.62]], LIGHT ? 32 : 72, 30)); P.add(M.rail, new THREE.TorusGeometry(0.95, 0.014, 8, LIGHT ? 32 : 72).rotateX(Math.PI / 2), lkAt(0, -1.62, 0)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; P.add(M.steel, cabBar([Math.cos(a) * 0.95, -1.62, Math.sin(a) * 0.95], [Math.cos(a) * 1.06, -1.62, Math.sin(a) * 1.06], 0.012)); }
  const r0 = 1.225, r1 = 0.70, y0 = -2.66, y1 = -3.70, at = (r, y, i) => { const a = i / 6 * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let i = 0; i < 6; i++) { const bar = (a, b, w, m) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Y = d.divideScalar(L), Z = new THREE.Vector3(-mid.x, 0, -mid.z).addScaledVector(Y, mid.x * Y.x + mid.z * Y.z).normalize(), X = Y.clone().cross(Z); P.add(m, lkBoard(w, L, 0.07, 0.014), new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(mid)); }; bar(at(r0, y0, i), at(r1, y1, i), 0.15, M.white); bar(at(r0, y0, i), at(r0, y0, i + 1), 0.13, M.white); bar(at(r1, y1, i), at(r1, y1, i + 1), 0.10, M.white);
    const a = (i + 0.5) / 6 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.add(M.black, lkTurn([[0.045, 0], [0.045, 0.02], [0.016, 0.03], [0.016, 0.05]], 18, 30), spAim([c * 1.075, -2.60, s * 1.075], [-c, 0.2, -s])); P.add(M.steel, cabBar([c * 1.03, -2.60, s * 1.03], [c * 1.03 - s * 0.05, -2.59, s * 1.03 + c * 0.05], 0.007)); }
  { const hex = new THREE.Shape(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; hex[i ? "lineTo" : "moveTo"](Math.cos(a) * 0.71, Math.sin(a) * 0.71); } const h = new THREE.Path(); h.absarc(0, 0, 0.55, 0, Math.PI * 2, true); hex.holes.push(h); P.add(M.white, lkPlate(hex, 0.05, 0.02, 40), lkAt(0, -3.71, 0, 0, -Math.PI / 2)); P.add(M.steel, new THREE.TorusGeometry(0.555, 0.012, 8, 56).rotateX(Math.PI / 2), lkAt(0, -3.685, 0)); }
  { const o = new THREE.Shape(); o.absarc(0, 0, 1.26, 0, Math.PI * 2, false); const h = new THREE.Path(); for (let i = 0; i <= 6; i++) { const a = -i / 6 * Math.PI * 2; h[i ? "lineTo" : "moveTo"](Math.cos(a) * 1.20, Math.sin(a) * 1.20); } o.holes.push(h); P.add(M.white, lkPlate(o, 0.03, 0.015, LIGHT ? 32 : 72), lkAt(0, -2.63, 0, 0, -Math.PI / 2)); }   // (from the round collar to the six-sided frame)
  // two small screens and a pair of hand controllers, for whoever is working the arm outside
  [[0.62, 1], [-0.62, 2]].forEach(([q, k]) => { const a = -Math.PI / 2 + q, c = Math.cos(a), s = Math.sin(a), N = lkAt(c * 0.93, -1.98, s * 0.93, Math.atan2(-c, -s), -0.45); P.add(M.black, lkBoard(0.30, 0.21, 0.022, 0.008), N); P.add(M["screen" + (k === 1 ? 3 : 1)], cabFace(0.272, 0.176), N.clone().multiply(lkAt(0, 0, 0.0125))); P.add(M.dark, cabBar([c * 0.95, -2.0, s * 0.95], [c * 1.14, -2.08, s * 1.14], 0.016)); P.add(M.black, lkTurn([[0.02, 0], [0.016, 0.05], [0.022, 0.10], [0.012, 0.13]], 14, 40), lkAt(c * 0.98, -2.28, s * 0.98)); });
  STI.signs.forEach(q => g.add(q)); P.build(g, { shadow: false }).forEach(m => { m.receiveShadow = false; });
  STI.tags.push({ key: "stn_cupola", label: "Cupola", at: new THREE.Vector3(0, -1.0, 0), room: "hub", near: 5 });
}

/* ---------- the way in: a short tunnel at the end of KOGASON-1, open to where you came from ---------- */
function buildDock() {
  const mod = STI.mods[0], P = mod.P, M = CABM; bulkhead(P, mod, mod.s1 + 0.05, 0.10, true); const S = lkAt(0, 0, 0, 0, Math.PI / 2);
  P.add(M.white, lkTurn([[0.90, 12.95], [0.90, 13.30], [0.74, 13.55], [0.74, 14.9]].reverse(), LIGHT ? 28 : 56, 30), S); [13.62, 14.1, 14.6].forEach(z => P.add(M.lamp, lkTurn([[0.732, z], [0.732, z + 0.03]].reverse(), LIGHT ? 28 : 56, 30), S)); [0.7, 2.4, 3.9, 5.5].forEach(a => P.add(M.rail, cabBar([Math.cos(a) * 0.70, Math.sin(a) * 0.70, 13.6], [Math.cos(a) * 0.70, Math.sin(a) * 0.70, 14.8], 0.013))); P.add(M.steel, lkTurn([[0.66, 14.9], [0.66, 15.0], [0.80, 15.0], [0.80, 14.9]], 56, 20), S);
}
// an open bay in a wall, with a shelf, a lamp over it, and the lab's colour along the edge. n: racks wide
function stiBay(P, B, n, paint, o) {
  o = o || {}; const M = CABM, w = n * RACK.w - 0.03, d = o.deep || 0.66, on = (m, q, x, y, z) => P.add(m, q, B.clone().multiply(lkAt(x, y, z))); on(o.back || M.slate, lkBoard(w, 1.84, 0.03, 0), 0, 0, -d); [-1, 1].forEach(s => { on(M.white, lkBoard(0.04, 1.84, d + 0.02, 0.006), s * (w / 2 - 0.005), 0, -d / 2); on(M.white, lkBoard(w, 0.05, d + 0.02, 0.006), 0, s * 0.905, -d / 2); }); on(M.lamp, cabFace(w - 0.2, 0.035).rotateX(Math.PI / 2), 0, 0.876, -0.10); if (o.shelf !== false) { const y = o.shelf == null ? -0.62 : o.shelf; on(M.white, lkBoard(w - 0.05, 0.04, d + 0.03, 0.010), 0, y - 0.02, -d / 2 + 0.02); on(paint, lkBoard(w - 0.05, 0.016, 0.008, 0), 0, y - 0.02, 0.040); on(M.white, lkBoard(w - 0.05, 0.90 + y - 0.06, 0.04, 0.012), 0, (y - 0.92) / 2 - 0.01, 0.0); on(M.grille, lkBoard(w - 0.5, 0.13, 0.004, 0), 0, (y - 0.92) / 2 - 0.01, 0.022); }
}
const stiPut = (mod, B, o, x, y, z, ry) => { const q = new THREE.Group(); q.applyMatrix4(B); q.add(o); o.position.add(new THREE.Vector3(x, y, z)); if (ry) o.rotation.y = ry; mod.g.add(q); return q; };
// see: what part of the bay its panel's camera looks at [middle x, y, z, how wide, how tall]
const stiTag = (key, label, B, mod, x, y, z, see) => STI.tags.push({ key, label, view: (([a, b, c, w, h, most]) => ({ B, x: a, y: b, z: c, w, h, most }))(see || [0, 0, -0.30, 2.0, 1.7]), at: new THREE.Vector3(x || 0, y == null ? 0.72 : y, z == null ? 0.05 : z).applyMatrix4(B), room: mod.id, near: 7.5 });
const stiDone = mod => mod.P.build(mod.g, { shadow: false }).forEach(m => { m.receiveShadow = false; });
