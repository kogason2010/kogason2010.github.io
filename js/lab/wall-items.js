/* js/lab/wall-items.js — Lab coat on its hook and the waste bin. The whiteboard and the reagent cabinet are instruments:
   instruments/lab-contact-board and instruments/lab-about-cabinet.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// Lab coat + waste bin (decor)
box(0.10, 0.10, 0.02, C.steel, 3.5, 2.36, -4.19, null, { metalness: 0.8, roughness: 0.25 }); cyl(0.009, 0.009, 0.09, C.steel, 3.5, 2.37, -4.14, null, 12, { metalness: 0.8, roughness: 0.25 }).rotation.x = Math.PI / 2; cyl(0.016, 0.016, 0.012, C.steel, 3.5, 2.375, -4.095, null, 14, { metalness: 0.8, roughness: 0.25 }).rotation.x = Math.PI / 2;
{
  // The coat: cloth hanging from its collar, narrow at the shoulders, falling into folds towards the hem. The sleeves are
  // creased tubes. Rings of points going down, pushed in and out by the folds
  const cloth = mat(C.coat, { roughness: 0.92 }), N = LIGHT ? 30 : 84, M = LIGHT ? 10 : 30, X = 3.5, Z = -4.105;
  const hang = (at, seg, rows) => { const pos = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i < seg; i++) pos.push(...at(i / seg * Math.PI * 2, j / rows)); for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, cloth); m.castShadow = m.receiveShadow = true; lab.add(m); return m; };
  const wide = v => v < 0.13 ? 0.075 + 0.165 * Math.sin(v / 0.13 * Math.PI / 2) : 0.24 + 0.035 * (v - 0.13), y0 = 2.34, L = 1.12, fold = (a, v) => 0.016 * v * v * Math.cos(a * 9 + 0.7) + 0.009 * v * Math.cos(a * 15 + v * 2) + 0.004 * Math.cos(a * 5 - v * 9);
  const face = (x, v) => Z + 0.030 + 0.045 * Math.sqrt(Math.max(0, 1 - Math.pow(x / wide(v), 2))) + 0.010 * v;
  hang((a, v) => { const w = wide(v), f = fold(a, v), s = Math.sin(a); return [X + Math.cos(a) * (w + f * 0.5), y0 - v * L - 0.012 * v * Math.cos(a * 9), Z + (s > 0 ? s * (0.075 + 0.02 * v) + f : s * 0.045)]; }, N, M);
  [-1, 1].forEach(sd => hang((a, v) => { const bend = 0.045 * v + 0.03 * Math.sin(v * 2.2), r = 0.062 - 0.014 * v, k = 0.0032 * Math.sin(v * 19 + a * 2 + sd) * (0.4 + v) + 0.003 * Math.cos(a * 4 + v * 3); return [X + sd * (0.215 + bend) + Math.cos(a) * (r + k), 2.235 - v * 0.80 + 0.012 * Math.cos(a) * sd, Z + 0.028 + Math.sin(a) * (r * 0.72 + k) + 0.02 * v]; }, LIGHT ? 14 : 26, LIGHT ? 10 : 26));
  // the opening down the front, lapels, buttons, a pocket with two pens
  const dark = mat(0xc9ced0, { roughness: 0.95 }), lap = mat(0xffffff, { roughness: 0.9 });
  for (let k = 0; k < 9; k++) { const v = 0.36 + k * 0.066; box(0.004, L * 0.068, 0.004, dark, X + 0.012, y0 - v * L - L * 0.033, face(0.012, v) + 0.009 * v + 0.002).castShadow = false; }
  [-1, 1].forEach(s => { const sh = new THREE.Shape(); sh.moveTo(s * 0.050, 0); sh.lineTo(s * 0.115, -0.10); sh.lineTo(s * 0.080, -0.125); sh.lineTo(s * 0.100, -0.155); sh.lineTo(s * 0.012, -0.40); sh.lineTo(s * 0.030, -0.12); sh.lineTo(s * 0.050, 0); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false }), lap); m.position.set(X, y0 - 0.010, Z + 0.066); m.rotation.x = -0.055; m.castShadow = m.receiveShadow = true; lab.add(m); });
  if (!LIGHT) for (let k = 0; k < 4; k++) { const v = 0.40 + k * 0.13; cyl(0.0085, 0.0085, 0.004, 0xeef0ee, X - 0.018, y0 - v * L, face(-0.018, v) + 0.012 * v + 0.004, null, 14, { roughness: 0.3 }).rotation.x = Math.PI / 2; }
  box(0.105, 0.115, 0.004, lap, X + 0.115, y0 - 0.36 * L, face(0.115, 0.36) + 0.010); box(0.107, 0.012, 0.006, dark, X + 0.115, y0 - 0.36 * L + 0.054, face(0.115, 0.36) + 0.011);
  [[0.10, C.line], [0.118, 0x23282c]].forEach(([x, c]) => cyl(0.0035, 0.0035, 0.05, c, X + x, y0 - 0.36 * L + 0.075, face(0.115, 0.36) + 0.013, null, 10, { roughness: 0.3 }));
}
// the waste bin: a tapered body with a rolled rim, a domed lid and a pedal
turned([[0, 0.02], [0.185, 0.02], [0.196, 0.032], [0.236, 0.58], [0.246, 0.588], [0.248, 0.600], [0.240, 0.608], [0.228, 0.600]], mat(C.yellow, { roughness: 0.34 }), 2.75, 0, -3.92, null, 48);
turned([[0.246, 0.605], [0.250, 0.622], [0.240, 0.642], [0.17, 0.662], [0, 0.668]], mat(0x24292d, { roughness: 0.4 }), 2.75, 0, -3.92, null, 48);
box(0.10, 0.014, 0.075, 0x24292d, 2.75, 0.035, -3.70, null, { roughness: 0.5 });
