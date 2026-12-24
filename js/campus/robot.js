/* js/campus/robot.js — What the campus robots are made of (bots.js says what they do). White shells with a real thickness
   over a dark frame: ribbed bellows at the waist and neck, hubs at the joints, hands with jointed fingers, boots with
   rubber soles, and a black glass visor. The café's staff, the drivers and the library's robots are built here too.
   Made to stay sharp at any resolution: the eyes, the seams between panels and the visor's pixels are worked out in the
   shader for the pixels they land on, not drawn into a picture, and the lettering is a picture sized for the screen.
   There are two models of each, a fine one and a plain one: which is shown depends on how many of the screen's pixels
   the robot covers, so a sharper screen keeps the fine one further away. Light graphics has only the plain one.
   Each robot is one skinned mesh with one material: every point carries its colour, how rough and metallic it is, how
   much light reaches it, and how brightly it glows.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const CBOT_PLAIN = 0.34, CBOT_BEST = QUALITY === "high" ? 1 : QUALITY === "medium" ? 0.7 : CBOT_PLAIN;   // how many sides the curves get
let cbotFine = CBOT_BEST;   // (the one being built)
const cbotSides = n => Math.max(6, Math.round(n * cbotFine / 2) * 2);
const cbotLin = hex => new THREE.Color(hex).convertSRGBToLinear();
// finishes: [roughness, metalness]
const CFIN = { gloss: [0.24, 0], satin: [0.46, 0.08], rubber: [0.88, 0], steel: [0.26, 1], black: [0.16, 0], paper: [0.8, 0] };

/* ---- shapes ---- */
// a surface over rings of points, each ring the same number of points going round; faces out when the rings go up.
// ao: how much light reaches each ring
function cbotSkin(rings, ao) {
  const N = rings[0].length, n = rings.length, pos = new Float32Array(n * N * 3), sh = new Float32Array(n * N), idx = [];
  rings.forEach((r, i) => r.forEach((p, j) => { const k = i * N + j; pos[k * 3] = p[0]; pos[k * 3 + 1] = p[1]; pos[k * 3 + 2] = p[2]; sh[k] = ao ? ao[i] : 1; }));
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; idx.push(a, a + N, b + N, a, b + N, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("ao", new THREE.BufferAttribute(sh, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// one ring: a circle at n = 2, squarer as n grows
const cbotRing = (S, y, rx, rz, cz, n, cx) => Array.from({ length: S }, (_, j) => { const a = j / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / n; return [(cx || 0) + rx * Math.sign(c) * Math.pow(Math.abs(c), e), y, cz + rz * Math.sign(s) * Math.pow(Math.abs(s), e)]; });
// a smooth curve through values given at steps
const cbotCurve = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// a body lofted up through keys [y, rx, rz, cz, squareness]. Open ends turn in over a rim, so it reads as a shell with a
// thickness; dome0 / dome1 close an end with a dome that high instead. o: { seg, per (rings per step), rim, dome0, dome1 }
function cbotLoft(keys, o) {
  o = o || {}; const S = cbotSides(o.seg || 28), per = Math.max(1, Math.round((o.per || 2) * cbotFine)), K = keys.map(k => [k[0], k[1], k[2] == null ? k[1] : k[2], k[3] || 0, k[4] || 2]), L = [], q = o.rim == null ? 0.006 : o.rim;
  for (let i = 0; i < K.length - 1; i++) for (let s = 0; s < per; s++) { const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)]; L.push([...b.map((v, m) => cbotCurve(a[m], b[m], c[m], d[m], s / per)), 1]); }
  L.push([...K[K.length - 1], 1]);
  const lip = (e, up) => (cbotFine > 0.5 ? [[0.55, 0.66, 0.85], [1.45, 0.42, 0.5], [1.75, -4, 0.16]] : [[1.4, 0.3, 0.6]]).map(([r, h, a]) => [e[0] + up * h * q, e[1] - r * q, e[2] - r * q, e[3], e[4], a]);
  const dome = (e, up, h) => (cbotFine > 0.5 ? [0.4, 0.72, 0.92, 1] : [0.6, 1]).map(t => { const c = Math.sqrt(Math.max(0, 1 - t * t)); return [e[0] + up * h * t, e[1] * c, e[2] * c, e[3], e[4], 1]; });
  const first = L[0], last = L[L.length - 1];
  L.unshift(...(o.dome0 ? dome(first, -1, o.dome0) : q ? lip(first, -1) : []).reverse()); L.push(...(o.dome1 ? dome(last, 1, o.dome1) : q ? lip(last, 1) : []));
  return cbotSkin(L.map(k => cbotRing(S, k[0], Math.max(1e-5, k[1]), Math.max(1e-5, k[2]), k[3], k[4])), L.map(k => k[5]));
}
// something turned on a lathe: [radius, y, light] going up
const cbotTurn3 = (prof, seg) => { const S = cbotSides(seg || 26); return cbotSkin(prof.map(p => cbotRing(S, p[1], Math.max(1e-5, p[0]), Math.max(1e-5, p[0]), 0, 2)), prof.map(p => p[2] == null ? 1 : p[2])); };
// a joint's cover: a disc with a rolled edge, a dished face and a boss at its middle, w thick, facing up
const cbotHub = (r, w) => cbotTurn3([[r * 0.92, 0, 0.4], [r, 0.1 * w, 0.7], [r, 0.76 * w], [r * 0.90, w], [r * 0.74, w], [r * 0.67, 0.68 * w, 0.45], [r * 0.44, 0.66 * w, 0.5], [r * 0.40, 1.0 * w], [r * 0.34, 1.12 * w], [0, 1.12 * w]].filter((k, i) => cbotFine > 0.5 || [1, 3, 5, 6, 9].includes(i)), 18);
// ribbed rubber between two rings [y, rx, rz], n ribs
function cbotBellows(a, b, n, seg) {
  const L = [], sh = [], per = cbotFine > 0.5 ? 4 : 2, S = cbotSides(seg || 24), d = (b[0] - a[0]) / n * 0.42;
  for (let i = 0; i <= n * per; i++) { const t = i / (n * per), w = 0.5 - 0.5 * Math.cos(t * n * Math.PI * 2), k = -d * (1 - w); L.push(cbotRing(S, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + k, a[2] + (b[2] - a[2]) * t + k, 0, 2.2)); sh.push(0.35 + 0.65 * w); }
  return cbotSkin(L, sh);
}
// a panel lying on a surface front(x, y) → z: a rounded shape hw by hh, its edge rolled up to `lift` proud. uv is in metres
// from its middle. back: it lies on the back instead, with front(x, y) giving the depth there
function cbotPanel(front, cx, cy, hw, hh, sq, lift, o) {
  o = o || {}; const S = cbotSides(o.seg || 32), q = Math.min(0.005, hw * 0.2, hh * 0.2), steps = [[0, -0.004, 0.35], [0.05 * q, 0.35 * lift, 0.7], [0.4 * q, 0.85 * lift, 1], [q, lift, 1]], r = Math.max(2, Math.round((o.rings || 5) * cbotFine)), L = [], sh = [], uv = [], sd = o.back ? -1 : 1;
  for (let i = 1; i <= r; i++) steps.push([null, lift + (o.crown || 0) * Math.sin(i / r * Math.PI / 2), 1, 1 - i / r]);
  steps.forEach(([inset, up, a, k]) => {
    const w = inset != null ? hw - inset : (hw - q) * k, h = inset != null ? hh - inset : (hh - q) * k;
    L.push(cbotRing(S, 0, Math.max(1e-5, w), Math.max(1e-5, h), 0, sq).map(([x, , y]) => { uv.push(x * sd, y); return [cx + x * sd, cy + y, sd * (front(cx + x * sd, cy + y) + up)]; })); sh.push(a);
  });
  const g = cbotSkin(L, sh); g.index.array.reverse(); g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); return g;
}
// how far out a lofted body's front is at (x, y): for laying panels on it
const cbotFront = keys => (x, y) => {
  let i = 0; while (i < keys.length - 2 && y > keys[i + 1][0]) i++;
  const t = Math.max(0, Math.min(1, (y - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))), get = m => cbotCurve((keys[i - 1] || keys[i])[m] || 0, keys[i][m] || 0, keys[i + 1][m] || 0, (keys[i + 2] || keys[i + 1])[m] || 0, t), n = get(4) || 2;
  return get(3) + get(2) * Math.pow(Math.max(0.0004, 1 - Math.pow(Math.abs(x) / get(1), n)), 1 / n);
};
// a rod with round ends along points, its radius going from r0 to r1
function cbotRod(pts, r0, r1, seg) {
  const S = cbotSides(seg || 8), P = pts.map(p => new THREE.Vector3(...p)), L = [], sh = [], T = P.map((p, i) => (P[i + 1] || p).clone().sub(P[i - 1] || p).normalize()), u = new THREE.Vector3(), v = new THREE.Vector3(), ref = Math.abs(T[0].z) > 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  const put = (p, t, r, off) => { u.crossVectors(ref, t).normalize(); v.crossVectors(t, u); L.push(Array.from({ length: S }, (_, j) => { const a = -j / S * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r; return [p.x + t.x * off + u.x * c + v.x * s, p.y + t.y * off + u.y * c + v.y * s, p.z + t.z * off + u.z * c + v.z * s]; })); sh.push(1); };
  const e = cbotFine > 0.5 ? [1, 0.7] : [1];
  e.forEach(k => put(P[0], T[0], r0 * Math.sqrt(1.0001 - k * k), -r0 * k));
  P.forEach((p, i) => put(p, T[i], r0 + (r1 - r0) * i / (P.length - 1), 0));
  e.slice().reverse().forEach(k => put(P[P.length - 1], T[P.length - 1], r1 * Math.sqrt(1.0001 - k * k), r1 * k));
  return cbotSkin(L, sh);
}
// a strap: a flat ribbon w wide along points [y, z] at a given x, lying flat on what it goes over
function cbotStrap(x, pts, w, t) {
  const L = [], n = pts.length; pts.forEach(([y, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dy = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dy, dz) || 1, ny = -dz / l * t, nz = dy / l * t; L.push([[x - w / 2, y, z], [x - w / 2 + 0.002, y + ny, z + nz], [x + w / 2 - 0.002, y + ny, z + nz], [x + w / 2, y, z]]); });
  const g = cbotSkin(L); return g;
}

/* ---- the material ---- */
// the lettering on the chest: which robot it is, and its job (a picture as fine as the screen can show)
function cbotPlate(o) {
  const k = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1))) * (QUALITY === "high" ? 1 : 0.5), W = 512 * k, H = 384 * k, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.scale(k, k);
  g.fillStyle = "#000"; g.fillRect(0, 0, 512, 384); g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.textBaseline = "alphabetic";
  cbotPlate.n = (cbotPlate.n || 0) + 1;
  g.font = "700 128px Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"; g.fillText(o.tag || "K-" + (10 + cbotPlate.n), 44, 250);
  g.fillRect(48, 280, 416, 5); g.font = "600 38px Inter, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"; g.fillText(o.role.replace(/ bot$/, "").toUpperCase(), 48, 332);
  g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.moveTo(394, 56); g.lineTo(394, 92); g.lineTo(362, 146); g.quadraticCurveTo(358, 160, 374, 160); g.lineTo(442, 160); g.quadraticCurveTo(458, 160, 454, 146); g.lineTo(422, 92); g.lineTo(422, 56); g.moveTo(384, 56); g.lineTo(432, 56); g.stroke(); g.fillRect(376, 128, 64, 24);   // a flask
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
// the eyes, per expression: half width, half height, bend (up in the middle, or down), drop
const CBOT_EYES = { normal: [0.0165, 0.0240, 0, 0], blink: [0.0195, 0.0026, 0, 0.002], happy: [0.0215, 0.0050, 30, -0.005], rest: [0.0200, 0.0038, -24, 0.004], down: [0.0165, 0.0165, 0, 0.022] };
function cbotMaterial(o) {
  const U = { uEye: { value: new THREE.Vector4(...CBOT_EYES.normal) }, uGaze: { value: new THREE.Vector2() }, uEyeCol: { value: cbotLin(o.eye) }, uPulse: { value: new THREE.Color(1, 1, 1) }, uPlate: { value: LIGHT ? null : cbotPlate(o) }, uInk: { value: cbotLin(0xf4f6f6) } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, skinning: true, roughness: 1, metalness: 1 });
  m.userData.env = 0.8;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aFin; attribute vec3 aSpot; varying vec4 vFin; varying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFin = aFin; vSpot = aSpot;");
    const F = (a, b) => { sh.fragmentShader = sh.fragmentShader.replace(a, b); };
    F("#include <common>", `#include <common>
varying vec4 vFin; varying vec3 vSpot; uniform vec4 uEye; uniform vec2 uGaze; uniform vec3 uEyeCol, uPulse, uInk; uniform sampler2D uPlate;
float eyeAt( vec2 p ) { p.y += uEye.w + uEye.z * p.x * p.x; float r = min( uEye.x, uEye.y ) * 0.98; vec2 q = abs( p ) - uEye.xy + r; return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - r; }`);
    // a seam: a dark line 2 mm wide with a lit edge, never thinner than the pixels can show (it fades instead)
    F("#include <color_fragment>", `#include <color_fragment>
float rough = vFin.x, lit = vFin.z;
if ( vSpot.z < 0.5 ) { float fw = max( fwidth( vSpot.x ), 1e-5 ), d = abs( vSpot.x ), s = ( 1.0 - smoothstep( 0.0009, 0.0009 + fw, d ) ) * min( 1.0, 0.0022 / fw ); diffuseColor.rgb *= 1.0 - 0.86 * s; lit *= 1.0 - 0.7 * s; }
#ifndef PLAIN
else if ( vSpot.z > 1.5 ) { vec2 q = vSpot.xy / vec2( 0.220, 0.165 ) + 0.5; float ink = texture2D( uPlate, q ).r * step( abs( q.x - 0.5 ), 0.5 ) * step( abs( q.y - 0.5 ), 0.5 ); diffuseColor.rgb = mix( diffuseColor.rgb, uInk, ink * 0.92 ); }
#endif`);
    F("#include <roughnessmap_fragment>", "float roughnessFactor = rough;"); F("#include <metalnessmap_fragment>", "float metalnessFactor = vFin.y;");
    F("#include <emissivemap_fragment>", `totalEmissiveRadiance += diffuseColor.rgb * vFin.w * uPulse;
if ( vSpot.z > 0.5 && vSpot.z < 1.5 ) {
	vec2 p = vSpot.xy - uGaze; float px = max( fwidth( p.x ) + fwidth( p.y ), 1e-5 ) * 0.6, d = min( eyeAt( p - vec2( 0.054, 0.0 ) ), eyeAt( p + vec2( 0.054, 0.0 ) ) );
	vec2 c = abs( fract( p / 0.0036 ) - 0.5 ); float fine = smoothstep( 0.0018, 0.0006, px ), dots = mix( 1.0, 0.62 + 0.5 * smoothstep( 0.46, 0.34, max( c.x, c.y ) ), fine );   // its pixels, close to
	float on = smoothstep( px, -px, d ), halo = exp( -max( d, 0.0 ) * 95.0 ) * 0.34, cheek = smoothstep( 20.0, 30.0, uEye.z ) * exp( -pow( length( ( vec2( abs( p.x ) - 0.090, p.y + 0.030 ) ) / vec2( 0.017, 0.008 ) ), 2.0 ) * 1.6 );
	totalEmissiveRadiance += uEyeCol * ( on * dots * ( 1.75 + 0.9 * smoothstep( 0.0, -0.012, d ) ) + halo * dots ) + vec3( 0.9, 0.22, 0.24 ) * cheek * 0.32 * dots;
}`);
    F("#include <aomap_fragment>", "lit *= 0.56 + 0.44 * smoothstep( -0.85, 0.55, inverseTransformDirection( normal, viewMatrix ).y );   // (less light from below)\nreflectedLight.indirectDiffuse *= lit; reflectedLight.indirectSpecular *= lit; reflectedLight.directDiffuse *= mix( 1.0, lit, 0.55 ); reflectedLight.directSpecular *= mix( 1.0, lit, 0.8 );");
    // outdoors the light it reflects is the sky's picture, which has no ground in it: what points down is darkened
    F("#include <envmap_physical_pars_fragment>", THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/return envMapColor\.rgb \* envMapIntensity;\s*}\s*#endif/, "return envMapColor.rgb * envMapIntensity * mix( vec3( 0.26, 0.25, 0.20 ), vec3( 1.0 ), smoothstep( -0.12 - roughness * 0.4, 0.16 + roughness * 0.4, reflectVec.y ) );\n}\n#endif"));
  };
  if (LIGHT) m.defines = Object.assign(m.defines || {}, { PLAIN: 1 });
  m.customProgramCacheKey = () => "cbot"; m.userData.U = U; return m;
}

/* ---- putting one together ---- */
// parts (each a geometry placed on a bone) into one skinned geometry
function cbotMerge(parts, bones, balls) {
  let nv = 0, ni = 0;
  parts.forEach(e => { e.geo.applyMatrix4(e.b.matrixWorld.clone().multiply(e.m)); nv += e.geo.attributes.position.count; ni += e.geo.index ? e.geo.index.count : e.geo.attributes.position.count; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), fin = new Float32Array(nv * 4), spot = new Float32Array(nv * 3), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), idx = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni);
  let v = 0, k = 0;
  parts.forEach(e => {
    const g = e.geo, n = g.attributes.position.count, b = bones.indexOf(e.b), c = cbotLin(e.col), ao = g.attributes.ao, uv = g.attributes.uv;
    pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3);
    for (let i = 0; i < n; i++) {
      const q = v + i; col[q * 3] = c.r; col[q * 3 + 1] = c.g; col[q * 3 + 2] = c.b; si[q * 4] = b; sw[q * 4] = 255;
      fin[q * 4] = e.fin[0]; fin[q * 4 + 1] = e.fin[1]; fin[q * 4 + 2] = (ao ? ao.getX(i) : 1) * (e.lit || 1); fin[q * 4 + 3] = e.glow || 0;
      if (e.kind) { spot[q * 3] = uv.getX(i); spot[q * 3 + 1] = uv.getY(i); spot[q * 3 + 2] = e.kind; } else spot[q * 3] = e.seams ? e.seams[i] : 9;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.array[i] + v; else for (let i = 0; i < n; i++) idx[k++] = v + i;
    v += n; g.dispose();
  });
  // how much of the sky each point can see past the other parts, taking them as balls standing where they stand at rest
  if (cbotFine > 0.5 && balls) {
    const at = balls.map(([b, x, y, z, r]) => ({ b: bones.indexOf(b), p: new THREE.Vector3(x, y, z).applyMatrix4(b.matrixWorld), r }));
    for (let i = 0; i < nv; i++) {
      let open = 1; for (const o of at) {
        if (o.b === si[i * 4]) continue; const x = o.p.x - pos[i * 3], y = o.p.y - pos[i * 3 + 1], z = o.p.z - pos[i * 3 + 2], d = Math.hypot(x, y, z); if (d > o.r * 5) continue;
        open *= 1 - 0.95 * Math.max(0, (x * nor[i * 3] + y * nor[i * 3 + 1] + z * nor[i * 3 + 2]) / d) * Math.min(1, o.r * o.r / (d * d));
      }
      fin[i * 4 + 2] *= Math.max(0.12, open);
    }
  }
  const geo = new THREE.BufferGeometry(), A = (n, a, s, norm) => geo.setAttribute(n, new THREE.BufferAttribute(a, s, norm));
  A("position", pos, 3); A("normal", nor, 3); A("color", col, 3); A("aFin", fin, 4); A("aSpot", spot, 3); A("skinIndex", si, 4); A("skinWeight", sw, 4, true); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere(); geo.boundingSphere.radius += 0.5;   // room for the limbs to swing
  return geo;
}
// soft pictures for the drone's lift: a round glow, and a column fading downwards
function cbotGlow(round) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), gr = round ? g.createRadialGradient(64, 64, 0, 64, 64, 64) : g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "rgba(255,255,255," + (round ? 1 : 0.9) + ")"); gr.addColorStop(0.45, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

// the parts and the bones they're on. o: as for cbotBuild
function cbotParts(o, detail) {
  cbotFine = detail;
  const P = [], bones = [], tmp = new THREE.Object3D(), PI = Math.PI, fine = cbotFine > 0.5;
  const SHELL = 0xcbcfcf, DARK = 0x2b3035, RUB = 0x1b1e21, STEEL = 0xb4bbc0, ACC = o.accent, EYE = o.eye, biped = o.kind === "biped", hover = o.kind === "hover", ball = o.kind === "ball";
  const bone = (parent, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); if (parent) parent.add(b); bones.push(b); return b; };
  // add a part. at: [x, y, z]; more: { rot, scl, glow, kind, lit, seam: (x, y, z) => how far from a seam, in the part's own frame }
  const add = (geo, col, fin, b, at, more) => {
    more = more || {}; const a = at || [0, 0, 0]; tmp.position.set(a[0], a[1], a[2]); tmp.rotation.set(...(more.rot || [0, 0, 0])); tmp.scale.set(...(more.scl || [1, 1, 1])); tmp.updateMatrix();
    let seams = null; if (more.seam) { const p = geo.attributes.position; seams = new Float32Array(p.count); for (let i = 0; i < p.count; i++) seams[i] = more.seam(p.getX(i), p.getY(i), p.getZ(i)); }
    P.push({ geo, col, fin, b, m: tmp.matrix.clone(), glow: more.glow, kind: more.kind, lit: more.lit, seams });
  };
  const G = CFIN.gloss, S = CFIN.satin, R = CFIN.rubber, M = CFIN.steel, torus = (r, t, n) => new THREE.TorusGeometry(r, t, cbotSides(6), cbotSides(n || 28)), side = sd => [0, 0, -sd * PI / 2];   // (side: turned to face out sideways)
  // a joint: a drum through it, a steel-faced cover each side
  const joint = (b, r, w, sides, col) => { add(cbotTurn3([[r * 0.9, -w / 2, 0.5], [r, -w / 2 + 0.004], [r, w / 2 - 0.004], [r * 0.9, w / 2, 0.5]], 20), DARK, S, b, null, { rot: [0, 0, PI / 2] }); sides.forEach(sd => { add(cbotHub(r * 0.86, 0.013), col || STEEL, col ? G : M, b, [sd * w / 2, 0, 0], { rot: side(sd) }); }); };

  const body = bone(null, 0, 0, 0); body.scale.set(o.w, o.h, o.w);
  const hips = bone(body, 0, biped ? CBOT_HIP : ball ? 0.62 : 1.25, 0), spine = bone(hips, 0, 0, 0), extra = {}, tall = hover ? 0.78 : 1;

  /* the lower body */
  if (biped) {
    const pel = [[-0.105, 0.040, 0.070, 0, 2.2], [-0.07, 0.066, 0.088, 0, 2.4], [-0.025, 0.118, 0.104, 0, 2.6], [0.02, 0.150, 0.110, 0, 2.7], [0.055, 0.150, 0.106, 0, 2.6]];
    add(cbotLoft(pel, { dome0: 0.012 }), SHELL, G, hips, null, { seam: (x, y) => y - 0.008 });
    add(cbotLoft([[0.052, 0.139, 0.096, 0, 2.5], [0.066, 0.137, 0.094, 0, 2.5]], { rim: 0.003, per: 1 }), ACC, G, hips);
  }
  if (ball) {
    // the ball it rides on: a rubber tyre, ribbed round and notched at its shoulders, with a hub each side
    const n = fine ? 28 : 14, Sg = cbotSides(72), rings = [], sh = [];
    for (let i = 0; i <= n; i++) {
      const a = -PI / 2 + i / n * PI, lat = Math.abs(a), rib = fine && lat < 0.62 ? Math.max(0, Math.cos(i * PI)) * 0.007 : 0;
      rings.push(Array.from({ length: Sg }, (_, j) => { const f = j / Sg * PI * 2, notch = fine && lat > 0.42 && lat < 0.86 && ((j / 2 | 0) % 2) ? 0.007 : 0, r = 0.3 - Math.max(rib, notch); return [Math.cos(f) * Math.cos(a) * r, Math.sin(a) * r, Math.sin(f) * Math.cos(a) * r]; })); sh.push(rib ? 0.55 : 1);
    }
    const bl = extra.ball = bone(body, 0, 0.3, 0); add(cbotSkin(rings, sh), 0x25282c, R, bl, null, { rot: [0, 0, PI / 2] });
    [-1, 1].forEach(sd => { add(cbotHub(0.105, 0.03), SHELL, G, bl, [sd * 0.274, 0, 0], { rot: side(sd) }); add(torus(0.128, 0.008, 44), ACC, G, bl, [sd * 0.272, 0, 0], { rot: [0, PI / 2, 0] }); for (let k = 0; k < 5; k++) { const a = k * PI * 0.4; add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, cbotSides(10)), STEEL, M, bl, [sd * 0.302, Math.cos(a) * 0.058, Math.sin(a) * 0.058], { rot: [0, 0, PI / 2] }); } });
    add(cbotLoft([[-0.19, 0.292, 0.292, 0, 2], [-0.15, 0.290, 0.290, 0, 2], [-0.08, 0.262, 0.262, 0, 2], [-0.01, 0.200, 0.196, 0, 2.1], [0.035, 0.160, 0.150, 0, 2.2]], { seg: 48, rim: 0.008 }), SHELL, G, hips, null, { seam: (x, y) => y + 0.048 });
    add(cbotTurn3([[0.156, 0.012, 0.5], [0.10, 0.030, 0.6], [0, 0.034, 0.6]], 28), DARK, S, hips);   // (closes it over, under the waist)
    add(torus(0.2915, 0.0065, 64), EYE, S, hips, [0, -0.163, 0], { rot: [PI / 2, 0, 0], glow: 1.5 }); add(cbotLoft([[-0.128, 0.287, 0.287], [-0.098, 0.2735, 0.2735]], { seg: 48, rim: 0.003, per: 1 }), ACC, G, hips);
    if (fine) for (let k = 0; k < 3; k++) { const a = PI / 2 + k * PI * 2 / 3; add(cbotTurn3([[0.02, -0.02, 0.6], [0.026, -0.012], [0.026, 0.012], [0.02, 0.02, 0.6]], 16), STEEL, M, hips, [Math.cos(a) * 0.264, -0.196, Math.sin(a) * 0.264], { rot: [0, -a, 0] }); }   // the three driving wheels
  }
  if (hover) {
    // a ducted fan: a ring with a rounded lip, vanes, and a motor at the middle, with the red and green lights aircraft carry
    const D = [[0.214, -0.150, 0.5], [0.222, -0.168], [0.236, -0.172], [0.262, -0.140], [0.282, -0.100], [0.285, -0.076], [0.270, -0.056], [0.244, -0.050], [0.222, -0.062], [0.211, -0.088, 0.7], [0.208, -0.125, 0.5], [0.214, -0.150, 0.5]];
    add(cbotTurn3(D, 48), SHELL, G, hips, null, { seam: (x, y, z) => Math.hypot(x, z) > 0.25 ? y + 0.123 : 9 }); add(torus(0.2865, 0.006, 64), ACC, G, hips, [0, -0.088, 0], { rot: [PI / 2, 0, 0] }); add(torus(0.226, 0.0055, 56), EYE, S, hips, [0, -0.170, 0], { rot: [PI / 2, 0, 0], glow: 1.7 });
    for (let k = 0; k < (fine ? 6 : 3); k++) { const a = k * PI / (fine ? 3 : 1.5) + PI / 6; add(new THREE.BoxGeometry(0.17, 0.034, 0.008), DARK, S, hips, [Math.cos(a) * 0.135, -0.088, Math.sin(a) * 0.135], { rot: [0, -a, 0] }); }
    const fan = extra.fan = bone(hips, 0, -0.128, 0); for (let k = 0; k < 5; k++) { const a = k * PI * 0.4, g = new THREE.BoxGeometry(0.15, 0.003, 0.046, 6, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = 0.85 - (x + 0.075) / 0.15 * 0.5, y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x, y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)); } g.computeVertexNormals(); add(g, 0x3a4046, S, fan, [Math.cos(a) * 0.125, 0, Math.sin(a) * 0.125], { rot: [0, -a, 0] }); }
    add(cbotTurn3([[0, -0.034], [0.03, -0.028], [0.048, -0.008], [0.054, 0.016], [0.054, 0.05], [0.05, 0.06]], 28), STEEL, M, fan);
    [[1, 0xff3b30], [-1, 0x34d058]].forEach(([sd, c]) => add(new THREE.SphereGeometry(0.012, cbotSides(14), cbotSides(10)), c, S, hips, [sd * 0.286, -0.066, 0.03], { glow: 2.2 }));
    add(cbotLoft([[-0.075, 0.075, 0.075], [-0.03, 0.118, 0.100], [0.02, 0.138, 0.106, 0, 2.3], [0.055, 0.140, 0.104, 0, 2.5]], {}), SHELL, G, hips);
  }

  /* the trunk: ribbed waist, a shell with a coloured panel, a battery on its back */
  const Y = v => v * tall, chest = [[0.170, 0.136, 0.100, 0, 2.4], [0.205, 0.154, 0.114, 0.002, 2.5], [0.30, 0.177, 0.130, 0.006, 2.7], [0.42, 0.194, 0.139, 0.008, 2.8], [0.505, 0.191, 0.134, 0.004, 2.7], [0.560, 0.168, 0.119, 0, 2.5], [0.600, 0.122, 0.096, 0, 2.3], [0.618, 0.088, 0.078, 0, 2.1]].map(k => [Y(k[0]), k[1], k[2], k[3], k[4]]), front = cbotFront(chest), back = (x, y) => front(x, y) - 2 * (y < Y(0.5) ? 0.006 : 0.001);
  add(cbotBellows([0.046, 0.126, 0.088], [Y(0.186), 0.130, 0.094], hover ? 3 : 4, 28), RUB, R, spine);
  add(cbotLoft(chest, { seg: 36, per: 3 }), SHELL, G, spine, null, { seam: (x, y, z) => { const a = y - Y(0.268), b = Math.abs(x) > 0.10 ? z : 9; return Math.abs(a) < Math.abs(b) || y < Y(0.275) ? a : b; } });
  add(cbotPanel(front, 0, Y(0.408), 0.118, 0.098 * tall, 5, 0.0055), ACC, G, spine, null, { kind: 2 });
  { const lx = 0.074, ly = Y(0.408) + 0.066 * tall, lz = front(lx - 0.15, ly) + 0.004; add(cbotTurn3([[0.020, 0, 0.5], [0.0205, 0.006], [0.018, 0.009], [0.015, 0.009], [0.0135, 0.004, 0.6], [0, 0.004, 0.6]], 28), DARK, S, spine, [-lx, ly, lz], { rot: [PI / 2 - 0.05, 0, 0.12] }); add(new THREE.CircleGeometry(0.0125, cbotSides(24)), EYE, S, spine, [-lx, ly, lz + 0.0062], { rot: [-0.05, -0.12, 0], glow: 1.8 }); }
  if (!o.pack) {
    add(cbotPanel(back, 0, Y(0.41), 0.108, 0.125 * tall, 4.5, 0.026, { back: true, rings: 5 }), DARK, S, spine);
    if (fine) { for (let k = 0; k < 6; k++) { const y = Y(0.345 + k * 0.021); add(new THREE.BoxGeometry(0.13, 0.0075, 0.006), 0x0b0c0e, R, spine, [0, y, -back(0, y) - 0.0255]); } add(torus(0.021, 0.0035, 28), EYE, S, spine, [0, Y(0.497), -back(0, Y(0.497)) - 0.0265], { glow: 1.4 }); add(cbotRod([[-0.045, Y(0.536), -back(0.045, Y(0.536)) - 0.012], [-0.040, Y(0.542), -back(0, Y(0.54)) - 0.036], [0.040, Y(0.542), -back(0, Y(0.54)) - 0.036], [0.045, Y(0.536), -back(0.045, Y(0.536)) - 0.012]], 0.007, 0.007, 10), STEEL, M, spine); }
  } else {
    // a rucksack: a soft box, its flap, a pocket, and two straps over the shoulders
    add(cbotLoft([[0.235, 0.118, 0.052, -0.185, 3.6], [0.26, 0.130, 0.060, -0.188, 3.6], [0.36, 0.136, 0.066, -0.194, 3.4], [0.47, 0.130, 0.062, -0.190, 3.2], [0.515, 0.112, 0.050, -0.180, 2.8]], { dome0: 0.012, dome1: 0.022 }), ACC, CFIN.paper, spine, null, { seam: (x, y, z) => y < 0.43 ? 0.43 - y + 0.0 : y - 0.43 });
    add(cbotPanel((x, y) => 0.258 - 0.35 * x * x, 0, 0.325, 0.082, 0.052, 4, 0.016, { back: true, rings: 4 }), ACC, CFIN.paper, spine, null, { lit: 0.85 }); add(new THREE.BoxGeometry(0.022, 0.05, 0.006), STEEL, M, spine, [0, 0.415, -0.262]); add(new THREE.BoxGeometry(0.075, 0.012, 0.004), EYE, S, spine, [0, 0.352, -0.2755], { glow: 1.5 });
    [-1, 1].forEach(sd => { const x = sd * 0.088, f = [0.25, 0.3, 0.36, 0.42, 0.48, 0.53, 0.565].map(y => [y, front(x, y) + 0.001]), top = [[0.592, front(x, 0.592) * 0.98], [0.604, 0.03], [0.604, -0.03], [0.590, -front(x, 0.59)], [0.54, -front(x, 0.54) - 0.004], [0.50, -front(x, 0.50) - 0.012]]; add(cbotStrap(x, [...f, ...top], 0.034, 0.006), 0x23272b, CFIN.paper, spine); });
  }

  /* the head: a rounded helmet, a black glass visor set in a dark frame, a hub each side, a short aerial */
  const neck = bone(spine, 0, Y(0.6), 0); add(cbotBellows([-0.005, 0.064, 0.060], [0.092, 0.052, 0.050], 4, 28), RUB, R, neck); add(torus(0.074, 0.009, 40), ACC, G, neck, [0, 0.020, 0], { rot: [PI / 2, 0, 0], scl: [1, 0.93, 1] });
  const head = bone(neck, 0, 0.19, 0), HA = 0.192, HB = 0.139, HC = 0.150, hp = 2.65, HY = 0.004, helm = [], hz = (x, y) => HC * Math.pow(Math.max(0.0004, 1 - Math.pow(Math.abs(x) / HA, hp) - Math.pow(Math.abs(y - HY) / HB, hp)), 1 / hp);
  { const n = cbotSides(20), Sh = cbotSides(40); for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * PI, y = HB * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.86), k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / HB, hp)), 1 / hp); helm.push(cbotRing(Sh, HY + y, Math.max(1e-5, HA * k), Math.max(1e-5, HC * k), 0, hp)); } }
  add(cbotSkin(helm), SHELL, G, head, null, { seam: (x, y, z) => z + 0.030 });
  add(cbotPanel(hz, 0, -0.002, 0.156, 0.098, 3.6, 0.0065, { seg: 40, rings: 1 }), DARK, S, head); add(cbotPanel(hz, 0, -0.002, 0.147, 0.089, 3.5, 0.0088, { seg: 40, rings: 6, crown: 0.004 }), 0x06080a, [0.07, 0], head, null, { kind: 1 });
  [-1, 1].forEach(sd => { add(cbotHub(0.050, 0.026), DARK, S, head, [sd * 0.180, 0.0, -0.012], { rot: side(sd) }); add(torus(0.0405, 0.0042, 36), EYE, S, head, [sd * 0.207, 0.0, -0.012], { rot: [0, PI / 2, 0], glow: 1.5 }); add(torus(0.052, 0.005, 40), ACC, G, head, [sd * 0.194, 0.0, -0.012], { rot: [0, PI / 2, 0] }); });
  if (o.aerial !== false) { add(cbotRod([[0.096, 0.120, -0.045], [0.099, 0.155, -0.047], [0.106, 0.210, -0.050]], 0.0095, 0.0055, 12), DARK, S, head); add(new THREE.SphereGeometry(0.0115, cbotSides(16), cbotSides(12)), EYE, S, head, [0.107, 0.217, -0.0505], { glow: 2 }); }
  add(cbotPanel((x, y) => { const k = Math.pow(Math.abs(x) / HA, hp) + Math.pow(Math.abs(y + 0.045) / HC, hp); return HY + HB * Math.pow(Math.max(0.0004, 1 - k), 1 / hp); }, 0, 0, 0.030, 0.062, 4, 0.0035, { rings: 6 }), ACC, G, head, null, { rot: [-PI / 2, 0, 0] });   // a stripe along the top

  /* legs */
  const legs = [-1, 1].map(sd => {
    const thigh = bone(hips, sd * 0.09, -0.04, 0), knee = bone(thigh, 0, -0.42, 0), ankle = bone(knee, 0, -0.42, 0);
    if (biped) {
      add(new THREE.SphereGeometry(0.067, cbotSides(20), cbotSides(12)), DARK, S, thigh); add(cbotHub(0.047, 0.016), ACC, G, thigh, [sd * 0.063, -0.002, 0], { rot: side(sd) });
      add(cbotLoft([[-0.352, 0.052, 0.056, 0, 2.2], [-0.31, 0.059, 0.063, 0.001, 2.3], [-0.22, 0.067, 0.071, 0.004, 2.4], [-0.12, 0.072, 0.077, 0.004, 2.4], [-0.052, 0.068, 0.074, 0, 2.3]], { seg: 22 }), SHELL, G, thigh, null, { seam: (x, y) => y + 0.292 });
      add(new THREE.CylinderGeometry(0.036, 0.034, 0.10, cbotSides(22)), DARK, S, thigh, [0, -0.375, 0]);
      joint(knee, 0.050, 0.092, [-1, 1]);
      const shin = [[-0.352, 0.043, 0.046, 0, 2.2], [-0.30, 0.050, 0.054, 0, 2.3], [-0.20, 0.059, 0.066, -0.004, 2.5], [-0.11, 0.061, 0.068, -0.002, 2.5], [-0.062, 0.055, 0.061, 0, 2.4]];
      add(cbotLoft(shin, { seg: 22 }), SHELL, G, knee, null, { seam: (x, y, z) => z + 0.022 }); add(cbotPanel(cbotFront(shin), 0, -0.198, 0.037, 0.120, 3.4, 0.0055, { seg: 28, rings: 4 }), ACC, G, knee);
      add(cbotPanel((x, y) => Math.sqrt(Math.max(0.0001, 0.0036 - y * y * 0.7)) + 0.004 - 4 * x * x, 0, 0.004, 0.034, 0.040, 3, 0.006, { seg: 24, rings: 4 }), SHELL, G, knee);   // kneecap
      if (fine) { add(cbotRod([[0, -0.10, -0.068], [0, -0.27, -0.066]], 0.0125, 0.0125, 14), DARK, S, knee); add(cbotRod([[0, -0.26, -0.066], [0, -0.392, -0.044]], 0.0065, 0.0065, 12), STEEL, M, knee); }   // the ram behind the calf
      add(new THREE.CylinderGeometry(0.029, 0.031, 0.09, cbotSides(20)), DARK, S, knee, [0, -0.375, 0]); joint(ankle, 0.034, 0.074, fine ? [-1, 1] : []);
      // the boot: a rubber sole, an upper drawn in from the sole's outline up to the ankle
      const Sf = cbotSides(28), out = (k, y) => cbotRing(Sf, y, 0.053 * k, 0.116 * k, 0.038, 2.7).map(p => [p[0] * (p[2] < 0 ? 1 - 0.9 * -p[2] : 1), p[1], p[2]]), up = [];
      add(cbotSkin([out(0, -0.071), out(0.95, -0.071), out(1, -0.067), out(1.015, -0.058), out(1.01, -0.047), out(0.96, -0.045), out(0.9, -0.045)], [0.5, 0.6, 0.8, 1, 1, 0.6, 0.4]), RUB, R, ankle);
      { const n = fine ? 9 : 5, a = out(0.945, -0.048), b = cbotRing(Sf, 0.020, 0.040, 0.043, -0.004, 2.1); for (let i = 0; i <= n; i++) { const t = i / n, e = Math.pow(Math.sin(t * PI / 2), 0.8); up.push(a.map((p, j) => [p[0] + (b[j][0] - p[0]) * t, p[1] + (b[j][1] - p[1]) * e, p[2] + (b[j][2] - p[2]) * t])); } up.push(...[[0.036, 0.021, 0.6], [0.030, 0.012, 0.3]].map(([r, y]) => cbotRing(Sf, y, r, r + 0.003, -0.004, 2.1))); }
      add(cbotSkin(up), SHELL, G, ankle, null, { seam: (x, y, z) => z - 0.088 });
    }
    return { thigh, knee, ankle };
  });

  /* arms, and hands that hold what they're given. A palm faces in, or up (for something flat); the fingers and thumb are arcs round it */
  const holds = { cup: [0, 1], rack: [1, 1], phone: [0, 2], clipboard: [2, 1], book: [0, 3] }[o.carry] || [0, 0];
  const arms = [-1, 1].map((sd, i) => {
    const sh = bone(spine, sd * 0.235, Y(0.5), 0), grip = holds[i], inn = -sd;
    add(new THREE.SphereGeometry(0.056, cbotSides(20), cbotSides(12)), DARK, S, sh, [-sd * 0.006, 0, 0]);
    add(cbotLoft([[-0.030, 0.071, 0.075, 0, 2.2], [0.004, 0.075, 0.079, 0, 2.2], [0.034, 0.066, 0.070, 0, 2.2], [0.052, 0.050, 0.054, 0, 2.1]], { dome1: 0.016, seg: 22 }), SHELL, G, sh, [sd * 0.008, 0.004, 0], { rot: [0, 0, -sd * 0.10], seam: (x, y) => y + 0.008 }); add(cbotHub(0.032, 0.012), ACC, G, sh, [sd * 0.080, 0.002, 0], { rot: [0, 0, -sd * (PI / 2 + 0.06)] });
    add(cbotLoft([[-0.226, 0.040, 0.044, 0, 2.2], [-0.18, 0.047, 0.051, 0, 2.3], [-0.11, 0.050, 0.054, 0, 2.3], [-0.05, 0.046, 0.050, 0, 2.2]], { seg: 20, rim: 0.005 }), SHELL, G, sh);
    add(new THREE.CylinderGeometry(0.027, 0.026, 0.09, cbotSides(18)), DARK, S, sh, [0, -0.245, 0]);
    const el = bone(sh, 0, -0.28, 0); joint(el, 0.039, 0.074, [-1, 1]);
    add(cbotLoft([[-0.205, 0.033, 0.036, 0, 2.2], [-0.17, 0.040, 0.043, 0, 2.3], [-0.10, 0.047, 0.050, 0, 2.4], [-0.048, 0.043, 0.047, 0, 2.3]], { seg: 20, rim: 0.005 }), ACC, G, el, null, { seam: (x, y) => y + 0.166 });
    if (fine) add(torus(0.0365, 0.004, 30), STEEL, M, el, [0, -0.200, 0], { rot: [PI / 2, 0, 0] }); add(new THREE.CylinderGeometry(0.023, 0.021, 0.07, cbotSides(18)), DARK, S, el, [0, -0.230, 0]);
    const hand = bone(el, 0, -0.26, 0), turn = grip === 2 ? [0, inn * -PI / 2, 0] : null, T = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(turn || [0, 0, 0]))), put = (g, c, f, at, more) => { g.applyMatrix4(T); add(g, c, f, hand, at, more); };
    put(cbotLoft([[-0.072, 0.0135, 0.034, 0, 3], [-0.050, 0.0165, 0.038, 0, 3], [-0.015, 0.0165, 0.034, 0, 2.8], [0.008, 0.015, 0.022, 0, 2.4]], { dome0: 0.006, dome1: 0.006, seg: 18, per: 2 }), DARK, S); if (fine) put(cbotPanel(() => 0.0155, 0, -0.032, 0.024, 0.026, 3.4, 0.004, { seg: 18, rings: 2 }).rotateY(-inn * PI / 2), SHELL, G);
    const [rad, a0, a1] = grip === 1 ? [0.049, 0.42, 2.7] : grip === 0 ? [0.082, 0.16, 1.05] : [0.30, 0.02, 0.27], arc = (z, r, f, t, y0) => Array.from({ length: fine ? 6 : 4 }, (_, k) => { const a = f + (t - f) * k / (fine ? 5 : 3); return [inn * r - inn * Math.cos(a) * r, y0 - Math.sin(a) * r, z]; });
    [-0.026, 0, 0.026].forEach((z, k) => { const r = rad * (k === 1 ? 1.03 : 1), y0 = grip === 1 ? -0.058 : -0.068; put(cbotRod(arc(z, r, a0, a1, y0), 0.0108, 0.0088, 8), DARK, S, null, { seam: (x, y, zz) => { const c = turn ? null : Math.hypot(x - inn * r, y - y0); return c == null ? 9 : Math.atan2(y0 - y, inn * (inn * r - x)) * r - r * (a0 + (a1 - a0) * 0.45); } }); });
    if (grip === 1) put(cbotRod(arc(-0.004, 0.049, -0.10, -1.75, -0.058), 0.0118, 0.0092, 12), DARK, S); else put(cbotRod([[0, -0.012, 0.030], [inn * 0.010, -0.034, 0.047], [inn * 0.020, -0.062, 0.050]], 0.0118, 0.0088, 12), DARK, S);
    return { sh, el, hand };
  });

  /* what it carries. With the forearm level, +z on the hand is up and -y is away from the robot */
  const L = arms[1].hand, up = [PI / 2, 0, 0];
  if (o.carry === "cup") {
    const x = -0.046, y = -0.058; add(cbotTurn3([[0, -0.050], [0.027, -0.050], [0.0285, -0.047], [0.0365, 0.056], [0.0385, 0.059], [0.0385, 0.063], [0.036, 0.064]], 32), 0xf1ede2, CFIN.paper, L, [x, y, 0], { rot: up }); add(cbotTurn3([[0.0318, -0.022, 0.6], [0.0325, -0.020], [0.0362, 0.026], [0.0355, 0.028, 0.6]], 32), 0x9a6a3c, CFIN.paper, L, [x, y, 0], { rot: up });
    add(cbotTurn3([[0.0395, 0.060], [0.0405, 0.064], [0.0395, 0.069], [0.0350, 0.071], [0.0335, 0.078], [0.031, 0.080], [0.029, 0.076, 0.7], [0, 0.076, 0.8]], 32), 0x17191b, S, L, [x, y, 0], { rot: up });
  }
  if (o.carry === "phone") {   // a tablet, flat on its palm and leaning back to its face
    const slab = (hw, hh, t, sq) => cbotSkin([cbotRing(cbotSides(40), 0, hw * 0.985, hh * 0.985, 0, sq), cbotRing(cbotSides(40), 0.002, hw, hh, 0, sq), cbotRing(cbotSides(40), t - 0.002, hw, hh, 0, sq), cbotRing(cbotSides(40), t, hw * 0.985, hh * 0.985, 0, sq), cbotRing(cbotSides(40), t, 1e-5, 1e-5, 0, sq)]), at = [-0.055, -0.045, 0.0205];
    add(slab(0.125, 0.088, 0.010, 7), DARK, S, L, at, { rot: up }); add(slab(0.115, 0.078, 0.0006, 7), 0x0c2230, CFIN.black, L, [at[0], at[1], at[2] + 0.0102], { rot: up, glow: 1.2 });
    [[0xffffff, -0.05, 0.055, 0.09, 0.006], [0x7fd3ff, -0.045, -0.02, 0.10, 0.04], [0x5fe39a, 0.055, 0.0, 0.05, 0.09], [0x7fd3ff, -0.045, 0.028, 0.10, 0.010]].forEach(([c, x, y, w, h]) => add(new THREE.PlaneGeometry(w, h), c, S, L, [at[0] + x, at[1] + y, at[2] + 0.0116], { glow: 0.9 }));
  }
  if (o.carry === "rack") {   // a tray of sample tubes, a handle at each end for a hand
    const cx = -0.235 / 1, cy = -0.066, Z = 0.0; const ends = [-1, 1].map(s => s * 0.186);
    [[0.006, 0.010], [0.052, 0.008]].forEach(([z, t]) => add(cbotSkin([[0.9, 0], [1, 0], [1, 1], [0.985, 1], [0, 1]].map(([k, u]) => cbotRing(cbotSides(28), u * t, Math.max(1e-5, 0.160 * k), Math.max(1e-5, 0.062 * k), 0, 8))), 0xf2f4f4, G, L, [cx, cy, Z - 0.03 + z], { rot: up }));
    ends.forEach(x => { add(cbotRod([[0, -0.052, 0], [0, 0.052, 0]], 0.0145, 0.0145, 18), ACC, S, L, [cx + x * 1.0, cy + 0.008, Z], { rot: up }); [-0.030, 0.034].forEach(z => add(new THREE.BoxGeometry(0.036, 0.020, 0.008), STEEL, M, L, [cx + x * 0.92, cy + 0.008, Z + z])); });
    const cols = [0xc62f2a, 0x7a4fc0, 0x2f7fd0, 0xe0a81e], nx = fine ? 6 : 4, nz = fine ? 3 : 2;
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
      const x = cx - 0.125 + a * 0.25 / (nx - 1), y = cy - 0.036 + b * 0.072 / (nz - 1), c = cols[(a + b * 2) % 4];
      add(cbotTurn3([[0, 0], [0.006, 0.002], [0.0085, 0.008], [0.0088, 0.055], [0.0088, 0.088]], 10), 0xdfe9ec, CFIN.black, L, [x, y, Z - 0.018], { rot: up }); add(cbotTurn3([[0.0104, 0.076, 0.6], [0.0108, 0.078], [0.0106, 0.096], [0.0094, 0.099], [0, 0.099]], 10), c, S, L, [x, y, Z - 0.018], { rot: up });
    }
  }
  if (o.carry === "clipboard") {   // on its other forearm: a board, a sheet, a clip; the free hand has a pen
    const H = arms[0].hand, at = [0.040, -0.030, 0.0225], flat = (w, h, t, z, c, f, dx, dy) => add(new THREE.BoxGeometry(w, h, t), c, f, H, [at[0] + (dx || 0), at[1] + (dy || 0), at[2] + z]);
    flat(0.225, 0.310, 0.005, 0, 0x8a5a2e, CFIN.satin); flat(0.205, 0.270, 0.0012, 0.0032, 0xf5f3ea, CFIN.paper, 0, 0.012); flat(0.085, 0.024, 0.010, 0.006, STEEL, M, 0, -0.140);
    if (fine) for (let k = 0; k < 8; k++) flat(k === 0 ? 0.09 : 0.155 - (k % 3) * 0.022, 0.0035, 0.0006, 0.0042, k === 0 ? 0x1d2b3a : 0x7c8794, CFIN.paper, k === 0 ? 0.042 : 0.011 + (k % 3) * 0.011, -0.095 + k * 0.026);
    add(cbotRod([[0, 0, -0.052], [0, 0, 0.066]], 0.0042, 0.0042, 10), 0x1d3f7a, G, L, [-0.030, -0.074, 0], { rot: [0.35, 0, 0] });
  }
  if (o.carry === "book") {
    const at = [-0.036, -0.105, 0.012], C2 = o.book || 0x7a2430; [-1, 1].forEach(s => add(new THREE.BoxGeometry(0.0042, 0.232, 0.172), C2, CFIN.paper, L, [at[0] + s * 0.0165, at[1], at[2]])); add(cbotRod([[at[0], at[1] - 0.113, at[2] - 0.084], [at[0], at[1] + 0.113, at[2] - 0.084]], 0.0186, 0.0186, 16), C2, CFIN.paper, L, null, { scl: [1, 1, 1] });
    add(new THREE.BoxGeometry(0.029, 0.220, 0.160), 0xefe4c8, CFIN.paper, L, [at[0], at[1], at[2] + 0.001]); if (fine) [-0.078, 0.078].forEach(y => add(new THREE.BoxGeometry(0.0384, 0.004, 0.010), 0xc9a14a, S, L, [at[0], at[1] + y, at[2] - 0.090]));
  }

  body.updateMatrixWorld(true);
  const balls = [[head, 0, 0, 0, 0.16], [neck, 0, 0.04, 0, 0.05], [spine, 0, Y(0.46), 0, 0.165], [spine, 0, Y(0.31), 0, 0.15], [spine, 0, Y(0.13), 0, 0.11], [hips, 0, biped ? 0 : -0.06, 0, biped ? 0.125 : 0.2]];
  arms.forEach(a => balls.push([a.sh, 0, 0, 0, 0.07], [a.sh, 0, -0.13, 0, 0.05], [a.el, 0, 0, 0, 0.042], [a.el, 0, -0.12, 0, 0.047], [a.hand, 0, -0.04, 0, 0.034]));
  if (biped) legs.forEach(l => balls.push([l.thigh, 0, -0.08, 0, 0.07], [l.thigh, 0, -0.22, 0, 0.068], [l.knee, 0, 0, 0, 0.052], [l.knee, 0, -0.13, 0, 0.06], [l.knee, 0, -0.25, 0, 0.055], [l.ankle, 0, -0.02, 0.04, 0.05]));
  return { geo: cbotMerge(P, bones, balls), bones, body, hips, spine, neck, head, legs, arms, extra, biped, hover, ball };
}
// o: { role, kind: "biped" / "ball" / "hover", h, w (its height and width), accent, eye, carry, pack, tag, aerial (false for none) }
function cbotBuild(o) {
  const best = cbotParts(o, CBOT_BEST), plain = CBOT_BEST > CBOT_PLAIN ? cbotParts(o, CBOT_PLAIN).geo : best.geo, { hips, extra, hover } = best, PI = Math.PI, keep = m => { m.userData.keep = true; return m; };
  // one skinned mesh, on its skeleton
  const bodyM = cbotMaterial(o), U = bodyM.userData.U, root = keep(new THREE.Group()), sk = keep(new THREE.SkinnedMesh(plain, bodyM));
  sk.castShadow = sk.receiveShadow = true; sk.add(best.body); root.add(sk); sk.bind(new THREE.Skeleton(best.bones));
  // the face: an expression to go to (it eases there), and eyes that wander a little
  const face = { expr: "normal", to: CBOT_EYES.normal, look: 0, t: 0, dart: 0, gx: 0, gy: 0, draw(e) { this.to = CBOT_EYES[e] || CBOT_EYES.normal; } };
  sk.onBeforeRender = (R, _, cam) => {
    if (plain !== best.geo) {   // the fine model once it's 170 pixels tall
      const m = sk.matrixWorld.elements, c = cam.matrixWorld.elements, px = 0.95 * o.h * R.domElement.height * cam.projectionMatrix.elements[5] / Math.max(0.1, Math.hypot(m[12] - c[12], m[13] + 1 - c[13], m[14] - c[14]));
      sk.geometry = px > (sk.geometry === plain ? 180 : 160) ? best.geo : plain;
    }
    const now = performance.now() / 1000, dt = Math.min(0.1, now - face.t), k = 1 - Math.exp(-dt * 26); if (dt <= 0) return; face.t = now;
    const e = U.uEye.value, q = face.to; e.x += (q[0] - e.x) * k; e.y += (q[1] - e.y) * k; e.z += (q[2] - e.z) * k; e.w += (q[3] - e.w) * k;
    if (now > face.dart) { face.dart = now + 0.8 + Math.random() * 2.6; face.gx = (Math.random() - 0.5) * 0.020; face.gy = (Math.random() - 0.5) * 0.008; }
    const g = U.uGaze.value; g.x += (face.gx + face.look * 0.016 - g.x) * k; g.y += (face.gy - g.y) * k;
  };
  const mats = [bodyM];
  if (hover) {
    // (seen edge-on it fades, so the column has no hard sides)
    const soft = m => { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vThick;").replace("#include <project_vertex>", "#include <project_vertex>\nvThick = abs( dot( normalize( normalMatrix * normal ), normalize( mvPosition.xyz ) ) );"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vThick;").replace("#include <alphamap_fragment>", "diffuseColor.a *= vThick * vThick;"); }; m.customProgramCacheKey = () => "cbot-wash"; return m; };
    const air = more => new THREE.MeshBasicMaterial(Object.assign({ color: o.eye, transparent: true, depthWrite: false, toneMapped: false }, more));
    extra.jet = keep(new THREE.Mesh(new THREE.CircleGeometry(0.205, 32).rotateX(PI / 2), air({ map: cbotGlow(true), opacity: 0.8 }))); extra.jet.position.y = -0.150; hips.add(extra.jet);
    extra.wash = keep(new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.40, 1.0, 32, 1, true), soft(air({ map: cbotGlow(false), opacity: 0.16, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })))); extra.wash.position.y = -0.66; hips.add(extra.wash);
  }
  world.add(root);
  return {
    o, root, sk, mats, glowM: { color: U.uPulse.value }, hips, spine: best.spine, neck: best.neck, head: best.head, legs: best.legs, arms: best.arms, face, extra, biped: best.biped,
    speed: best.biped ? 0.8 + 0.25 * o.h : 1.2, lawn: hover ? 1.3 : best.ball ? 6 : 4,
    x: 0, z: 0, y: 0, heading: 0, phase: Math.random() * 6.28, state: "idle", t: 0, dur: 0, route: null, ri: 0, then: null,
    sitBlend: 0, sitOff: [0, 0], fade: 1, faded: false, blinkT: Math.random() * 3, lookYaw: null,
  };
}
