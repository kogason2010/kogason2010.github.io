/* js/space/doors.js — The station's doors. Every hatch has a pair that slide into the wall either side: they unlock and part
   as the robot comes up to them, stay open while it or the camera is in the way, and shut again behind it. A lab whose door
   is shut isn't drawn (js/space/aboard.js, abdSee), so the doors save work as well.
   The outer hatch, the one you fly into, is here too: its two halves are made in js/space/station.js.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const DOOR_GO = { near: 1.55, lead: 0.62, lock: 0.20, open: 0.62, shut: 0.85, wait: 0.55, travel: 0.845 };   // how near it opens (metres), how much sooner for each metre a second you're doing, and how long each part takes (seconds)

// Whatever has slid into the wall isn't there: a door is only drawn inside its frame. (Of a hatch's two level directions, the
// shorter distance from the middle of the station is always the one across it.)
const STI_CLIP = "{ vec3 dP = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz - uCabAt; if (min(abs(dP.x), abs(dP.z)) > 0.70) discard; }";
function stiClipped(m) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + STI_CLIP); };
  m.customProgramCacheKey = () => key + "door"; return m;
}
const stiDoorGlow = () => new THREE.ShaderMaterial({ toneMapped: false, uniforms: { ...SPU, uCabAt: CAB_U.uCabAt, uC: { value: new THREE.Color() } }, vertexShader: "varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `varying vec3 vP; uniform vec3 uC, uCabAt; ${SP_OUT} void main() { vec3 d = abs(vP - uCabAt); if (min(d.x, d.z) > 0.70) discard; gl_FragColor = spOut(uC, 1.0); }` });
// a picture for each room, about 0.3 m across (the names are over the doors): peaks from a mass spectrometer, a pair of ions, a column wound in a coil, somebody, and four ways out of the hub
const STI_MARK = {
  lcms(g, u) { [[-4.4, 1.4], [-3.0, 3.0], [-1.7, 5.6], [1.7, 7.2], [3.0, 4.2], [4.4, 1.9]].forEach(([x, h]) => { g.beginPath(); g.moveTo(x * u, 3.4 * u); g.lineTo(x * u, (3.4 - h) * u); g.stroke(); }); g.beginPath(); g.moveTo(-5.6 * u, 3.4 * u); g.lineTo(5.6 * u, 3.4 * u); g.stroke(); },
  ic(g, u) { [-3.3, 3.3].forEach(x => { g.beginPath(); g.arc(x * u, 0, 2.55 * u, 0, 7); g.stroke(); g.beginPath(); g.moveTo((x - 1.2) * u, 0); g.lineTo((x + 1.2) * u, 0); if (x < 0) { g.moveTo(x * u, -1.2 * u); g.lineTo(x * u, 1.2 * u); } g.stroke(); }); },
  gc(g, u) { [4.0, 2.75, 1.5].forEach(r => { g.beginPath(); g.arc(0, 0, r * u, 0, 7); g.stroke(); }); g.beginPath(); g.moveTo(-5.8 * u, -3.6 * u); g.lineTo(-1.9 * u, -3.6 * u); g.moveTo(5.8 * u, 3.6 * u); g.lineTo(1.9 * u, 3.6 * u); g.stroke(); },
  home(g, u) { g.beginPath(); g.arc(0, -2.0 * u, 1.9 * u, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-3.9 * u, 3.8 * u); g.bezierCurveTo(-3.9 * u, 0.4 * u, 3.9 * u, 0.4 * u, 3.9 * u, 3.8 * u); g.closePath(); g.stroke(); },
  hub(g, u) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * Math.PI / 3) * 1.8 * u, Math.sin(i * Math.PI / 3) * 1.8 * u); g.closePath(); g.stroke(); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(-1.15 * u, -3.3 * u); g.lineTo(0, -4.5 * u); g.lineTo(1.15 * u, -3.3 * u); g.stroke(); g.restore(); } },
};
// what's painted on one side of a pair, 1.36 m square: what's beyond it, a band of colour, and a word of advice. A few small letters choose one of the pictures; anything else is written out
function stiDoorArt(name, ink) {
  return ctex(1024, 1024, (g, w, h) => {
    g.clearRect(0, 0, w, h); const S = w / 1.36, X = x => w / 2 + x * S, Y = y => h / 2 - y * S, hole = () => { g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(X(0), Y(0), 0.165 * S, 0, 7); g.fill(); g.restore(); };
    g.fillStyle = ink; g.fillRect(0, Y(0.085), w, 0.17 * S); g.fillStyle = "rgba(255,255,255,0.92)"; for (let i = 0; i < 4; i++) [-1, 1].forEach(s => { const x = s * (0.24 + i * 0.075); g.globalAlpha = 0.92 - i * 0.2; g.beginPath(); g.moveTo(X(x), Y(0.045)); g.lineTo(X(x + s * 0.035), Y(0)); g.lineTo(X(x), Y(-0.045)); g.lineTo(X(x + s * 0.022), Y(-0.045)); g.lineTo(X(x + s * 0.057), Y(0)); g.lineTo(X(x + s * 0.022), Y(0.045)); g.fill(); }); g.globalAlpha = 1; hole();
    g.fillStyle = g.strokeStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; if (STI_MARK[name]) { g.save(); g.translate(X(0), Y(0.345)); g.lineWidth = 0.030 * S; g.lineCap = g.lineJoin = "round"; STI_MARK[name](g, 0.0315 * S); g.restore(); } else {
    let px = 0.27 * S; g.font = `800 ${px}px ${STI_SANS}`; const wide = g.measureText(name).width; if (wide > 1.06 * S) { px *= 1.06 * S / wide; g.font = `800 ${px}px ${STI_SANS}`; } g.fillText(name, X(0), Y(0.355)); }
    g.fillStyle = "#4a555e"; g.font = `600 ${0.036 * S}px ${STI_FONT}`; g.fillText("OPENS BY ITSELF", X(-0.32), Y(-0.27)); g.fillText("KEEP CLEAR", X(0.32), Y(-0.27));
    // yellow and black either side of the join, low down
    [-1, 1].forEach(s => { g.save(); g.beginPath(); g.rect(Math.min(X(s * 0.018), X(s * 0.058)), Y(-0.20), 0.04 * S, 0.30 * S); g.clip(); g.fillStyle = "#e3b53a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#22282d"; g.lineWidth = 0.022 * S; for (let i = -4; i < 14; i++) { const y = Y(-0.20) + i * 0.052 * S; g.beginPath(); g.moveTo(X(0) - 60, y - s * 60); g.lineTo(X(0) + 60, y + s * 60); g.stroke(); } g.restore(); });
  });
}
let stiDoorM = null;
// one pair. inn, out: what's on the hub's side and on the far side
function stiDoor(mod, s, parent, inn, out, inkIn, inkOut) {
  const M = stiDoorM = stiDoorM || { white: stiClipped(cabMade("panel", "#e4e8eb")), pale: stiClipped(cabMade("panel", "#f1f3f4")), steel: stiClipped(cabMade("brushed", "#c9ced2")), black: stiClipped(cabPlain("#15191d", 0.6)), rail: stiClipped(cabPlain("#2f6db3", 0.32, 0.55)) };
  const g = new THREE.Group(), glow = stiDoorGlow(), art = [out, inn].map((t, i) => stiClipped(cabPrint(stiDoorArt(t, i ? inkIn : inkOut)))), S = LIGHT ? 14 : 40, faces = [lkAt(0, 0, 0), lkAt(0, 0, 0, Math.PI)]; g.applyMatrix4(hatchM(mod, s, true)); parent.add(g);
  // each half (k: -1 on the left, 1 on the right) is a slab. The join isn't quite straight: each has a tongue that fits into the other
  const half = k => { const o = new THREE.Shape(), e = 0.700, join = [[0, -e], [0, -0.655], [0.06, -0.655], [0.06, -0.545], [0, -0.545], [0, 0.545], [-0.06, 0.545], [-0.06, 0.655], [0, 0.655], [0, e]]; o.moveTo(k * e, -e); join.forEach(([x, y]) => o.lineTo(x + k * 0.004, y)); o.lineTo(k * e, e); o.closePath(); return o; };
  const leaf = k => {
    const P = new LibParts(), q = new THREE.Group(); P.add(M.white, lkPlate(half(k), 0.054, 0.027, 4));
    faces.forEach((F, i) => { const at = (m, geo, N) => P.add(m, geo, N ? F.clone().multiply(N) : F), side = i ? -k : k;
      // raised panels above and below the band, their screws, and the rubber down the join
      [[0.355, 0.36], [-0.355, 0.36]].forEach(([y, h]) => { at(M.pale, lkBoard(0.53, h, 0.012, 0.004), lkAt(side * 0.345, y, 0.029)); [-1, 1].forEach(a => [-1, 1].forEach(b => at(M.steel, new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 8).rotateX(Math.PI / 2), lkAt(side * 0.345 + a * 0.245, y + b * (h / 2 - 0.020), 0.036)))); });
      at(M.black, lkBoard(0.012, 1.08, 0.004, 0), lkAt(side * 0.010, 0, 0.028)); at(M.steel, lkBoard(0.60, 0.010, 0.010, 0.002), lkAt(side * 0.40, 0.095, 0.029)); at(M.steel, lkBoard(0.60, 0.010, 0.010, 0.002), lkAt(side * 0.40, -0.095, 0.029)); at(M.black, lkBoard(0.030, 0.15, 0.010, 0.004), lkAt(side * 0.60, 0, 0.030));
      const u0 = side < 0 ? 0 : 0.5; at(art[i], cabFace(0.68, 1.36, u0, 0, u0 + 0.5, 1), lkAt(side * 0.34, 0, 0.0365)); });
    if (k < 0) P.add(M.black, lkBoard(0.026, 1.40, 0.012, 0), lkAt(0, 0, 0)); P.add(M.black, lkBoard(0.084, 0.136, 0.012, 0), lkAt(-k * 0.032, k * 0.600, 0));   // (rubber inside the slab, along the join: it's what shows in the crack)
    P.build(q, { shadow: false }).forEach(m => { m.receiveShadow = false; }); g.add(q); return q;
  };
  const L = leaf(-1), Rr = leaf(1);
  // the lock in the middle goes with one half: a collar, a ring of light, and a wheel that turns
  const wheel = new THREE.Group(); { const P = new LibParts(), Q = new LibParts(); faces.forEach(F => { P.add(M.steel, lkTurn([[0.150, 0.0], [0.150, 0.036], [0.142, 0.041], [0.128, 0.041], [0.126, 0.034]], S, 30).rotateX(Math.PI / 2), F); P.add(M.black, new THREE.CircleGeometry(0.127, S), F.clone().multiply(lkAt(0, 0, 0.0345))); P.add(glow, new THREE.RingGeometry(0.106, 0.119, S), F.clone().multiply(lkAt(0, 0, 0.0365)));
      Q.add(M.rail, new THREE.TorusGeometry(0.070, 0.0085, 8, S), F.clone().multiply(lkAt(0, 0, 0.0385))); Q.add(M.steel, lkTurn([[0.026, 0.030], [0.026, 0.043], [0.020, 0.047], [0, 0.047]], 20, 30).rotateX(Math.PI / 2), F); [0, 1, 2].forEach(i => { const a = i * Math.PI * 2 / 3; Q.add(M.rail, cabBar([Math.cos(a) * 0.02, Math.sin(a) * 0.02, 0.0385], [Math.cos(a) * 0.070, Math.sin(a) * 0.070, 0.0385], 0.0065), F); }); });
    [[P, Rr], [Q, wheel]].forEach(([p, to]) => p.build(to, { shadow: false }).forEach(m => { m.receiveShadow = false; })); Rr.add(wheel); }
  // the same light over the frame, on both sides
  { const P = new LibParts(); faces.forEach(F => { P.add(glow, cabFace(0.30, 0.016), F.clone().multiply(lkAt(0, 0.822, 0.0535))); }); P.build(g, { shadow: false }).forEach(m => { m.receiveShadow = false; }); }
  const d = { mod, s, g, L, R: Rr, wheel, glow, k: 0, lock: 0, want: false, wait: 0, cam: false }; STI.doors.push(d); return d;
}
function buildDoors() {
  STI.doors = []; STI.mods.forEach(mod => { mod.door = stiDoor(mod, 2.36, STI.g, mod.id, "hub", mod.ink, "#3b4650"); });
  const home = STI.mods[0]; STI.dock = stiDoor(home, home.s1 + 0.05, home.g, "HATCH", "KOGASON-1", "#3b4650", home.ink); STI.doors.forEach(stiDoorPut);
}
const stiEase = t => t * t * (3 - 2 * t), DOOR_SHUT = [1.0, 0.42, 0.06], DOOR_OPEN = [0.10, 1.0, 0.42];
function stiDoorPut(d) { const x = stiEase(d.k) * DOOR_GO.travel; d.L.position.x = -x; d.R.position.x = x; d.wheel.rotation.z = stiEase(d.lock) * Math.PI * 0.67; const c = d.glow.uniforms.uC.value, t = d.lock; c.setRGB(...DOOR_SHUT.map((a, i) => (a + (DOOR_OPEN[i] - a) * t) * 2.0)); }
// how far along its lab something is, and how far off to the side
const stiAlong = (d, p) => p.x * d.mod.dir[0] + p.z * d.mod.dir[2], stiAcross = (d, p) => Math.abs(d.mod.dir[0] ? p.z : p.x);
const _db = new THREE.Vector3(), _dc = new THREE.Vector3();
function stiDoorWant(d) {
  _db.copy(SP.p).sub(STN.at); _dc.copy(camera.position).sub(STN.at); const a = stiAlong(d, _db) - d.s, c = stiAlong(d, _dc) - d.s, r = Math.hypot(a, stiAcross(d, _db), _db.y), v = -(Math.sign(a) || 1) * (SP.v.x * d.mod.dir[0] + SP.v.z * d.mod.dir[2]);
  if (r < DOOR_GO.near + DOOR_GO.lead * Math.max(0, v)) return true;                                            // the robot's coming
  const inside = q => stiAlong(d, q) > 0 && stiAcross(d, q) < 1.3, between = (a > 0) !== (c > 0) && (inside(_db) || inside(_dc)) && Math.abs(a) < 6; if (between) return true;   // the camera hasn't followed it through yet
  return Math.abs(c) < 0.32 && stiAcross(d, _dc) < 0.75;                                                        // or is just in the doorway
}
// each frame, aboard. now: put them straight to where they ought to be
function moveDoors(dt, now) {
  STI.doors.forEach(d => {
    if (!worldBusy || now) d.want = stiDoorWant(d); if (now) { d.k = d.lock = d.want ? 1 : 0; d.wait = 0; stiDoorPut(d); return; } if (!(dt > 0)) return;
    const k = d.k, lock = d.lock; if (d.want) { d.wait = DOOR_GO.wait; if (d.lock < 1) d.lock = Math.min(1, d.lock + dt / DOOR_GO.lock); else if (d.k < 1) { if (d.k === 0) doorSound(true); d.k = Math.min(1, d.k + dt / DOOR_GO.open); } }
    else if (d.wait > 0) d.wait -= dt; else if (d.k > 0) { if (d.k === 1) doorSound(false); d.k = Math.max(0, d.k - dt / DOOR_GO.shut); } else if (d.lock > 0) d.lock = Math.max(0, d.lock - dt / DOOR_GO.lock); if (k !== d.k || lock !== d.lock) stiDoorPut(d);
  });
}
const stiDoorGap = d => stiEase(d.k) * DOOR_GO.travel;
// nothing goes through a door that isn't open enough for it. p: where it is now, was: where it was; half: how wide, back: how far off it's kept
function stiDoorStop(p, was, half, back) {
  let hit = null; STI.doors.forEach(d => { if (stiDoorGap(d) > half || stiAcross(d, p) > 0.9 || p.y < -1) return; const b = stiAlong(d, was) - d.s, a = stiAlong(d, p) - d.s, side = b >= 0 ? 1 : -1; if (a * side >= back || Math.abs(b) > 3 || Math.abs(a - b) > 1.5) return; const by = side * back - a; p.x += by * d.mod.dir[0]; p.z += by * d.mod.dir[2]; hit = d; }); return hit;
}
// can that lab be seen into from the hub?
const stiShut = id => { const m = STI.mods.find(q => q.id === id); return !!(m && m.door && m.door.k === 0); };
