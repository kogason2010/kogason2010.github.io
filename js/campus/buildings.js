/* js/campus/buildings.js — Where the campus's buildings stand, what they have in common (steps, planted beds, what the robot
   bumps into and lands on), and the café. How each one looks is in its own file: library-front.js, nca-front.js,
   math-front.js and lab-front.js, all built with js/campus/masonry.js.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// What every building has. door: which side its entrance is on; doorZ slides it along to meet its path; beds: how far from the
// door the planting starts; trim: its steps' stone; high: how high its roof goes, roofAt(x, z): its roof's height at a point
function plot({ x, z, w, d, name, door, doorX, doorZ, beds, trim, high, roofAt, core }) {
  wbox(w - 0.62, core, d - 0.62, 0x15110d, x, core / 2, z, { roughness: 1 });   // dark inside, behind the glass and the doors
  const s = { n: [0, -d / 2, Math.PI], s: [0, d / 2, 0], e: [w / 2, 0, Math.PI / 2], w: [-w / 2, 0, -Math.PI / 2] }[door];
  const ex = doorX != null ? doorX : x + s[0], ez = doorZ != null ? doorZ : z + s[1], ry = s[2], fx = Math.sin(ry), fz = Math.cos(ry);
  // a landing at door height and two steps down to the path, with a low wall either side
  const ent = new THREE.Group(), LH = 0.42; ent.position.set(ex, 0, ez); ent.rotation.y = ry; world.add(ent);
  box(4.2, LH, 1.1, trim, 0, LH / 2, 0.67, ent); box(4.2, LH * 2 / 3, 0.38, trim, 0, LH / 3, 1.41, ent); box(4.2, LH / 3, 0.38, trim, 0, LH / 6, 1.79, ent);
  [-2.16, 2.16].forEach(dx => box(0.14, LH + 0.08, 1.88, trim, dx, (LH + 0.08) / 2, 1.06, ent));
  // planted beds either side of the steps, to near each corner
  const along = (px, pz) => (px - ex) * Math.cos(ry) - (pz - ez) * Math.sin(ry);
  const ends = door === "s" || door === "n" ? [along(x - w / 2, ez), along(x + w / 2, ez)] : [along(ex, z - d / 2), along(ex, z + d / 2)];
  entranceBeds(ex, ez, ry, beds || 2.5, -Math.min(...ends) - 0.6, Math.max(...ends) - 0.6);
  CAMPUS.boxes.push([x - w / 2 - 0.2, z - d / 2 - 0.2, x + w / 2 + 0.2, z + d / 2 + 0.2, "building", high, roofAt]);
  CAMPUS.steps.push({ x: ex, z: ez, ry });   // the robots and the vacuum climb these
  [-2.16, 2.16].forEach(dx => {   // the low walls are solid
    const a = [ex + (dx - 0.07) * Math.cos(ry) + 0.12 * Math.sin(ry), ez - (dx - 0.07) * Math.sin(ry) + 0.12 * Math.cos(ry)], b = [ex + (dx + 0.07) * Math.cos(ry) + 2.0 * Math.sin(ry), ez - (dx + 0.07) * Math.sin(ry) + 2.0 * Math.cos(ry)];
    CAMPUS.boxes.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), "wall", 0.5]);
  });
  CAMPUS.bldg.push({ x, z, w, d, name, door: [ex + fx * 0.6, ez + fz * 0.6] });
}

function buildBuildings() {
  FX.ivy = new THREE.Group(); world.add(FX.ivy);
  // (in this order: the planting beside each door draws from one stream of random numbers)
  plot({ x: LABB.x, z: LABB.z, w: LABB.w, d: LABB.d, name: "Kogason Lab", door: "s", trim: aged("trim"), high: 11.8, roofAt: labRoofAt, core: 6.6 });
  plot({ x: NCA.x, z: NCA.z, w: NCA.w, d: NCA.d, name: "NCA", door: "w", doorZ: 0, trim: aged("dressed"), high: 15, roofAt: ncaRoofAt, core: 8.4 });
  plot({ x: MATHB.x, z: MATHB.z, w: MATHB.w, d: MATHB.d, name: "Mathematics", door: "e", doorZ: 0, trim: aged("dressed"), high: 10.6, roofAt: () => MATHB.top + 0.08, core: 9.5 });
  CAMPUS.boxes.push([MATHB.x - MATHB.half, MATHB.z - MATHB.long, MATHB.x + MATHB.half, MATHB.z + MATHB.long, "building", MATHB.ridge, mathRoofAt]);   // its roof light stands on the roof
  plot({ x: LIBR.x, z: LIBR.z, w: LIBR.w, d: LIBR.d, name: "Library", door: "n", beds: 7.4, trim: aged("trim", null, LIBR_PLACE), high: 12.8, roofAt: libraryRoofAt, core: 9.4 });
  buildLabFront(); buildNcaFront(); buildMathFront(); buildLibraryFront();
}

// Retention Time, the campus coffee shop: old brick under a tiled roof, a green timber shopfront with steel-framed glass, a room you can
// see into (espresso machine, grinders, menu boards, a pastry case, pendant lights, a window bar), an awning, and a
// terrace with bistro tables, parasols, planters, an A-board and string lights. At night the room glows (FX.windowMats).
function buildCafe() {
  const X0 = -20.5, X1 = -13.5, CX = -17, ZB = -14.5, ZF = -9.5, H = 3.6;
  const green = mat(0x1f3d33, { roughness: 0.55 }), steel = mat(0x1d2124, { roughness: 0.4, metalness: 0.6 }), brass = mat(0xc9a14a, { roughness: 0.3, metalness: 0.9 });
  const oak = mat(0x5e3b22, { roughness: 0.55 }), marble = mat(0xeeeae4, { roughness: 0.25 }), cream = mat(0xf3ede0, { roughness: 0.7 });
  const lit = (map, color) => { const m = new THREE.MeshStandardMaterial({ map, color: color || 0xffffff, emissiveMap: map, emissive: 0x000000, roughness: 0.8 }); FX.windowMats.push(m); return m; };
  // shell: brick sides and back (exposed inside too), stones up the corners and round the foot, ivy, and a hipped roof of clay
  // tiles with the roaster's flue in a brick chimney
  const K = mason({ x: CX, z: -12, w: 7, d: 5, tall: 6.5, seed: 1901, trim: "trim", place: { id: "cafe", eave: 3.7 } }), brickM = K.of("brick");
  wbox(0.22, H, 5, brickM, X0 + 0.11, H / 2, (ZB + ZF) / 2); wbox(0.22, H, 5, brickM, X1 - 0.11, H / 2, (ZB + ZF) / 2); wbox(7, H, 0.22, brickM, CX, H / 2, ZB + 0.11);
  { K.foot(side => side === "s", 0.6);
    [X0, X1].forEach(x => { for (let i = 0; i < 6; i++) { const a = i % 2, sx = Math.sign(x - CX); K.lay("dressed", { x: x - sx * (a ? 0.32 : 0.15), y: 0.85 + i * 0.5, z: ZB + (a ? 0.15 : 0.32) - 0.06, sx: a ? 0.8 : 0.46, sy: 0.485, sz: a ? 0.46 : 0.8, c: K.tone(0.12) }); K.lay("dressed", { x: x - sx * 0.02, y: 0.85 + i * 0.5, z: ZF - (a ? 0.36 : 0.22), sx: 0.32, sy: 0.485, sz: a ? 0.7 : 0.42, c: K.tone(0.12) }); } });
    [["e", 0.2], ["w", -0.2]].forEach(([side, x]) => { const F = K.face(side); K.on(F, "dressed", x, 3.42, 0.02, 4.4, 0.16, 0.16, 0, 0.04); });
    const ey = H + 0.12, over = 0.45, run = 2.5 + over, rise = 1.95, hx = 3.5 + over, sl = Math.hypot(run, rise), rows = 9, exp = sl / rows, up = (dx, dz) => V(dx * run / sl, rise / sl, dz * run / sl);
    wbox(7.3, 0.14, 5.3, K.beamM, CX, H + 0.06, -12);
    K.slope("clay", V(CX, ey, -12 - run), V(-1, 0, 0), up(0, 1), rows, exp, t => hx - t * run); K.slope("clay", V(CX, ey, -12 + run), V(1, 0, 0), up(0, -1), rows, exp, t => hx - t * run);
    K.slope("clay", V(CX - hx, ey, -12), V(0, 0, 1), up(1, 0), rows, exp, t => run - t * run); K.slope("clay", V(CX + hx, ey, -12), V(0, 0, -1), up(-1, 0), rows, exp, t => run - t * run);
    const r = 1.0, v = [[CX - hx, ey - 0.02, -12 - run], [CX + hx, ey - 0.02, -12 - run], [CX + hx, ey - 0.02, -12 + run], [CX - hx, ey - 0.02, -12 + run], [CX - r, ey + rise - 0.03, -12], [CX + r, ey + rise - 0.03, -12]];
    K.boards(v, [[0, 4, 1], [1, 4, 5], [2, 5, 4], [2, 4, 3], [3, 4, 0], [1, 5, 2]]); const ra = V(CX - r, ey + rise, -12), rb = V(CX + r, ey + rise, -12);
    K.ridge("clay", ra, rb); [[-hx, -run, ra], [-hx, run, ra], [hx, -run, rb], [hx, run, rb]].forEach(([dx, dz, t]) => K.ridge("clay", V(CX + dx, ey + 0.02, -12 + dz), t));
    K.rafters(K.face("s"), H + 0.02, -3.7, 3.7, 0.22, 0.42); K.rafters(K.face("e"), H + 0.02, -2.6, 2.6, 0.22, 0.42); K.rafters(K.face("w"), H + 0.02, -2.6, 2.6, 0.22, 0.42);
    K.chimney(brickM, CX - 2.2, -13.3, 0.85, 0.7, 3.8, 6.3, 2, "x");
    K.ivy(K.face("e"), [[1.6, 1.3, 3.9], [-1.4, 0.7, 2.4]], 3600, [], 3.5); K.ivy(K.face("w"), [[-1.5, 1.2, 3.7]], 2200, [], 3.5); K.ivy(K.face("n"), [[-2.4, 1.6, 3.9], [2, 1.0, 2.6]], 3000, [], 3.5);
    K.finish(aged("blocks", null, { id: "cafe", eave: 99 })); }
  // the room: plank floor, white tiles behind the counter, dark green paint above, a ceiling (all lit from inside at night)
  const planks = ctex(512, 256, (g, w, h) => { for (let i = 0; i < 16; i++) { const v = 100 + Math.random() * 40 | 0; g.fillStyle = `rgb(${v + 40},${v},${v - 40})`; g.fillRect(0, i * h / 16, w, h / 16 - 1); g.fillStyle = "rgba(40,24,12,0.5)"; g.fillRect(Math.random() * w, i * h / 16, 2, h / 16); } });
  planks.repeat.set(2, 2);
  const tiles = ctex(256, 256, (g, w) => { g.fillStyle = "#cfd2cf"; g.fillRect(0, 0, w, w); for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { g.fillStyle = "#f6f6f2"; g.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } });
  tiles.repeat.set(6, 1.2);
  const paint = ctex(64, 64, g => { g.fillStyle = "#264a3d"; g.fillRect(0, 0, 64, 64); });
  box(6.56, 0.06, 4.6, lit(planks), CX, 0.03, (ZB + ZF) / 2 + 0.1, world);
  box(6.56, 1.3, 0.04, lit(tiles), CX, 0.7, ZB + 0.24, world); box(6.56, H - 1.4, 0.04, lit(paint), CX, 1.35 + (H - 1.4) / 2, ZB + 0.24, world);
  box(6.56, 0.04, 4.6, lit(ctex(64, 64, g => { g.fillStyle = "#e9e2d4"; g.fillRect(0, 0, 64, 64); })), CX, H - 0.04, (ZB + ZF) / 2 + 0.1, world);
  // the menu: three chalkboards over the back counter
  const MENU = [["ESPRESSO", [["Espresso", "3.0"], ["Cortado", "3.8"], ["Flat white", "4.2"], ["Latte", "4.5"]]], ["BREWED", [["Pour over", "4.0"], ["Cold brew", "4.5"], ["Batch", "2.8"], ["Tea", "3.0"]]], ["BAKED", [["Croissant", "3.5"], ["Pain au choc.", "3.9"], ["Banana bread", "3.2"], ["Cookie", "2.5"]]]];
  MENU.forEach(([title, rows], i) => {
    const t = ctex(256, 320, (g, w, h) => {
      g.fillStyle = "#1d2321"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b08a52"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = "#f2efe6"; g.textAlign = "center"; g.font = "700 34px Georgia, serif"; g.fillText(title, w / 2, 58);
      g.font = "400 22px Georgia, serif"; rows.forEach(([n, p], k) => { g.textAlign = "left"; g.fillText(n, 24, 112 + k * 50); g.textAlign = "right"; g.fillText(p, w - 24, 112 + k * 50); });
    });
    box(1.15, 1.42, 0.05, lit(t), CX - 1.9 + i * 1.9, 2.55, ZB + 0.28, world);
  });
  // the back counter: espresso machine with three group heads, two grinders, stacked cups
  box(6.2, 0.9, 0.6, oak, CX, 0.45, ZB + 0.6, world); box(6.3, 0.05, 0.66, marble, CX, 0.925, ZB + 0.6, world);
  box(1.1, 0.5, 0.52, mat(0xbfc6ca, { metalness: 0.85, roughness: 0.25 }), CX - 0.3, 1.2, ZB + 0.6, world); box(1.12, 0.08, 0.54, steel, CX - 0.3, 1.49, ZB + 0.6, world);
  [-0.65, -0.3, 0.05].forEach(dx => { cyl(0.045, 0.045, 0.08, steel, CX + dx, 1.07, ZB + 0.9, world, 12); const h = box(0.03, 0.03, 0.2, mat(0x111111), CX + dx, 1.03, ZB + 1.02, world); h.rotation.x = 0.15; });
  for (let k = 0; k < 8; k++) cyl(0.04, 0.032, 0.06, cream, CX - 0.6 + (k % 4) * 0.12, 1.56 + Math.floor(k / 4) * 0.065, ZB + 0.55, world, 12);
  [CX + 0.9, CX + 1.35].forEach(gx => { box(0.22, 0.35, 0.28, steel, gx, 1.12, ZB + 0.62, world); const hop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.05, 0.26, 16), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.4, transparent: true, opacity: 0.85 })); hop.position.set(gx, 1.43, ZB + 0.62); world.add(hop); });
  // the front counter with a pastry case and a till
  box(3.6, 1.0, 0.6, oak, CX - 0.4, 0.5, -12.1, world); box(3.7, 0.05, 0.7, marble, CX - 0.4, 1.025, -12.1, world);
  for (let i = 0; i < 18; i++) box(0.05, 0.9, 0.02, mat(0x6e4a2e, { roughness: 0.6 }), CX - 2.1 + i * 0.2, 0.47, -11.79, world);   // slatted front
  const caseG = new THREE.MeshStandardMaterial({ color: 0xe8f4f8, roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false });
  box(1.1, 0.42, 0.55, caseG, CX - 1.55, 1.26, -12.1, world).castShadow = false;
  for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.025, 6, 10, Math.PI), mat(i % 3 ? 0xc98a3c : 0x6b3d1e, { roughness: 0.6 })); p.position.set(CX - 1.95 + (i % 5) * 0.2, 1.08 + Math.floor(i / 5) * 0.18, -12.1); p.rotation.x = -Math.PI / 2; world.add(p); }
  box(0.3, 0.06, 0.25, steel, CX + 0.9, 1.08, -12.15, world); const scr = box(0.26, 0.18, 0.02, lit(ctex(64, 48, g => { g.fillStyle = "#cfe8ff"; g.fillRect(0, 0, 64, 48); })), CX + 0.9, 1.2, -12.2, world); scr.rotation.x = -0.4;
  // pendant lights over the counter (always on: it's open)
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.2, 1.0) });
  [-2.1, -0.9, 0.3, 1.5].forEach(dx => {
    cyl(0.006, 0.006, 0.9, mat(0x111111), CX + dx, H - 0.45, -12.6, world, 4);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.2, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f3d33, roughness: 0.5, side: THREE.DoubleSide })); shade.position.set(CX + dx, H - 0.95, -12.6); world.add(shade);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), bulbM); b.position.set(CX + dx, H - 1.06, -12.6); world.add(b);
  });
  // a bar along the window with stools, and a plant in the corner
  box(2.6, 0.05, 0.36, oak, CX - 1.9, 1.05, ZF - 0.35, world); [-2.9, -1.9, -0.9].forEach(dx => { cyl(0.16, 0.16, 0.05, oak, CX + dx, 0.72, ZF - 0.85, world, 16); cyl(0.025, 0.025, 0.7, steel, CX + dx, 0.36, ZF - 0.85, world, 8); cyl(0.17, 0.17, 0.02, steel, CX + dx, 0.01, ZF - 0.85, world, 16); });
  cyl(0.24, 0.18, 0.45, 0xb9b2a6, X1 - 0.5, 0.22, ZF - 0.6, world, 20); shrubs.push([X1 - 0.5, 0.44, ZF - 0.6, 0.55, "laurel", 0.7]);
  // shopfront: a green stall riser and fascia, steel mullions, glass, and a glazed door with a brass bar and an OPEN sign
  wbox(7, 0.45, 0.16, green, CX, 0.225, ZF); wbox(7.2, 0.72, 0.26, green, CX, H - 0.36, ZF + 0.02);
  const sign = ctex(1024, 128, (g, w, h) => { g.fillStyle = "#1f3d33"; g.fillRect(0, 0, w, h); g.fillStyle = "#e3c27a"; g.textAlign = "center"; g.font = "700 64px Georgia, serif"; g.fillText("RETENTION  TIME", w / 2, 70); g.font = "400 22px Georgia, serif"; g.fillText("COFFEE  ·  TEA  ·  PASTRIES      EST. 2010", w / 2, 108); });
  plane(6.6, 0.62, lit(sign), CX, H - 0.36, ZF + 0.155, 0, world);   // lit at night
  const glassM = new THREE.MeshStandardMaterial({ color: 0xd8e8ee, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.2, depthWrite: false }); glassM.userData.env = 1.4;
  const GY0 = 0.45, GY1 = H - 0.72, DX0 = CX + 0.75, DX1 = CX + 1.85;   // door between DX0 and DX1
  [X0 + 0.25, CX - 1.9, DX0, DX1, X1 - 0.25].forEach(x => wbox(0.07, GY1 - GY0, 0.1, steel, x, (GY0 + GY1) / 2, ZF));
  wbox(7 - 0.4, 0.07, 0.1, steel, CX, GY1 - 0.55, ZF); wbox(7 - 0.4, 0.06, 0.1, steel, CX, GY0 + 0.03, ZF);
  [[X0 + 0.25, CX - 1.9], [CX - 1.9, DX0], [DX1, X1 - 0.25]].forEach(([a, b]) => { const p = plane(b - a - 0.07, GY1 - GY0, glassM, (a + b) / 2, (GY0 + GY1) / 2, ZF, 0, world); p.castShadow = false; p.renderOrder = 2; });
  const door = plane(DX1 - DX0 - 0.16, GY1 - GY0 - 0.1, glassM, (DX0 + DX1) / 2, (GY0 + GY1) / 2 - 0.05, ZF + 0.02, 0, world); door.renderOrder = 2;
  wbox(DX1 - DX0 - 0.1, 0.1, 0.05, green, (DX0 + DX1) / 2, GY0 + 0.1, ZF + 0.03); wbox(0.05, 0.9, 0.05, brass, DX0 + 0.2, 1.15, ZF + 0.08);
  const open = ctex(128, 64, (g, w, h) => { g.fillStyle = "#1d2321"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff6a4a"; g.font = "700 34px sans-serif"; g.textAlign = "center"; g.fillText("OPEN", w / 2, 44); });
  plane(0.34, 0.17, new THREE.MeshBasicMaterial({ map: open }), (DX0 + DX1) / 2, 1.7, ZF + 0.035, 0, world);
  // a hanging blade sign at the corner: a coffee cup
  wbox(0.04, 0.04, 0.7, steel, X1 - 0.12, H - 0.95, ZF + 0.35); 
  const cup = ctex(128, 128, (g, w) => { g.fillStyle = "#1f3d33"; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = "#e3c27a"; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.fillStyle = "#e3c27a"; g.fillRect(36, 52, 44, 34); g.beginPath(); g.arc(84, 66, 10, -1.6, 1.6); g.stroke(); g.fillRect(30, 88, 56, 5); [46, 58, 70].forEach(x => { g.fillRect(x, 32, 3, 14); }); });
  const blade = plane(0.55, 0.55, new THREE.MeshStandardMaterial({ map: cup, roughness: 0.5, side: THREE.DoubleSide }), X1 - 0.12, H - 1.3, ZF + 0.5, Math.PI / 2, world); blade.castShadow = true;
  // the awning: striped canvas sloping out from under the fascia, a scalloped valance, two arms
  const stripes = ctex(512, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f1ead8" : "#24493c"; g.fillRect(i * w / 16, 0, w / 16, h); } });
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.45), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.8, side: THREE.DoubleSide }));
  awn.position.set(CX, H - 0.98, ZF + 0.66); awn.rotation.x = -Math.PI / 2 + 0.38; awn.castShadow = awn.receiveShadow = true; world.add(awn);
  const val = ctex(512, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f1ead8" : "#24493c"; g.fillRect(i * w / 16, 0, w / 16, h * 0.55); g.beginPath(); g.arc((i + 0.5) * w / 16, h * 0.55, w / 32, 0, Math.PI); g.fill(); } });
  const valance = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 0.28), new THREE.MeshStandardMaterial({ map: val, alphaTest: 0.5, roughness: 0.8, side: THREE.DoubleSide }));
  valance.position.set(CX, H - 1.4, ZF + 1.33); valance.castShadow = true; world.add(valance);
  [X0 + 0.4, X1 - 0.4].forEach(x => { const arm = cyl(0.02, 0.02, 1.5, steel, x, H - 1.55, ZF + 0.66, world, 8); arm.rotation.x = Math.PI / 2 - 0.6; });
  // the terrace: paving, bistro tables with chairs, two parasols, planters, an A-board and string lights
  flat(new THREE.PlaneGeometry(11, 6), aged("flag"), -17.5, 0.014, -6.5);
  CAMPUS.boxes.push([X0, ZB, X1, ZF + 0.3, "building", 5.7, (x, z) => H + 0.2 + Math.max(0, Math.min(2.95, 3.95 - Math.abs(x - CX), 2.95 - Math.abs(z + 12))) * 0.66]); CAMPUS.bldg.push({ x: CX, z: -12, w: 7, d: 5, name: "Café" });
  const iron = mat(0x1d2124, { roughness: 0.45, metalness: 0.5 }), cane = mat(0xa8763f, { roughness: 0.7 }), seatM = mat(0x24493c, { roughness: 0.6 });
  function chair(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
    cyl(0.2, 0.2, 0.04, seatM, 0, 0.46, 0, g, 18);
    [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]].forEach(([lx, lz]) => { const l = cyl(0.012, 0.012, 0.46, cane, lx, 0.23, lz, g, 6); l.rotation.set(lz * 0.5, 0, -lx * 0.5); });
    const back = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 6, 16, Math.PI), cane); back.position.set(0, 0.62, -0.16); g.add(back);
    [-0.17, 0.17].forEach(bx => cyl(0.014, 0.014, 0.18, cane, bx, 0.54, -0.16, g, 6));
  }
  [[-19.6, -7.6, true], [-16.8, -6.0, false], [-14.6, -7.9, false], [-21.3, -5.2, true], [-18.6, -4.6, false]].forEach(([tx, tz, shade]) => {
    cyl(0.34, 0.34, 0.03, marble, tx, 0.75, tz, world, 28); cyl(0.03, 0.03, 0.72, iron, tx, 0.37, tz, world, 10); cyl(0.22, 0.25, 0.03, iron, tx, 0.015, tz, world, 20);
    chair(tx - 0.55, tz + 0.15, Math.PI / 2 + 0.2); chair(tx + 0.55, tz - 0.1, -Math.PI / 2 + 0.15);
    if (shade) {
      wcyl(0.025, 0.025, 2.4, steel, tx, 1.2, tz, 8);
      const um = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.45, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xf1ead8, side: THREE.DoubleSide, roughness: 0.8 })); um.position.set(tx, 2.38, tz); um.castShadow = true; world.add(um);
      const edge = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.12, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x24493c, side: THREE.DoubleSide, roughness: 0.8 })); edge.position.set(tx, 2.1, tz); world.add(edge);
    }
    CAMPUS.circles.push([tx, tz, 0.85, "table"]); blobs.push([tx, tz, 2.2, 2.2, 0]);
  });
  [[DX0 - 0.4, ZF + 0.45], [DX1 + 0.4, ZF + 0.45], [-22.5, -4.1], [-12.6, -4.1]].forEach(([px, pz]) => { wbox(0.55, 0.5, 0.55, 0x3a3d3f, px, 0.25, pz, { roughness: 0.8 }); shrubs.push([px, 0.5, pz, 0.5, "box", px]); CAMPUS.circles.push([px, pz, 0.4, "bed"]); });
  // A-board on the paving by the door
  const chalk = ctex(128, 160, (g, w, h) => { g.fillStyle = "#1d2321"; g.fillRect(0, 0, w, h); g.fillStyle = "#f2efe6"; g.textAlign = "center"; g.font = "700 18px Georgia, serif"; g.fillText("TODAY", w / 2, 34); g.font = "400 15px Georgia, serif"; ["cold brew", "oat flat white", "~", "fresh", "croissants"].forEach((t, i) => g.fillText(t, w / 2, 64 + i * 20)); });
  const aG = new THREE.Group(); aG.position.set(DX1 + 1.1, 0, ZF + 1.7); aG.rotation.y = -0.4; world.add(aG);
  [1, -1].forEach(s => { const leaf = new THREE.Group(); leaf.rotation.x = s * 0.18; aG.add(leaf); box(0.5, 0.82, 0.03, oak, 0, 0.41, 0, leaf); plane(0.42, 0.66, new THREE.MeshStandardMaterial({ map: chalk, roughness: 0.9 }), 0, 0.44, s * 0.017, s > 0 ? 0 : Math.PI, leaf); });
  // string lights from the fascia out to two posts at the terrace's edge
  [[-22.7, -3.8], [-12.3, -3.8]].forEach(([px, pz]) => wcyl(0.05, 0.06, 3.2, steel, px, 1.6, pz, 10));
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.1, 1.0) }), bulbG = new THREE.SphereGeometry(0.045, 8, 6), wireM = mat(0x111111);
  [[X0 + 0.3, -22.7], [CX, -17.5], [X1 - 0.3, -12.3]].forEach(([fx, px]) => {
    const a = new THREE.Vector3(fx, H - 0.05, ZF + 0.15), b = new THREE.Vector3(px, 3.15, -3.8), pts = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20, p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= Math.sin(t * Math.PI) * 0.55; pts.push(p); }
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 4, false), wireM); world.add(wire);
    pts.slice(1, -1).forEach(p => { const m = new THREE.Mesh(bulbG, bulb); m.position.copy(p).y -= 0.07; world.add(m); });
  });
}
