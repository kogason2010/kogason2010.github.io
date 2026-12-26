/* js/lab/island.js — The island bench: a solution being made up, the glassware for it, a shelf of solvents, and the stools. The TOC analyzer on it is an instrument:
   instruments/lab-toc.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// Island bench: wet work on the left (js/core/glassware.js, js/core/benchware.js), the TOC analyzer (instruments/lab-toc) on the right
const ISL = { x: 1.4, z: 1.3, top: 1.26 };
box(2.6, 1.15, 1.1, C.cab, ISL.x, 0.6, ISL.z);
caseFronts(ISL.x - 1.29, ISL.x + 1.29, ISL.z + 0.55, 1, 0.11, 1.165, 4); caseFronts(ISL.x - 1.29, ISL.x + 1.29, ISL.z - 0.55, -1, 0.11, 1.165, 4);
box(2.7, 0.08, 1.2, C.epoxy, ISL.x, 1.22, ISL.z);
// a steel shelf on two posts, bolted down, with the solvents and acids in use
box(1.02, 0.022, 0.21, C.steel, ISL.x - 0.68, 1.76, ISL.z - 0.36, null, { metalness: 0.45, roughness: 0.35 }); box(1.02, 0.030, 0.006, C.steel, ISL.x - 0.68, 1.786, ISL.z - 0.258, null, { metalness: 0.45, roughness: 0.35 });
[-1.12, -0.24].forEach(o => { cyl(0.014, 0.014, 0.49, C.steel, ISL.x + o, 1.505, ISL.z - 0.36, null, 16, { metalness: 0.45, roughness: 0.32 }); cyl(0.036, 0.040, 0.010, C.steel, ISL.x + o, ISL.top + 0.005, ISL.z - 0.36, null, 20, { metalness: 0.45, roughness: 0.32 }); });
{
  const W = new Ware(), T = ISL.top, X = ISL.x, Z = ISL.z, S = 1.771;
  // on the shelf
  [["water", -1.09, 0.062, 0.235, 0x1f5fb0], ["acn", -0.93, 0.062, 0.235, 0x1f5fb0], ["meoh", -0.77, 0.062, 0.235, 0x2f8f4e], ["fa", -0.645, 0.036, 0.13, 0x24292d], ["tfa", -0.545, 0.040, 0.15, 0xc23a3a], ["hcl", -0.42, 0.052, 0.205, 0xc23a3a], ["ipa", -0.285, 0.052, 0.205, 0xd9a21b]].forEach(([of, dx, r, h, cap], i) => bottle(X + dx, S, Z - 0.355, r, h, 0xe8eef1, cap, W, { of, fill: [0.9, 0.55, 0.75, 0.6, 0.8, 0.4, 0.7][i], face: 0.10 - i * 0.03 }));
  // on the bench: a solution stirring, what it was measured with, and what it's for
  stirrer(W, X - 1.08, T, Z + 0.10, 0.16, "25 °C\n400"); beaker(X - 1.078, T + 0.094, Z + 0.088, 0.066, 0.178, 0x2c9ee6, 0.56, W, { ml: 600, spout: 1.9, face: 0.2 }); W.add("plastic", turnGeo([[0, -0.021], [0.003, -0.020], [0.005, -0.014], [0.005, -0.002], [0.0062, 0], [0.005, 0.002], [0.005, 0.014], [0.003, 0.020], [0, 0.021]], 14), INK.white, at3(X - 1.078, T + 0.103, Z + 0.088, 0.7, 0, Math.PI / 2));
  measuring(X - 0.855, T, Z - 0.05, 0.0185, 0.30, 0xf0f8fc, 0.63, W, { face: 0.1 }); flask(X - 0.70, T, Z + 0.14, 0.066, 0xff7d14, W, { ml: 250, level: 0.050, tape: ["pH 4 buffer", "yellow"] }); volFlask(X - 0.525, T, Z + 0.02, 0.058, 0x9a48dc, W, { ml: 100, level: 0.088, stopper: 0x2f6fb5 });
  beaker(X - 0.60, T, Z + 0.33, 0.045, 0.118, 0xf0f8fc, 0.42, W, { ml: 150, spout: -2.0, face: 0.35, rod: [0.020, 0.006, 0.0036, -0.36] }); W.vessel([{ geo: new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0.0215, 0.004, 0.006), new THREE.Vector3(-0.0585, 0.226, 0.006)), 1, 0.0036, 10) }], {}, X - 0.60, T, Z + 0.33); washBottle(X - 0.415, T, Z + 0.13, 0.044, 0.180, "water", W, 0.2); washBottle(X - 0.300, T, Z - 0.02, 0.044, 0.180, "acetone", W, 0.1);
  notebook(W, X - 0.90, T, Z + 0.41, 0.06, 0x24476b); pen(W, X - 0.635, T, Z + 0.475, -0.35, INK.blue); W.done();
}

labStool(ISL.x - 0.6, ISL.z + 1.05, 0.22, 0.3); labStool(ISL.x + 0.6, ISL.z + 1.05, 0.22, 0.9);
