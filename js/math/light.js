/* js/math/light.js — The Mathematics hall's lights: a grid of panels in the coffered ceiling, picture lights over the board,
   the prize wall and the chart, and the glow of the exhibits themselves. js/core/room-light.js works out where it all goes.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const MATH_CEIL = { dx: 6, dz: 6, nx: 2, nz: 1, hl: 1.25, hw: 0.75 };   // the grid of panels: how far apart, how many either side of the middle, half length and width
const MATH_WASH = [[0, 7.05, -11.38, 12.6, 0, 1], [-14.38, 7.35, -2.2, 15.4, 1, 0], [14.38, 7.05, -4.4, 8.2, -1, 0]];   // the picture lights: x, y, z, length, and the way they stand off the wall
const MATH_LIGHT = roomLight({
  key: "math", root: mathRoom, y: () => 0, x0: -15, x1: 15, z0: -12, z1: 12, h: 9, block: 0.15, step: 0.40, px: 5, closed: true, polish: 1.8, dry: 0.8, ceil: MATH_CEIL,
  // (kinds: 0 the ceiling, 1 the lattice's and the flux tube's glow, 2 the picture lights, 3 the gold round the Hopf fibration)
  day: { ceil: [0.98, 0.91, 0.80], sky: [0.42, 1.15, 1.10], cove: [2.6, 2.15, 1.55], lamp: [1.3, 0.95, 0.55], void: [0, 0, 0], direct: 0.22 },
  night: { ceil: [0.12, 0.155, 0.26], sky: [0.50, 1.55, 1.50], cove: [3.3, 2.6, 1.7], lamp: [1.6, 1.15, 0.65], void: [0, 0, 0], direct: 0.10 },
  more(add, few) {
    MATH_WASH.forEach(([x, y, z, len, nx, nz]) => { const n = Math.round(len / 0.9 * few) + 1; for (let i = 0; i < n; i++) { const v = (i + 0.5) / n * len - len / 2; add(2, x + (nx ? 0 : v), y - 0.10, z + (nx ? v : 0), -nx * 0.55, -0.835, -nz * 0.55, len / n * 0.62); } });
    [[0, 3.2, 1, 1.5], [0, 0.9, 1, 0.7]].forEach(([x, y, z, a]) => { [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, 1, 0]].forEach(d => add(1, x + d[0] * 1.9, y + d[1] * (y > 2 ? 1.8 : 0.2), z + d[2] * 1.9, ...d, a)); });
    [-2.2, 0, 2.2].forEach(d => [1, -1].forEach(s => add(1, 9.4 + d, 2.35, 3.2 + s * 0.5, 0, 0, s, 0.7)));
    for (let i = 0; i < 7; i++) add(2, -12.7, 3.9, -8.98 + i * 2.26, -0.18, -0.98, 0, 4.0);   // a spotlight over each of the seven sculptures
    [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].forEach(d => add(3, -6.4 + d[0] * 1.6, 1.5, 7.3 + d[2] * 1.6, ...d, 0.8));
  },
  still: o => o !== MFX.lattice && o !== MFX.fluxRig && o !== MFX.hopf,
  hide: () => [MFX.floor],
  fixture(k) { MFX.panel.color.setRGB(1.0, 0.94, 0.83).lerp(_fixCol.setRGB(0.045, 0.065, 0.12), k); MFX.wash.color.setRGB(1.0, 0.91, 0.76).multiplyScalar(1 - 0.25 * k); },
});
const mathLit = (m, o) => roomLitMat(MATH_LIGHT, m, o);
