/* instruments/nca-robot-arm/model.js — One of the four assembly-line robot arms, with its pedestal and feeder lift.
   buildArmRobot builds it (moving joints go in dyn); solveArm poses it with two-link inverse kinematics so the gripper
   reaches r.tip. js/chemistry/assembly.js drives four of them.
   The site loads this file as it is. To work on it offline, open index.html in this folder (see instruments/README.md).
   Built from the shared building blocks in js/core/helpers.js (box, cyl, plane, mat, tex, led, …). Sizes are in metres;
   +x points right, +y up and +z toward the front of the room.
   Other files use these names, so keep them as they are:
     armMesh, buildArmRobot, solveArm (js/chemistry/assembly.js) */
"use strict";

/* ---------- robot arms ---------- */
const ARM = { L1: 1.0, L2: 0.92, LG: 0.26, PED: 0.9, SH: 0.3, OFF: 0.1 };
const armWhite = 0xf3f5f4, armBlue = 0x2f6fb5, armDark = 0x2b3238;
const armMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12 });   // the same finish as the modules
const ARM_SIDES = typeof LIGHT !== "undefined" && LIGHT ? 16 : 30;
// one mesh out of coloured boxes b(w, h, d, x, y, z, colour), upright cylinders c(r, h, x, y, z, colour, true to lie it along z), and
// shapes turned on a lathe t([[radius, height], …], x, y, z, colour, true to lie it along z), and a cable w([[x, y, z], …], radius, colour)
function armMesh(build) {
  const parts = [], put = (g, col) => { paint(g, (a, b, d, k) => k.setHex(col)); parts.push(g); };
  build((w, h, d, x, y, z, c) => { const g = boxGeo(w, h, d); g.translate(x, y, z); put(g, c); },
    (r, h, x, y, z, c, lie) => { const g = new THREE.CylinderGeometry(r, r, h, ARM_SIDES); if (lie) g.rotateX(Math.PI / 2); g.translate(x, y, z); put(g, c); },
    (P, x, y, z, c, lie) => { const g = new THREE.LatheGeometry(P.map(q => new THREE.Vector2(q[0], q[1])), ARM_SIDES); if (lie) g.rotateX(Math.PI / 2); g.translate(x, y, z); put(g, c); },
    (P, r, c) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(q => new THREE.Vector3(...q))), 20, r, 7), c));
  const m = new THREE.Mesh(mergeGeos(parts), armMat); m.castShadow = true; m.receiveShadow = true; return m;
}
// a joint: a drum lying along z, its edges rounded, with a coloured cap set into each end
function armJoint(c, t, r, len, y) {
  const h = len / 2, e = Math.min(0.022, r * 0.2); t([[0, -h], [r - e, -h], [r - e * 0.3, -h + e * 0.3], [r, -h + e], [r, -h + e * 1.2], [r, h - e * 1.2], [r, h - e], [r - e * 0.3, h - e * 0.3], [r - e, h], [0, h]], 0, y || 0, 0, armWhite, true);
  [-1, 1].forEach(s => { c(r * 0.74, 0.012, 0, y || 0, s * (h + 0.003), armBlue, true); c(r * 0.22, 0.016, 0, y || 0, s * (h + 0.005), armDark, true); });
}
function buildArmRobot(x, z, picks, dyn) {
  const r = { x, z, picks, step: 0, t: 0, busy: false, carry: null, grip: 0, tip: new THREE.Vector3(x, 2.2, z + 0.6), home: new THREE.Vector3(x - 0.15, 2.25, z + 0.35) };
  r.tip.copy(r.home);
  // pedestal and base are static; the rest is a chain of joints
  const turned = (P, m) => { const q = new THREE.Mesh(new THREE.LatheGeometry(P.map(v => new THREE.Vector2(v[0], v[1])), ARM_SIDES), m); q.position.set(x, 0, z); q.castShadow = q.receiveShadow = true; chem.add(q); return q; };
  box(0.66, 0.035, 0.66, armDark, x, 0.018, z, chem, { roughness: 0.5 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, k]) => cyl(0.022, 0.022, 0.02, 0xb7c0c5, x + i * 0.27, 0.044, z + k * 0.27, chem, 8, { metalness: 0.6, roughness: 0.35 }));
  turned([[0.27, 0.036], [0.27, 0.07], [0.205, 0.12], [0.195, 0.14], [0.195, ARM.PED - 0.14], [0.205, ARM.PED - 0.12], [0.29, ARM.PED - 0.05], [0.30, ARM.PED - 0.04]], mat(armDark, { roughness: 0.45, metalness: 0.25 }));
  turned([[0.30, ARM.PED - 0.04], [0.306, ARM.PED - 0.03], [0.306, ARM.PED + 0.012], [0.30, ARM.PED + 0.02], [0, ARM.PED + 0.022]], mat(C.yellow, { roughness: 0.45 }));
  box(0.20, 0.26, 0.10, 0xdfe4e6, x, 0.42, z + 0.205, chem, { roughness: 0.5 }); box(0.16, 0.05, 0.004, armBlue, x, 0.49, z + 0.257, chem);
  const turret = new THREE.Group(); turret.position.set(x, ARM.PED + 0.03, z); dyn.add(turret); r.turret = turret;
  turret.add(armMesh((b, c, t, w) => {
    t([[0, 0], [0.235, 0], [0.24, 0.006], [0.24, 0.045], [0.225, 0.06], [0.205, 0.065], [0.20, 0.10], [0.195, 0.17], [0.17, 0.22], [0.11, 0.245], [0, 0.25]], 0, 0, 0, armWhite); t([[0.202, 0.098], [0.209, 0.102], [0.208, 0.124], [0.200, 0.128]], 0, 0, 0, armBlue);
    [-1, 1].forEach(s => t([[0, -0.045], [0.140, -0.045], [0.150, -0.035], [0.150, 0.035], [0.140, 0.045], [0, 0.045]], ARM.OFF, ARM.SH, s * 0.135, armWhite, true)); [-1, 1].forEach(s => { c(0.105, 0.012, ARM.OFF, ARM.SH, s * 0.184, armBlue, true); b(0.17, 0.20, 0.085, ARM.OFF - 0.02, ARM.SH - 0.10, s * 0.135, armWhite); });
    w([[-0.14, 0.10, 0.10], [-0.20, 0.24, 0.10], [-0.10, 0.44, 0.10], [0.04, 0.44, 0.10]], 0.017, armDark);
  }));
  const shoulder = new THREE.Group(); shoulder.position.set(ARM.OFF, ARM.SH, 0); turret.add(shoulder); r.shoulder = shoulder;
  shoulder.add(armMesh((b, c, t, w) => {
    c(0.132, 0.17, 0, 0, 0, armWhite, true); t([[0, 0], [0.088, 0.05], [0.090, 0.12], [0.084, 0.30], [0.078, 0.60], [0.076, ARM.L1 - 0.10], [0.070, ARM.L1 - 0.02], [0, ARM.L1]], 0, 0, 0, armWhite); t([[0.0835, ARM.L1 * 0.60], [0.0865, ARM.L1 * 0.605], [0.0855, ARM.L1 * 0.65], [0.0825, ARM.L1 * 0.655]], 0, 0, 0, armBlue);
    w([[-0.07, 0.14, 0.05], [-0.115, 0.26, 0.05], [-0.108, 0.55, 0.05], [-0.105, ARM.L1 - 0.18, 0.05], [-0.05, ARM.L1 - 0.04, 0.05]], 0.015, armDark); [0.30, 0.74].forEach(y => b(0.05, 0.03, 0.05, -0.095, y, 0.05, armDark));
  }));
  const elbow = new THREE.Group(); elbow.position.set(0, ARM.L1, 0); shoulder.add(elbow); r.elbow = elbow;
  elbow.add(armMesh((b, c, t, w) => { armJoint(c, t, 0.112, 0.25); t([[0, 0], [0.076, 0.06], [0.076, 0.13], [0.066, 0.30], [0.058, 0.60], [0.056, ARM.L2 - 0.08], [0.050, ARM.L2 - 0.01], [0, ARM.L2]], 0, 0, 0, armWhite); w([[-0.05, 0.10, 0.05], [-0.095, 0.24, 0.045], [-0.082, 0.50, 0.04], [-0.075, ARM.L2 - 0.14, 0.04], [-0.04, ARM.L2 - 0.02, 0.04]], 0.012, armDark); }));
  const wrist = new THREE.Group(); wrist.position.set(0, ARM.L2, 0); elbow.add(wrist); r.wrist = wrist;
  wrist.add(armMesh((b, c, t) => { armJoint(c, t, 0.078, 0.18); }));
  const tool = new THREE.Group(); wrist.add(tool); r.tool = tool;
  tool.add(armMesh((b, c, t) => { t([[0, 0.04], [0.052, 0.05], [0.056, 0.10], [0.062, 0.105], [0.062, 0.118], [0, 0.119]], 0, 0, 0, armWhite); b(0.21, 0.052, 0.085, 0, 0.143, 0, armDark); b(0.19, 0.012, 0.090, 0, 0.120, 0, 0xb7c0c5); }));
  // a ring of light at the wrist: green while it's working
  r.ledM = new THREE.MeshBasicMaterial({ color: 0x4fd8ff, toneMapped: false }); { const q = new THREE.Mesh(new THREE.CylinderGeometry(0.0585, 0.0585, 0.012, ARM_SIDES, 1, true), r.ledM); q.position.y = 0.085; tool.add(q); }
  r.fingers = [-1, 1].map(s => { const f = armMesh(b => { b(0.030, 0.070, 0.074, 0, 0.195, 0, 0x8b969d); b(0.018, 0.075, 0.060, s * -0.004, 0.232, 0, armDark); }); f.position.x = s * 0.07; tool.add(f); return f; });
  // a feeder lift beside each arm; the line puts the next part it needs on it
  const fx = x - 0.85, fz = z - 0.55; r.feeder = new THREE.Vector3(fx, 0.95, fz);
  box(0.56, 0.80, 0.62, 0xdfe4e6, fx, 0.50, fz, chem, { roughness: 0.45 }); box(0.50, 0.10, 0.56, armDark, fx, 0.05, fz, chem, { roughness: 0.6 }); box(0.60, 0.05, 0.66, armDark, fx, 0.925, fz, chem, { roughness: 0.5 }); box(0.62, 0.016, 0.68, C.yellow, fx, 0.957, fz, chem, { roughness: 0.45 });
  box(0.44, 0.03, 0.006, armBlue, fx, 0.80, fz + 0.312, chem); [0.30, 0.38, 0.46].forEach(y => box(0.36, 0.022, 0.006, armDark, fx, y, fz + 0.312, chem));
  return r;
}

// two-link IK in the arm's vertical plane, with the gripper kept pointing straight down
function solveArm(r) {
  const dx = r.tip.x - r.x, dz = r.tip.z - r.z, yaw = Math.atan2(-dz, dx);
  r.turret.rotation.y = yaw;
  const px = Math.hypot(dx, dz) - ARM.OFF, py = r.tip.y + ARM.LG - (ARM.PED + 0.03 + ARM.SH);
  const D = Math.min(ARM.L1 + ARM.L2 - 1e-3, Math.max(0.15, Math.hypot(px, py)));
  const phi = Math.atan2(px, py), gam = Math.acos(Math.max(-1, Math.min(1, (ARM.L1 * ARM.L1 + D * D - ARM.L2 * ARM.L2) / (2 * ARM.L1 * D))));
  const bet = Math.acos(Math.max(-1, Math.min(1, (ARM.L1 * ARM.L1 + ARM.L2 * ARM.L2 - D * D) / (2 * ARM.L1 * ARM.L2))));
  const a1 = phi - gam, a2 = Math.PI - bet, a3 = Math.PI - a1 - a2;
  r.shoulder.rotation.z = -a1; r.elbow.rotation.z = -a2; r.wrist.rotation.z = -a3;
  r.tool.rotation.y = -yaw;                                 // roll the tool so the gripper keeps facing the line
  r.fingers.forEach((f, i) => { f.position.x = (i ? 1 : -1) * (0.07 - r.grip * 0.035); });
}
