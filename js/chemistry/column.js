/* js/chemistry/column.js — "Inside a column": the UHPLC's column built six metres long, in glass, so you can watch a sample
   come apart. It plays whatever the UHPLC is running, from the same model (js/chemistry/lc.js): each band is where the
   model says it is, as wide as the column's plate count makes it. With nothing running it goes through the samples by itself.
   The packing is drawn by the shader: every silica bead is worked out for the pixel it's in, so there's nothing to load.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const GCOL = { x0: 1.95, x1: 8.15, y: 1.34, z: 4.75, r: 0.36, run: null, own: null, turn: 0, rest: 0, wait: 0, U: null, clock: 0, drawn: "" };
function gcolBeads() {
  const L = GCOL.x1 - GCOL.x0, U = GCOL.U = { uX: { value: new Float32Array(5).fill(-9) }, uS: { value: new Float32Array(5).fill(0.02) }, uC: { value: Array.from({ length: 5 }, () => new THREE.Color()) }, uPhi: { value: new THREE.Vector2() }, uFlow: { value: 0 }, uGlow: { value: 0.3 } };
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }), n = LIGHT ? 26 : 32, d = 2 * Math.PI * GCOL.r / n; m.userData.trueColor = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vQ; varying vec3 vAlong, vRound;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvQ = vec2( uv.x * ${L.toFixed(3)}, uv.y * ${n.toFixed(1)} ); vAlong = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) ); vRound = normalize( normalMatrix * vec3( 0.0, - normal.z, normal.y ) );`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vQ; varying vec3 vAlong, vRound; uniform float uX[ 5 ], uS[ 5 ], uFlow, uGlow; uniform vec3 uC[ 5 ]; uniform vec2 uPhi;
vec3 beadRnd( vec2 c ) { vec3 q = fract( vec3( c.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) + 0.013 ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.xxy + q.yzz ) * q.zyx ); }
// the bead nearest the glass at q (along the tube and round it, counted in beads): which way it faces, and how far out it comes
vec4 bead( vec2 q, float lay, out vec2 id ) {
	float row = floor( q.x / 0.866 ); vec4 best = vec4( 0.0, 0.0, 1.0, -1.0 ); id = vec2( 0.0 );
	for ( int i = -1; i < 2; i ++ ) for ( int j = -1; j < 2; j ++ ) {
		float r = row + float( i ), odd = mod( r, 2.0 ) * 0.5, c = floor( q.y - odd ) + float( j ); vec2 k = vec2( r, mod( c, ${n.toFixed(1)} ) ); vec3 h = beadRnd( k + lay * 57.0 );
		vec2 at = vec2( ( r + 0.5 ) * 0.866, c + odd + 0.5 ) + ( h.xy - 0.5 ) * 0.20, e = q - at; float R = 0.47 + 0.07 * h.z, z = R * R - dot( e, e ); if ( z > 0.0 ) { z = sqrt( z ); float o = z + ( h.x - 0.5 ) * 0.16; if ( o > best.w ) { best = vec4( e / R, z / R, o ); id = k; } }
	}
	return best;
}
vec3 beadN; float beadRough; vec3 beadGlow;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
{ vec2 q = vec2( vQ.x / ${d.toFixed(5)}, vQ.y ), id; vec4 b = bead( q, 0.0, id ); float deep = 0.0;
  if ( b.w < 0.0 ) { b = bead( q + vec2( 0.45, 0.5 ), 1.0, id ); deep = 1.0; }
  float s = vQ.x / ${L.toFixed(3)}, phi = mix( uPhi.x, uPhi.y, s ); vec3 sol = mix( vec3( 0.36, 0.66, 0.95 ), vec3( 0.66, 0.42, 0.95 ), phi ); beadRough = 0.34;
  float run = texture2DLodEXT_( q, uFlow ); sol *= 0.75 + 0.5 * run;
  vec3 h = beadRnd( id + 9.0 ), stain = vec3( 0.0 ); float much = 0.0, at = mix( ( id.x + 0.5 ) * 0.866 * ${d.toFixed(5)} / ${L.toFixed(3)}, s, 0.35 ) + ( h.y - 0.5 ) * 0.006;
  for ( int i = 0; i < 5; i ++ ) { float e = ( at - uX[ i ] ) / uS[ i ], c = exp( -0.5 * e * e ); stain += uC[ i ] * c; much += c; }
  vec3 dye = stain / max( much, 1e-3 ); much = clamp( much * ( 0.85 + 0.3 * h.z ), 0.0, 1.0 );
  vec3 silica = vec3( 0.93, 0.94, 0.94 ) * ( 0.88 + 0.16 * h.x );
  if ( b.w < 0.0 ) { diffuseColor.rgb = mix( sol * 0.42, dye * 0.7, much ); beadN = vec3( 0.0, 0.0, 1.0 ); beadRough = 0.12; }
  else { float edge = smoothstep( 0.0, 0.72, b.z ); vec3 c = mix( silica, dye * 0.95, much * 0.96 ); c = mix( c, sol, 0.16 + 0.20 * ( 1.0 - edge ) ); diffuseColor.rgb = c * mix( 0.50, 1.0, edge ) * mix( 1.0, 0.52, deep ); beadN = normalize( vec3( b.xy, b.z + 0.25 ) ); }
  beadGlow = ( dye * much * 1.5 + sol * 0.09 ) * uGlow; }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = beadRough;")
      .replace("#include <normal_fragment_maps>", "normal = normalize( vAlong * beadN.x + vRound * beadN.y + normal * beadN.z );")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += beadGlow;")
      .replace("texture2DLodEXT_( q, uFlow )", "0.5 + 0.5 * sin( ( q.x - uFlow ) * 1.7 + sin( q.y * 2.1 + q.x * 0.4 ) * 2.0 ) * sin( q.y * 1.3 + ( q.x - uFlow ) * 0.7 )");
  };
  // laid along x, with uv.x along it and uv.y round it
  const S = LIGHT ? 48 : 96, P = [], N = [], T = [], X = []; for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); [0, 1].forEach(e => { P.push(e * L, c * GCOL.r, s * GCOL.r); N.push(0, c, s); T.push(e, i / S); }); } for (let i = 0; i < S; i++) { const k = i * 2; X.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setIndex(X);
  const q = new THREE.Mesh(g, m); q.position.set(GCOL.x0, GCOL.y, GCOL.z); q.castShadow = q.receiveShadow = true; q.userData.keep = true; return q;
}
function buildGlassColumn() {
  const { x0, x1, y, z, r } = GCOL, cx = (x0 + x1) / 2, g = hotGroup("chemColumn", "Inside a column", new THREE.Vector3(cx, y + 0.95, z), chem, "chem"), P = new LibParts(), M = HM;
  // the plinth: a long low block with round ends, a strip of light under its edge, and what it is on the front
  const a = 1.10, b = 11.0, hw = 0.62, ph = 0.34, sh = (o, k) => { const S = new THREE.Shape(), R = hw - k; S.moveTo(a + hw, -R); S.lineTo(b - hw, -R); S.absarc(b - hw, 0, R, -Math.PI / 2, Math.PI / 2, false); S.lineTo(a + hw, R); S.absarc(a + hw, 0, R, Math.PI / 2, Math.PI * 1.5, false); const e = new THREE.ExtrudeGeometry(S, { depth: o, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: LIGHT ? 12 : 26 }); e.clearGroups(); return e.rotateX(-Math.PI / 2); };
  P.add(M.dark, sh(0.05, 0.09), lkAt(0, 0, z)); P.add(M.white, sh(ph - 0.10, 0), lkAt(0, 0.075, z)); P.add(M.navy, sh(0.004, 0.10), lkAt(0, ph - 0.012, z));
  { const L = new THREE.Mesh(sh(0.012, 0.055), FX_CHEM.kick); L.position.set(0, 0.052, z); L.userData.keep = true; g.add(L); }
  const lab = tex((c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#1f2d3a"; c.font = "800 74px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; c.fillText("Inside a column", 6, 78); c.fillStyle = "#4b5e6d"; c.font = "500 33px 'IBM Plex Mono', monospace"; c.fillText("The UHPLC’s column, 62 times as long", 660, 72); }, 1536, 104); lab.anisotropy = 8;
  { const m = plane(3.9, 0.264, new THREE.MeshStandardMaterial({ map: lab, transparent: true, roughness: 0.6 }), 3.95, 0.205, z + hw + 0.014, 0, g); m.receiveShadow = true; }
  // the column: steel ends with a nut and a frit, tie rods, and two cradles
  const end = [[0.0, 0], [0.10, 0], [0.10, 0.05], [0.20, 0.06], [0.20, 0.15], [0.42, 0.17], [0.46, 0.20], [0.46, 0.36], [0.44, 0.385], [r + 0.02, 0.385]];
  P.add(M.steel, lkTurn(end, 48, 30), lkAt(x0 - 0.36, y, z, 0, 0, -Math.PI / 2)); P.add(M.steel, lkTurn(end, 48, 30), lkAt(x1 + 0.36, y, z, 0, 0, Math.PI / 2));
  [x0 - 0.10, x1 + 0.10].forEach(x => P.add(M.blue, lkTurn([[0.462, -0.03], [0.468, -0.02], [0.468, 0.02], [0.462, 0.03]], 48), lkAt(x, y, z, 0, 0, -Math.PI / 2)));
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([u, v]) => P.add(M.alu, new THREE.CylinderGeometry(0.014, 0.014, x1 - x0 + 0.3, 10).rotateZ(Math.PI / 2), lkAt(cx, y + u * 0.292, z + v * 0.292)));
  [x0 + 1.0, x1 - 1.0].forEach(x => { const S = new THREE.Shape(); S.moveTo(-0.34, 0); S.lineTo(0.34, 0); S.lineTo(0.40, y - ph + 0.02); S.absarc(0, y - ph, 0.405, 0.05, Math.PI - 0.05, true); S.lineTo(-0.34, 0); P.add(M.white, lkPlate(S, 0.12, 0.06, 24), lkAt(x, ph, z, Math.PI / 2)); P.board(M.dark, 0.20, 0.02, 0.76, x, ph + 0.01, z); });
  // tubing in and out: solvent from a pair of bottles, and on to the detector
  const tube = (pts, rad, m) => P.add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, "catmullrom", 0.4), LIGHT ? 24 : 48, rad, 8)); tube([[x0 - 0.36, y, z], [x0 - 0.62, y, z], [x0 - 0.70, y - 0.30, z], [x0 - 0.70, ph, z]], 0.022, M.steel); tube([[x1 + 0.36, y, z], [x1 + 0.60, y, z]], 0.022, M.steel);
  // the detector: a flow cell in a housing, lit by whatever is going through
  const dx = x1 + 0.86; P.board(M.white, 0.50, 0.46, 0.50, dx, y, z, { e: 0.03 }); P.board(M.dark, 0.12, y - ph - 0.2, 0.30, dx, ph + (y - ph - 0.2) / 2, z); P.board(M.blue, 0.505, 0.03, 0.505, dx, y - 0.15, z);
  GCOL.cell = new THREE.MeshBasicMaterial({ color: 0x24313a, toneMapped: false }); { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 32).rotateX(Math.PI / 2), GCOL.cell); w.position.set(dx, y + 0.03, z + 0.255); w.userData.keep = true; g.add(w); P.add(M.dark, lkTurn([[0.115, 0], [0.145, 0.004], [0.145, 0.020], [0.115, 0.024]], 32), lkAt(dx, y + 0.03, z + 0.248, 0, Math.PI / 2)); }
  // the display beside it
  const sx = 10.12, sy = 1.62, ry = 0.12; P.board(M.dark, 1.66, 1.08, 0.055, sx, sy, z, { ry, e: 0.012 }); P.board(M.alu, 0.14, sy - ph - 0.4, 0.05, sx, ph + (sy - ph - 0.4) / 2, z - 0.05, { ry }); P.board(M.alu, 0.6, 0.02, 0.30, sx, ph + 0.012, z - 0.03, { ry });
  GCOL.scr = screenTex(LIGHT ? 760 : 1140, LIGHT ? 480 : 720, gcolPaint); { const m = plane(1.60, 1.01, new THREE.MeshBasicMaterial({ map: GCOL.scr.t, toneMapped: false }), sx + Math.sin(ry) * 0.029, sy, z + Math.cos(ry) * 0.029, ry, g); m.userData.keep = true; GCOL.scr.t.anisotropy = 8; }
  P.build(g); g.add(gcolBeads());
  { const G = glass.clone(); G.opacity = 0.16; const t = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, x1 - x0 - 0.05, LIGHT ? 32 : 64, 1, true).rotateZ(Math.PI / 2), G); t.position.set(cx, y, z); t.renderOrder = 3; t.userData.keep = true; g.add(t); }
  const h = hotspots[hotspots.length - 1]; h.focus = { center: new THREE.Vector3(6.1, 1.25, z), size: new THREE.Vector3(6.6, 1.5, 1.2) }; h.front = [0.15, 0, 1];
  gcolNext(); HALL.tick.push(moveGlassColumn);
}

/* ---- what it's playing ---- */
function gcolNext() { const id = ["drink", "pain", "parabens"][GCOL.turn++ % 3], r = lcPredict({ sample: id, ...LC_SAMPLES[id].ref }); GCOL.own = { ...r, trace: lcTrace(r), t: 0, done: false, wall: 30 }; GCOL.rest = 0; }
const _gc = new THREE.Color(), _gcOff = new THREE.Color(0x24313a);
function moveGlassColumn(dt, time) {
  const mine = lc.run && !lc.run.done, U = GCOL.U;
  if (mine) GCOL.wait = 9; else GCOL.wait = Math.max(0, GCOL.wait - dt);   // (a run of yours stays up for a while once it's done)
  let run = mine ? lc.run : GCOL.wait > 0 && lc.last ? lc.last : GCOL.own;
  if (run === GCOL.own) { if (!run.done) { run.t = Math.min(run.W, run.t + dt * run.W / run.wall); if (run.t >= run.W) run.done = true; } else if ((GCOL.rest += dt) > 5) { gcolNext(); run = GCOL.own; } }
  const t = run.done ? run.W : run.t, sg = 1 / Math.sqrt(run.N); let hit = 0; _gc.copy(_gcOff);
  for (let i = 0; i < 5; i++) {
    const p = run.peaks[i]; if (!p) { U.uX.value[i] = -9; continue; } const x = lcBandPos(p, run, t); U.uX.value[i] = x > 1.15 ? -9 : x; U.uS.value[i] = Math.max(0.0055, sg * Math.sqrt(Math.max(0, Math.min(1, x))) * 1.15); U.uC.value[i].set(p.color).convertSRGBToLinear();
    const d = Math.abs(t - p.tR) / p.sig; if (!run.done && d < 2.6 && 1 - d / 2.6 > hit) { hit = 1 - d / 2.6; _gc.copy(_gcOff).lerp(lcTmpC.set(p.color), hit); }
  }
  GCOL.cell.color.copy(_gc); U.uPhi.value.set(lcProg(run.m, t - run.tD), lcProg(run.m, t - run.tD - run.t0)); U.uFlow.value = (time * 3.2) % 628; U.uGlow.value = 0.22 + 0.95 * hallDim();
  GCOL.clock -= dt; const key = run.s.name + run.done; if (GCOL.clock <= 0 && (!run.done || key !== GCOL.drawn)) { GCOL.clock = LIGHT ? 0.2 : 0.1; GCOL.drawn = key; GCOL.scr.draw(run, t, mine || run === lc.last); }
}
function gcolPaint(g, W, H, run, t, yours) {
  const k = W / 570, w = 570, h = H / k; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = "#0b1319"; g.fillRect(0, 0, w, h); if (!run) return;
  g.fillStyle = "#13222d"; g.fillRect(0, 0, w, 50); g.fillStyle = "#fff"; g.font = "800 22px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.fillText(run.s.name, 16, 33); g.textAlign = "right"; g.fillStyle = yours ? "#5ff0a8" : "#7fc4f0"; g.font = "600 13px 'IBM Plex Mono', monospace"; g.fillText(yours ? "YOUR RUN, LIVE FROM THE UHPLC" : "DEMONSTRATION RUN", w - 16, 23); g.fillStyle = "#9fb6c4"; g.fillText(t.toFixed(2) + " min · " + Math.round(lcProg(run.m, t - run.tD) * 100) + "% acetonitrile", w - 16, 41); g.textAlign = "left";
  // the trace so far
  const x0 = 18, x1 = w - 18, y0 = 78, y1 = 246, X = v => x0 + v / run.W * (x1 - x0), Y = v => y1 - Math.max(0, v) / run.trace.ymax * (y1 - y0); g.strokeStyle = "#1e3240"; g.lineWidth = 1; for (let m = 0; m <= run.W; m += run.W > 4 ? 1 : 0.5) { g.beginPath(); g.moveTo(X(m), y0); g.lineTo(X(m), y1); g.stroke(); g.fillStyle = "#6f8797"; g.font = "500 11px 'IBM Plex Mono', monospace"; g.fillText(String(m), X(m) + 3, y1 + 13); } g.fillText("min", x1 - 20, y1 + 13);
  run.peaks.forEach(p => { if (t < p.tR - 3 * p.sig) return; g.fillStyle = p.color + "55"; g.beginPath(); const a = p.tR - 3.4 * p.sig, b = Math.min(t, p.tR + 3.4 * p.sig); g.moveTo(X(a), y1); for (let i = 0; i <= 40; i++) { const v = a + (b - a) * i / 40; g.lineTo(X(v), Y(lcPeakSignal(p, v))); } g.lineTo(X(b), y1); g.fill(); });
  g.strokeStyle = "#dff2ff"; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); let first = true; for (const q of run.trace.points) { if (q.t > t) break; first ? g.moveTo(X(q.t), Y(q.y)) : g.lineTo(X(q.t), Y(q.y)); first = false; } g.stroke();
  // who's who, in the order they come out
  const L = [...run.peaks].sort((a, b) => a.tR - b.tR); L.forEach((p, i) => { const x = 18 + (i % 2) * 276, y = 284 + (i >> 1) * 27, out = t > p.tR + p.sig; g.fillStyle = p.color; g.beginPath(); g.arc(x + 7, y - 5, 7, 0, 7); g.fill(); g.fillStyle = out ? "#fff" : "#a9bcc8"; g.font = "600 15px 'Bricolage Grotesque', 'Segoe UI', sans-serif"; g.fillText(p.name, x + 22, y); g.textAlign = "right"; g.fillStyle = out ? "#fff" : "#6f8797"; g.font = "500 13px 'IBM Plex Mono', monospace"; g.fillText(out ? p.tR.toFixed(2) + " min" : t < 0.01 ? "" : "in column", x + 256, y); g.textAlign = "left"; });
}
