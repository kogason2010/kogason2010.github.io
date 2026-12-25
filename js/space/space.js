/* js/space/space.js — Low Earth orbit: the secret place above the campus. Hold Space (or Fly) for ten seconds outside to
   break orbit, or use the Space button once it's unlocked. Up here the robot flies freely round KOGASON-1, a laboratory in
   orbit, through eight gates, and out to a small asteroid brought back for study, with the real Earth turning below.
   This file is the way there and back, the flying and the panel. What there is to see is in the other files in this
   folder, which are fetched the first time you go up (js/core/room-assets.js).
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const spaceWorld = new THREE.Group(); spaceWorld.visible = false; scene.add(spaceWorld);
let spaceBuilt = false, spaceOn = false;
const SPACE_KEY = "kogason-space-unlocked";
let spaceUnlocked = false;
try { spaceUnlocked = localStorage.getItem(SPACE_KEY) === "1"; } catch (e) { /* storage blocked: stays locked this visit */ }
const EARTH = { c: new THREE.Vector3(0, -1085, 0), R: 1000 };   // (js/space/orbit.js says why)
const SP = { p: new THREE.Vector3(), v: new THREE.Vector3(), h: Math.PI / 2, w: 0, roll: 0, pitch: 0, rings: 0, warnT: 0, night: false, over: "" };
// what the other files put here. tick: called every frame; solid: things to bump into, { a, b, r }: a rod from a to b, r thick
const SPX = { bot: null, jet: null, back: null, brush: null, turret: null, rings: [], tick: [], solid: [], near: [], trail: null, trailPts: [], clear: 1 };

/* ---------- the robot, and the ribbon it leaves behind ---------- */
function buildSpaceBot() {
  SPX.bot = bot.clone(true); spaceWorld.add(SPX.bot); const own = new Map();
  SPX.brush = SPX.bot.children[bot.children.indexOf(brush)]; SPX.turret = SPX.bot.children[bot.children.indexOf(turret)];
  // its own materials, so that being lit for space doesn't change the one in the lab
  SPX.bot.traverse(o => { if (!o.isMesh) return; const one = m => { if (!own.has(m)) own.set(m, m === botLight ? new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.0, 0.9).multiplyScalar(1.6), toneMapped: false }) : spLit(m.clone())); return own.get(m); }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); o.castShadow = o.receiveShadow = true; });
  SPX.jet = makeJet(); SPX.bot.add(SPX.jet); SPX.back = makeJet(); SPX.back.rotation.z = -Math.PI / 2; SPX.back.position.set(-0.17, 0.06, 0); SPX.bot.add(SPX.back);   // one jet below, one behind
  const N = 64, geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 6), 3)); geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(idx);
  SPX.trail = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  SPX.trail.frustumCulled = false; spaceWorld.add(SPX.trail); SPX.trailN = N;
}

/* ---------- going up and coming down ---------- */
const SPACE_FILES = {};
async function spaceData() {
  const [milky, stars] = await Promise.all([spPicture("milky-way.webp"), fetch("assets/space/stars.bin").then(r => { if (!r.ok) throw new Error("Could not load the stars"); return r.arrayBuffer(); }), overLoad()]); SPACE_FILES.milky = milky; SPACE_FILES.stars = stars;
}
// the steps of the loading card, the first time. If one fails the rest are left, and the next try carries on from there
let spaceStage = 0;
const spaceStep = (n, f) => async at => { if (spaceStage !== n) return; await f(at); spaceStage = n + 1; };
const spaceSteps = () => [
  ["Fuelling up", spaceStep(0, async () => { await loadRoomScripts("space"); await spaceData(); }), 2],
  ["Lighting 8,874 stars", spaceStep(1, () => { if (!LIB_NOISE.value) LIB_NOISE.value = lkNoiseTex(); SPU.uNoise.value = LIB_NOISE.value; orbStart(); const t = spTexture(SPACE_FILES.milky, { wrapS: THREE.RepeatWrapping }); SPU.uMilky.value = milkyWay(t); buildSpaceSky(spaceWorld, SPACE_FILES.stars); })],
  ["Hanging the Earth", spaceStep(2, () => buildEarth(spaceWorld)), 2],
  ["Assembling the station", spaceStep(3, () => { buildStation(spaceWorld); })],
  ["Setting out the gates", spaceStep(4, () => { buildGates(spaceWorld); buildRocks(spaceWorld); buildSpaceBot(); spaceBuilt = true; })],
  ["Getting the view ready", at => { if (!spaceBuilt) return; arriveSpace(); return warmUp(at); }, 3],
];
function setSpaceHud(on) {
  hudEl.classList.toggle("space", on);
  document.getElementById("hudEyebrow").textContent = on ? "Low Earth orbit" : "Campus · drive mode";
  document.getElementById("hudTitle").textContent = on ? "Out of this world" : "Out for a spin";
  if (!on) hudSync(); mmEl.hidden = on || !worldOn; flyEl.textContent = on ? "Up" : "Fly"; boostEl.textContent = on ? "Down" : "Boost";
  spaceBtnSync();
}
function spaceBtnSync() {
  const b = document.getElementById("goSpace");
  b.classList.toggle("locked", !spaceUnlocked); b.hidden = spaceOn;
  b.setAttribute("aria-label", spaceUnlocked ? "Go to space" : "Space (locked: hold Space for 10 seconds to unlock)");
  b.title = spaceUnlocked ? "" : "Locked: hold Space (or Fly) for 10 seconds outside";
  document.getElementById("goCampus").hidden = document.getElementById("goAboard").hidden = !spaceOn; document.getElementById("goAboard").textContent = spaceOn && ABD.on ? "Outside" : "Go aboard";
}
function unlockSpace() { spaceUnlocked = true; try { localStorage.setItem(SPACE_KEY, "1"); } catch (e) { /* fine: unlocked for this visit */ } spaceBtnSync(); }
function enterSpace() {
  if (!worldOn || worldBusy || spaceOn) return;
  worldBusy = true;
  fade(true, 550, async () => {
    if (!spaceBuilt) await runWithLoader("Orbit", "Lifting off", spaceSteps()); else { arriveSpace(); await warmUp(); }
    if (!spaceBuilt) { worldBusy = false; if (spaceOn) closeSpace(); setupWorld(SPACE_RETURN); fade(false, 700); toast("Couldn't reach orbit. Check your connection and try again"); return; }   // (something didn't load)
    SP.p.set(0, -13, 22); SP.v.set(0, 9.5, -7); chaseSpace(0, true);
    fade(false, 900, () => { worldBusy = false; toast("Welcome to orbit. Fly through the gates, or into the lit hatch to go aboard"); }, "#000000");
  }, "#000000");
}
const spaceHint = () => COARSE ? "Stick to fly · hold Up or Down · drag elsewhere to look around" : "W A S D to fly · Space to rise · Shift to sink · drag to look · scroll to zoom";
function arriveSpace() {
  world.visible = false; spaceWorld.visible = true; spaceOn = true; scene.fog = null; scene.environment = null; keepShadows(null);
  camera.near = 0.1; camera.far = 1600; camera.updateProjectionMatrix(); orbStart();
  hemi.intensity = 0; fill.intensity = 0; headlight.intensity = 0; SP.night = night; if (night) { orbSwitch(true); ORB.u += ORB.skip; ORB.spin += ORB.skip / (2 * Math.PI) * ORB.period / 86164 * 2 * Math.PI; ORB.skip = 0; orbTurn(); }
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 260 }); sun.shadow.camera.updateProjectionMatrix(); shadowRes(QUALITY === "high" ? 4096 : LIGHT ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  SP.p.set(0, 1.5, 0); SP.v.set(0, 0, 0); SP.h = Math.PI / 2; SP.w = 0; SP.roll = SP.pitch = 0; SPX.trailPts.length = 0; SP.rings = 0; SPX.near.forEach(n => { n.told = false; }); if (SPX.gatesReset) SPX.gatesReset();
  CAM.yaw = 0; CAM.pitch = 0.2; CAM.dist = 4.6;
  hudNearEl().hidden = true; hudAltEl.hidden = false; setSpaceHud(true); spaceHudSync();
  hint.textContent = spaceHint();
  spaceLight(0, true); updateSpace(0, 0); chaseSpace(0, true);
}
// back down to the campus, arriving high over the plaza and gliding in
const SPACE_RETURN = { x: 0, z: -14, h: -Math.PI / 2, y: 26, msg: "Back from orbit. Let go to glide down" };
function leaveSpace() {
  if (!spaceOn || worldBusy) return;
  worldBusy = true;
  fade(true, 550, () => { closeSpace(); setupWorld(SPACE_RETURN); fade(false, 700, () => { worldBusy = false; }); }, "#000000");
}
// tidy space away without changing what comes next (the campus, the lab or another building sets itself up)
function closeSpace() {
  if (!spaceOn) return;
  leaveCabin(true); spaceOn = false; spaceWorld.visible = false; setSpaceHud(false);
}
const hudNearEl = () => document.getElementById("hudNear");
function spaceHudSync() { const over = SP.over; if (ABD.on) { document.getElementById("hudRoom").textContent = ABD_ROOMS[ABD.room]; document.getElementById("hudSeen").textContent = `${ABD.seen.size} / ${STI.tags.length}`; } document.getElementById("hudRings").textContent = `${SP.rings} / ${SPX.rings.length}`; document.getElementById("hudSum").textContent = ABD.on ? `${ABD_ROOMS[ABD.room]} · ${ABD.seen.size}/${STI.tags.length} seen` : `${SP.rings}/${SPX.rings.length} gates${over ? " · " + over : ""}`; const o = document.getElementById("hudOver"); o.textContent = over; o.parentElement.hidden = !over; }

// is there anything between the camera and the Sun? (how near the line to it passes to each solid thing's middle)
function sunBehind() {
  const O = camera.position, D = ORB.sun;
  return SPX.solid.some(s => {
    _spu.copy(s.b).sub(s.a); _q.copy(O).sub(s.a); const b = D.dot(_spu), c = _spu.lengthSq(), d = D.dot(_q), e = _spu.dot(_q), den = c - b * b, t = den > 1e-6 ? Math.max(0, Math.min(1, (e - b * d) / den)) : 0;
    _q.copy(s.a).addScaledVector(_spu, t).sub(O); const along = _q.dot(D); return along > 0 && _q.lengthSq() - along * along < s.r * s.r * 0.8;
  });
}

/* ---------- flying ---------- */
const _f = new THREE.Vector3(), _t = new THREE.Vector3(), _q = new THREE.Vector3(), _spu = new THREE.Vector3();
let spaceClock = 0;
function updateSpace(dt, time) {
  if (ABD.on) { updateAboard(dt, time); return; } dockCheck(dt); spaceTime = time;
  let thr = 0, str = 0;
  if (keys.KeyW || keys.ArrowUp) thr += 1; if (keys.KeyS || keys.ArrowDown) thr -= 1;
  if (keys.KeyA || keys.ArrowLeft) str += 1; if (keys.KeyD || keys.ArrowRight) str -= 1;
  if (joy.active) { thr = -joy.y; str = -joy.x; }
  const up = (keys.Space || flyHeld ? 1 : 0) - (keys.ShiftLeft || keys.ShiftRight || keys.KeyC || boostHeld ? 1 : 0);
  // turn, then ease velocity toward where the sticks point: forward along the heading, up and down on the world axis
  SP.w += (str * 1.9 - SP.w) * Math.min(1, dt * 5); SP.h += SP.w * dt;
  _f.set(Math.cos(SP.h), 0, -Math.sin(SP.h));
  _t.copy(_f).multiplyScalar(thr >= 0 ? thr * 16 : thr * 6); _t.y = up * 9;
  SP.v.lerp(_t, Math.min(1, dt * (thr || up ? 1.4 : 0.6)));
  SP.p.addScaledVector(SP.v, dt);
  // don't wander off: a soft pull home past 260 m, or 30 m down; the station and big rocks push back
  const far = SP.p.length(); let lost = 0;
  if (far > 260) { SP.v.addScaledVector(SP.p, -dt * (far - 260) * 0.02); lost = 1; } if (SP.p.y < -32) { SP.v.y += dt * (-32 - SP.p.y) * 3; lost = 2; }
  SP.warnT -= dt; if (lost && SP.warnT <= 0) { toast(lost === 1 ? "Drifting too far. Turning you back toward the station" : "Low enough. You'd start to feel the air"); SP.warnT = 6; }
  for (const s of SPX.solid) {
    const ab = _spu.copy(s.b).sub(s.a), k = Math.max(0, Math.min(1, _q.copy(SP.p).sub(s.a).dot(ab) / Math.max(1e-6, ab.lengthSq()))), d = _q.copy(SP.p).sub(s.a).addScaledVector(ab, -k), L = d.length(), r = s.r + 0.32;
    if (L < r && L > 1e-4) { SP.p.addScaledVector(d, r / L - 1); d.divideScalar(L); const into = -Math.min(0, SP.v.dot(d)); SP.v.addScaledVector(d, into * 1.3); if (into > 1) camShake = Math.max(camShake, 0.12); }
  }

  // the robot: banks into turns, noses up and down with climbs, jets glow with thrust
  SP.roll += (-SP.w * 0.32 - SP.roll) * Math.min(1, dt * 4); SP.pitch += (SP.v.y * 0.035 - SP.pitch) * Math.min(1, dt * 4);
  SPX.bot.position.copy(SP.p); SPX.bot.position.y += Math.sin(time * 1.6) * 0.06;
  SPX.bot.rotation.set(SP.roll, SP.h, SP.pitch, "YXZ");
  SPX.brush.rotation.y += dt * 30; SPX.turret.rotation.y += dt * 2;
  const lift = Math.max(0, up), fwd = Math.max(0, thr);
  SPX.jet.visible = true; SPX.jet.scale.set(1, 0.35 + lift * (0.8 + Math.random() * 0.4), 1); SPX.jet.material.opacity = 0.25 + lift * 0.35;
  SPX.back.visible = fwd > 0; SPX.back.scale.set(1, fwd * (1 + Math.random() * 0.5), 1); SPX.back.material.opacity = 0.5 * fwd;

  // the ribbon trail: newest point at the robot, fading to nothing
  const tp = SPX.trailPts; tp.unshift(SPX.bot.position.clone().addScaledVector(_f, -0.2)); if (tp.length > SPX.trailN) tp.pop();
  const pa = SPX.trail.geometry.attributes.position, ca = SPX.trail.geometry.attributes.color, cd = _t.copy(camera.position);
  for (let i = 0; i < SPX.trailN; i++) {
    const p = tp[Math.min(i, tp.length - 1)] || SP.p, nx = tp[Math.min(i + 1, tp.length - 1)] || p;
    const dir = _q.copy(p).sub(nx); if (dir.lengthSq() < 1e-6) dir.copy(_f);
    const side = dir.cross(_spu.copy(cd).sub(p)).normalize(), k = i < tp.length ? 1 - i / SPX.trailN : 0, w = 0.030 * k + 0.005;
    pa.setXYZ(i * 2, p.x + side.x * w, p.y + side.y * w, p.z + side.z * w); pa.setXYZ(i * 2 + 1, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w);
    const sp = Math.min(1, SP.v.length() / 10), near = Math.min(1, Math.max(0, (p.distanceTo(cd) - 2.5) / 3)), b = k * k * (0.2 + 0.8 * sp) * near * Math.max(0, 1 - p.distanceTo(SP.p) / 9) * (SPACEFIN.ok ? 0.26 / SPACEFIN.expo : 0.22);
    ca.setXYZ(i * 2, 0.30 * b, 0.95 * b, 0.86 * b); ca.setXYZ(i * 2 + 1, 0.30 * b, 0.95 * b, 0.86 * b);
  }
  pa.needsUpdate = ca.needsUpdate = true;

  // the orbit, and the light switch: off hurries you round to the night side, on to the next morning
  if (night !== SP.night) { SP.night = night; orbSwitch(night); toast(night ? "Round to the night side" : "Round to the morning side"); }
  orbMove(dt); SPU.uTime.value = time; spaceLight(dt); hemi.intensity = fill.intensity = 0;
  SPX.tick.forEach(f => f(dt, time)); SPX.clear += ((sunBehind() ? 0 : 1) - SPX.clear) * Math.min(1, dt * 14);
  // the Sun's shadows, for the part of the scene you're in
  const at = _q.copy(SP.p); if (SPX.shadeAt) SPX.shadeAt(at); sun.target.position.copy(at); sun.position.copy(at).addScaledVector(ORB.sun, 130);
  chaseSpace(dt, false);
  // something to say about what you're near, once each
  for (const n of SPX.near) if (!n.told && SP.warnT <= 0 && SP.p.distanceTo(n.c) < n.r) { n.told = true; toast(n.say); SP.warnT = 5; }
  spaceClock -= dt; if (spaceClock <= 0) { spaceClock = 0.5; const over = overName(ORB.lat, ORB.lon); hudAltEl.textContent = `${ORB.speed.toFixed(1)} km/s · ${Math.round(ORB.H * ORB.KM)} km up`; SP.over = over ? over[0].toUpperCase() + over.slice(1) : ""; spaceHudSync(); }
  adaptResolution();
}
// chase camera in 3D: behind and a little above, drag to look round, scroll to zoom
function chaseSpace(dt, snap) {
  const yaw = SP.h + CAM.yaw, cp = Math.cos(CAM.pitch), dist = CAM.dist + 1.5;
  const want = _q.set(-Math.cos(yaw) * cp, Math.sin(CAM.pitch), Math.sin(yaw) * cp).multiplyScalar(dist).add(SP.p).add(_t.set(0, 0.4, 0));
  const look = _spu.set(Math.cos(SP.h) * 1.4, 0.3, -Math.sin(SP.h) * 1.4).add(SP.p);
  camera.position.lerp(want, snap ? 1 : 1 - Math.exp(-dt * 5)); CAM.look.lerp(look, snap ? 1 : 1 - Math.exp(-dt * 8));
  if (camShake > 0) { camShake -= dt; camera.position.x += (Math.random() - 0.5) * camShake * 0.25; camera.position.y += (Math.random() - 0.5) * camShake * 0.25; }
  camera.lookAt(CAM.look);
  if (!CAM.drag) { CAM.idle += dt; if (CAM.idle > 1.4) CAM.yaw *= Math.exp(-dt * 1.6); }
}
document.getElementById("goSpace").addEventListener("click", () => {
  if (spaceUnlocked) enterSpace(); else toast("Locked. Hold Space (or Fly) for 10 seconds to break orbit");
});
document.getElementById("goCampus").addEventListener("click", () => leaveSpace());
