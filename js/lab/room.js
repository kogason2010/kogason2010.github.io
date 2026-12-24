/* js/lab/room.js — The lab room: a polished tile floor, walls with a real window in them and a strip of light along the top,
   the lab's name on the wall, eyewash, extinguisher, floor markings, clocks and the exit door. (js/lab/light.js lights it.)
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// Shell: tiled floor + two walls
const STAIR_HOLE = { x: -2.0, z: 3.35, r: 0.78 };
function slabShape() {
  const sh = new THREE.Shape(); sh.moveTo(ROOM0, -ROOM1); sh.lineTo(ROOM1, -ROOM1); sh.lineTo(ROOM1, -ROOM0); sh.lineTo(ROOM0, -ROOM0); sh.lineTo(ROOM0, -ROOM1);
  const h = new THREE.Path(); h.absarc(STAIR_HOLE.x, -STAIR_HOLE.z, STAIR_HOLE.r, 0, Math.PI * 2, true); sh.holes.push(h); return sh;
}
const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(slabShape(), { depth: 0.3, bevelEnabled: false, curveSegments: 64 }), mat(0x6c7880));
slab.rotation.x = -Math.PI / 2; slab.position.y = -0.31; slab.castShadow = slab.receiveShadow = true; lab.add(slab);
// Polished terrazzo tiles, 44 cm across. Drawn twice over from the same random numbers: once for the colour, and once for
// how polished each spot is (the joints are matt, the tiles gleam, with a few scuffs)
const FLOOR_PX = LIGHT ? 512 : QUALITY === "high" ? 2048 : 1024;
function floorArt(shine) {
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  return (g, w) => {
    const n = 4, s = w / n, j = Math.max(1.5, w * 0.0022), k = w / 1024;
    g.fillStyle = shine ? "rgb(255,232,255)" : "#646f75"; g.fillRect(0, 0, w, w);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const v = ((r * 5 + c * 3) % 4) * 3 - 5 + rnd() * 4, x = c * s + j, y = r * s + j, q = s - 2 * j;
      g.save(); g.beginPath(); g.rect(x, y, q, q); g.clip();
      if (shine) { g.fillStyle = `rgb(255,${(74 + v * 1.6) | 0},255)`; g.fillRect(x, y, q, q); }
      else {
        g.fillStyle = `rgb(${(172 + v) | 0},${(176 + v) | 0},${(176 + v) | 0})`; g.fillRect(x, y, q, q);
        const cl = g.createLinearGradient(x, y, x + q * (rnd() - 0.2), y + q); cl.addColorStop(0, "rgba(255,255,255,0.10)"); cl.addColorStop(1, "rgba(30,44,54,0.07)"); g.fillStyle = cl; g.fillRect(x, y, q, q);
      }
      // the chips of stone in it, a few bigger ones among many small, each an uneven shape
      const N = LIGHT ? 90 : 420; for (let i = 0; i < N; i++) {
        const big = rnd() < 0.10, rad = (big ? 2.6 + rnd() * 3.4 : 0.7 + rnd() * 1.7) * k, cx = x + rnd() * q, cy = y + rnd() * q, m = 5 + (rnd() * 3 | 0), t0 = rnd() * 6.3, tone = rnd(), al = 0.35 + rnd() * 0.45;
        g.fillStyle = shine ? `rgba(255,${(60 + tone * 34) | 0},255,0.6)` : tone < 0.42 ? `rgba(226,230,229,${al})` : tone < 0.70 ? `rgba(92,106,114,${al * 0.9})` : tone < 0.88 ? `rgba(133,150,160,${al})` : tone < 0.95 ? `rgba(168,146,120,${al})` : `rgba(58,70,78,${al})`;
        g.beginPath(); for (let e = 0; e < m; e++) { const a = t0 + e / m * 6.283, rr = rad * (0.65 + rnd() * 0.6); g[e ? "lineTo" : "moveTo"](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85); } g.closePath(); g.fill();
      }
      if (shine) for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,${120 + (rnd() * 40 | 0)},255,0.10)`; g.lineWidth = (8 + rnd() * 26) * k; g.beginPath(); const a = rnd() * 6.3; g.arc(x + rnd() * q, y + rnd() * q, (40 + rnd() * 150) * k, a, a + 1.4); g.stroke(); }
      g.restore();
      if (!shine) { g.strokeStyle = "rgba(255,255,255,0.22)"; g.lineWidth = Math.max(1, k); g.beginPath(); g.moveTo(x, y + q); g.lineTo(x, y); g.lineTo(x + q, y); g.stroke(); }   // the tile's eased edge catching the light
    }
  };
}
const floorTex = tex(floorArt(false), FLOOR_PX, FLOOR_PX), floorShine = tex(floorArt(true), FLOOR_PX, FLOOR_PX); floorShine.encoding = THREE.LinearEncoding;
[floorTex, floorShine].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4.8 / 8.4, 4.8 / 8.4); t.offset.set(2.4, 2.4); t.anisotropy = LIGHT ? 4 : 16; });
const floorMesh = new THREE.Mesh(new THREE.ShapeGeometry(slabShape(), 64), new THREE.MeshStandardMaterial({ map: floorTex, roughnessMap: floorShine, roughness: 0.78, metalness: 0 }));
floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.y = 0.002; floorMesh.receiveShadow = true; floorMesh.userData.shell = floorMesh.userData.keep = true; slab.userData.shell = true; lab.add(floorMesh);
const aoTex = tex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(18,26,32,0.5)"); gr.addColorStop(1, "rgba(18,26,32,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 8, 128);
const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });
function ao(w, h, x, y, z, rx, ry, rz) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), aoMat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.renderOrder = 1; lab.add(m); }
// back wall pieces around the door opening
const DX0 = DOOR.x - DOOR.w / 2, DX1 = DOOR.x + DOOR.w / 2;
if (!renderer.capabilities.isWebGL2) {   // (light.js works these out properly where it can)
  ao(ROOMSZ, 1.1, ROOMMID, 0.006, -3.65, -Math.PI / 2, 0, 0);
  ao(ROOMSZ, 1.1, -3.65, 0.007, ROOMMID, -Math.PI / 2, 0, Math.PI / 2);
  ao(DX0 - ROOM0, 0.9, (ROOM0 + DX0) / 2, 0.45, -4.195, 0, 0, Math.PI);
  ao(ROOM1 - DX1, 0.9, (DX1 + ROOM1) / 2, 0.45, -4.195, 0, 0, Math.PI);
  ao(ROOMSZ, 0.9, -4.195, 0.45, ROOMMID, 0, Math.PI / 2, Math.PI);
}
// the walls; the left one has an opening for the window
const wallMats = [C.wallA, C.wallB].map((c, i) => { const m = mat(c, { roughness: 0.86, metalness: 0 }); m.userData.aged = "wall" + i; return labLit(m, { map: 2 }); });
labLit(floorMesh.material, { map: 1 });
{
  const wall = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMats[m]); o.position.set(x, y, z); o.castShadow = o.receiveShadow = o.userData.shell = true; lab.add(o); }, W = WINDOW, top = 4.85;
  wall(0.3, 5, W.z0 - ROOM0, 0, -4.35, 2.35, (ROOM0 + W.z0) / 2); wall(0.3, 5, ROOM1 - W.z1, 0, -4.35, 2.35, (W.z1 + ROOM1) / 2);
  wall(0.3, W.y0 + 0.15, W.z1 - W.z0, 0, -4.35, (W.y0 - 0.15) / 2, (W.z0 + W.z1) / 2); wall(0.3, top - W.y1, W.z1 - W.z0, 0, -4.35, (W.y1 + top) / 2, (W.z0 + W.z1) / 2);
  wall(DX0 - ROOM0 + 0.3, 5, 0.3, 1, (ROOM0 - 0.3 + DX0) / 2, 2.35, -4.35);
  wall(ROOM1 - DX1, 5, 0.3, 1, (DX1 + ROOM1) / 2, 2.35, -4.35);
  wall(DOOR.w, top - DOOR.h, 0.3, 1, DOOR.x, (top + DOOR.h) / 2, -4.35);
}
// a coved skirting (it curves into the floor, so there's no corner for dirt), and the cap along the top
[box(0.04, 0.16, ROOMSZ, C.trim, -4.18, 0.08, ROOMMID), box(DX0 - ROOM0, 0.16, 0.04, C.trim, (ROOM0 + DX0) / 2, 0.08, -4.18), box(ROOM1 - DX1, 0.16, 0.04, C.trim, (DX1 + ROOM1) / 2, 0.08, -4.18),
  box(0.34, 0.05, ROOMSZ + 0.04, 0xeef1ef, -4.35, 4.875, ROOMMID), box(ROOMSZ + 0.38, 0.05, 0.34, 0xeef1ef, ROOMMID - 0.17, 4.875, -4.35)].forEach(m => { m.userData.shell = true; });
// the strip of light along the top of both walls: a slim cornice with a glowing underside that washes down the wall
const coveMat = new THREE.MeshBasicMaterial({ color: 0xffe2b8 });
{
  const c = mat(0xf2f4f2, { roughness: 0.5 }); [box(0.18, 0.05, ROOMSZ, c, -4.11, 4.70, ROOMMID), box(ROOMSZ - 0.18, 0.05, 0.18, c, ROOMMID + 0.09, 4.70, -4.11), box(0.02, 0.05, ROOMSZ, c, -4.03, 4.655, ROOMMID), box(ROOMSZ - 0.18, 0.05, 0.02, c, ROOMMID + 0.09, 4.655, -4.03)].forEach(m => { m.userData.shell = true; m.castShadow = false; });
  [box(0.07, 0.012, ROOMSZ - 0.1, coveMat, -4.10, 4.672, ROOMMID), box(ROOMSZ - 0.3, 0.012, 0.07, coveMat, ROOMMID + 0.1, 4.672, -4.10)].forEach(m => { m.castShadow = m.receiveShadow = false; m.userData.shell = true; });
}
box(6.0, 0.14, 0.06, C.steel, 0.4, 1.55, -4.18, null, { metalness: 0.5, roughness: 0.4 });
for (let x = -1.4; x < 2.6; x += 0.9) box(0.12, 0.08, 0.02, 0xffffff, x, 1.55, -4.14);
const signTex = tex((g, w, h) => {
  g.fillStyle = "#1f9a4f"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff"; g.fillRect(w * 0.42, h * 0.18, w * 0.16, h * 0.5); g.fillRect(w * 0.25, h * 0.35, w * 0.5, h * 0.16);
  g.font = "bold 14px sans-serif"; g.textAlign = "center"; g.fillText("EYEWASH", w / 2, h * 0.9);
}, 96, 96);
plane(0.5, 0.5, new THREE.MeshBasicMaterial({ map: signTex }), -4.19, 2.4, -0.5, Math.PI / 2);
// The window above the instrument bench: an opening in the wall with a frame, a sill and glass, and the campus beyond it
// (which changes with the lights). Painted for the size of the screen
const winCanvas = document.createElement("canvas"); winCanvas.width = LIGHT ? 512 : 1280; winCanvas.height = winCanvas.width * 0.625;
const winTex = new THREE.CanvasTexture(winCanvas); winTex.encoding = THREE.sRGBEncoding; winTex.anisotropy = 8;
function paintWindow(nightOn) {
  if (paintWindow.was === nightOn) return; paintWindow.was = nightOn;
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, g = winCanvas.getContext("2d"), W = 640, H = 400; g.setTransform(winCanvas.width / W, 0, 0, winCanvas.width / W, 0, 0);
  const grad = (y0, y1, ...st) => { const gr = g.createLinearGradient(0, y0, 0, y1); st.forEach((c, i) => gr.addColorStop(i / (st.length - 1), c)); return gr; };
  g.fillStyle = nightOn ? grad(0, 300, "#070d24", "#12204a", "#2c3a6b") : grad(0, 300, "#4f8fd6", "#8dbcec", "#dcebf5", "#fbe8cf"); g.fillRect(0, 0, W, H);
  if (nightOn) { for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.7})`; const q = 0.4 + rnd() * 0.9; g.beginPath(); g.arc(rnd() * W, rnd() * 210, q, 0, 7); g.fill(); } g.fillStyle = "#f3efdc"; g.beginPath(); g.arc(486, 74, 17, 0, 7); g.fill(); g.fillStyle = "#0a1330"; g.beginPath(); g.arc(494, 70, 15, 0, 7); g.fill(); }
  else for (let c = 0; c < 7; c++) { const cx = rnd() * W, cy = 40 + rnd() * 130, s = 0.6 + rnd(); for (let i = 0; i < 26; i++) { const x = cx + (rnd() - 0.5) * 170 * s, y = cy + (rnd() - 0.5) * 22 * s, r0 = (8 + rnd() * 20) * s, q = g.createRadialGradient(x, y, 0, x, y, r0); q.addColorStop(0, "rgba(255,253,249,0.34)"); q.addColorStop(1, "rgba(255,250,244,0)"); g.fillStyle = q; g.fillRect(x - r0, y - r0, r0 * 2, r0 * 2); } }
  // hills, one behind another
  [[222, 34, nightOn ? "#1c2850" : "#a9b9d3", 0.011], [244, 24, nightOn ? "#172243" : "#8fa9b8", 0.017], [262, 14, nightOn ? "#121b36" : "#7f9f88", 0.026]].forEach(([y, a, c, f], k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 4) g.lineTo(x, y - a * (0.5 + 0.5 * Math.sin(x * f + k * 2.1)) - a * 0.35 * Math.sin(x * f * 2.7 + k)); g.lineTo(W, H); g.fill(); });
  // the library's dome and the halls either side of it, brick and stone
  const brick = nightOn ? "#2a2334" : "#b0674a", stone = nightOn ? "#3b3a4c" : "#e2d2b4", roof = nightOn ? "#1b2234" : "#5d7480", lit = "#ffd183", B = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const hall = (x, y, w, h, n, floors) => { B(x, y, w, h, brick); B(x - 2, y - 4, w + 4, 5, stone); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 9, y - 22); g.lineTo(x + w - 9, y - 22); g.lineTo(x + w + 4, y - 4); g.fill(); for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const wx = x + (i + 0.5) * w / n - 3.4, wy = y + 7 + f * (h - 6) / floors; B(wx - 1, wy - 1, 8.8, 14, stone); B(wx, wy, 6.8, 12, nightOn ? (rnd() < 0.55 ? lit : "#0d1222") : "#45606e"); } };
  hall(40, 236, 150, 56, 9, 2); hall(452, 240, 160, 52, 10, 2);
  B(262, 226, 116, 68, stone); for (let i = 0; i < 8; i++) B(269 + i * 14, 236, 5, 52, nightOn ? "#55536a" : "#f3e7cf"); B(258, 224, 124, 5, nightOn ? "#4b4a5e" : "#efe0c4"); g.fillStyle = stone; g.fillRect(286, 206, 68, 18); g.fillStyle = roof; g.beginPath(); g.ellipse(320, 206, 36, 32, 0, Math.PI, 0); g.fill(); B(316, 162, 8, 14, stone); if (nightOn) for (let i = 0; i < 7; i++) B(276 + i * 14, 244, 7, 34, "rgba(255,200,120,0.55)");
  // trees and the lawn
  for (let i = 0; i < 46; i++) { const x = rnd() * W, y = 290 + rnd() * 10, s = 9 + rnd() * 16; if (Math.abs(x - 320) < 74) continue; for (let k = 0; k < 9; k++) { const v = rnd(); g.fillStyle = nightOn ? `rgb(${14 + v * 12},${24 + v * 14},${34 + v * 14})` : `rgb(${66 + v * 60},${98 + v * 50},${46 + v * 30})`; g.beginPath(); g.arc(x + (rnd() - 0.5) * s * 1.4, y - s * 0.6 + (rnd() - 0.5) * s * 1.2, s * (0.35 + rnd() * 0.35), 0, 7); g.fill(); } }
  g.fillStyle = nightOn ? grad(290, H, "#16232a", "#0c141b") : grad(290, H, "#94b566", "#5d8a40"); g.fillRect(0, 294, W, H);
  g.fillStyle = nightOn ? "#34384a" : "#dccfb6"; g.beginPath(); g.moveTo(310, 294); g.lineTo(330, 294); g.lineTo(420, H); g.lineTo(220, H); g.fill();
  if (nightOn) [250, 392, 180, 470].forEach((x, i) => { const y = i < 2 ? 312 : 336, q = g.createRadialGradient(x, y, 0, x, y, 26); q.addColorStop(0, "rgba(255,214,140,0.95)"); q.addColorStop(0.15, "rgba(255,196,110,0.45)"); q.addColorStop(1, "rgba(255,180,90,0)"); g.fillStyle = q; g.fillRect(x - 26, y - 26, 52, 52); });
  winTex.needsUpdate = true;
}
paintWindow(false);
const winView = new THREE.MeshBasicMaterial({ map: winTex });
{
  const W = WINDOW, zc = (W.z0 + W.z1) / 2, yc = (W.y0 + W.y1) / 2, h = W.y1 - W.y0, w = W.z1 - W.z0, white = mat(0xf0f2f0, { roughness: 0.34 });
  const view = plane(3.52, 2.2, winView, -4.80, 3.56, zc + 0.30, Math.PI / 2); view.userData.noNav = view.userData.shell = true;
  const bar = (d, hh, ww, x, y, z) => box(d, hh, ww, white, x, y, z);
  [W.z0 + 0.03, W.z1 - 0.03, zc].forEach(z => bar(0.07, h, 0.06, -4.30, yc, z)); [W.y0 + 0.03, W.y1 - 0.03].forEach(y => bar(0.07, 0.06, w, -4.30, y, zc));
  [-1, 1].forEach(s => { const c = zc + s * w / 4, q = w / 2 - 0.09; [c - q / 2 + 0.012, c + q / 2 - 0.012].forEach(z => bar(0.045, h - 0.12, 0.024, -4.275, yc, z)); [W.y0 + 0.072, W.y1 - 0.072].forEach(y => bar(0.045, 0.024, q, -4.275, y, c)); });   // the two casements
  box(0.02, 0.10, 0.02, C.steel, -4.245, yc - 0.1, zc + 0.05, null, { metalness: 0.9, roughness: 0.25 }); box(0.05, 0.02, 0.02, C.steel, -4.235, yc - 0.06, zc + 0.05, null, { metalness: 0.9, roughness: 0.25 });
  box(0.30, 0.035, w + 0.14, white, -4.17, W.y0 - 0.012, zc);
  [[W.z0 - 0.035, W.z0 - 0.0], [W.z1, W.z1 + 0.035]].forEach(([a, b]) => box(0.022, h + 0.10, 0.07, white, -4.192, yc + 0.012, (a + b) / 2)); box(0.022, 0.07, w + 0.14, white, -4.192, W.y1 + 0.035, zc);
  const pane = box(0.006, h - 0.1, w - 0.1, new THREE.MeshStandardMaterial({ color: 0xdfeef2, roughness: 0.03, transparent: true, opacity: 0.06, depthWrite: false }), -4.29, yc, zc); pane.castShadow = pane.receiveShadow = false;
}
const winGlow = new THREE.PointLight(0xcfe6ff, 0.35, 3, 2); winGlow.position.set(-3.5, 3.4, 1.75); scene.add(winGlow);
// plumbed eyewash: supply pipe, arm, bowl, two spray heads with caps, push flag, drain
(function () {
  const EZ = -0.5, BXW = -3.82, BY = 1.42, chrome = { metalness: 0.8, roughness: 0.25 };
  cyl(0.025, 0.025, BY - 0.05, C.steel, -4.12, (BY - 0.05) / 2, EZ - 0.12, null, 10, chrome);
  const arm = cyl(0.025, 0.025, 0.3, C.steel, -3.97, BY - 0.07, EZ - 0.12, null, 10, chrome); arm.rotation.z = Math.PI / 2;
  cyl(0.025, 0.025, 0.12, C.steel, BXW, BY - 0.07, EZ - 0.06, null, 10, chrome).rotation.x = Math.PI / 2;
  cyl(0.2, 0.11, 0.11, C.yellow, BXW, BY, EZ, null, 32, { roughness: 0.4 });
  cyl(0.17, 0.17, 0.01, 0xd9a91f, BXW, BY + 0.058, EZ, null, 32);
  [-0.07, 0.07].forEach(dz => {
    cyl(0.022, 0.022, 0.09, C.steel, BXW, BY + 0.08, EZ + dz, null, 10, chrome);
    cyl(0.034, 0.034, 0.025, 0x1f9a4f, BXW, BY + 0.135, EZ + dz, null, 14);
  });
  const flag = box(0.03, 0.12, 0.16, C.yellow, BXW + 0.24, BY - 0.02, EZ, null); flag.rotation.z = -0.25;
  cyl(0.01, 0.01, 0.22, C.steel, BXW + 0.13, BY - 0.04, EZ, null, 8, chrome).rotation.z = Math.PI / 2;
  cyl(0.03, 0.03, BY - 0.06, C.steel, BXW, (BY - 0.06) / 2, EZ, null, 10, chrome);
  box(0.5, 0.004, 0.5, 0x1f9a4f, BXW + 0.05, 0.013, EZ).castShadow = false;
})();
// fire extinguisher + sign on the left wall
(function () {
  const fz = 3.75, fxw = -4.06;
  box(0.04, 0.14, 0.12, C.metal, -4.17, 1.42, fz);
  turned([[0, 0], [0.078, 0], [0.088, 0.008], [0.09, 0.02], [0.09, 0.50], [0.086, 0.54], [0.070, 0.575], [0.045, 0.60], [0.028, 0.61], [0.028, 0.64], [0, 0.64]], mat(0xc0161c, { roughness: 0.18 }), fxw, 0.845, fz, null, 36);
  { const t = tex((g, w, h) => { g.fillStyle = "#f4f4ef"; g.fillRect(0, 0, w, h); g.fillStyle = "#c0161c"; g.fillRect(0, 0, w, 44); g.fillStyle = "#fff"; g.font = "700 28px sans-serif"; g.textAlign = "center"; g.fillText("ABC", w / 2, 32); g.fillStyle = "#20262a"; for (let i = 0; i < 3; i++) { g.strokeStyle = "#20262a"; g.lineWidth = 3; g.strokeRect(16 + i * 78, 60, 66, 60); g.beginPath(); g.arc(49 + i * 78, 90, 16, 0, 7); g.stroke(); } for (let i = 0; i < 6; i++) g.fillRect(16, 138 + i * 16, 150 + (i * 37) % 70, 5); }, 256, 256), l = new THREE.Mesh(new THREE.CylinderGeometry(0.0908, 0.0908, 0.22, 20, 1, true, Math.PI / 2 - 1.1, 2.2), mat(0xffffff, { roughness: 0.5 })); l.material.map = t; l.position.set(fxw, 1.14, fz); lab.add(l); }
  cyl(0.020, 0.020, 0.012, 0xf4f4ef, fxw + 0.03, 1.475, fz + 0.012, null, 16).rotation.z = Math.PI / 2;
  cyl(0.025, 0.025, 0.08, 0x222222, fxw, 1.49, fz, null, 10);
  box(0.16, 0.025, 0.04, 0x222222, fxw + 0.04, 1.53, fz);
  const hosePts = [new THREE.Vector3(fxw + 0.02, 1.48, fz + 0.03), new THREE.Vector3(fxw + 0.1, 1.3, fz + 0.09), new THREE.Vector3(fxw + 0.1, 0.95, fz + 0.09)];
  const hm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hosePts), 20, 0.012, 6, false), mat(0x222222)); lab.add(hm);
  const fsTex = tex((g, w, h) => { g.fillStyle = "#c8262b"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.font = "bold 13px sans-serif"; g.textAlign = "center"; g.fillText("FIRE", w / 2, h * 0.45); g.fillText("EXTINGUISHER", w / 2, h * 0.78); }, 128, 64);
  plane(0.36, 0.18, new THREE.MeshBasicMaterial({ map: fsTex }), -4.19, 1.95, fz, Math.PI / 2);
})();
// yellow floor marking in front of the instrument bench
box(0.07, 0.006, 2.8, C.yellow, -2.72, 0.014, 1.45).castShadow = false;
box(1.45, 0.006, 0.07, C.yellow, -3.42, 0.014, 0.08).castShadow = false;

// soft drop shadow beneath the diorama
const dropTex = tex((g, w, h) => {
  g.shadowColor = "rgba(16,26,34,0.55)"; g.shadowBlur = 70; g.shadowOffsetX = w;
  g.fillStyle = "#000"; g.fillRect(-w + 110, 110, w - 220, h - 220);
}, 512, 512);
const dropMat = new THREE.MeshBasicMaterial({ map: dropTex, transparent: true, depthWrite: false, opacity: 0.8 });
function dropShadow(parent, y) { const sz = 12.5 * ROOMSZ / 8.4, m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), dropMat); m.rotation.x = -Math.PI / 2; m.position.set(ROOMMID + 0.25, y, ROOMMID + 0.25); m.renderOrder = -1; m.userData.noNav = m.userData.noSample = true; parent.add(m); return m; }
dropShadow(lab, -0.7);

// a wall clock that keeps the visitor's local time
const clocks = [];
let basementClock = null;
function wallClock(parent, x, y, z, r) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const face = cyl(r, r, 0.03, 0xf6f7f5, 0, 0, 0, g, 48, { roughness: 0.4 }); face.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 8, 56), mat(0x2b3136, { roughness: 0.4 })); rim.position.z = 0.012; g.add(rim);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, t = box(i % 3 ? 0.008 : 0.014, r * (i % 3 ? 0.1 : 0.16), 0.004, 0x2b3136, Math.sin(a) * r * 0.8, Math.cos(a) * r * 0.8, 0.017, g); t.rotation.z = -a; t.castShadow = false; }
  const hand = (len, w, c, z) => { const p = new THREE.Group(); p.position.z = z; g.add(p); const b = box(w, len, 0.004, c, 0, len * 0.4, 0, p); b.castShadow = false; return p; };
  const c = { h: hand(r * 0.5, 0.016, 0x1f2428, 0.02), m: hand(r * 0.74, 0.011, 0x1f2428, 0.024), s: hand(r * 0.82, 0.005, 0xd23c3c, 0.028) };
  const hub = cyl(0.012, 0.012, 0.01, 0xd23c3c, 0, 0, 0.032, g, 12); hub.rotation.x = Math.PI / 2;
  clocks.push(c); return c;
}
function updateClocks() {
  const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  clocks.forEach(c => { c.s.rotation.z = -Math.floor(s) / 60 * Math.PI * 2; c.m.rotation.z = -m / 60 * Math.PI * 2; c.h.rotation.z = -h / 12 * Math.PI * 2; });
}
wallClock(lab, 0.2, 3.7, -4.16, 0.26);

/* ---------- Furniture the benches share: stools, and doors and drawers for the cabinets ---------- */
// a lab stool: a padded seat, a gas lift, a foot ring, and five legs on glides
function labStool(x, z, r, turn) {
  const steel = { metalness: 0.85, roughness: 0.22 }, pad = mat(0x23282c, { roughness: 0.62 });
  turned([[0, 0.865], [r * 0.93, 0.865], [r * 0.99, 0.875], [r, 0.895], [r * 0.985, 0.925], [r * 0.93, 0.943], [r * 0.80, 0.948], [0, 0.942]], pad, x, 0, z, null, 40);
  turned([[0, 0.835], [r * 0.60, 0.838], [r * 0.80, 0.852], [r * 0.80, 0.866]], mat(0x3a4248, { roughness: 0.5 }), x, 0, z, null, 28);
  cyl(0.017, 0.017, 0.34, C.steel, x, 0.68, z, null, 14, steel); turned([[0.0, 0.06], [0.040, 0.06], [0.034, 0.10], [0.028, 0.14], [0.028, 0.53], [0.022, 0.55], [0, 0.55]], mat(0x2b3136, { roughness: 0.4, metalness: 0.3 }), x, 0, z, null, 20);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, 0.0095, LIGHT ? 6 : 10, LIGHT ? 24 : 48), mat(C.steel, steel)); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.36, z); ring.castShadow = true; lab.add(ring);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, sp = cyl(0.006, 0.006, r * 0.80, C.steel, x + Math.cos(a) * r * 0.41, 0.36, z + Math.sin(a) * r * 0.41, null, 8, steel); sp.rotation.set(0, -a, Math.PI / 2, "YXZ"); }
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4 + (turn || 0), L = r * 1.06, leg = box(L, 0.022, 0.034, C.steel, x + Math.cos(a) * L / 2, 0.062, z + Math.sin(a) * L / 2, null, steel); leg.rotation.set(0, -a, -0.10, "YXZ"); cyl(0.017, 0.020, 0.036, 0x15181a, x + Math.cos(a) * L * 0.96, 0.018, z + Math.sin(a) * L * 0.96, null, 14, { roughness: 0.7 }); }
}
// a run of cabinet fronts along x, facing +z (or -z): a drawer over a door in each bay, with a bar handle on each
function caseFronts(x0, x1, z, face, y0, y1, bays, parent) {
  const front = mat(C.cab, { roughness: 0.38 }), bar = mat(C.steel, { metalness: 0.9, roughness: 0.22 }), w = (x1 - x0) / bays, dh = (y1 - y0) * 0.21, g = 0.007;
  const handle = (x, y, len, up) => { const zz = z + face * 0.045, c = cyl(0.0065, 0.0065, len, bar, x, y, zz, parent, 10); if (!up) c.rotation.z = Math.PI / 2; [-1, 1].forEach(s => { const p = cyl(0.0045, 0.0045, 0.032, bar, x + (up ? 0 : s * len * 0.38), y + (up ? s * len * 0.38 : 0), z + face * 0.030, parent, 8); p.rotation.x = Math.PI / 2; }); };
  for (let i = 0; i < bays; i++) {
    const x = x0 + (i + 0.5) * w; box(w - g, dh - g, 0.018, front, x, y1 - dh / 2, z + face * 0.009, parent); box(w - g, y1 - y0 - dh - g, 0.018, front, x, y0 + (y1 - y0 - dh) / 2, z + face * 0.009, parent);
    handle(x, y1 - dh / 2, Math.min(0.2, w * 0.4), false); handle(x + (i % 2 ? -1 : 1) * (w / 2 - 0.055), y1 - dh - 0.17, 0.18, true);
  }
}

/* ---------- Exit door: back wall, past the robot dock. Opens onto the campus. ---------- */
const gDoor = hotGroup("exit", "Exit", new THREE.Vector3(DOOR.x, 2.95, -4.05));
// what you see through the open door: sky, distant trees, lawn and the path
const outTex = tex((g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.55); sky.addColorStop(0, "#7fb3e6"); sky.addColorStop(1, "#d9ecf7"); g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.55);
  g.fillStyle = "#5f8f63"; for (let x = -10; x < w + 20; x += 18) { g.beginPath(); g.arc(x, h * 0.53, 14 + (x * 7) % 9, Math.PI, 0); g.fill(); }
  const grass = g.createLinearGradient(0, h * 0.53, 0, h); grass.addColorStop(0, "#8dbb6a"); grass.addColorStop(1, "#6e9f52"); g.fillStyle = grass; g.fillRect(0, h * 0.53, w, h);
  g.fillStyle = "#cfcac0"; g.beginPath(); g.moveTo(w * 0.42, h * 0.56); g.lineTo(w * 0.58, h * 0.56); g.lineTo(w * 0.95, h); g.lineTo(w * 0.05, h); g.closePath(); g.fill();
}, 128, 256);
plane(DOOR.w + 0.2, DOOR.h + 0.1, new THREE.MeshBasicMaterial({ map: outTex }), DOOR.x, DOOR.h / 2, -4.62, 0, gDoor);
const doorFrame = mat(0xe9edee, { roughness: 0.4 });
[-1, 1].forEach(sd => box(0.08, DOOR.h + 0.08, 0.07, doorFrame, DOOR.x + sd * (DOOR.w / 2 + 0.04), (DOOR.h + 0.08) / 2, -4.165, gDoor));
box(DOOR.w + 0.16, 0.08, 0.07, doorFrame, DOOR.x, DOOR.h + 0.04, -4.165, gDoor);
// the leaf hangs on a pivot at its hinge edge and swings outward
const doorPivot = new THREE.Group(); doorPivot.position.set(DOOR.x - DOOR.w / 2 + 0.01, 0, -4.23); gDoor.add(doorPivot);
const DW = DOOR.w - 0.03, leafMat = mat(0x5f7f96, { roughness: 0.45 });
box(DW, DOOR.h - 0.02, 0.045, leafMat, DW / 2, (DOOR.h - 0.02) / 2 + 0.005, 0, doorPivot);
const vision = new THREE.MeshStandardMaterial({ color: 0x9fc4dd, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.55 });
[0.026, -0.026].forEach(dz => box(0.24, 0.62, 0.004, vision, DW * 0.68, 1.55, dz, doorPivot).castShadow = false);
box(DW - 0.12, 0.05, 0.06, C.steel, DW / 2 + 0.02, 1.02, 0.05, doorPivot, { metalness: 0.7, roughness: 0.3 });          // push bar
[0.08, DW - 0.06].forEach(x => box(0.05, 0.1, 0.064, 0x9aa4a9, x, 1.02, 0.045, doorPivot, { metalness: 0.6 }));
box(DW - 0.04, 0.22, 0.006, C.steel, DW / 2, 0.12, 0.026, doorPivot, { metalness: 0.75, roughness: 0.3 });              // kick plate
box(0.36, 0.05, 0.05, 0x8a959b, 0.3, DOOR.h - 0.12, 0.05, doorPivot, { metalness: 0.5 });                              // closer
// EXIT sign
const exitTex = tex((g, w, h) => { g.fillStyle = "#f7faf8"; g.fillRect(0, 0, w, h); g.fillStyle = "#13a04a"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.fillText("EXIT", w / 2, h * 0.72); }, 192, 72);
box(0.5, 0.2, 0.07, 0xf2f4f3, DOOR.x, DOOR.h + 0.32, -4.15, gDoor);
plane(0.46, 0.17, new THREE.MeshBasicMaterial({ map: exitTex }), DOOR.x, DOOR.h + 0.32, -4.11, 0, gDoor);
let doorOpen = 0, doorGoal = 0;
function updateDoor(dt) {
  if (Math.abs(doorGoal - doorOpen) < 1e-3) return;
  doorOpen += Math.sign(doorGoal - doorOpen) * Math.min(Math.abs(doorGoal - doorOpen), dt * 1.6);
  const e = doorOpen * doorOpen * (3 - 2 * doorOpen); doorPivot.rotation.y = e * 1.5;
}

/* ---------- The lab's name on the wall: letters standing off it, lit from behind ---------- */
const haloMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x000000 });
{
  // each letter as strokes on a grid 1 high: runs of points, with curves already worked into points
  const arc = (cx, cy, rx, ry, a0, a1) => Array.from({ length: 17 }, (_, i) => { const a = (a0 + (a1 - a0) * i / 16) * Math.PI / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const F = {
    K: [0.62, [[0, 0], [0, 1]], [[0.60, 1], [0.03, 0.46]], [[0.20, 0.60], [0.62, 0]]], O: [0.92, [...arc(0.46, 0.5, 0.46, 0.5, 90, 450)]], G: [0.90, [...arc(0.46, 0.5, 0.46, 0.5, 48, 360), [0.55, 0.5]]],
    A: [0.78, [[0, 0], [0.39, 1], [0.78, 0]], [[0.13, 0.31], [0.65, 0.31]]], S: [0.62, [...arc(0.31, 0.75, 0.29, 0.25, 40, 270), ...arc(0.31, 0.25, 0.31, 0.25, 90, -140).slice(1)]],
    N: [0.72, [[0, 0], [0, 1], [0.72, 0], [0.72, 1]]], L: [0.52, [[0, 1], [0, 0], [0.52, 0]]], B: [0.62, [[0, 0], [0, 1], [0.32, 1], ...arc(0.32, 0.765, 0.24, 0.235, 90, -90), [0, 0.53]], [[0.30, 0.53], ...arc(0.34, 0.265, 0.27, 0.265, 90, -90), [0, 0]]], " ": [0.42],
  };
  const text = "KOGASON LAB", H = 0.235, T = 0.046, gap = 0.34, parts = [], runs = []; let x = 0;
  [...text].forEach(ch => { const [w, ...st] = F[ch]; st.forEach(p => runs.push(p.map(([u, v]) => [(x + u) * H, v * H]))); x += w + gap; }); const W = (x - gap) * H;
  // a stroke's outline: its two sides, with mitred corners and square ends
  runs.forEach(p => {
    const n = p.length, L = [], R = [], d = i => { const a = p[Math.max(0, i)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, loop = Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 1e-6;
    for (let i = 0; i < n; i++) { const a = i ? d(i - 1) : loop ? d(n - 2) : d(0), b = i < n - 1 ? d(i) : loop ? d(0) : a, mx = -(a[1] + b[1]), my = a[0] + b[0], m = Math.hypot(mx, my) || 1, k = T / 2 / Math.max(0.55, (-a[1] * mx + a[0] * my) / m); L.push([p[i][0] + mx / m * k, p[i][1] + my / m * k]); R.push([p[i][0] - mx / m * k, p[i][1] - my / m * k]); }
    const V2 = q => q.map(v => new THREE.Vector2(v[0], v[1])); let sh; if (loop) { sh = new THREE.Shape(V2(R)); sh.holes.push(new THREE.Path(V2(L))); } else sh = new THREE.Shape(V2([...L, ...R.reverse()]));
    parts.push(new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: !LIGHT, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2, curveSegments: 4 }));
  });
  const g = new THREE.Group(); g.position.set(-4.2, 3.48, -0.98); g.rotation.y = Math.PI / 2; lab.add(g);
  const m = new THREE.Mesh(mergeGeos(parts), mat(0x2c3a44, { roughness: 0.28, metalness: 0.75 })); m.position.set(-W / 2, 0, 0.034); m.castShadow = true; m.userData.shell = true; g.add(m);
  // the glow on the wall behind them: the same strokes, blurred
  const q = LIGHT ? 1 : 2, pad = 0.42, cw = Math.round((W + pad * 2) * 180 * q), ch = Math.round((H + pad * 2) * 180 * q);
  haloMat.map = tex((c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); const S = w / (W + pad * 2); c.lineCap = "round"; c.lineJoin = "round"; [[0.075, 34, 0.55], [0.06, 12, 0.75], [0.05, 5, 0.9]].forEach(([lw, bl, al]) => { c.save(); c.shadowColor = `rgba(255,255,255,${al})`; c.shadowBlur = bl * q; c.shadowOffsetX = w * 2; c.strokeStyle = "#fff"; c.lineWidth = lw * S; runs.forEach(p => { c.beginPath(); p.forEach(([u, v], i) => c[i ? "lineTo" : "moveTo"]((u + pad) * S - w * 2, h - (v + pad) * S)); c.stroke(); }); c.restore(); }); }, cw, ch);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(W + pad * 2, H + pad * 2), haloMat); halo.position.set(0, H / 2, 0.004); halo.renderOrder = 1; halo.userData.noSample = true; g.add(halo);
}
// slim strips of light along the foot of the benches and the fume hood
KICKS.forEach(([x0, z0, x1, z1, nx, nz]) => { const L = Math.hypot(x1 - x0, z1 - z0), m = box(nx ? 0.012 : L - 0.06, 0.012, nx ? L - 0.06 : 0.012, coveMat, (x0 + x1) / 2 + nx * 0.004, 0.055, (z0 + z1) / 2 + nz * 0.004); m.castShadow = m.receiveShadow = false; m.userData.shell = m.userData.noNav = true; });
// the fixtures themselves, from day (0) to night (1)
function labFixture(k) {
  coveMat.color.setRGB(1.0, 0.86, 0.66).lerp(_fixCol.setRGB(0.34, 0.80, 1.0), k); haloMat.color.setRGB(0.16, 0.13, 0.09).lerp(_fixCol.setRGB(0.55, 0.95, 1.0), k);
  winView.color.setScalar(1.25 - 0.25 * k);
}
const _fixCol = new THREE.Color();
