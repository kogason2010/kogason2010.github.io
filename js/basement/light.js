/* js/basement/light.js — The basement's lights: the four fittings on the walls, soft light from overhead, a strip along the
   foot of the bench, and the screens. js/core/room-light.js works out where it all goes.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const BASE_KICK = [-2.24, 2.44, -3.41];   // the strip along the foot of the SFC bench: x from and to, and z
const BASE_LIGHT = roomLight({
  key: "basement", root: basement, y: () => BY, x0: ROOM0, x1: ROOM1, z0: ROOM0, z1: ROOM1, h: 4, polish: 1.9, dry: 1.5,
  panels: [[0.6, -1.7, 3.6, 0.16], [0.6, 1.9, 3.6, 0.16]],
  fittings: BASE_FITTINGS.map(([x, z, left]) => [x, 2.55, z, 0.55, left]),
  day: { ceil: [0.86, 0.865, 0.86], sky: [0, 0, 0], cove: [1.95, 1.90, 1.74], lamp: [0.45, 0.50, 0.56], void: [0.42, 0.46, 0.51], direct: 0.40 },
  night: { ceil: [0.082, 0.106, 0.165], sky: [0, 0, 0], cove: [0.31, 0.70, 0.93], lamp: [2.0, 2.4, 3.0], void: [0.030, 0.044, 0.074], direct: 0.52 },
  more(add, few) {
    const [a, b, z] = BASE_KICK, n = Math.round(12 * few); for (let i = 0; i < n; i++) add(2, a + (i + 0.5) / n * (b - a), 0.13, z + 0.1, 0, -0.8, 0.6, (b - a) / n * 0.34);
    add(3, 1.72, 1.84, -3.45, 0, 0, 1, 0.34); add(3, 3.65, 0.90, 1.92, 0, 0.3, 1, 0.10); add(3, 4.9, 1.76, -3.30, 0, 0, 1, 0.05);   // the workstation's screen, the laptop on the desk, the freezer's display
  },
  hide: () => [bFloor],
  fixture(k) { fixMat.color.setRGB(1.0, 1.0, 0.98).lerp(_fixCol.setRGB(0.30, 0.66, 0.84), k); baseKickMat.color.copy(fixMat.color); },
});
function basementLight() { if (!LAB_ON) return; roomLitAll(BASE_LIGHT); BASE_LIGHT.parts = roomParts(BASE_LIGHT); }
