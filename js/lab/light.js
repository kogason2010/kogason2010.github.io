/* js/lab/light.js — The ground-floor lab's lights: the ceiling panels, the window and the sun through it, a strip along the
   top of the walls, strips along the foot of the benches, and the lamps. js/core/room-light.js works out where it all goes.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const WINDOW = { z0: 0.80, z1: 2.70, y0: 3.02, y1: 4.18 };          // the opening in the left wall (js/lab/room.js builds it)
const BEAM_DIR = new THREE.Vector3(0.95, -1, 0.02).normalize();    // the way the sunlight goes
const KICKS = [[0.10, 1.855, 2.70, 1.855, 0, 1], [0.10, 0.745, 0.10, 1.855, -1, 0], [2.70, 0.745, 2.70, 1.855, 1, 0], [-1.75, -3.27, 2.40, -3.27, 0, 1], [-3.80, -3.12, -2.10, -3.12, 0, 1]];   // the strips along the foot of the island, the back bench and the fume hood: x, z from and to, and the way they face
const labLamps = () => [[0.45, 2.86, -3.80], [1.0, 2.86, -3.80], [1.6, 2.86, -3.80], [2.2, 2.86, -3.80], [HX - 0.35, HTOP - 0.35, HZ], [HX + 0.35, HTOP - 0.35, HZ], [-3.15, 1.75, 0.95, 1], [1.3, 1.8, -3.35, 2]];   // under the shelf, in the fume hood, and the two monitors (1: facing right, 2: facing the room)
// the patch of sun on the floor lights what's round it
function sunPatch(add, win, beam, x0) { const t = (win.y0 + win.y1) / 2 / -beam.y, c = [x0 + beam.x * t, (win.z0 + win.z1) / 2 + beam.z * t]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) add(2, c[0] + (i - 1) * 0.36, 0.05, c[1] + (j - 1) * 0.55, 0, 1, 0, 0.30); }

const LAB_LIGHT = roomLight({
  key: "lab", root: lab, y: () => lab.position.y, x0: ROOM0, x1: ROOM1, z0: ROOM0, z1: ROOM1, h: 5,
  win: WINDOW, beam: BEAM_DIR, cove: 4.70, panels: [[0.6, -1.9, 3.9, 0.17], [0.6, 1.5, 3.9, 0.17]],
  day: { ceil: [0.80, 0.78, 0.735], sky: [1.10, 1.36, 1.72], cove: [1.30, 0.98, 0.60], lamp: [0.40, 0.395, 0.37], void: [0.46, 0.49, 0.53], sun: [5.6, 3.7, 1.75], direct: 0.44 },
  night: { ceil: [0.060, 0.078, 0.125], sky: [0.10, 0.18, 0.42], cove: [0.13, 0.36, 0.50], lamp: [2.7, 2.5, 2.1], void: [0.030, 0.045, 0.075], sun: [0.16, 0.25, 0.52], direct: 0.62 },
  more(add, few) {
    KICKS.forEach(([x0, z0, x1, z1, nx, nz]) => { const L = Math.hypot(x1 - x0, z1 - z0), m = Math.max(2, Math.round(L / 0.34 * few)); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; add(2, x0 + (x1 - x0) * t + nx * 0.10, 0.13, z0 + (z1 - z0) * t + nz * 0.10, nx * 0.6, -0.8, nz * 0.6, L / m * 0.34); } });
    sunPatch(add, WINDOW, BEAM_DIR, ROOM0);
    labLamps().forEach(([x, y, z, f], i) => add(3, x, y, z, f === 1 ? 1 : 0, f ? 0 : -1, f === 2 ? 1 : 0, f ? 0.30 : i < 4 ? 0.62 : 0.85));
  },
  still: o => o !== bot && o !== doorPivot,
  inSun: () => Math.abs(bot.position.x + 0.4) < 1.3 && Math.abs(bot.position.z - 1.4) < 1.6 && bot.position.y < 0.2,   // (the vacuum, crossing the light)
  hide: () => [floorMesh, slab, ...(screenMesh.material === holeMat ? [screenMesh] : [])],
  fixture: k => labFixture(k),
});
const labLit = (m, o) => roomLitMat(LAB_LIGHT, m, o);
function labLightStart() { if (!LAB_ON) return; roomLitAll(LAB_LIGHT); roomShaft(LAB_LIGHT); roomBake(LAB_LIGHT); }
