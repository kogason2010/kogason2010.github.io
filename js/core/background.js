/* js/core/background.js — Floating molecules behind the diorama.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- Background: slow floating molecules around the diorama ---------- */
const bgGroup = new THREE.Group(); scene.add(bgGroup);
// Eight molecules from the lab's own work, as ball-and-stick models: caffeine twice, aspirin, benzene, water, carbon dioxide,
// acetonitrile and methanol. Each is turned to its own angle and painted once, then again out of focus for the far ones.
// atoms: [element, x, y, z] in ångströms; bonds: [from, to, how many]
const BG_MOLS = (() => {
  const ring = [90, 30, -30, -90, -150, 150].map(a => [Math.cos(a * Math.PI / 180) * 1.39, Math.sin(a * Math.PI / 180) * 1.39]), out = (i, r) => [ring[i][0] * r / 1.39, ring[i][1] * r / 1.39], six = [[0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1]];
  const caffeine = { atoms: [["C", ...ring[0], 0], ["C", ...ring[1], 0], ["C", ...ring[2], 0], ["N", ...ring[3], 0], ["C", ...ring[4], 0], ["N", ...ring[5], 0], ["N", 2.52, 1.12, 0], ["C", 3.34, 0, 0], ["N", 2.52, -1.12, 0], ["O", 0, 2.61, 0], ["O", -2.26, -1.30, 0], ["C", -2.47, 1.43, 0], ["C", 0, -2.86, 0], ["C", 2.98, 2.50, 0], ["H", 4.42, 0, 0]],
    bonds: [[0, 1, 1], [1, 2, 2], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 0, 1], [1, 6, 1], [6, 7, 1], [7, 8, 2], [8, 2, 1], [0, 9, 2], [4, 10, 2], [5, 11, 1], [3, 12, 1], [6, 13, 1], [7, 14, 1]] };
  const benzene = { atoms: [...ring.map(q => ["C", ...q, 0]), ...ring.map((q, i) => ["H", ...out(i, 2.48), 0])], bonds: [...six, ...ring.map((q, i) => [i, i + 6, 1])] };
  const aspirin = { atoms: [...ring.map(q => ["C", ...q, 0]), ["C", 2.53, 1.46, 0], ["O", 2.60, 2.70, 0.2], ["O", 3.66, 0.82, -0.2], ["O", 2.38, -1.42, 0.3], ["C", 2.60, -2.72, 0], ["O", 1.72, -3.52, -0.4], ["C", 3.98, -3.22, 0.4]], bonds: [...six, [1, 6, 1], [6, 7, 2], [6, 8, 1], [2, 9, 1], [9, 10, 1], [10, 11, 2], [10, 12, 1]] };
  const water = { atoms: [["O", 0, 0.1, 0], ["H", 0.76, -0.49, 0], ["H", -0.76, -0.49, 0]], bonds: [[0, 1, 1], [0, 2, 1]] }, co2 = { atoms: [["C", 0, 0, 0], ["O", 1.16, 0, 0], ["O", -1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] };
  const tetra = (x, s) => [[0, 1.03], [0.89, -0.51], [-0.89, -0.51]].map(([y, z]) => ["H", x + 0.36 * s, y, z]), mecn = { atoms: [["C", -1.2, 0, 0], ["C", 0.26, 0, 0], ["N", 1.42, 0, 0], ...tetra(-1.2, -1)], bonds: [[0, 1, 1], [1, 2, 3], [0, 3, 1], [0, 4, 1], [0, 5, 1]] };
  const meoh = { atoms: [["C", -0.7, 0, 0], ["O", 0.72, 0, 0], ["H", 1.02, 0.9, 0], ...tetra(-0.7, -1)], bonds: [[0, 1, 1], [1, 2, 1], [0, 3, 1], [0, 4, 1], [0, 5, 1]] };
  return [[caffeine, 0.5, 0.35, 0.2, 4.6], [aspirin, -0.45, 0.4, 0.5, 5.4], [benzene, 0.7, 0.5, 0.1, 3.5], [water, 0.2, 0.5, 0.3, 1.9], [caffeine, -0.6, -0.5, 1.9, 4.6], [co2, 0.3, 0.6, 0.5, 2.4], [mecn, 0.3, 0.5, -0.5, 2.9], [meoh, 0.4, -0.4, 0.4, 2.4]];
})();
const molTex = tex((g, w) => {
  const S = w / 4, LOOK = { C: [0.50, "#c4e6f0", "#4f97b6", "#235a78"], O: [0.48, "#ffc4b4", "#ef6a52", "#9c2f22"], N: [0.49, "#c3d8ff", "#4f86ee", "#234a9c"], H: [0.31, "#ffffff", "#dfe9ef", "#94a7b4"] };
  BG_MOLS.forEach(([m, rx, ry, rz, half], i) => {
    const E = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)), n = m.atoms.length, c = m.atoms.reduce((s, a) => s.add(new THREE.Vector3(a[1], a[2], a[3])), new THREE.Vector3()).divideScalar(n), P = m.atoms.map(a => new THREE.Vector3(a[1], a[2], a[3]).sub(c).applyMatrix4(E)), k = S * 0.44 / half, X = i % 4 * S + S / 2, Y = Math.floor(i / 4) * S + S / 2;
    g.save(); g.beginPath(); g.rect(X - S / 2, Y - S / 2, S, S); g.clip(); g.lineCap = "round";
    const things = [...P.map((p, j) => [p.z, 0, j]), ...m.bonds.map((b, j) => [(P[b[0]].z + P[b[1]].z) / 2 - 0.05, 1, j])].sort((a, b) => a[0] - b[0]);
    things.forEach(([, bond, j]) => {
      if (bond) { const [a, b, times] = m.bonds[j], p = P[a], q = P[b], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, wide = 0.17 * k; for (let t = 0; t < times; t++) { const o = (t - (times - 1) / 2) * 0.30 * k, ox = -dy / l * o, oy = dx / l * o, W = times > 1 ? wide * 0.72 : wide; [["#4b6072", 1], ["#93a6b5", 0.62], ["#dbe6ed", 0.22]].forEach(([col, f], z) => { g.strokeStyle = col; g.lineWidth = W * f * 1.35; g.beginPath(); g.moveTo(X + p.x * k + ox - z * 0.3, Y - p.y * k - oy - z * 0.3); g.lineTo(X + q.x * k + ox - z * 0.3, Y - q.y * k - oy - z * 0.3); g.stroke(); }); } return; }
      const p = P[j], [r, hi, mid, lo] = LOOK[m.atoms[j][0]], x = X + p.x * k, y = Y - p.y * k, R = r * k * (1 + p.z * 0.05), q = g.createRadialGradient(x - R * 0.36, y - R * 0.40, R * 0.06, x, y, R); q.addColorStop(0, "#ffffff"); q.addColorStop(0.18, hi); q.addColorStop(0.62, mid); q.addColorStop(1, lo); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    });
    g.restore();
  });
  // the same eight again below, out of focus: shrunk to a few pixels and stretched back
  const s = document.createElement("canvas"); s.width = w / 14; s.height = w / 28; const q = s.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(g.canvas, 0, 0, w, w / 2, 0, 0, s.width, s.height); g.imageSmoothingQuality = "high"; g.drawImage(s, 0, w / 2, w, w / 2);
}, LIGHT ? 512 : 1024, LIGHT ? 512 : 1024);
const glowTex = tex((g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,0.6)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); }, 64, 64);
const BG_COLS = [0x63d3ff, 0x4fd1b8, 0xb48cff, 0xffb24a, 0x7aa2ff].map(c => new THREE.Color(c));
const viewDir = HOME.clone().sub(TARGET).normalize();
function bgCloud(n, size, map, opacity, clear) {   // clear: how far they keep from the line of sight to the room, so that it doesn't hide them
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = new Float32Array(n * 3), ph = new Float32Array(n);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    do { v.set(-24 + Math.random() * 34, -9 + Math.random() * 22, -24 + Math.random() * 34); }
    while ((Math.abs(v.x) < 5.2 && Math.abs(v.z) < 5.2 && v.y > -1.5 && v.y < 6.5) || v.clone().sub(TARGET).dot(viewDir) > 1.5 || (clear && v.clone().sub(TARGET).projectOnPlane(viewDir).length() < clear));
    base.set([v.x, v.y, v.z], i * 3); pos.set([v.x, v.y, v.z], i * 3); ph[i] = Math.random() * 6.28;
    const c = BG_COLS[i % BG_COLS.length]; col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, opacity, depthWrite: false, sizeAttenuation: true }));
  pts.frustumCulled = false; bgGroup.add(pts);
  return { geo, pos, base, ph, n };
}
const bgHex = bgCloud(LIGHT ? 22 : 34, 3.5, molTex, 0.94, 6.2), bgDots = bgCloud(240, 0.35, glowTex, 0.55);
{ // which molecule each one is, how it's turned, how big, and whether it's far enough off to be out of focus
  const n = bgHex.n, K = new Float32Array(n * 4), v = new THREE.Vector3(), m = bgHex.geo, C = m.attributes.color; for (let i = 0; i < n; i++) { v.set(bgHex.base[i * 3], bgHex.base[i * 3 + 1], bgHex.base[i * 3 + 2]); const far = -v.clone().sub(TARGET).dot(viewDir), kind = i % 8, soft = far > 13 || i % 5 === 0 ? 1 : 0; K.set([kind + soft * 8, (i * 2.4) % 6.283, [1.15, 1.25, 0.95, 0.62, 1.0, 0.72, 0.8, 0.72][kind] * (soft ? 1.25 : 1), (i % 2 ? 1 : -1) * (0.03 + 0.05 * ((i * 7) % 5) / 5)], i * 4); const f = soft ? 0.5 : 1; C.setXYZ(i, f, f, f); }
  m.setAttribute("aKind", new THREE.BufferAttribute(K, 4)); const M = bgGroup.children[0].material; M.alphaTest = 0.01;
  M.onBeforeCompile = sh => {
    sh.uniforms.uTurn = bgHex.turn = { value: 0 };
    sh.vertexShader = sh.vertexShader.replace("uniform float size;", "uniform float size, uTurn; attribute vec4 aKind; varying vec3 vKind;").replace("gl_PointSize = size;", "gl_PointSize = size * aKind.z; vKind = vec3( mod( aKind.x, 4.0 ), floor( aKind.x / 4.0 ), aKind.y + uTurn * aKind.w );");
    sh.fragmentShader = sh.fragmentShader.replace("uniform float opacity;", "uniform float opacity; varying vec3 vKind;").replace("#include <map_particle_fragment>", "{ vec2 q = gl_PointCoord - 0.5; float c = cos( vKind.z ), s = sin( vKind.z ); q = vec2( c * q.x - s * q.y, s * q.x + c * q.y ); if ( max( abs( q.x ), abs( q.y ) ) > 0.49 ) discard; vec4 t = texture2D( map, vec2( ( vKind.x + 0.5 + q.x ) / 4.0, 1.0 - ( vKind.y + 0.5 + q.y ) / 4.0 ) ); diffuseColor.rgb = mapTexelToLinear( vec4( t.rgb, 1.0 ) ).rgb; diffuseColor.a *= t.a * vColor.r; }").replace("#include <color_fragment>", "");
  };
}
function updateBg(time) {
  if (bgHex.turn) bgHex.turn.value = time;
  [bgHex, bgDots].forEach((c, k) => {
    for (let i = 0; i < c.n; i++) {
      const j = i * 3, p = c.ph[i];
      c.pos[j] = c.base[j] + Math.sin(time * 0.11 + p) * 0.6;
      c.pos[j + 1] = c.base[j + 1] + Math.sin(time * (0.22 + k * 0.1) + p * 1.3) * (0.8 + k * 0.3);
      c.pos[j + 2] = c.base[j + 2] + Math.cos(time * 0.09 + p) * 0.6;
    }
    c.geo.attributes.position.needsUpdate = true;
  });
}

lab.updateMatrixWorld(true);
{ const ab = new THREE.Box3(), ac = new THREE.Vector3();
  hotspots.forEach(h => { ab.setFromObject(h.focusObj || h.group); ab.getCenter(ac); h.anchor.set(ac.x, ab.max.y + 0.28, ac.z); });
  // the workstation's tag sits at keyboard level so it doesn't collide with the Nexera IC tag above it
  hotspots.find(h => h.key === "icpc").anchor.set(BX + 0.3, BT + 0.12, pcZ - 0.05); }
