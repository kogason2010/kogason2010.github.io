/* js/campus/drive.js — Driving the robot, collisions, chase camera, HUD, minimap, touch controls, per-frame update, and going in and out of the lab.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* driving */
const DRV = { x: SPAWN.x, z: SPAWN.z, h: SPAWN.h, v: 0, w: 0, acc: 0, bumpT: 0, msgT: 0, y: 0, vy: 0, ground: 0, onGround: true, tilt: 0, flown: false, holdT: 0, launch: -1 };
const keys = {}, joy = { active: false, x: 0, y: 0 };
let boostHeld = false, flyHeld = false;
window.addEventListener("keydown", e => {
  if (!worldOn || worldBusy || !placesMenu.hidden || inGraphics(e.target)) return;
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  // Space flies: don't let it also press whichever button was clicked last
  if (e.code === "Space" && document.activeElement && document.activeElement.tagName === "BUTTON") document.activeElement.blur();
  keys[e.code] = true;
});
window.addEventListener("keyup", e => { if (worldOn && e.code === "Space") e.preventDefault(); keys[e.code] = false; });
// how tall things are, for flying over them (boxes carry their own roof height)
const OBST_H = { shrub: 1.1, tree: 9, lamp: 4.8, bench: 1.1, table: 1.2, bed: 0.7, sculpture: 5.2, fountain: 4.2, pond: 0.2, column: 6.8, post: 3.3, dome: 17.9, car: 1.45, building: 10 };
const obstH = (type, own) => own != null ? own : OBST_H[type] != null ? OBST_H[type] : 2;
// the surface under a point: the ground, or a roof or car top you can land on
const roofAt = (b, x, z, top) => b[6] ? b[6](x, z, top) : b[5];
function groundAt(x, z) { let g = 0; for (const b of CAMPUS.boxes) if (b[5] != null && x > b[0] && x < b[2] && z > b[1] && z < b[3]) g = Math.max(g, roofAt(b, x, z, true)); return g; }
window.addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
function collide(x, z, r, y) {
  let hit = null; y = y || 0;
  for (let it = 0; it < 2; it++) {
    for (const c of CAMPUS.circles) { if (y > obstH(c[3])) continue; const dx = x - c[0], dz = z - c[1], d = Math.hypot(dx, dz), m = c[2] + r; if (d < m && d > 1e-6) { x = c[0] + dx / d * m; z = c[1] + dz / d * m; hit = c[3]; } }
    for (const b of CAMPUS.boxes) {
      if (y > obstH(b[4], b[6] ? roofAt(b, Math.max(b[0], Math.min(b[2], x)), Math.max(b[1], Math.min(b[3], z))) : b[5]) - 0.05) continue;
      const cx = Math.max(b[0], Math.min(b[2], x)), cz = Math.max(b[1], Math.min(b[3], z)), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-6) { x = cx + dx / d * r; z = cz + dz / d * r; }
        else { const o = [x - b[0], b[2] - x, z - b[1], b[3] - z], k = o.indexOf(Math.min(...o)); if (k === 0) x = b[0] - r; else if (k === 1) x = b[2] + r; else if (k === 2) z = b[1] - r; else z = b[3] + r; }
        hit = b[4];
      }
    }
    const lim = WB - 0.75 - r; if (Math.abs(x) > lim || Math.abs(z) > lim) { x = Math.max(-lim, Math.min(lim, x)); z = Math.max(-lim, Math.min(lim, z)); hit = "hedge"; }
  }
  return { x, z, hit };
}
const BUMP_LINES = { pond: "Too wet for me", hedge: "That's the edge of campus", car: "Sorry, car!", building: "Bonk!", tree: "Oof, tree", fountain: "Not a swimmer", bed: "Mind the flowers", shrub: "Into the bushes", bench: "Bonk!", lamp: "Bonk!", table: "Bonk!", column: "Bonk!", post: "Bonk!", dome: "Mind the dome", sculpture: "Careful, that's art" };
function driveCampus(dt) {
  let thr = 0, str = 0;
  if (keys.KeyW || keys.ArrowUp) thr += 1; if (keys.KeyS || keys.ArrowDown) thr -= 1;
  if (keys.KeyA || keys.ArrowLeft) str += 1; if (keys.KeyD || keys.ArrowRight) str -= 1;
  if (joy.active) { thr = -joy.y; str = -joy.x; }
  const boost = keys.ShiftLeft || keys.ShiftRight || boostHeld;
  const vmax = boost ? 4.4 : 2.5, vT = thr >= 0 ? thr * vmax : thr * 1.3;
  const dv = Math.max(-6 * dt, Math.min((boost ? 4 : 3) * dt, vT - DRV.v)); DRV.v += dv; DRV.acc = dv / Math.max(dt, 1e-4);
  const wT = str * (2.9 - Math.min(1.3, Math.abs(DRV.v) * 0.3)); DRV.w += (wT - DRV.w) * Math.min(1, dt * 9); DRV.h += DRV.w * dt;
  // flying: hold Space (or the Fly button) to climb; let go to glide back down and land, on the grass or on a roof
  // the launch to orbit: straight up, faster and faster, then space
  if (DRV.launch >= 0) { DRV.launch += dt; DRV.vy = Math.min(70, DRV.vy + dt * 50); DRV.y += DRV.vy * dt; if (DRV.launch > 1.1) enterSpace(); return false; }
  const fly = keys.Space || flyHeld;
  // hold it for ten seconds without letting go and the robot breaks orbit
  DRV.holdT = fly ? DRV.holdT + dt : 0;
  if (DRV.holdT >= 10) { DRV.holdT = 0; DRV.launch = 0; DRV.vy = Math.max(DRV.vy, 6); toast("Breaking orbit!"); camShake = 0.3; return false; }
  if (fly && !DRV.flown) { DRV.flown = true; toast("Lift-off! Hold Space to climb, let go to glide down"); }
  DRV.vy += ((fly ? (DRV.y > FLY_CEIL - 2 ? (FLY_CEIL - DRV.y) * 1.5 : 3.4) : DRV.y > DRV.ground + 0.001 ? -2.8 : 0) - DRV.vy) * Math.min(1, dt * (fly ? 3 : 1.8));
  DRV.y += DRV.vy * dt;
  const nx = DRV.x + Math.cos(DRV.h) * DRV.v * dt, nz = DRV.z - Math.sin(DRV.h) * DRV.v * dt, res = collide(nx, nz, BOT_R, Math.max(DRV.y, DRV.ground > 0.6 ? DRV.ground + 0.12 : 0));   // (over a roof or a car, a slow frame's drop doesn't count as hitting the building's side)
  DRV.x = res.x; DRV.z = res.z; DRV.bumpT -= dt; DRV.msgT -= dt;
  DRV.ground = Math.max(groundAt(DRV.x, DRV.z), stepsUnder(DRV.x, DRV.z, BOT_R * 0.85));
  // on the ground, steps are driven up and down rather than flown: a quick lift, nose up, or a drop, nose down
  const wasDown = DRV.onGround;
  if (fly) DRV.onGround = false; else if (DRV.y <= DRV.ground + 0.001) DRV.onGround = true; else if (DRV.y - DRV.ground > 0.5) DRV.onGround = false;
  DRV.tilt = 0;
  if (wasDown && DRV.onGround && Math.abs(DRV.ground - DRV.y) < 0.5) { const d = DRV.ground - DRV.y; DRV.y += d * Math.min(1, dt * 12); DRV.vy = 0; DRV.tilt = Math.max(-0.2, Math.min(0.2, d * 2)); }
  else if (DRV.y <= DRV.ground) {
    if (DRV.vy < -2 && DRV.y > 0.05 + DRV.ground - 0.5) { camShake = Math.max(camShake, 0.12); if (DRV.ground > 0.5 && DRV.msgT <= 0) { toast("Touchdown on the roof"); DRV.msgT = 2.5; } }
    DRV.y = DRV.ground; DRV.vy = Math.max(0, DRV.vy);
  }
  // into NCA's LC lab or the Library: steering at the doors while driving forward (checked on the intended move, so no bump first)
  const fwd = (thr > 0 || DRV.v > 0.15) && DRV.y - DRV.ground < 0.2;
  if (fwd && nx > CHEM_DOOR.x - 0.4 && Math.abs(nz - CHEM_DOOR.z) < 1.3 && Math.cos(DRV.h) > 0.4) { DRV.v = 0; enterPlace("chem"); return; }
  if (fwd && nz > LIB_DOOR.z - 0.4 && Math.abs(nx - LIB_DOOR.x) < 0.9 && Math.sin(DRV.h) < -0.4) { DRV.v = 0; enterPlace("library"); return; }
  if (fwd && nx < MATH_DOOR.x + 0.4 && Math.abs(nz - MATH_DOOR.z) < 1.3 && Math.cos(DRV.h) < -0.4) { DRV.v = 0; enterPlace("math"); return; }
  if (res.hit) {
    if (Math.abs(DRV.v) > 1.4 && DRV.bumpT <= 0) { DRV.v *= -0.3; DRV.bumpT = 0.6; R.flash = 0.6; camShake = 0.25; if (DRV.msgT <= 0) { toast(BUMP_LINES[res.hit] || "Bonk!"); DRV.msgT = 2.5; } }
    else DRV.v *= 0.92;
  }
  // drive back in through the lab's door
  if (DRV.z < LAB_DOOR.z + 0.55 && Math.abs(DRV.x - LAB_DOOR.x) < 1.25 && DRV.v > 0.15 && Math.sin(DRV.h) > 0.4) exitWorld();
  const dChem = Math.hypot(DRV.x - CHEM_DOOR.x, DRV.z - CHEM_DOOR.z);
  if (dChem < 6 && !CHEM_DOOR.hinted) { CHEM_DOOR.hinted = true; toast("NCA · drive through the doors to visit the LC lab"); } else if (dChem > 12) CHEM_DOOR.hinted = false;
  const dMath = Math.hypot(DRV.x - MATH_DOOR.x, DRV.z - MATH_DOOR.z);
  if (dMath < 6 && !MATH_DOOR.hinted) { MATH_DOOR.hinted = true; toast("Mathematics · drive through the doors to see the Yang–Mills problem"); } else if (dMath > 12) MATH_DOOR.hinted = false;
  const dLib = Math.hypot(DRV.x - LIB_DOOR.x, DRV.z - LIB_DOOR.z);
  if (dLib < 7 && !LIB_DOOR.hinted) { LIB_DOOR.hinted = true; toast("Library · drive between the columns and through the doors to browse the app notes"); } else if (dLib > 13) LIB_DOOR.hinted = false;
  return boost;
}

/* chase camera: behind and above, drag to look round, scroll to zoom */
const CAM = { yaw: 0, pitch: 0.36, dist: 3.8, drag: null, idle: 9, look: new THREE.Vector3(), drop: 0 };   // drop: aim this far below the robot, so it sits higher in the picture (the guided tour, above its caption card)
// how high above the ground the chase camera aims: 0.75 m puts the robot in the lower third and the campus (the fountain,
// the dome, the trees) in the rest of the picture, where aiming at the robot itself left half the screen as pavement
const CAM_AIM = 0.75;
let camShake = 0;
function chase(dt, snap) {
  const yaw = DRV.h + CAM.yaw, cp = Math.cos(CAM.pitch), back = V(-Math.cos(yaw) * cp, 0, Math.sin(yaw) * cp);
  const dist = CAM.dist + Math.min(4, DRV.y * 0.16);
  const want = V(DRV.x, 0.2 + DRV.y, DRV.z).addScaledVector(back, dist).add(V(0, Math.sin(CAM.pitch) * dist, 0));
  const look = V(DRV.x + Math.cos(DRV.h) * 0.9, CAM_AIM + DRV.y - CAM.drop, DRV.z - Math.sin(DRV.h) * 0.9);
  // keep the camera out of buildings: slide it in toward the robot until it's clear
  const rp = V(DRV.x, 0.3 + DRV.y, DRV.z);
  for (let t = 1; t > 0.15; t -= 0.05) {
    const px = rp.x + (want.x - rp.x) * t, pz = rp.z + (want.z - rp.z) * t;
    if (!CAMPUS.boxes.some(b => (b[4] === "building" || b[4] === "car") && want.y < obstH(b[4], b[5]) + 0.4 && px > b[0] - 0.4 && px < b[2] + 0.4 && pz > b[1] - 0.4 && pz < b[3] + 0.4)) { want.x = px; want.z = pz; want.y = rp.y + (want.y - rp.y) * Math.max(t, 0.6); break; }
  }
  const k = snap ? 1 : 1 - Math.exp(-dt * 6);
  camera.position.lerp(want, k); CAM.look.lerp(look, snap ? 1 : 1 - Math.exp(-dt * 8));
  if (camShake > 0) { camShake -= dt; camera.position.x += (Math.random() - 0.5) * camShake * 0.25; camera.position.y += (Math.random() - 0.5) * camShake * 0.25; }
  camera.lookAt(CAM.look);
  if (!CAM.drag) { CAM.idle += dt; if (CAM.idle > 1.4) CAM.yaw *= Math.exp(-dt * 1.6); }
}
cv.addEventListener("pointerdown", ev => { if (!worldOn) return; CAM.drag = { x: ev.clientX, y: ev.clientY, id: ev.pointerId }; CAM.idle = 0; });
cv.addEventListener("pointermove", ev => {
  if (!worldOn || !CAM.drag || CAM.drag.id !== ev.pointerId) return;
  CAM.yaw -= (ev.clientX - CAM.drag.x) * 0.006; CAM.pitch = Math.max(0.1, Math.min(1.2, CAM.pitch + (ev.clientY - CAM.drag.y) * 0.004));
  CAM.drag.x = ev.clientX; CAM.drag.y = ev.clientY;
});
const endDrag = ev => { if (CAM.drag && CAM.drag.id === ev.pointerId) { CAM.drag = null; CAM.idle = 0; } };
cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);
cv.addEventListener("wheel", ev => { if (!worldOn) return; ev.preventDefault(); CAM.dist = Math.max(2.2, Math.min(11, CAM.dist * (1 + Math.sign(ev.deltaY) * 0.1))); }, { passive: false });

/* HUD, minimap, toast, touch controls */
const hudEl = document.getElementById("hud"), mmEl = document.getElementById("minimap"), toastEl = document.getElementById("toast");
const joyEl = document.getElementById("joy"), knobEl = joyEl.querySelector(".joy-knob"), boostEl = document.getElementById("boostBtn"), fadeEl = document.getElementById("fade");
const COARSE = window.matchMedia("(pointer: coarse)").matches;
let toastT = null;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 2600); }
function hudSync() {
  document.getElementById("hudMess").textContent = `${wMessDone} / ${wMessTotal}`;
  document.getElementById("hudFind").textContent = `${wFound} / ${finds.length}`;
  document.getElementById("hudSum").textContent = `${wMessDone}/${wMessTotal} cleaned · ${wFound}/${finds.length} found`;
  document.getElementById("hudFinds").innerHTML = finds.map(f => `<span class="${f.found ? "got" : ""}">${f.found ? f.name : "?"}</span>`).join("");
  const near = finds.some(f => !f.found && Math.hypot(f.x - DRV.x, f.z - DRV.z) < 11);
  document.getElementById("hudNear").hidden = !near;
}
document.getElementById("hudBack").addEventListener("click", () => exitWorld());
// on a phone the panel starts folded to one line, leaving the view clear; opening or closing it sticks for the visit
const hudFoldBtn = document.getElementById("hudFold"), HUD_SMALL = window.matchMedia("(max-width: 640px), (max-height: 500px)");
let hudFoldWant = null;
function hudFold(on) {
  hudEl.classList.toggle("folded", on); hudFoldBtn.setAttribute("aria-expanded", String(!on));
  hudFoldBtn.setAttribute("aria-label", on ? "Show the details" : "Hide the details");
}
hudFoldBtn.addEventListener("click", () => { hudFoldWant = !hudEl.classList.contains("folded"); hudFold(hudFoldWant); });
// shortcuts straight into a building, the same as driving through its doors
document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => enterPlace(b.dataset.go)));
joyEl.addEventListener("pointerdown", ev => { joy.active = true; joy.id = ev.pointerId; joyEl.setPointerCapture(ev.pointerId); joyMove(ev); });
joyEl.addEventListener("pointermove", ev => { if (joy.active && ev.pointerId === joy.id) joyMove(ev); });
const joyEnd = ev => { if (ev.pointerId !== joy.id) return; joy.active = false; joy.x = joy.y = 0; knobEl.style.transform = ""; };
joyEl.addEventListener("pointerup", joyEnd); joyEl.addEventListener("pointercancel", joyEnd);
function joyMove(ev) {
  const r = joyEl.getBoundingClientRect(), R0 = r.width / 2 - 18, dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy), k = d > R0 ? R0 / d : 1;
  joy.x = dx * k / R0; joy.y = dy * k / R0; if (Math.abs(joy.x) < 0.12) joy.x = 0; if (Math.abs(joy.y) < 0.12) joy.y = 0;
  knobEl.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
}
boostEl.addEventListener("pointerdown", ev => { boostHeld = true; boostEl.setPointerCapture(ev.pointerId); boostEl.classList.add("on"); });
const boostEnd = () => { boostHeld = false; boostEl.classList.remove("on"); };
boostEl.addEventListener("pointerup", boostEnd); boostEl.addEventListener("pointercancel", boostEnd);
const flyEl = document.getElementById("flyBtn"), hudAltEl = document.getElementById("hudAlt");
let altClock = 0;
flyEl.addEventListener("pointerdown", ev => { flyHeld = true; flyEl.setPointerCapture(ev.pointerId); flyEl.classList.add("on"); });
const flyEnd = () => { flyHeld = false; flyEl.classList.remove("on"); };
flyEl.addEventListener("pointerup", flyEnd); flyEl.addEventListener("pointercancel", flyEnd);
let mmClock = 0;
/* the map: the campus from above, painted once for each size of it, with whatever moves drawn over the top */
const MM = { span: 104, cx: 0, cz: 8, base: null, key: "" };
const MM_NAMES = { "Kogason Lab": ["Lab", 0, -9.6], NCA: ["NCA", 0, 13.4], Mathematics: ["Math", 0, 12.6], Library: ["Library", 0, 9.6], "Café": ["Café", -1, -6.4] };   // the name, and how far from the middle of the building it goes (metres)
function paintMinimap(Wc, Hc) {
  const c = document.createElement("canvas"); c.width = mmEl.width; c.height = mmEl.height; const g = c.getContext("2d"), k = c.width / Wc; g.setTransform(k, 0, 0, k, 0, 0);
  const s = Math.min(Wc, Hc) / MM.span, X = x => (x - MM.cx + MM.span / 2) * s, Y = z => (z - MM.cz + MM.span / 2) * s, R = seeded(12), blob = (x, z, r) => { g.beginPath(); g.arc(X(x), Y(z), r * s, 0, 7); }, box = (x0, z0, x1, z1) => g.fillRect(X(x0), Y(z0), (x1 - x0) * s, (z1 - z0) * s), shade = on => { g.shadowColor = on ? "rgba(24,38,20,0.45)" : "transparent"; g.shadowBlur = on ? 2.2 * k : 0; g.shadowOffsetX = on ? 1.1 * k : 0; g.shadowOffsetY = on ? 1.4 * k : 0; };
  // lawn, in soft patches, with a faint stripe where it's mown
  g.fillStyle = "#8db36c"; g.fillRect(0, 0, Wc, Hc); for (let i = 0; i < 70; i++) { const x = R() * Wc, y = R() * Hc, r = (0.05 + R() * 0.13) * Wc, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, R() < 0.5 ? "rgba(116,158,84,0.35)" : "rgba(170,196,128,0.35)"); q.addColorStop(1, "rgba(140,178,106,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.fillStyle = "rgba(255,255,255,0.045)"; for (let x = -60; x < 60; x += 6) box(x, -60, x + 3, 70);
  // the road, the car park and its bays
  g.fillStyle = "#6d7277"; CAMPUS.lots.forEach(l => box(...l)); box(YARD.x1, GATE.z - 1.8, WB + 6, GATE.z + 1.8); g.fillStyle = "rgba(255,255,255,0.55)"; CAMPUS.lots.forEach(l => { for (let x = l[0] + 2.4; x < l[2] - 1; x += 2.7) { box(x, l[1] + 0.8, x + 0.28, l[1] + 5.4); box(x, l[3] - 5.4, x + 0.28, l[3] - 0.8); } });
  // paths, with an edge to them, and the plaza in rings
  g.lineCap = "round"; const paths = (c, w) => { g.strokeStyle = c; CAMPUS.paths.forEach(p => { g.lineWidth = Math.max(2, p[4] * s) + w; g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); g.lineTo(X(p[2]), Y(p[3])); g.stroke(); }); }; paths("rgba(92,84,66,0.55)", 1.4); paths("#e6dccb", 0);
  CAMPUS.plazas.forEach(p => { g.fillStyle = "#b9a184"; blob(p[0], p[1], p[2] + 0.4); g.fill(); g.fillStyle = "#e3d3ba"; blob(p[0], p[1], p[2] - 0.2); g.fill(); g.lineWidth = 0.9; g.strokeStyle = "rgba(150,116,82,0.55)"; [0.42, 0.62, 0.82].forEach(f => { blob(p[0], p[1], p[2] * f); g.stroke(); }); });
  // water
  const water = (x, z, r) => { g.fillStyle = "#cdbf9c"; blob(x, z, r + 0.7); g.fill(); const q = g.createRadialGradient(X(x) - r * s * 0.3, Y(z) - r * s * 0.3, 0, X(x), Y(z), r * s); q.addColorStop(0, "#8fd0ea"); q.addColorStop(1, "#3f86b8"); g.fillStyle = q; blob(x, z, r); g.fill(); }; CAMPUS.ponds.forEach(p => water(p[0], p[1], p[2])); water(0, 0, 3.4); g.fillStyle = "#f2ece0"; blob(0, 0, 1.1); g.fill();
  CAMPUS.gardens.forEach(p => { g.fillStyle = "#dcc9a6"; blob(p[0], p[1], p[2]); g.fill(); g.strokeStyle = "#7aa257"; g.lineWidth = 1.6; blob(p[0], p[1], p[2] * 0.86); g.stroke(); g.strokeStyle = "#cf9a2f"; g.lineWidth = 1.4; blob(p[0], p[1], p[2] * 0.32); g.stroke(); });
  // flower beds and shrubs, then the buildings' roofs, then the trees over the lot
  CAMPUS.circles.forEach(c => { if (c[3] === "bed" || c[3] === "shrub") { g.fillStyle = c[3] === "bed" ? "#c9768f" : R() < 0.24 ? "#c77d95" : "#567f41"; blob(c[0], c[1], Math.max(0.5, Math.min(1.1, c[2]))); g.fill(); } });
  const roofs = {
    "Kogason Lab": ["#eceff0", "#c9d0d4", "#8fa3b2"], NCA: ["#dfe5ea", "#b7c3cd", "#4f7ea8"], Mathematics: ["#5b6b7d", "#47566a", "#9c4a38"], Library: ["#c8704a", "#a9552f", "#6fa592"], "Café": ["#b5613f", "#964a2c", "#e8dcc0"],
  };
  CAMPUS.bldg.forEach(b => {
    const [lit, dim, trim] = roofs[b.name] || ["#d9dde0", "#bfc5c9", "#8a9298"], x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, flat = b.name === "NCA" || b.name === "Kogason Lab"; shade(true); g.fillStyle = lit; box(x0, z0, x1, z1); shade(false);
    if (flat) { g.strokeStyle = trim; g.lineWidth = 1; g.strokeRect(X(x0) + 1.5, Y(z0) + 1.5, b.w * s - 3, b.d * s - 3); g.fillStyle = dim; box(x0 + b.w * 0.16, z0 + b.d * 0.18, x0 + b.w * 0.40, z0 + b.d * 0.36); box(x0 + b.w * 0.62, z1 - b.d * 0.34, x0 + b.w * 0.84, z1 - b.d * 0.18); }
    else {   // a hipped roof: two lit sides, two in shade
      const e = Math.min(b.w, b.d) / 2, wide = b.w > b.d, a = wide ? [x0 + e, b.z] : [b.x, z0 + e], c = wide ? [x1 - e, b.z] : [b.x, z1 - e], tri = (P, f) => { g.fillStyle = f; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.fill(); };
      tri([[x1, z0], [x1, z1], c], dim); tri([[x1, z1], [x0, z1], ...(wide ? [a, c] : [c])], dim); if (!wide) tri([[x1, z0], a, c, [x1, z1]], dim); g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.lineTo(X(c[0]), Y(c[1])); g.stroke();
      if (b.name === "Library") { shade(true); g.fillStyle = trim; blob(b.x, b.z, 4.1); g.fill(); shade(false); g.fillStyle = "rgba(255,255,255,0.35)"; blob(b.x - 1.2, b.z - 1.2, 1.7); g.fill(); g.fillStyle = "#e8d9a6"; blob(b.x, b.z, 0.8); g.fill(); }
      if (b.name === "Café") { g.fillStyle = trim; for (let i = 0; i < 4; i++) box(b.x - 3 + i * 1.7, z1, b.x - 2.15 + i * 1.7, z1 + 1.3); }
    }
  });
  CAMPUS.circles.forEach(c => { if (c[3] !== "tree") return; const r = 1.5 + R() * 0.9, v = R(); shade(true); g.fillStyle = v < 0.5 ? "#4f8240" : v < 0.85 ? "#5f9148" : "#3f6f3a"; blob(c[0], c[1], r); g.fill(); shade(false); g.fillStyle = "rgba(214,232,150,0.38)"; blob(c[0] - r * 0.3, c[1] - r * 0.35, r * 0.48); g.fill(); });
  // names on small plates: blue for the buildings you can go into
  const fs = Wc < 140 ? 8 : 9.5; g.font = `700 ${fs}px 'IBM Plex Mono', monospace`; g.textAlign = "center"; g.textBaseline = "middle";
  CAMPUS.bldg.forEach(b => { const n = MM_NAMES[b.name]; if (!n || (Wc < 140 && b.name === "Café")) return; const w = g.measureText(n[0]).width / 2 + 4, x = Math.max(w + 2, Math.min(Wc - w - 2, X(b.x + n[1]))), y = Math.max(fs, Y(b.z + n[2])), h = fs * 0.72, inn = b.name !== "Café"; shade(true); g.fillStyle = inn ? "#0a5fb4" : "#ffffff"; g.beginPath(); if (g.roundRect) g.roundRect(x - w, y - h, w * 2, h * 2, 3.5); else g.rect(x - w, y - h, w * 2, h * 2); g.fill(); shade(false); g.fillStyle = inn ? "#ffffff" : "#3a4248"; g.fillText(n[0], x, y + 0.5); });
  MM.base = c;
}
function drawMinimap(time) {
  const c = fitCanvas(mmEl); if (!c) return; const [g, Wc, Hc] = c, s = Math.min(Wc, Hc) / MM.span, u = Math.max(0.74, Math.min(1, Wc / 172)), X = x => (x - MM.cx + MM.span / 2) * s, Y = z => (z - MM.cz + MM.span / 2) * s;
  const key = [mmEl.width, mmEl.height, CAMPUS.circles.length, document.fonts ? document.fonts.status : ""].join(); if (key !== MM.key) { MM.key = key; paintMinimap(Wc, Hc); }
  g.clearRect(0, 0, Wc, Hc); g.drawImage(MM.base, 0, 0, Wc, Hc);
  wSpots.forEach(sp => { if (sp.fade < 0) { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(X(sp.x), Y(sp.z), 2.6 * u, 0, 7); g.fill(); g.fillStyle = "#d0601f"; g.beginPath(); g.arc(X(sp.x), Y(sp.z), 1.8 * u, 0, 7); g.fill(); } });
  finds.forEach(f => { if (!f.found && Math.hypot(f.x - DRV.x, f.z - DRV.z) < 11) { g.strokeStyle = `rgba(255,211,107,${0.5 + 0.4 * Math.sin(time * 4)})`; g.lineWidth = 2; g.beginPath(); g.arc(X(f.hint[0]), Y(f.hint[1]), 7 * s, 0, 7); g.stroke(); } });
  TRAFFIC.list.forEach(m => { if (!m.car.visible || Math.abs(m.car.position.x) > WB + 4) return; g.save(); g.translate(X(m.car.position.x), Y(m.car.position.z)); g.rotate(-m.car.rotation.y); g.fillStyle = m.kind === "van" ? "#23543f" : "#8f2a1e"; g.fillRect(-1.1 * s, -2.2 * s, 2.2 * s, 4.4 * s); g.restore(); });
  // you: an arrow with a fan of light ahead of it, held at the edge if you go off the map
  const x = Math.max(6, Math.min(Wc - 6, X(DRV.x))), y = Math.max(6, Math.min(Hc - 6, Y(DRV.z))), q = g.createRadialGradient(0, 0, 2, 0, 0, 20); q.addColorStop(0, "rgba(255,255,255,0.75)"); q.addColorStop(1, "rgba(255,255,255,0)");
  g.save(); g.translate(x, y); g.rotate(-DRV.h); g.scale(u, u); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 20, -0.5, 0.5); g.fill(); g.shadowColor = "rgba(0,0,0,0.4)"; g.shadowBlur = 4; g.fillStyle = "#ffffff"; g.strokeStyle = "#0a5fb4"; g.lineWidth = 2.2; g.lineJoin = "round"; g.beginPath(); g.moveTo(8, 0); g.lineTo(-5.5, 5.2); g.lineTo(-2.6, 0); g.lineTo(-5.5, -5.2); g.closePath(); g.stroke(); g.fill(); g.restore();
}

/* per-frame update while outside */
function updateWorld(dt, time) {
  if (spaceOn) { updateSpace(dt, time); return; }
  const boost = driveCampus(dt);
  const air = DRV.onGround ? 0 : DRV.y - DRV.ground;
  wbot.position.set(DRV.x, DRV.y + 0.003 + (air > 0.05 ? Math.sin(time * 5) * 0.03 * Math.min(1, air) : 0), DRV.z);
  const thrust = DRV.launch >= 0 ? 2.6 : (keys.Space || flyHeld) ? 1 : air > 0.05 ? 0.35 : 0;
  wJet.visible = thrust > 0; wJet.scale.set(1, thrust * (0.8 + Math.random() * 0.4), 1); wJet.material.opacity = 0.5 * thrust;
  wSpotShadow.visible = air > 0.05; wSpotShadow.position.set(DRV.x, DRV.ground + 0.03, DRV.z); wSpotShadow.scale.setScalar(0.9 + air * 0.08); wSpotShadow.material.opacity = Math.max(0, 0.45 - air * 0.012);
  altClock -= dt; if (altClock <= 0) { altClock = 0.15; const a = Math.round(DRV.y); hudAltEl.hidden = DRV.y < 0.5; if (!hudAltEl.hidden) hudAltEl.textContent = DRV.launch >= 0 ? "Breaking orbit…" : DRV.holdT > 4 ? `Flying · ${a} m up · keep holding… ${Math.ceil(10 - DRV.holdT)}` : `Flying · ${a} m up`; }
  const pitch = Math.max(-0.05, Math.min(0.05, DRV.acc * 0.012)) + DRV.tilt;
  wbot.rotation.set(0, DRV.h + (R.flash > 0 ? Math.sin(time * 40) * 0.05 : 0), wbot.rotation.z + (pitch - wbot.rotation.z) * Math.min(1, dt * 8));
  wBrush.rotation.y += dt * (8 + Math.abs(DRV.v) * 14 + (air > 0.05 ? 30 : 0)); wTurret.rotation.y += dt * 4;
  R.flash -= dt;
  wLightMat.color.setHex(R.flash > 0 && Math.sin(time * 22) > 0 ? 0xffffff : boost && Math.abs(DRV.v) > 0.5 ? 0x9ff3ea : 0x3fe0d0);
  chase(dt, false);
  followSun(false);
  updateWorldFx(dt, time);
  // wipe messes under the robot
  for (let i = wSpots.length - 1; i >= 0; i--) {
    const sp = wSpots[i];
    if (sp.fade < 0 && DRV.y < 0.25 && Math.hypot(DRV.x - sp.x, DRV.z - sp.z) < sp.size / 2 + 0.3) {
      wipe(sp, DRV.x, DRV.z, 1 - Math.exp(-dt * 5.5), 0.28);
      if (sp.left < 0.22) { sp.fade = 0; wMessDone++; burst(sp.x, sp.z, 0xffffff); toast(wMessDone === wMessTotal ? "Every mess on campus is spotless!" : `Cleaned up ${sp.label} · ${wMessDone}/${wMessTotal}`); hudSync(); }
    }
    if (sp.fade >= 0) { sp.fade += dt / 0.6; sp.mesh.material.opacity = Math.max(0, 1 - sp.fade); if (sp.fade >= 1) { wSpotLayer.remove(sp.mesh); sp.mesh.geometry.dispose(); sp.mesh.material.dispose(); sp.tex.dispose(); wSpots.splice(i, 1); } }
  }
  // lost things: float, spin, collect
  finds.forEach((f, i) => {
    if (f.found) { if (f.g.visible) { f.g.scale.multiplyScalar(Math.exp(-dt * 6)); f.g.position.y += dt * 1.5; if (f.g.scale.x < 0.05) { f.g.visible = false; f.ring.visible = false; } } return; }
    f.g.position.y = 0.34 + Math.sin(time * 2 + i) * 0.06; f.g.rotation.y += dt * 1.2;
    f.ring.material.opacity = 0.35 + 0.3 * Math.sin(time * 3 + i); f.ring.scale.setScalar(1 + 0.08 * Math.sin(time * 3 + i));
    if (DRV.y < 1 && Math.hypot(f.x - DRV.x, f.z - DRV.z) < 0.62) {
      f.found = true; wFound++; burst(f.x, f.z, 0xffd36b);
      toast(wFound === finds.length ? "Found everything that went missing. Nice driving!" : `Found the lost ${f.name} · ${wFound}/${finds.length}`); hudSync();
    }
  });
  if (burstRing.visible) { const b = burstRing.userData; b.t += dt / 0.8; burstRing.scale.setScalar(1 + b.t * 4); burstRing.material.opacity = Math.max(0, 1 - b.t) * 0.9; if (b.t >= 1) burstRing.visible = false; }
  if (updateWorld.night !== night) { updateWorld.night = night; applyWorldNight(night); }
  mmClock -= dt; if (mmClock <= 0) { mmClock = 0.07; drawMinimap(time); if (Math.random() < 0.2) hudSync(); }
}
function burst(x, z, color) { burstRing.position.set(x, 0.05, z); burstRing.material.color.setHex(color); burstRing.userData.t = 0; burstRing.visible = true; }

/* stepping outside and back in */
let labView = null;
const DOOR_POSE = { pos: V(DOOR.x - 0.3, 1.55, -1.1), tgt: V(DOOR.x, 1.2, -4.3) };
function shadowRes(n) { if (sun.shadow.mapSize.x === n) return;   // Light graphics: smaller shadow maps
  sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
function fade(on, ms, cb, color) { if (!on && passing()) { setTimeout(cb, 0); return; } if (on || color) { const bg = color || (night ? "#0b1433" : "#f4fbff"); fadeEl.style.background = bg; fadeEl.classList.toggle("dark", bg !== "#f4fbff"); } if (!on) setTimeout(() => { loaderEl.hidden = true; }, (reduce ? 0 : ms) + 40); fadeEl.style.transitionDuration = (reduce ? 0 : ms) + "ms"; fadeEl.classList.toggle("on", on); setTimeout(cb, reduce ? 0 : ms + 30); }
function enterWorld() {
  if (worldOn || worldBusy || lvl || deskOpen || pMode || level !== "up") return;
  if (!prepareRoom("campus", enterWorld)) return;
  worldBusy = true; treeTextures(); foldIntro();
  labView = focusHome ? { pos: focusHome.pos.clone(), tgt: focusHome.tgt.clone() } : { pos: camera.position.clone(), tgt: controls.target.clone() };
  focusHome = null; tween = null; closeSheet(true); setHover(null); botHover = false;
  labelsEl.hidden = true; hint.hidden = true; controls.enabled = false; doorGoal = 1;
  const goOut = async () => { await showCampus(); fade(false, 600, () => { worldBusy = false; }); };
  // arriving by a link (?go=campus), the loading card is already up: no walk to the lab door behind it
  if (fadeEl.classList.contains("on")) fade(true, 0, goOut);
  else animateCamera(DOOR_POSE.pos.clone(), DOOR_POSE.tgt.clone(), 1.5, () => fade(true, 420, goOut));
}
const CAMPUS_FOG = new THREE.FogExp2(0xd8b498, 0.0042);   // colour and density follow day and night (js/campus/atmosphere.js)
let worldCold = false;   // built on the way up to the station, but not yet got ready to be seen
async function showCampus(spawn) {
  if (worldBuilt && !worldCold) return setupWorld(spawn);
  const up = passing() || (travel && skyward(travel.dest)), look = ["Getting the view ready", at => { setupWorld(spawn); updateWorldFx(0, 0); worldCold = false; return warmUp(at); }, 8];
  if (worldBuilt) { if (up) setupWorld(spawn); else await runWithLoader("Campus", spawn === SPACE_RETURN ? "Coming down" : "Heading outside", [look]); return; }
  await runWithLoader("Campus", up ? "On the way up" : "Heading outside", [...WORLD_STEPS, up ? ["Clear for launch", () => { setupWorld(spawn); worldCold = true; }] : look]);
}
function setupWorld(spawn) {
  spawn = TOUR.on ? TOUR_SPAWN : spawn || SPAWN;
  worldOn = true; lab.visible = false; chem.visible = false; library.visible = false; mathRoom.visible = false; world.visible = true; bgGroup.visible = false; botTip.classList.remove("on");
  scene.fog = CAMPUS_FOG; updateWorld.night = null;   // the same fog every time: a new one makes every material outside look up its shader again
  camera.fov = 58; camera.near = 0.1; camera.far = 2400; camera.updateProjectionMatrix();
  Object.assign(SHADE, SHADES[QUALITY], { night: null }); shadowRes(SHADE.size); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0006; if (!FX.movers) FX.movers = campusMovers(); keepShadows({ root: world, moving: FX.movers, before: fullTrees }); renderer.setPixelRatio(pixelRatioFor(dprStart())); PERF.last = 0; PERF.cap = 9; PERF.sum = PERF.n = PERF.good = 0;
  applyWorldNight(night); updateWorld.night = night;
  if (spaceOn) closeSpace();
  Object.assign(DRV, { x: spawn.x, z: spawn.z, h: spawn.h, v: 0, w: 0, y: spawn.y || 0, vy: 0, ground: 0, holdT: 0, launch: -1 }); flyHeld = false; spaceBtnSync(); CAM.yaw = 0; CAM.idle = 9; chase(0, true);
  hudFold(hudFoldWant ?? HUD_SMALL.matches);
  document.body.classList.add("world-mode"); hudEl.hidden = false; mmEl.hidden = false; joyEl.hidden = !COARSE; boostEl.hidden = !COARSE; flyEl.hidden = !COARSE;
  setHint(COARSE ? "Drag the stick to drive · hold Boost or Fly · drag elsewhere to look around" : "W A S D or arrow keys to drive · Shift to boost · hold Space to fly · drag to look · scroll to zoom");
  hint.hidden = false; levelBtn.hidden = true; particleBtn.hidden = true;
  if (osFrame) osFrame.style.visibility = "hidden";
  hudSync(); toast(spawn.msg || "Clean up the campus and find what went missing");
}
// back from the campus to an indoor diorama view: lab-style camera, lighting and shadows, no HUD
function teardownWorld() {
  if (spaceOn) closeSpace();
  worldOn = false; world.visible = false; bgGroup.visible = true; scene.fog = null;
  camera.fov = 32; camera.far = 100; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(6, 11, 7); sun.target.position.set(0, 0, 0); shadowRes(LIGHT ? 1024 : 2048); sun.shadow.normalBias = 0; sun.shadow.bias = -0.0008; keepShadows(null); renderer.setPixelRatio(pixelRatioFor(PIXELS_MAX)); restoreLabLighting();
  document.body.classList.remove("world-mode"); hudEl.hidden = true; mmEl.hidden = true; joyEl.hidden = true; boostEl.hidden = true; flyEl.hidden = true; toastEl.classList.remove("on");
  for (const k in keys) keys[k] = false; joy.active = false; boostHeld = false; flyHeld = false;
}
function exitWorld() {
  if (!worldOn || worldBusy) return;
  worldBusy = true;
  fade(true, 420, async () => {
    teardownWorld(); lab.visible = true; await firstLab();
    setHint(HINT_UP); levelBtn.hidden = false; particleBtn.hidden = false;
    camera.position.copy(DOOR_POSE.pos); controls.target.copy(DOOR_POSE.tgt); camera.lookAt(DOOR_POSE.tgt); doorOpen = 1; doorGoal = 1;
    if (osFrame) { osFrame.style.visibility = ""; placeOsFrame(); }
    fade(false, 600, () => {
      doorGoal = 0;
      animateCamera(labView.pos, labView.tgt, 1.4, () => { controls.enabled = true; controls.minDistance = 8; labelsEl.hidden = false; hint.hidden = false; worldBusy = false; });
    });
  });
}
