/* js/lab/workstation.js — The back bench, its stool, the shelf of reagent bottles above it and the bench light.
   The monitor and the balance on it are instruments: instruments/lab-projects-pc and instruments/lab-balance.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// Back bench + workstation (build)
const gWork = lab;
box(4.2, 1.2, 0.95, C.cab, 0.3, 0.62, -3.75, gWork);
caseFronts(-1.79, 2.39, -3.275, 1, 0.11, 1.20, 6, gWork);
box(4.3, 0.08, 1.1, C.epoxy, 0.3, 1.27, -3.72, gWork);
const specTex = tex((g, w, h) => {
  g.fillStyle = "#0e151b"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#24323c"; g.lineWidth = 1;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * h / 6); g.lineTo(w, i * h / 6); g.stroke(); }
  g.strokeStyle = "#6aa6f0"; g.lineWidth = 2; g.beginPath();
  for (let x = 0; x <= w; x++) {
    const t = x / w;
    const y = 0.02 + 0.8 * Math.exp(-Math.pow((t - 0.28) / 0.012, 2)) + 0.45 * Math.exp(-Math.pow((t - 0.47) / 0.015, 2)) + 0.95 * Math.exp(-Math.pow((t - 0.63) / 0.01, 2)) + 0.3 * Math.exp(-Math.pow((t - 0.78) / 0.02, 2));
    const py = h - 22 - y * (h - 50);
    x ? g.lineTo(x, py) : g.moveTo(x, py);
  }
  g.stroke();
  g.fillStyle = "#3fd17a"; g.font = "12px monospace"; g.fillText("UV 254 nm  ·  RUN 014", 10, 16);
  g.fillStyle = "#97a9b4"; g.fillText("min", w - 30, h - 6);
}, 320, 190);
labStool(1.3, -2.75, 0.20, 0.5);
// at the end of the bench: pipettes on their stand, tips, gloves and wipes
{ const W = new Ware(gWork), T = 1.31; pipetteStand(W, 1.99, T, -3.94, -0.1, [[INK.red, "010"], [INK.yellow, "100"], [INK.blue, "950"], [INK.green, "500"]]); tipBox(W, 2.00, T, -3.66, 0.06, INK.blue, 29); gloveBox(W, 2.27, T, -4.02, -0.12, "M", 0x4a6fd0); wipes(W, 2.30, T, -3.74, -0.30); W.done(); }
box(2.2, 0.06, 0.42, C.cab, 1.3, 2.95, -3.98, gWork);
[0.3, 1.3, 2.3].forEach(x => box(0.04, 0.3, 0.36, C.steel, x, 2.79, -4.0, gWork));
plane(2.0, 0.06, new THREE.MeshBasicMaterial({ color: 0xf4fbff }), 1.3, 2.9, -3.8, 0, gWork).rotation.x = Math.PI / 2;
{
  const W = new Ware(gWork, 0.3), S = 2.98, Z = -3.96; [["nacl", 0.33, 0.058, 0.17, 0x1f5fb0], ["kh2po4", 0.465, 0.052, 0.155, 0x2f8f4e], ["nh4fo", 0.580, 0.042, 0.125, 0xf4f5f2], ["citric", 0.700, 0.058, 0.17, 0x24292d], ["etoac", 0.845, 0.058, 0.225, 0x24292d], ["dcm", 0.985, 0.058, 0.225, 0x24292d], ["hexane", 1.140, 0.072, 0.275, 0x24292d]].forEach(([of, x, r, h, cap], i) => bottle(x, S, Z, r, h, 0xe8eef1, cap, W, { of, fill: 0.5 + (i * 7 % 5) * 0.1, face: 0.06 - (i % 3) * 0.07 }));
  [["HPLC methods\n2026", 0x1f5f9c, 0.070], ["SDS\nA – M", 0xd9a21b, 0.076], ["SDS\nN – Z", 0xd9a21b, 0.070], ["Calibration\nBalances, pipettes", 0x51616c, 0.062], ["TOC logbook", 0x2f7f5a, 0.050]].reduce((x, [t, c, w], i) => { binder(W, x + w / 2, S, Z + (i % 2) * 0.012, 0, c, t, w, 0.335, 0.265); return x + w + 0.004; }, 1.46); W.done();
}
const benchLight = new THREE.PointLight(0xf4fbff, 0.6, 3.5, 2); benchLight.position.set(1.3, 2.7, -3.6); scene.add(benchLight);
