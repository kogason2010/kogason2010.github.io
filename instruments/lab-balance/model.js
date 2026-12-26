/* instruments/lab-balance/model.js — Analytical balance with its glass draft shield, on the back bench.
   The site loads this file as it is. To work on it offline, open index.html in this folder (see instruments/README.md).
   Built from the shared building blocks in js/core/helpers.js (box, cyl, plane, mat, tex, led, …). Sizes are in metres;
   +x points right, +y up and +z toward the front of the room. */
"use strict";

// analytical balance with its draft shield (js/core/benchware.js), weighing out a little of a standard onto weighing paper
{ const W = new Ware(); balance(W, 0.32, 1.31, -3.76, 0, 1.38, "0.05012 g", { load: weighing(0xf8f6ee) }); vial(0.62, 1.31, -3.60, 2.0, 0xf2f9fc, 0x1f6fb5, W); vial(0.655, 1.31, -3.56, 2.0, 0xf2f9fc, 0x1f6fb5, W, { fill: 0.45 }); W.add("steel", new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0.05, 0.002, 0], [0.12, 0.001, 0]].map(p => new THREE.Vector3(...p))), 6, 0.0022, 8), INK.steel, at3(0.52, 1.3135, -3.42, 0.3)); W.add("steel", turnGeo([[0.0135, 0.0045], [0.011, 0.0018], [0.006, 0], [0, 0]], 16).scale(1.5, 1, 1), INK.steel, at3(0.505, 1.3115, -3.415, 0.3)); W.done(); }   // (beside it: two vials ready to fill, and a spatula)
