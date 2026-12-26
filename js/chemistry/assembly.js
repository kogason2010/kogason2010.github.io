/* js/chemistry/assembly.js — The robot assembly line in NCA's new hall: four robot arms stack a modular HPLC on pallets
   that index along a conveyor. Autosampler first, then the pump and detector, the degasser and system controller, and
   the solvent tray, with the column oven set alongside; a QC arch checks each finished system, and a carrier takes it away
   (js/chemistry/hall.js has the carriers, and the cell round the arms).
   The arms are solved each frame with simple two-link inverse kinematics, so they really reach for each part.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const ASM = {
  Z: 1.15, TOP: 0.9, PITCH: 1.6, X0: 5.2, slots: 7,              // conveyor line along +x; slot 0 is the infeed, 5 the QC arch, 6 the outfeed
  robots: [], pallets: [], phase: "work", t: 0, built: 0, dyn: null, belt: null, scan: null, qcLight: null, counter: null,
};
ASM.slotX = i => ASM.X0 + i * ASM.PITCH;

/* ---------- the parts: each module and each arm is an instrument (instruments/nca-hplc-modules, instruments/nca-robot-arm) ---------- */
// One of each part is made and its meshes joined up; the ones on the line are copies that share its shapes
function linePart(kind) {
  const K = linePart.made = linePart.made || {}; if (!K[kind]) { const m = makeModule(kind); mergeStatic(m, new Set()); K[kind] = chemPart(m);
    // (only the case casts a shadow: the buttons and labels on it are inside its outline)
    let big = null, most = 0; const b = new THREE.Box3(), s = new THREE.Vector3(); m.updateMatrixWorld(true); m.traverse(o => { if (!o.isMesh) return; b.setFromObject(o).getSize(s); const v = s.x * s.y * s.z; if (o.castShadow && v > most) { most = v; big = o; } }); if (kind !== "tray") m.traverse(o => { if (o.isMesh) o.castShadow = o === big; }); }
  const c = K[kind].clone(); c.userData = Object.assign({}, K[kind].userData); return c;
}
// put the arm's next part on its feeder lift, rising into place unless instant
function refillFeeder(r, instant) {
  const kind = r.picks[r.step % r.picks.length];
  const m = linePart(kind); m.position.copy(r.feeder); m.position.y += 0.02; ASM.dyn.add(m); r.stock = m;
  m.userData.rise = instant ? 1 : 0; if (!instant) m.scale.set(1, 0.01, 1);
}
/* ---------- the line ---------- */
function newPallet(slot, upTo) {
  const p = { slot, x: ASM.slotX(slot), g: new THREE.Group(), stack: [], oven: null, qc: false };
  p.g.position.set(p.x, ASM.TOP, ASM.Z); ASM.dyn.add(p.g);
  const plate = armMesh(b => { b(0.96, 0.036, 0.70, 0, 0.020, 0, 0x3a444b); b(0.90, 0.012, 0.64, 0, 0.042, 0, 0x59656d); [-0.33, 0.33].forEach(z => b(0.96, 0.020, 0.035, 0, 0.046, z, 0x2f6fb5)); [[-0.42, -0.26], [0.42, -0.26], [-0.42, 0.26], [0.42, 0.26]].forEach(([x, z]) => b(0.05, 0.02, 0.05, x, 0.054, z, 0xb7c0c5)); }); p.g.add(plate);
  // pallets further down the line arrive already carrying what earlier stations added
  const order = [...STACK, "oven"];
  order.slice(0, upTo || 0).forEach(k => addToPallet(p, linePart(k)));
  ASM.pallets.push(p); return p;
}
const STACK_X = -0.13, OVEN_X = STACK_X + MOD.W / 2 + 0.013 * MOD.W / NexeraModules.width + MOD_KINDS.oven.w / 2;
function stackTop(p) { return 0.052 + p.stack.reduce((a, m) => a + m.userData.h, 0); }
function placeOn(p, kind) { return kind === "oven" ? new THREE.Vector3(OVEN_X, 0.052, 0) : new THREE.Vector3(STACK_X, stackTop(p), 0); }
function addToPallet(p, m) {
  const at = placeOn(p, m.userData.kind); m.position.copy(at); m.scale.set(1, 1, 1); p.g.add(m);
  if (m.userData.kind === "oven") p.oven = m; else p.stack.push(m);
}
// where each part is gripped: its top centre (the tray by its handle bar)
const gripHeight = kind => NexeraModules.gripHeight(kind, MOD.W);

function buildAssembly() {
  modTextures();
  ASM.dyn = new THREE.Group(); chem.add(ASM.dyn);
  const x0 = ASM.slotX(0) - 0.7, x1 = ASM.slotX(ASM.slots - 1) + 0.6, L = x1 - x0, cx = (x0 + x1) / 2, Z = ASM.Z, T = ASM.TOP;
  const g = hotGroup("assembly", "Robot assembly line", new THREE.Vector3(9.8, 3.25, Z - 0.4), chem, "chem");
  // conveyor: two rails with a groove along them, legs on feet, a dark belt whose texture runs when the line indexes, and the
  // rollers it turns round at each end
  const P = new LibParts(), M = HM, b = (m, w, h, d, x, y, z, o) => P.board(m, w, h, d, x, y, z, o);
  [0.335, -0.335].forEach(dz => { b(M.alu, L, 0.13, 0.045, cx, T - 0.075, Z + dz, { e: 0.006 }); [0.03, -0.03].forEach(q => b(M.dark, L, 0.012, 0.004, cx, T - 0.075 + q, Z + dz + Math.sign(dz) * 0.0225, { e: 0.001 })); });
  for (let x = x0 + 0.35; x < x1; x += 1.58) { [0.32, -0.32].forEach(dz => { b(M.alu, 0.065, T - 0.17, 0.065, x, (T - 0.17) / 2 + 0.03, Z + dz, { e: 0.006 }); P.add(M.black, lkTurn([[0.05, 0], [0.05, 0.014], [0.018, 0.024], [0.018, 0.05]], 14), lkAt(x, 0, Z + dz)); }); b(M.alu, 0.045, 0.045, 0.60, x, 0.24, Z, { e: 0.005 }); }
  b(M.alu, L - 0.5, 0.045, 0.045, cx, 0.24, Z, { e: 0.005 }); [x0, x1].forEach(x => P.add(M.steel, new THREE.CylinderGeometry(0.05, 0.05, 0.62, 20).rotateX(Math.PI / 2), lkAt(x, T - 0.07, Z)));
  // the drive under it, and the cabinet that runs it
  b(M.navy, 0.42, 0.22, 0.26, cx - 0.8, T - 0.28, Z, { e: 0.02 }); P.add(M.steel, new THREE.CylinderGeometry(0.075, 0.075, 0.36, 20).rotateZ(Math.PI / 2), lkAt(cx - 0.42, T - 0.28, Z)); [3.7, 7.4].forEach(d => { b(M.pale, 0.62, 0.44, 0.34, x0 + d, 0.52, Z, { e: 0.012 }); b(M.blue, 0.52, 0.03, 0.006, x0 + d, 0.68, Z + 0.172); });
  const beltT = tex((c, w, h) => { c.fillStyle = "#23282c"; c.fillRect(0, 0, w, h); c.fillStyle = "#30363b"; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 6, h); }, 128, 32);
  beltT.wrapS = beltT.wrapT = THREE.RepeatWrapping; beltT.repeat.set(L / 0.25, 1);
  ASM.belt = plane(L, 0.62, new THREE.MeshStandardMaterial({ map: beltT, roughness: 0.8 }), cx, T - 0.018, Z, 0, g); ASM.belt.rotation.x = -Math.PI / 2; ASM.beltT = beltT;
  // rollers out to the carriers, where pallets come onto the line and leave it (js/chemistry/hall.js)
  [0, ASM.slots - 1].forEach(s => { const x = ASM.slotX(s); [-0.49, 0.49].forEach(d => { b(M.alu, 0.05, 0.11, 0.60, x + d, T - 0.07, Z + 0.655, { e: 0.006 }); b(M.alu, 0.05, T - 0.12, 0.05, x + d, (T - 0.12) / 2, Z + 0.90, { e: 0.005 }); }); for (let i = 0; i < 6; i++) P.add(M.steel, new THREE.CylinderGeometry(0.03, 0.03, 0.93, 14).rotateZ(Math.PI / 2), lkAt(x, T - 0.045, Z + 0.42 + i * 0.095)); });
  // the check over slot 5: a white arch, a bar of light that scans whatever is under it, and a lamp that says it passed
  const qx = ASM.slotX(5), arch = new THREE.Shape(), inn = new THREE.Path(), rr = (S, w, h, y, r) => { S.moveTo(-w + r, y); S.lineTo(w - r, y); S.quadraticCurveTo(w, y, w, y + r); S.lineTo(w, y + h - r); S.quadraticCurveTo(w, y + h, w - r, y + h); S.lineTo(-w + r, y + h); S.quadraticCurveTo(-w, y + h, -w, y + h - r); S.lineTo(-w, y + r); S.quadraticCurveTo(-w, y, -w + r, y); };
  rr(arch, 0.66, 1.86, T - 0.16, 0.16); rr(inn, 0.53, 1.58, T - 0.04, 0.09); arch.holes.push(inn); P.add(M.white, lkPlate(arch, 0.34, 0.17, 8), lkAt(qx, 0, Z, Math.PI / 2)); b(M.dark, 0.30, T - 0.18, 0.16, qx, (T - 0.18) / 2, Z - 0.56); b(M.dark, 0.30, T - 0.18, 0.16, qx, (T - 0.18) / 2, Z + 0.56); [1, -1].forEach(s => b(M.blue, 0.006, 0.05, 1.0, qx + s * 0.173, T + 1.62, Z));
  ASM.scan = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.04), new THREE.MeshBasicMaterial({ color: 0x5ff0dc, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  ASM.scan.rotation.y = Math.PI / 2; ASM.scan.position.set(qx, T + 0.4, Z); ASM.dyn.add(ASM.scan);
  ASM.qcLight = new THREE.MeshBasicMaterial({ color: 0x334047, toneMapped: false });
  { const q = new THREE.Mesh(new THREE.BoxGeometry(0.348, 0.035, 0.70), ASM.qcLight); q.position.set(qx, T + 1.715, Z); ASM.dyn.add(q); }
  P.build(g);
  { const [a, b2, y, z] = CHEM_LINE, s = box(b2 - a, 0.012, 0.012, FX_CHEM.kick, (a + b2) / 2, y, z, g); s.castShadow = s.receiveShadow = false; }   // a slim strip of light under its front edge
  // the four arms, each with its part list, in stack order (see STACK in instruments/nca-hplc-modules/model.js)
  ASM.robots = [["sampler"], ["pumpA", "detector"], ["degasser", "controller"], ["tray", "oven"]].map((picks, i) => { const r = buildArmRobot(ASM.slotX(i + 1), Z - 1.0, picks, ASM.dyn); r.i = i; refillFeeder(r, true); return r; });
  buildCell(g);   // the frame round them, its lights and guards
  // pallets already in flight, so the line is busy from the start
  const preset = [0, 0, 1, 3, 5, 7, 7];                      // parts each pallet already carries: what the stations before it have added
  for (let s = 0; s < ASM.slots - 1; s++) { const p = newPallet(s, preset[s]); if (s >= 5) p.qc = true; }
  buildCarts();
  ASM.phase = "work"; ASM.t = 0; startRobots();
  hotspots[hotspots.length - 1].focus = { center: new THREE.Vector3(9.0, 1.7, Z - 0.4), size: new THREE.Vector3(6.0, 2.4, 2.2) }; hotspots[hotspots.length - 1].front = [0.25, 0, 1];
}
function palletAt(slot) { return ASM.pallets.find(p => p.slot === slot); }
function startRobots() { ASM.robots.forEach((r, i) => { r.pallet = palletAt(i + 1); r.queue = r.pallet ? r.picks.slice() : []; r.busy = r.queue.length > 0; r.t = 0; r.seg = 0; }); }

// one pick-and-place: a list of moves (target, seconds), with grip and release at the right moments
const PICK_T = [0.7, 0.35, 0.2, 0.35, 0.8, 0.35, 0.2, 0.35];
const easeIO = u => u * u * (3 - 2 * u);
function robotWaypoints(r, kind) {
  const p = r.pallet, place = placeOn(p, kind).add(p.g.position), gh = gripHeight(kind);
  const fe = r.feeder.clone(); fe.y += 0.02;
  const lift = kind === "tray" ? 0.3 : 0.28;                     // clearance over whatever is already on the stack
  const aboveF = fe.clone().setY(Math.max(fe.y + gh + lift, 2.0)), atF = fe.clone().setY(fe.y + gh - 0.02);
  const aboveP = place.clone().setY(Math.max(place.y + gh + lift, 2.1)), atP = place.clone().setY(place.y + gh - 0.02);
  return [aboveF, atF, atF, aboveF, aboveP, atP, atP, aboveP];
}
function updateRobot(r, dt) {
  if (!r.busy) { r.tip.lerp(r.home, 1 - Math.exp(-dt * 3)); r.grip += (0 - r.grip) * Math.min(1, dt * 8); solveArm(r); return; }
  if (!r.way) { r.kind = r.queue[0]; r.pad.draw(r, r.i, "busy", r.kind); r.beacon.color.setHex(0x46e08a); r.ledM.color.setHex(0x46e08a); r.way = robotWaypoints(r, r.kind); r.from = r.tip.clone(); r.seg = 0; r.t = 0; }
  r.t += dt; const dur = PICK_T[r.seg], u = easeIO(Math.min(1, r.t / dur));
  r.tip.lerpVectors(r.from, r.way[r.seg], u);
  if (r.seg === 2) r.grip = u;                                    // close on the part
  if (r.seg === 6) r.grip = 1 - u;                                // let go
  if (r.carry) { r.carry.position.set(r.tip.x, r.tip.y - gripHeight(r.kind) + 0.02, r.tip.z); }
  if (r.t >= dur) {
    if (r.seg === 2 && r.stock) { r.carry = r.stock; r.stock = null; }                                                  // picked up
    if (r.seg === 6 && r.carry) { addToPallet(r.pallet, r.carry); r.carry = null; r.step++; refillFeeder(r, false); }   // set down, and a new part rises
    r.from = r.way[r.seg].clone(); r.seg++; r.t = 0;
    if (r.seg >= r.way.length) { r.way = null; r.queue.shift(); if (!r.queue.length) { r.busy = false; r.pad.draw(r, r.i, "ready"); r.beacon.color.setHex(0xffb648); r.ledM.color.setHex(0x4fd8ff); hallWallDraw(); } }
  }
  solveArm(r);
}
function updateAssembly(dt, time) {
  if (!ASM.dyn) return;
  ASM.robots.forEach(r => {
    updateRobot(r, dt);
    if (r.stock && r.stock.userData.rise < 1) { r.stock.userData.rise = Math.min(1, r.stock.userData.rise + dt / 0.7); r.stock.scale.y = Math.max(0.01, easeIO(r.stock.userData.rise)); }
  });
  ASM.t += dt;
  const qcP = palletAt(5);
  if (ASM.phase === "work") {
    // the QC arch sweeps the system under it, then lights green
    const sweep = Math.min(1, ASM.t / 2.4);
    ASM.scan.position.y = ASM.TOP + 0.1 + 1.3 * (0.5 - 0.5 * Math.cos(sweep * Math.PI * 2));
    ASM.scan.material.opacity = qcP ? 0.85 * (sweep < 1 ? 1 : 0) : 0;
    ASM.qcLight.color.setHex(qcP && sweep >= 1 ? 0x3fe07a : 0x334047);
    if (qcP && sweep >= 1) qcP.qc = true;
    if (ASM.robots.every(r => !r.busy) && ASM.t > 2.8 && palletAt(0) && !palletAt(ASM.slots - 1)) {   // (once a carrier has brought a pallet and another has gone off with the last system)
      ASM.phase = "index"; ASM.t = 0; ASM.pallets.forEach(p => { p.from = p.x; }); }
  } else {
    // index: everything moves one station along; the belt runs with it
    const u = easeIO(Math.min(1, ASM.t / 1.8));
    ASM.pallets.forEach(p => { p.x = p.from + ASM.PITCH * u; p.g.position.x = p.x; });
    ASM.beltT.offset.x = (ASM.beltBase || 0) - u * ASM.PITCH / (0.25 * 1);
    ASM.scan.material.opacity = 0;
    if (ASM.t >= 1.8) {
      ASM.beltBase = ((ASM.beltBase || 0) - ASM.PITCH / 0.25) % 1;
      ASM.pallets.forEach(p => { p.slot++; p.x = ASM.slotX(p.slot); p.g.position.x = p.x; });
      ASM.phase = "work"; ASM.t = 0; startRobots(); hallWallDraw();
    }
  }
}
