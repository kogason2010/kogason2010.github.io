/* instruments/lab-about-cabinet/model.js — Glass-fronted reagent cabinet on the left wall (the About tag).
   Faces +x.
   The site loads this file as it is. To work on it offline, open index.html in this folder (see instruments/README.md).
   Built from the shared building blocks in js/core/helpers.js (box, cyl, plane, mat, tex, led, …). Sizes are in metres;
   +x points right, +y up and +z toward the front of the room. */
"use strict";

// Reagent cabinet (about)
const gCab = hotGroup("about", "About", new THREE.Vector3(-3.85, 3.35, -2.0));
const CX = -3.9, CZ = -2.0;
box(0.55, 2.7, 0.06, C.cab, CX, 1.35, CZ - 0.8, gCab);
box(0.55, 2.7, 0.06, C.cab, CX, 1.35, CZ + 0.8, gCab);
box(0.04, 2.7, 1.6, 0xdfe5e8, CX - 0.26, 1.35, CZ, gCab);
box(0.55, 0.06, 1.66, C.cab, CX, 2.72, CZ, gCab);
box(0.55, 0.8, 1.6, C.cab, CX, 0.4, CZ, gCab);
box(0.02, 0.6, 0.74, 0xdfe5e8, CX + 0.28, 0.4, CZ - 0.4, gCab); box(0.02, 0.6, 0.74, 0xdfe5e8, CX + 0.28, 0.4, CZ + 0.4, gCab);
const corr = tex((g, w, h) => { g.fillStyle = "#f2c230"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a242a"; g.font = "bold 13px sans-serif"; g.textAlign = "center"; g.fillText("CORROSIVES", w / 2, h * 0.62); }, 128, 32);
plane(0.6, 0.15, new THREE.MeshBasicMaterial({ map: corr }), CX + 0.3, 0.6, CZ, Math.PI / 2, gCab);
[1.4, 2.05].forEach(y => box(0.5, 0.04, 1.56, C.cab, CX, y, CZ, gCab));
{   // three shelves: binders at the bottom, powders in the middle, liquids at the top (js/core/glassware.js, js/core/benchware.js). Everything faces +x
  const W = new Ware(gCab, 0.3), F = Math.PI / 2, at = i => CZ + 0.62 - i;
  [["Safety data\nA – F", C.line, 0.078], ["Safety data\nG – M", C.line, 0.078], ["Safety data\nN – Z", C.line, 0.078], ["Chemical inventory", 0x51616c, 0.066], ["Waste log\n2026", C.yellow, 0.060], ["Eyewash and\nshower checks", 0x2f7f5a, 0.060], ["Chemical hygiene plan", 0xb03a34, 0.072]].reduce((z, [t, c, w], i) => { binder(W, CX + 0.02 - (i % 3) * 0.012, 0.80, at(z + w / 2), F, c, t, w, 0.345, 0.285); return z + w + 0.004; }, 0.02);
  carton(W, CX, 0.80, CZ - 0.44, F, 0.46, 0.30, 0.34, "Nitrile gloves\n10 × 100, size M");
  [["nacl", 0.066, 0.20, 0x1f5fb0], ["nahco3", 0.078, 0.23, 0x1f5fb0], ["naoh", 0.066, 0.20, 0xc23a3a], ["kh2po4", 0.058, 0.17, 0x2f8f4e], ["citric", 0.066, 0.20, 0x24292d], ["nh4fo", 0.044, 0.13, 0xf4f5f2], ["h3po4", 0.054, 0.21, 0xb0561f]].reduce((z, [of, r, h, cap], i) => { bottle(CX + 0.06, 1.42, at(z + r), r, h, 0xe8eef1, cap, W, { of, fill: 0.55, face: F + 0.05 - (i % 3) * 0.06 }); return z + r * 2 + 0.052; }, 0.03);
  [["acn", 0.074, 0.30, 0x1f5fb0], ["meoh", 0.074, 0.30, 0x2f8f4e], ["hexane", 0.074, 0.30, 0x24292d], ["etoac", 0.060, 0.245, 0x24292d], ["dcm", 0.060, 0.245, 0x24292d], ["acetone", 0.060, 0.245, 0xc23a3a], ["etoh", 0.060, 0.245, 0xd9731b], ["tfa", 0.042, 0.16, 0xc23a3a]].reduce((z, [of, r, h, cap], i) => { bottle(CX + 0.06, 2.07, at(z + r), r, h, 0xe8eef1, cap, W, { of, fill: [0.85, 0.5, 0.7, 0.9, 0.35, 0.6, 0.8, 0.6][i], face: F + 0.05 - (i % 3) * 0.06 }); return z + r * 2 + 0.032; }, 0.02); W.done();
}
box(0.02, 1.85, 0.78, glass, CX + 0.28, 1.78, CZ - 0.39, gCab).castShadow = false;
box(0.02, 1.85, 0.78, glass, CX + 0.28, 1.78, CZ + 0.39, gCab).castShadow = false;
{ const W = new Ware(gCab); [-0.055, 0.055].forEach(dz => { W.add("steel", bar(0.0085, 0.30, 16), INK.steel, at3(CX + 0.335, 1.63, CZ + dz)); [1.67, 1.89].forEach(y => W.add("steel", bar(0.006, 0.050, 12), INK.steel, at3(CX + 0.288, y, CZ + dz, 0, 0, -Math.PI / 2))); }); W.done(); }
