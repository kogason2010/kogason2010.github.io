/* js/chemistry/light.js — The NCA hall's lights: ceiling panels, the window and the sun through it, the fittings along the
   tops of the walls, blue strips along the foot of the benches and the line, and the screens. js/core/room-light.js works
   out where it all goes.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const CHEM_WIN = { z0: 1.40, z1: 3.30, y0: 2.775, y1: 3.925 };   // the window in the left wall (js/chemistry/room.js builds it)
const CHEM_FITTINGS = [[-2.4, -4.13, 0], [0.6, -4.13, 0], [2.9, -4.13, 0], [6.6, -4.13, 0], [9.4, -4.13, 0], [12.2, -4.13, 0], [14.6, -4.13, 0], [-4.13, -0.2, 1], [-4.13, 4.6, 1]];   // x, z, and 1 on the left wall
const CHEM_KICKS = [[-3.95, -3.40, 0.78, -3.40, 0, 1], [-3.40, 0.72, -3.40, 4.02, 1, 0]];   // along the foot of the benches: x, z from and to, and the way they face
const CHEM_LINE = [4.55, 15.35, 0.80, 1.52];   // the strip under the front edge of the assembly line: x from and to, height, and z
const CHEM_LIGHT = roomLight({
  key: "chem", root: chem, y: () => 0, x0: CHR.x0, x1: CHR.x1, z0: CHR.z0, z1: CHR.z1, h: 5, block: 0.10, polish: 2.2, dry: 1.8,
  win: CHEM_WIN, beam: BEAM_DIR, panels: [[0.9, -1.4, 4.0, 0.17], [10.5, -1.4, 4.0, 0.17], [0.9, 3.2, 4.0, 0.17], [10.5, 3.2, 4.0, 0.17]],
  fittings: CHEM_FITTINGS.map(([x, z, left]) => [x, 4.35, z, 0.6, left]),
  day: { ceil: [0.75, 0.75, 0.735], sky: [1.05, 1.32, 1.68], cove: [1.55, 1.52, 1.42], lamp: [0.40, 0.42, 0.44], void: [0.46, 0.49, 0.53], sun: [5.2, 3.6, 1.8], direct: 0.42 },
  night: { ceil: [0.072, 0.094, 0.150], sky: [0.10, 0.18, 0.42], cove: [0.24, 0.58, 0.82], lamp: [1.9, 2.2, 2.6], void: [0.028, 0.042, 0.072], sun: [0.16, 0.25, 0.52], direct: 0.52 },
  more(add, few) {
    CHEM_KICKS.forEach(([x0, z0, x1, z1, nx, nz]) => { const L = Math.hypot(x1 - x0, z1 - z0), m = Math.max(2, Math.round(L / 0.36 * few)); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; add(2, x0 + (x1 - x0) * t + nx * 0.10, 0.13, z0 + (z1 - z0) * t + nz * 0.10, nx * 0.6, -0.8, nz * 0.6, L / m * 0.34); } });
    const n = Math.round(24 * few), [a, b, y, z] = CHEM_LINE; for (let i = 0; i < n; i++) add(2, a + (i + 0.5) / n * (b - a), y - 0.03, z + 0.05, 0, -0.9, 0.44, (b - a) / n * 0.30);
    [[-0.85, 1.80, -3.45], [0.12, 1.95, -3.40]].forEach(([x, y, z]) => add(3, x, y, z, 0, 0, 1, 0.26));   // the workstation's screen and the integrated LC's
    { const m = Math.round(12 * few); [1.78, -0.92].forEach(z => { for (let i = 0; i < m; i++) add(3, 6.1 + (i + 0.5) / m * 7.8, 3.02, z, 0, -1, 0, 7.8 / m * 1.5); }); }   // the bars over the line (js/chemistry/hall.js)
    for (let i = 0; i < Math.round(8 * few); i++) add(2, 6.2 + (i + 0.5) / Math.round(8 * few) * 8.2, 3.5, -4.0, 0, -0.35, 0.94, 0.42);   // the display over the racks
    for (let i = 0, m = Math.round(14 * few); i < m; i++) [-1, 1].forEach(s => add(2, 1.7 + (i + 0.5) / m * 8.7, 0.11, 4.75 + s * 0.66, 0, -0.95, s * 0.3, 8.7 / m * 0.05));   // under the glass column's plinth
    add(3, 10.12, 1.62, 4.85, 0.1, 0, 1, 0.5); add(2, -4.05, 2.4, 6.08, 1, -0.4, 0, 0.35);   // its display, and the dock's lamp
    sunPatch(add, CHEM_WIN, BEAM_DIR, CHR.x0);
  },
  still: o => o !== ASM.dyn && o !== FX_CHEM.doorPivot && o !== FX_CHEM.carriage && o !== FX_CHEM.fArm,
  hide: () => [FX_CHEM.floor, ...(FX_CHEM.paint || [])],
  fixture(k) { FX_CHEM.fix.color.setRGB(1.0, 0.99, 0.95).lerp(_fixCol.setRGB(0.34, 0.74, 1.0), k); FX_CHEM.kick.color.copy(FX_CHEM.fix.color); },
});
const chemLit = (m, o) => roomLitMat(CHEM_LIGHT, m, o);
// something that turns up while the line is running
function chemPart(o) { roomLitAll(CHEM_LIGHT, o); return o; }
