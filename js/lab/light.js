/* js/lab/light.js — How light behaves in the ground-floor lab: soft light from the ceiling, the window and a strip along the
   top of the walls, worked out properly for this room instead of the same everywhere.
   Once the room is built it's turned into small blocks, and rays are followed through them from the floor, the walls and a
   grid of points in the air, to find how much of each light gets there (js/lab/bake.js, which works beside the page). The results are kept as small textures that every material in the lab reads, so
   it's darker under the benches and behind the cabinets, and the same goes for the robot vacuum as it drives about.
   The lights are kept apart, so switching them off only changes how much of each is used.
   Shiny things reflect the room itself: a reflected ray is followed to the wall, ceiling light or window it meets, for the
   pixel being drawn, so reflections are sharp at any resolution and slide as you move. Sunlight comes in through the
   window and is cut by its frame and by whatever stands in its way.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LAB_H = 5;                                                    // how high the lit space goes
const WINDOW = { z0: 0.80, z1: 2.70, y0: 3.02, y1: 4.18 };          // the opening in the left wall (js/lab/room.js builds it)
const BEAM_DIR = new THREE.Vector3(0.95, -1, 0.02).normalize();    // the way the sunlight goes
const PANELS = [[0.6, -1.9, 3.9, 0.17], [0.6, 1.5, 3.9, 0.17]];     // the ceiling lights, out of the picture overhead: x, z, half length, half width
const KICKS = [[0.10, 1.855, 2.70, 1.855, 0, 1], [0.10, 0.745, 0.10, 1.855, -1, 0], [2.70, 0.745, 2.70, 1.855, 1, 0], [-1.75, -3.27, 2.40, -3.27, 0, 1], [-3.80, -3.12, -2.10, -3.12, 0, 1]];   // the strips along the foot of the island, the back bench and the fume hood: x, z from and to, and the way they face
const SUN_SPOT = () => { const t = (WINDOW.y0 + WINDOW.y1) / 2 / -BEAM_DIR.y; return [ROOM0 + BEAM_DIR.x * t, (WINDOW.z0 + WINDOW.z1) / 2 + BEAM_DIR.z * t]; };
const labLamps = () => [[0.45, 2.86, -3.80], [1.0, 2.86, -3.80], [1.6, 2.86, -3.80], [2.2, 2.86, -3.80], [HX - 0.35, HTOP - 0.35, HZ], [HX + 0.35, HTOP - 0.35, HZ], [-3.15, 1.75, 0.95, 1], [1.3, 1.8, -3.35, 2]];   // under the shelf, in the fume hood, and the two monitors (1: facing right, 2: facing the room)
const LAB_ON = renderer.capabilities.isWebGL2;
const LU = {   // shared by every material in the lab
  uLab: { value: 0 }, uLabY: { value: 0 }, uVol: { value: null }, uVolDir: { value: null }, uMapFloor: { value: null }, uMapBack: { value: null }, uMapLeft: { value: null }, uBaked: { value: 0 },
  uCeil: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uCove: { value: new THREE.Color() }, uLamp: { value: new THREE.Color() }, uVoid: { value: new THREE.Color() }, uDirect: { value: 1 },
  uSun: { value: new THREE.Color() }, uSunMap: { value: null }, uSunM: { value: new THREE.Matrix4() }, uFloorTex: { value: null }, uFloorM: { value: new THREE.Matrix4() }, uMirror: { value: 0 },
};
// by day and with the lights off: how bright and what colour each light is
const f3 = a => "vec3(" + a.map(v => v.toFixed(4)).join(", ") + ")";
const LAB_DAY = { ceil: [0.80, 0.78, 0.735], sky: [1.10, 1.36, 1.72], cove: [1.30, 0.98, 0.60], lamp: [0.40, 0.395, 0.37], void: [0.46, 0.49, 0.53], sun: [5.6, 3.7, 1.75], direct: 0.44 };
const LAB_NIGHT = { ceil: [0.060, 0.078, 0.125], sky: [0.10, 0.18, 0.42], cove: [0.13, 0.36, 0.50], lamp: [2.7, 2.5, 2.1], void: [0.030, 0.045, 0.075], sun: [0.16, 0.25, 0.52], direct: 0.62 };

/* ---- what the materials do with it ---- */
// (Light graphics: reflections take the walls and floor as evenly lit, and the sun's shadows have four samples, not nine)
const wallSeen = (map, at, k) => LIGHT ? `labMix( vec4( 0.62, 0.05, 0.12, 0.03 ) ) * ${k}` : `labMix( mix( vec4( 0.6 ), labMap( ${map}, ${at} ), uBaked ) ) * ${k}`;
const LAB_PARS = `
varying vec3 vLabP;
uniform float uLab, uLabY, uBaked, uDirect, uMirror; uniform vec3 uCeil, uSky, uCove, uLamp, uVoid, uSun;
precision highp sampler3D; uniform sampler3D uVol, uVolDir; uniform sampler2D uMapFloor, uMapBack, uMapLeft, uSunMap, uFloorTex; uniform mat4 uSunM, uFloorM;
const vec3 LO = vec3( ${ROOM0.toFixed(1)}, 0.0, ${ROOM0.toFixed(1)} ), HI = vec3( ${ROOM1.toFixed(1)}, ${LAB_H.toFixed(1)}, ${ROOM1.toFixed(1)} );
vec3 labMix( vec4 g ) { return g.x * uCeil + g.y * uSky + g.z * uCove + g.w * uLamp; }
vec4 labMap( sampler2D m, vec2 q ) { vec4 g = texture2D( m, q ); return g * g * 2.0; }
// how much of each light reaches a point facing n
vec4 labAir( vec3 p, vec3 n ) {
	vec3 q = ( p + n * 0.15 - LO ) / ( HI - LO ); vec4 g = texture( uVol, q ); vec3 d = texture( uVolDir, q ).xyz * 2.0 - 1.0;
	return g * g * 2.0 * max( 0.10, 1.0 + 2.0 * dot( d, n ) );
}
float bar( float x, float half_, float soft ) { return smoothstep( -soft, soft, half_ - abs( x ) ) * half_ / ( half_ + soft * 0.6 ); }
// the window from inside: 1 where there's glass
float panes( vec2 zy, float soft ) {
	vec2 c = zy - vec2( ${((WINDOW.z0 + WINDOW.z1) / 2).toFixed(3)}, ${((WINDOW.y0 + WINDOW.y1) / 2).toFixed(3)} );
	return bar( abs( c.x ) - ${((WINDOW.z1 - WINDOW.z0) / 4).toFixed(3)}, ${((WINDOW.z1 - WINDOW.z0) / 4 - 0.055).toFixed(3)}, soft ) * bar( c.y, ${((WINDOW.y1 - WINDOW.y0) / 2 - 0.055).toFixed(3)}, soft );
}
// what a shiny surface sees along r
vec3 labSee( vec3 p, vec3 r, float rough ) {
	r += vec3( equal( r, vec3( 0.0 ) ) ) * 1e-4; vec3 t3 = ( mix( LO, HI, step( 0.0, r ) ) - p ) / r; float t = max( 0.0, min( t3.x, min( t3.y, t3.z ) ) ), soft = 0.012 + rough * rough * ( 0.25 + 1.5 * t ); vec3 q = p + r * t, c;
	if ( t >= t3.y - 1e-3 ) {
		if ( r.y > 0.0 ) { c = uCeil * 0.62 + uCove * 0.10; ${PANELS.map(P => `c += uCeil * 7.5 * bar( q.x - ${P[0].toFixed(2)}, ${P[2].toFixed(2)}, soft ) * bar( q.z - ${P[1].toFixed(2)}, ${P[3].toFixed(2)}, soft );`).join(" ")} }
		else c = ${wallSeen("uMapFloor", "( q.xz - LO.xz ) / ( HI.xz - LO.xz )", "0.40")};
	} else if ( r.x < 0.0 && t >= t3.x - 1e-3 ) {
		c = ${wallSeen("uMapLeft", "vec2( q.z - LO.z, q.y ) / vec2( HI.z - LO.z, HI.y )", "0.60")}; float w = panes( q.zy, soft ); c = mix( c, uSky * ( 2.2 + 1.4 * smoothstep( 3.0, 4.2, q.y ) ), w );
		c += uCove * 6.0 * bar( q.y - 4.70, 0.05, soft ); c = mix( c, uVoid * ( 0.18 + 0.9 * q.y * q.y / HI.y / HI.y ), smoothstep( HI.z - 1.5 - soft, HI.z, q.z ) );   // (each wall fades into the open side at its end, so its edge doesn't cut a line across a bench top)
	} else if ( r.z < 0.0 && t >= t3.z - 1e-3 ) {
		c = ${wallSeen("uMapBack", "vec2( q.x - LO.x, q.y ) / vec2( HI.x - LO.x, HI.y )", "0.68")} + uCove * 6.0 * bar( q.y - 4.70, 0.05, soft ); c = mix( c, uVoid * ( 0.18 + 0.9 * q.y * q.y / HI.y / HI.y ), smoothstep( HI.x - 1.5 - soft, HI.x, q.x ) );
	}
	else { float h = q.y / HI.y; c = uVoid * ( 0.18 + 0.9 * h * h ) + uVoid * 1.6 * bar( q.y - 3.2, 0.9, 0.35 + soft ) * bar( ( r.x > 0.0 && t >= t3.x - 1e-3 ? q.z : q.x ) - 1.2, 1.7, 0.45 + soft ); }   // (the open sides: a big soft light, as a photographer would put there)
	return c;
}
float labSunShade( vec3 p ) {   // whether anything stands between here and the window
	vec4 s = uSunM * vec4( p, 1.0 ); s.xyz = s.xyz * 0.5 + 0.5; if ( any( lessThan( s.xyz, vec3( 0.0 ) ) ) || any( greaterThan( s.xyz, vec3( 1.0 ) ) ) ) return 1.0;
	float o = 0.0; vec2 px = vec2( 1.0 / 1024.0 ); const int N = ${LIGHT ? 2 : 3}; for ( int i = 0; i < N * N; i ++ ) { vec2 k = vec2( float( i - i / N * N ), float( i / N ) ) - float( N - 1 ) * 0.5; o += smoothstep( -0.0012, 0.0004, texture2D( uSunMap, s.xy + k * px * 1.3 ).x - s.z + 0.0008 ); } return o / float( N * N );
}`;
const LAB_FRAG = `
if ( uLab > 0.0 ) {
	vec3 lp = vLabP - vec3( 0.0, uLabY, 0.0 ), ln = normalize( inverseTransformDirection( geometry.normal, viewMatrix ) ), lv = normalize( inverseTransformDirection( geometry.viewDir, viewMatrix ) );
	vec4 lg = labAir( lp, ln );
	#if LABMAP == 1
		if ( ln.y > 0.7 && lp.y < 0.02 ) lg = labMap( uMapFloor, ( lp.xz - LO.xz ) / ( HI.xz - LO.xz ) );
	#elif LABMAP == 2
		if ( ln.z > 0.7 && lp.z < LO.z + 0.02 ) lg = labMap( uMapBack, vec2( lp.x - LO.x, lp.y ) / vec2( HI.x - LO.x, HI.y ) ); else if ( ln.x > 0.7 && lp.x < LO.x + 0.02 ) lg = labMap( uMapLeft, vec2( lp.z - LO.z, lp.y ) / vec2( HI.z - LO.z, HI.y ) );
	#endif
	lg = mix( vec4( 0.44 + 0.24 * ln.y, 0.05, 0.10, 0.04 ), lg, uBaked );
	#ifdef LABAO
		lg *= LABAO;
	#endif
	vec3 lm = labMix( lg ); irradiance = mix( irradiance, lm * PI, uLab );
	reflectedLight.directDiffuse *= mix( 1.0, uDirect, uLab ); reflectedLight.directSpecular *= mix( 1.0, uDirect, uLab );
	#ifdef RE_IndirectSpecular
		vec3 lr = reflect( - lv, ln ); float open = clamp( lg.x * 1.5 + lg.y + lg.w + 0.12, 0.0, 1.0 );
		vec3 seen = labSee( lp, lr, material.specularRoughness );
		#if LABMAP == 1
			if ( uMirror > 0.0 && ln.y > 0.7 ) { vec4 fp = uFloorM * vec4( vLabP, 1.0 ); vec2 fq = fp.xy / fp.w + ( ln.xz ) * 0.35; float fb = 1.9 + 4.5 * smoothstep( 0.24, 0.6, material.specularRoughness ), fr = 0.0026 * ( 1.0 + 2.0 * material.specularRoughness ); vec4 fc = vec4( 0.0 ); for ( int i = 0; i < 9; i ++ ) { float a = float( i ) * 2.4, k = sqrt( ( float( i ) + 0.3 ) / 9.0 ) * fr * 2.2; fc += texture2D( uFloorTex, fq + vec2( cos( a ), sin( a ) * 1.6 ) * k, fb ) / 9.0; } fc.rgb /= max( fc.a, 0.02 ); fc.rgb = pow( fc.rgb, vec3( 2.2 ) ) * 1.35; seen = mix( seen, fc.rgb, clamp( fc.a, 0.0, 1.0 ) * uMirror ); }
			seen *= 2.4;   // (sealed and polished: it shines more than bare stone)
		#endif
		radiance = mix( radiance, seen * open, uLab );
	#endif
	// the sun through the window
	float st = ( lp.x - LO.x ) / ${BEAM_DIR.x.toFixed(4)}, inn = 0.0; vec3 so = lp - vec3( ${BEAM_DIR.toArray().map(v => v.toFixed(4)).join(", ")} ) * st;
	float sd = dot( ln, vec3( ${BEAM_DIR.toArray().map(v => (-v).toFixed(4)).join(", ")} ) );
	if ( sd > 0.0 && st > 0.02 ) inn = panes( so.zy, 0.010 + st * 0.006 );
	if ( inn > 0.0 ) { IncidentLight sl; sl.color = uSun * uLab * inn * labSunShade( lp + ln * 0.012 ); sl.direction = normalize( ( viewMatrix * vec4( ${BEAM_DIR.toArray().map(v => (-v).toFixed(4)).join(", ")}, 0.0 ) ).xyz ); sl.visible = true; RE_Direct( sl, geometry, material, reflectedLight ); }
}`;
// Give a material the lab's light. o: { map: 1 for the floor, 2 for the walls (they have finer results of their own) }.
// The colours in the lab were picked for flat light; `RICH` deepens them for this one (a material marked trueColor is left alone)
const LAB_RICH = 0.55;
function labLit(m, o) {
  if (!LAB_ON || !m || !m.isMeshStandardMaterial || m.userData.labLit) return m;
  o = o || {}; const was = m.onBeforeCompile, wasKey = m.customProgramCacheKey(), rich = !m.userData.trueColor, own = m.hasOwnProperty("onBeforeCompile");
  m.userData.labLit = true; m.defines = Object.assign({}, m.defines, { LABMAP: o.map || 0 });
  m.onBeforeCompile = (sh, r) => {
    if (own) was.call(m, sh, r);
    Object.assign(sh.uniforms, LU);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLabP;").replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 lp = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nlp = instanceMatrix * lp;\n#endif\nvLabP = ( modelMatrix * lp ).xyz; }");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + LAB_PARS)
      .replace("vec4 diffuseColor = vec4( diffuse, opacity );", rich ? `vec4 diffuseColor = vec4( mix( diffuse, pow( diffuse, vec3( 2.2 ) ), uLab * ${LAB_RICH.toFixed(2)} ), opacity );` : "vec4 diffuseColor = vec4( diffuse, opacity );")
      .replace("#include <lights_fragment_end>", LAB_FRAG + "\n#include <lights_fragment_end>")
      // clear glass still shows what it reflects
      .replace("#include <tonemapping_fragment>", (m.transparent ? "if ( uLab > 0.0 ) { vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float gl = clamp( max( sp.r, max( sp.g, sp.b ) ), 0.0, 1.0 ), rim = pow( 1.0 - abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 2.2 ); if ( opacity < 0.6 ) gl_FragColor.a *= 0.42 + 1.5 * rim; gl_FragColor.a = clamp( gl_FragColor.a + gl * ( 1.0 - gl_FragColor.a ), 0.0, 1.0 ); }\n" : "") + "#include <tonemapping_fragment>");
  };
  m.customProgramCacheKey = () => "lab" + rich + m.transparent + (own ? wasKey + was.toString().length : ""); m.needsUpdate = true; return m;
}
function labLitAll(root) { root.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => labLit(m)); }); }

/* ---- working it out (js/lab/bake.js does the work, beside the page) ---- */
const LAB_BAKE = { G: 0.08, done: false, ms: 0 };
// lights as points, each with the way it faces and its size: ceiling panels, window, wall strips, lamps
function labSources() {
  const S = [], add = (g, x, y, z, nx, ny, nz, area) => S.push([g, x, y, z, nx, ny, nz, area]), few = LIGHT ? 0.6 : 1;
  PANELS.forEach(([x, z, hl, hw]) => { const n = Math.round(9 * few); for (let i = 0; i < n; i++) add(0, x - hl + (i + 0.5) / n * hl * 2, LAB_H - 0.06, z, 0, -1, 0, hl * hw * 4 / n * 2.6); });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(1, ROOM0 + 0.08, WINDOW.y0 + (j + 0.5) / 3 * (WINDOW.y1 - WINDOW.y0), WINDOW.z0 + (i + 0.5) / 4 * (WINDOW.z1 - WINDOW.z0), 1, 0, 0, (WINDOW.y1 - WINDOW.y0) * (WINDOW.z1 - WINDOW.z0) / 12 * 3.4);
  const n = Math.round(12 * few); for (let i = 0; i < n; i++) { const v = ROOM0 + (i + 0.5) / n * ROOMSZ; add(2, ROOM0 + 0.16, 4.62, v, 0.5, -0.86, 0, ROOMSZ / n * 0.30); add(2, v, 4.62, ROOM0 + 0.16, 0, -0.86, 0.5, ROOMSZ / n * 0.30); }
  KICKS.forEach(([x0, z0, x1, z1, nx, nz]) => { const L = Math.hypot(x1 - x0, z1 - z0), m = Math.max(2, Math.round(L / 0.34 * few)); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; add(2, x0 + (x1 - x0) * t + nx * 0.10, 0.13, z0 + (z1 - z0) * t + nz * 0.10, nx * 0.6, -0.8, nz * 0.6, L / m * 0.34); } });
  { const c = SUN_SPOT(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) add(2, c[0] + (i - 1) * 0.36, 0.05, c[1] + (j - 1) * 0.55, 0, 1, 0, 0.30); }   // the patch of sun on the floor lights what's round it
  labLamps().forEach(([x, y, z, f], i) => add(3, x, y, z, f === 1 ? 1 : 0, f ? 0 : -1, f === 2 ? 1 : 0, f ? 0.30 : i < 4 ? 0.62 : 0.85));
  return S;
}
// everything that stands still and stops light, as it's built
function labParts() {
  const inv = new THREE.Matrix4(), parts = []; lab.updateMatrixWorld(true); inv.copy(lab.matrixWorld).invert();
  lab.traverse(o => {
    if (!o.isMesh || !o.visible || o.isInstancedMesh || !o.castShadow || o.material.transparent) return; for (let p = o; p && p !== lab; p = p.parent) if (p === bot || p.userData.shell || p.userData.noNav || p === doorPivot) return;
    const g = o.geometry; parts.push({ P: g.attributes.position.array, ix: g.index && g.index.array, m: inv.clone().multiply(o.matrixWorld).elements });
  });
  return parts;
}
let labJob = null;   // (when it's run here, a few milliseconds at a time)
function labBake() {
  const job = { G: LAB_BAKE.G, ROOM0, ROOMSZ, LAB_H, LIGHT, S: labSources(), parts: labParts() }, src = "js/lab/bake.js";
  const here = () => { const s = document.createElement("script"); s.src = src; s.onload = () => { labJob = window.labWork(job); }; document.head.appendChild(s); };
  try { const w = new Worker(src); w.onmessage = e => { labBaked(e.data); w.terminate(); }; w.onerror = () => { w.terminate(); if (!LAB_BAKE.done && !labJob) here(); }; w.postMessage(job); } catch (err) { here(); }
}
function labBakeStep(ms) { const t0 = performance.now(); while (labJob && performance.now() - t0 < ms) { const r = labJob.next(); if (r.done) { labJob = null; labBaked(r.value); } } }
function labBaked(r) {
  const flat = (px, h) => { const t = new THREE.DataTexture(px, r.N, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const deep = a => { const t = new THREE.DataTexture3D(a, r.across, r.up, r.across); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  LU.uMapFloor.value = flat(r.floor, r.N); LU.uMapBack.value = flat(r.back, r.V); LU.uMapLeft.value = flat(r.left, r.V); LU.uVol.value = deep(r.vol); LU.uVolDir.value = deep(r.dir); LAB_BAKE.done = true; LAB_BAKE.ms = r.ms || 0;
}

/* ---- the sunlight's own shadows: the room seen from the sun, drawn once, and again while the vacuum crosses the light ---- */
const LAB_SUN = { cam: new THREE.OrthographicCamera(-1.9, 1.9, 1.9, -1.9, 0.5, 9), rt: null, at: 0, stale: true };
function labSunMap() {
  if (!LAB_SUN.rt) { LAB_SUN.rt = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); LAB_SUN.rt.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); LU.uSunMap.value = LAB_SUN.rt.depthTexture; LAB_SUN.m = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); }
  const c = LAB_SUN.cam, w = new THREE.Vector3(ROOM0, (WINDOW.y0 + WINDOW.y1) / 2, (WINDOW.z0 + WINDOW.z1) / 2); c.position.copy(w).addScaledVector(BEAM_DIR, -0.45); c.lookAt(w); c.updateMatrixWorld(); c.updateProjectionMatrix();
  LU.uSunM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  const hid = []; lab.traverse(o => { if (o.visible && (o.isPoints || o.isLine || o.isSprite || (o.isMesh && (!o.castShadow || o.material.transparent)))) { o.visible = false; hid.push(o); } });
  const wasT = renderer.getRenderTarget(), wasM = scene.overrideMaterial, wasA = renderer.shadowMap.autoUpdate, others = scene.children.filter(o => o !== lab && o.visible);
  others.forEach(o => { o.visible = false; }); scene.overrideMaterial = LAB_SUN.m; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(LAB_SUN.rt); renderer.clear(); renderer.render(scene, c);
  renderer.setRenderTarget(wasT); scene.overrideMaterial = wasM; renderer.shadowMap.autoUpdate = wasA; others.forEach(o => { o.visible = true; }); hid.forEach(o => { o.visible = true; }); LAB_SUN.stale = false;
}

/* ---- High graphics: the room mirrored in its polished floor ---- */
const LAB_MIRROR = { rt: null, at: 0, cam: new THREE.PerspectiveCamera(), on: QUALITY === "high" };
function labMirror() {
  const M = LAB_MIRROR, size = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, size.x >> 1), h = Math.max(2, size.y >> 1);
  if (!M.rt) { M.rt = new THREE.WebGLMultisampleRenderTarget(w, h, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, format: THREE.RGBAFormat }); M.rt.samples = 4; M.rt.texture.encoding = THREE.sRGBEncoding; LU.uFloorTex.value = M.rt.texture; }
  if (M.rt.width !== w || M.rt.height !== h) M.rt.setSize(w, h);
  // the camera, turned upside down below the floor; its near plane is tilted to lie in the floor
  const c = M.cam, Y = lab.position.y + 0.002, m = camera.matrixWorld.elements, p = new THREE.Vector3(m[12], 2 * Y - m[13], m[14]), f = new THREE.Vector3(-m[8], m[9], -m[10]), u = new THREE.Vector3(-m[4], m[5], -m[6]);
  c.up.copy(u); c.position.copy(p); c.lookAt(p.clone().add(f)); c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix);
  LU.uFloorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, Y, 0)).applyMatrix4(c.matrixWorldInverse), v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements;
  const q = new THREE.Vector4((Math.sign(v.x) + P[8]) / P[0], (Math.sign(v.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); v.multiplyScalar(2 / v.dot(q)); P[2] = v.x; P[6] = v.y; P[10] = v.z + 1 - 0.003; P[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const hide = [floorMesh, slab, ...scene.children.filter(o => o !== lab && !o.isLight && o.visible)].filter(o => o.visible), T = renderer.getRenderTarget(), A = renderer.shadowMap.autoUpdate, clr = renderer.getClearAlpha(), hole = screenMesh.material === holeMat;
  hide.forEach(o => { o.visible = false; }); if (hole) screenMesh.visible = false; LU.uMirror.value = 0; renderer.shadowMap.autoUpdate = false; renderer.setClearAlpha(0); renderer.setRenderTarget(M.rt); renderer.clear(); renderer.render(scene, c);
  renderer.setRenderTarget(T); renderer.setClearAlpha(clr); renderer.shadowMap.autoUpdate = A; hide.forEach(o => { o.visible = true; }); if (hole) screenMesh.visible = true; LU.uMirror.value = 1;
}

/* ---- the sunbeam in the air: how far each line of sight goes through it, worked out for each pixel ---- */
const LAB_SHAFT = { mesh: null, dust: null };
function labShaft() {
  const B = BEAM_DIR, W = WINDOW, far = W.y1 / -B.y, at = (z, y, t) => [ROOM0 + B.x * t, y + B.y * t, z + B.z * t], V = []; [0, far].forEach(t => [[W.z0, W.y0], [W.z1, W.y0], [W.z1, W.y1], [W.z0, W.y1]].forEach(([z, y]) => V.push(...at(z, y, t))));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0]);
  const n = v => v.toFixed(4), zc = (W.z0 + W.z1) / 2;
  LAB_SHAFT.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, depthTest: true, blending: THREE.AdditiveBlending, uniforms: { uSun: LU.uSun, uLabY: LU.uLabY, uTime: { value: 0 }, uThick: { value: 0.05 } },
    vertexShader: "varying vec3 vP; void main() { vec4 p = modelMatrix * vec4( position, 1.0 ); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `varying vec3 vP; uniform vec3 uSun; uniform float uLabY, uTime, uThick;
      vec2 slab( float o, float d, float a, float b ) { float i = 1.0 / ( abs( d ) < 1e-5 ? 1e-5 : d ), p = ( a - o ) * i, q = ( b - o ) * i; return vec2( min( p, q ), max( p, q ) ); }
      vec3 inBeam( vec3 p ) { float t = ( p.x - ${n(ROOM0)} ) / ${n(B.x)}; return vec3( t, p.z - ${n(B.z)} * t, p.y - ${n(B.y)} * t ); }
      float through( vec3 o, vec3 d, float a, float b, float y ) { vec2 x = slab( o.x, d.x, 0.0, ${n(far)} ), z = slab( o.y, d.y, a, b ), h = slab( o.z, d.z, ${n(W.y0 + 0.06)}, ${n(W.y1 - 0.06)} ); float t0 = max( max( x.x, z.x ), max( h.x, 0.0 ) ), t1 = min( min( x.y, z.y ), h.y ); if ( y < 0.0 ) t1 = min( t1, -( cameraPosition.y - uLabY ) / y ); return max( 0.0, t1 - t0 ); }
      void main() { vec3 c = cameraPosition - vec3( 0.0, uLabY, 0.0 ), d = normalize( vP - cameraPosition ), o = inBeam( c ), e = inBeam( c + d ) - o;
        float s = through( o, e, ${n(W.z0 + 0.06)}, ${n(zc - 0.03)}, d.y ) + through( o, e, ${n(zc + 0.03)}, ${n(W.z1 - 0.06)}, d.y );
        float fade = 0.35 + 0.65 * smoothstep( 0.0, 3.4, vP.y - uLabY ); gl_FragColor = vec4( uSun * s * uThick * 0.115 * fade, 1.0 ); gl_FragColor.rgb = gl_FragColor.rgb / ( 1.0 + gl_FragColor.rgb ); gl_FragColor.a = max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) ); }` }));
  Object.assign(LAB_SHAFT.mesh.userData, { noNav: true, noSample: true, keep: true }); LAB_SHAFT.mesh.material.userData.noGlow = true; LAB_SHAFT.mesh.renderOrder = 6; lab.add(LAB_SHAFT.mesh);
  // dust drifting through it
  const N = LIGHT ? 26 : 70, P = [], S = []; for (let i = 0; i < N; i++) { P.push(...at(W.z0 + 0.1 + Math.random() * (W.z1 - W.z0 - 0.2), W.y0 + 0.1 + Math.random() * (W.y1 - W.y0 - 0.2), Math.random() * far * 0.92)); S.push(Math.random()); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); dg.setAttribute("aSeed", new THREE.Float32BufferAttribute(S, 1));
  LAB_SHAFT.dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSun: LU.uSun, uTime: LAB_SHAFT.mesh.material.uniforms.uTime, uPx: { value: 600 } },
    vertexShader: "attribute float aSeed; uniform float uTime, uPx; varying float vA; void main() { float s = aSeed * 60.0; vec3 p = position + vec3( sin( uTime * 0.13 + s ), sin( uTime * 0.17 + s * 1.7 ), cos( uTime * 0.11 + s * 2.3 ) ) * 0.12; vA = 0.35 + 0.65 * pow( 0.5 + 0.5 * sin( uTime * ( 0.6 + aSeed ) + s ), 3.0 ); vec4 m = modelViewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * m; gl_PointSize = clamp( uPx * ( 0.006 + 0.006 * aSeed ) / -m.z, 1.0, 9.0 ); }",
    fragmentShader: "uniform vec3 uSun; varying float vA; void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0, a = vA * smoothstep( 1.0, 0.2, r ); gl_FragColor = vec4( min( vec3( 1.0 ), uSun * 0.22 ) * a, a * 0.8 ); }" }));
  LAB_SHAFT.dust.frustumCulled = false; LAB_SHAFT.dust.renderOrder = 7; Object.assign(LAB_SHAFT.dust.userData, { noNav: true, noSample: true, keep: true }); lab.add(LAB_SHAFT.dust);
}

/* ---- each frame ---- */
const _labCol = new THREE.Color();
let labNight = -1;
function labLight(dt, time) {
  if (!LAB_ON) return;
  const here = lab.visible && !worldOn && !spaceOn; LU.uLab.value = here ? 1 : 0; if (!here) return; LU.uLabY.value = lab.position.y;
  if (labJob) labBakeStep(Math.min(40, Math.max(LIGHT ? 5 : 7, dt * 250)));   // (a quarter of the frame when frames are long)
  else if (LAB_BAKE.done && LU.uBaked.value < 1) LU.uBaked.value = Math.min(1, LU.uBaked.value + dt / 1.2);
  // the lights come up and go down over half a second
  const want = night ? 1 : 0; if (labNight < 0) labNight = want; labNight += Math.sign(want - labNight) * Math.min(Math.abs(want - labNight), dt / 0.6);
  const k = labNight * labNight * (3 - 2 * labNight), mix = (u, n) => LU[u].value.setRGB(...LAB_DAY[n]).lerp(_labCol.setRGB(...LAB_NIGHT[n]), k);
  mix("uCeil", "ceil"); mix("uSky", "sky"); mix("uCove", "cove"); mix("uLamp", "lamp"); mix("uVoid", "void"); mix("uSun", "sun"); LU.uDirect.value = LAB_DAY.direct + (LAB_NIGHT.direct - LAB_DAY.direct) * k;
  labFixture(k); if (LAB_SHAFT.mesh) { LAB_SHAFT.mesh.material.uniforms.uTime.value = time || 0; LAB_SHAFT.mesh.material.uniforms.uThick.value = LU.uBaked.value; LAB_SHAFT.dust.material.uniforms.uPx.value = renderer.domElement.height * camera.projectionMatrix.elements[5] * 0.5; }
  const near = Math.abs(bot.position.x + 0.4) < 1.3 && Math.abs(bot.position.z - 1.4) < 1.6 && bot.position.y < 0.2;
  if (LAB_SUN.stale || (near && ++LAB_SUN.at % 3 === 0) || (!near && LAB_SUN.near)) labSunMap(); LAB_SUN.near = near;
  if (LAB_MIRROR.on && postWanted() && LU.uBaked.value > 0) { if (LAB_MIRROR.at++ % 2 === 0 || !LU.uMirror.value) labMirror(); } else LU.uMirror.value = 0;   // (it's the room drawn a second time, so every other frame)
}
function labLightStart() { if (!LAB_ON) return; labLitAll(lab); labShaft(); labBake(); }
