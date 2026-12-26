/* js/core/room-light.js — How light behaves indoors: worked out properly for each room instead of the same everywhere.
   A room says how big it is and where its lights are (js/lab/light.js, js/basement/light.js, js/chemistry/light.js), and
   roomLight() does the rest. Once the room is built it's turned into small blocks, and rays are followed through them from
   the floor, the two walls and a grid of points in the air, to find how much of each light gets there (js/core/bake.js,
   which works beside the page). The results are kept as small textures that every material in the room reads, so it's
   darker under the benches and behind the cabinets, and the same goes for whatever moves about in there.
   The lights are kept apart, in four kinds, so switching them off only changes how much of each is used.
   Shiny things reflect the room itself: a reflected ray is followed to the wall, light or window it meets, for the pixel
   being drawn, so reflections are sharp at any resolution and slide as you move. Sunlight comes in through the window and
   is cut by its frame and by whatever stands in its way. On High graphics, the floor mirrors the room.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LAB_ON = renderer.capabilities.isWebGL2;
const LAB_RICH = 0.55;   // the colours in these rooms were picked for flat light; this deepens them for this one (a material marked trueColor is left alone)
const ROOM_LIGHTS = [];
const roomLit = () => ROOM_LIGHTS.reduce((a, R) => Math.max(a, R.U.uLab.value), 0);   // 1 while the room on screen is lit this way
const f3 = a => "vec3( " + a.map(v => v.toFixed(4)).join(", ") + " )";

/* A room:
   { key, root, y: how high its floor is now, x0, x1, z0, z1, h: the lit space,
     win: { z0, z1, y0, y1 }, beam: the window in the left wall and the way the sun comes through it (both or neither),
     panels: [x, z, half length, half width] of the ceiling lights, out of the picture overhead,
     or ceil: { dx, dz, nx, nz, hl, hw } for a grid of them, centred: how far apart, how many either side of the middle, half length and width,
     closed: true if there are walls all round and a ceiling (or it's open to the right and the front),
     cove: the height of a strip of light along the top of both walls (or none),
     fittings: [x, y, z, half length, 1 if it's on the left wall] of lights fixed to the walls (or none),
     more(add): any other light, as points: add(kind, x, y, z, the way it faces, size), with kinds 0 ceiling, 1 sky, 2 strips and fittings, 3 lamps,
     day, night: how bright and what colour each kind is, block, step, px: how fine to work it out (blocks and the air in metres, the walls and floor in points a metre), polish, dry: how much the floor shines, with the room mirrored in it and without, hide(): what the floor's mirror leaves out, still(o): false for what moves,
     fixture(k): sets the lights' own colours from day, 0, to night, 1 } */
function roomLight(R) {
  R.U = {   // shared by every material in the room
    uLab: { value: 0 }, uLabY: { value: 0 }, uVol: { value: null }, uVolDir: { value: null }, uMapFloor: { value: null }, uMapBack: { value: null }, uMapLeft: { value: null }, uMapFront: { value: null }, uMapRight: { value: null }, uBaked: { value: 0 },
    uCeil: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uCove: { value: new THREE.Color() }, uLamp: { value: new THREE.Color() }, uVoid: { value: new THREE.Color() }, uDirect: { value: 1 },
    uSun: { value: new THREE.Color() }, uSunMap: { value: null }, uSunM: { value: new THREE.Matrix4() }, uFloorTex: { value: null }, uFloorM: { value: new THREE.Matrix4() }, uMirror: { value: 0 },
  };
  R.bake = { asked: false, done: false, ms: 0, job: null }; R.dim = -1; R.copies = new Map(); R.fittings = R.fittings || []; [R.pars, R.frag] = roomShader(R); ROOM_LIGHTS.push(R); return R;
}

/* ---- what the materials do with it ---- */
function roomShader(R) {
  const W = R.win, B = R.beam, H = R.h, G = R.ceil, shut = !!R.closed, n = v => v.toFixed(3), cove = R.cove ? ` + uCove * 6.0 * bar( q.y - ${n(R.cove)}, 0.05, soft )` : "", top = R.cove || shut ? "" : " c = mix( c, uCeil * 0.62 + uCove * 0.10, smoothstep( HI.y * 0.40, HI.y * 0.98, q.y ) );";   // (with no strip along the top, a wall fades into the ceiling, so its edge doesn't cut a line across the floor)
  // (Light graphics: reflections take the walls and floor as evenly lit, and the sun's shadows have four samples, not nine)
  const seen = (map, at, k) => LIGHT ? `labMix( vec4( 0.62, 0.05, 0.12, 0.03 ) ) * ${k}` : `labMix( mix( vec4( 0.6 ), labMap( ${map}, ${at} ), uBaked ) ) * ${k}`;
  const lamps = side => LIGHT ? "" : R.fittings.filter(f => !!f[4] === side).map(f => ` c += uCove * 5.0 * bar( q.y - ${n(f[1])}, 0.03, soft ) * bar( q.${side ? "z" : "x"} - ${n(side ? f[2] : f[0])}, ${n(f[3])}, soft );`).join("");
  const pars = `
varying vec3 vLabP;
uniform float uLab, uLabY, uBaked, uDirect, uMirror; uniform vec3 uCeil, uSky, uCove, uLamp, uVoid, uSun;
precision highp sampler3D; uniform sampler3D uVol, uVolDir; uniform sampler2D uMapFloor, uMapBack, uMapLeft, uMapFront, uMapRight, uSunMap, uFloorTex; uniform mat4 uSunM, uFloorM;
const vec3 LO = ${f3([R.x0, 0, R.z0])}, HI = ${f3([R.x1, H, R.z1])};
vec3 labMix( vec4 g ) { return g.x * uCeil + g.y * uSky + g.z * uCove + g.w * uLamp; }
vec4 labMap( sampler2D m, vec2 q ) { vec4 g = texture2D( m, q ); return g * g * 2.0; }
// how much of each light reaches a point facing n
vec4 labAir( vec3 p, vec3 n ) {
	vec3 q = ( p + n * 0.15 - LO ) / ( HI - LO ); vec4 g = texture( uVol, q ); vec3 d = texture( uVolDir, q ).xyz * 2.0 - 1.0;
	return g * g * 2.0 * max( 0.10, 1.0 + 2.0 * dot( d, n ) );
}
float bar( float x, float half_, float soft ) { return smoothstep( -soft, soft, half_ - abs( x ) ) * half_ / ( half_ + soft * 0.6 ); }
${W ? `// the window from inside: 1 where there's glass
float panes( vec2 zy, float soft ) {
	vec2 c = zy - vec2( ${n((W.z0 + W.z1) / 2)}, ${n((W.y0 + W.y1) / 2)} );
	return bar( abs( c.x ) - ${n((W.z1 - W.z0) / 4)}, ${n((W.z1 - W.z0) / 4 - 0.055)}, soft ) * bar( c.y, ${n((W.y1 - W.y0) / 2 - 0.055)}, soft );
}` : ""}
// what a shiny surface sees along r
vec3 labSee( vec3 p, vec3 r, float rough ) {
	r += vec3( equal( r, vec3( 0.0 ) ) ) * 1e-4; vec3 t3 = ( mix( LO, HI, step( 0.0, r ) ) - p ) / r; float t = max( 0.0, min( t3.x, min( t3.y, t3.z ) ) ), soft = 0.012 + rough * rough * ( 0.25 + 1.5 * t ); vec3 q = p + r * t, c;
	if ( t >= t3.y - 1e-3 ) {
		if ( r.y > 0.0 ) { c = uCeil * 0.62 + uCove * 0.10; ${G ? `vec2 g = vec2( ${n(G.dx)}, ${n(G.dz)} ), k = q.xz - g * clamp( floor( q.xz / g + 0.5 ), vec2( ${n(-G.nx)}, ${n(-G.nz)} ), vec2( ${n(G.nx)}, ${n(G.nz)} ) ); c += uCeil * 7.5 * bar( k.x, ${n(G.hl)}, soft ) * bar( k.y, ${n(G.hw)}, soft );` : ""}${(R.panels || []).map(P => `c += uCeil * 7.5 * bar( q.x - ${n(P[0])}, ${n(P[2])}, soft ) * bar( q.z - ${n(P[1])}, ${n(P[3])}, soft );`).join(" ")} }
		else c = ${seen("uMapFloor", "( q.xz - LO.xz ) / ( HI.xz - LO.xz )", "0.40")};
	} else if ( r.x < 0.0 && t >= t3.x - 1e-3 ) {
		c = ${seen("uMapLeft", "vec2( q.z - LO.z, q.y ) / vec2( HI.z - LO.z, HI.y )", "0.60")};${top}${W ? " float w = panes( q.zy, soft ); c = mix( c, uSky * ( 2.2 + 1.4 * smoothstep( 3.0, 4.2, q.y ) ), w );" : ""}
		c += vec3( 0.0 )${cove};${lamps(true)} ${shut ? "" : "c = mix( c, uVoid * ( 0.18 + 0.9 * q.y * q.y / HI.y / HI.y ), smoothstep( HI.z - 1.5 - soft, HI.z, q.z ) );"}   // (each wall fades into the open side at its end, so its edge doesn't cut a line across a bench top)
	} else if ( r.z < 0.0 && t >= t3.z - 1e-3 ) {
		c = ${seen("uMapBack", "vec2( q.x - LO.x, q.y ) / vec2( HI.x - LO.x, HI.y )", "0.68")}${cove};${top}${lamps(false)} ${shut ? "" : "c = mix( c, uVoid * ( 0.18 + 0.9 * q.y * q.y / HI.y / HI.y ), smoothstep( HI.x - 1.5 - soft, HI.x, q.x ) );"}
	}
	${shut ? `else if ( t >= t3.x - 1e-3 ) c = ${seen("uMapRight", "vec2( q.z - LO.z, q.y ) / vec2( HI.z - LO.z, HI.y )", "0.60")}; else c = ${seen("uMapFront", "vec2( q.x - LO.x, q.y ) / vec2( HI.x - LO.x, HI.y )", "0.60")};` : `else { float h = q.y / HI.y; c = uVoid * ( 0.18 + 0.9 * h * h ) + uVoid * 1.6 * bar( q.y - 3.2, 0.9, 0.35 + soft ) * bar( ( r.x > 0.0 && t >= t3.x - 1e-3 ? q.z : q.x ) - ${n((R.x0 + R.x1) / 2 + 0.6)}, ${n((R.x1 - R.x0) * 0.177)}, 0.45 + soft ); }`}   // (the open sides: a big soft light, as a photographer would put there)
	return c;
}
${W ? `float labSunShade( vec3 p ) {   // whether anything stands between here and the window
	vec4 s = uSunM * vec4( p, 1.0 ); s.xyz = s.xyz * 0.5 + 0.5; if ( any( lessThan( s.xyz, vec3( 0.0 ) ) ) || any( greaterThan( s.xyz, vec3( 1.0 ) ) ) ) return 1.0;
	float o = 0.0; vec2 px = vec2( 1.0 / 1024.0 ); const int N = ${LIGHT ? 2 : 3}; for ( int i = 0; i < N * N; i ++ ) { vec2 k = vec2( float( i - i / N * N ), float( i / N ) ) - float( N - 1 ) * 0.5; o += smoothstep( -0.0012, 0.0004, texture2D( uSunMap, s.xy + k * px * 1.3 ).x - s.z + 0.0008 ); } return o / float( N * N );
}` : ""}`;
  const to = B && B.toArray().map(v => -v);
  const frag = `
if ( uLab > 0.0 ) {
	vec3 lp = vLabP - vec3( 0.0, uLabY, 0.0 ), ln = normalize( inverseTransformDirection( geometry.normal, viewMatrix ) ), lv = normalize( inverseTransformDirection( geometry.viewDir, viewMatrix ) );
	vec4 lg = labAir( lp, ln );
	#if LABMAP == 1
		if ( ln.y > 0.7 && lp.y < 0.02 ) lg = labMap( uMapFloor, ( lp.xz - LO.xz ) / ( HI.xz - LO.xz ) );
	#elif LABMAP == 2
		if ( ln.z > 0.7 && lp.z < LO.z + 0.02 ) lg = labMap( uMapBack, vec2( lp.x - LO.x, lp.y ) / vec2( HI.x - LO.x, HI.y ) ); else if ( ln.x > 0.7 && lp.x < LO.x + 0.02 ) lg = labMap( uMapLeft, vec2( lp.z - LO.z, lp.y ) / vec2( HI.z - LO.z, HI.y ) );${shut ? `
		else if ( ln.z < -0.7 && lp.z > HI.z - 0.02 ) lg = labMap( uMapFront, vec2( lp.x - LO.x, lp.y ) / vec2( HI.x - LO.x, HI.y ) ); else if ( ln.x < -0.7 && lp.x > HI.x - 0.02 ) lg = labMap( uMapRight, vec2( lp.z - LO.z, lp.y ) / vec2( HI.z - LO.z, HI.y ) );` : ""}
	#endif
	lg = mix( vec4( 0.42 + 0.14 * ln.y, 0.03, 0.06, 0.03 ), lg, uBaked );
	#ifdef LABAO
		lg *= LABAO;
	#endif
	vec3 lm = labMix( lg ); irradiance = mix( irradiance, lm * PI, uLab );
	reflectedLight.directDiffuse *= mix( 1.0, uDirect, uLab ); reflectedLight.directSpecular *= mix( 1.0, uDirect, uLab );
	#ifdef RE_IndirectSpecular
		vec3 lr = reflect( - lv, ln ); float open = clamp( lg.x * 1.5 + lg.y + lg.w + ${R.cove ? "0.12" : "lg.z + 0.10"}, 0.0, 1.0 );
		vec3 seen = labSee( lp, lr, material.specularRoughness );
		#if LABMAP == 1
			if ( uMirror > 0.0 && ln.y > 0.7 ) { vec4 fp = uFloorM * vec4( vLabP, 1.0 ); vec2 fq = fp.xy / fp.w + ( ln.xz ) * 0.35; float fb = 1.9 + 4.5 * smoothstep( 0.24, 0.6, material.specularRoughness ), fr = 0.0026 * ( 1.0 + 2.0 * material.specularRoughness ); vec4 fc = vec4( 0.0 ); for ( int i = 0; i < 9; i ++ ) { float a = float( i ) * 2.4, k = sqrt( ( float( i ) + 0.3 ) / 9.0 ) * fr * 2.2; fc += texture2D( uFloorTex, fq + vec2( cos( a ), sin( a ) * 1.6 ) * k, fb ) / 9.0; } fc.rgb /= max( fc.a, 0.02 ); fc.rgb = pow( fc.rgb, vec3( 2.2 ) ) * 1.35;${R.cove || shut ? "" : " vec2 fe = ( mix( LO.xz, HI.xz, step( 0.0, lr.xz ) ) - lp.xz ) / ( lr.xz + vec2( 1e-4 ) ); fc.a *= 1.0 - smoothstep( HI.y * 0.30, HI.y * 0.85, lr.y * max( 0.0, min( fe.x, fe.y ) ) );"} seen = mix( seen, fc.rgb, clamp( fc.a, 0.0, 1.0 ) * uMirror ); }
			seen *= mix( ${n(R.dry || R.polish || 2.4)}, ${n(R.polish || 2.4)}, uMirror );   // (sealed and polished: it shines more than bare stone)
		#endif
		radiance = mix( radiance, seen * open, uLab );
	#endif${W ? `
	// the sun through the window
	float st = ( lp.x - LO.x ) / ${B.x.toFixed(4)}, inn = 0.0; vec3 so = lp - ${f3(B.toArray())} * st;
	float sd = dot( ln, ${f3(to)} );
	if ( sd > 0.0 && st > 0.02 ) inn = panes( so.zy, 0.010 + st * 0.006 );
	if ( inn > 0.0 ) { IncidentLight sl; sl.color = uSun * uLab * inn * labSunShade( lp + ln * 0.012 ); sl.direction = normalize( ( viewMatrix * vec4( ${f3(to)}, 0.0 ) ).xyz ); sl.visible = true; RE_Direct( sl, geometry, material, reflectedLight ); }` : ""}
}`;
  return [pars, frag];
}
// Give a material the room's light. o: { map: 1 for the floor, 2 for the walls (they have finer results of their own) }
function roomLitMat(R, m, o) {
  if (!LAB_ON || !m || !m.isMeshStandardMaterial || m.userData.labLit) return m;
  o = o || {}; const was = m.onBeforeCompile, wasKey = m.customProgramCacheKey(), rich = !m.userData.trueColor, own = m.hasOwnProperty("onBeforeCompile");
  m.userData.labLit = R.key; if (own) m.labWas = was; m.defines = Object.assign({}, m.defines, { LABMAP: o.map || 0 });
  m.onBeforeCompile = (sh, r) => {
    if (own) was.call(m, sh, r);
    Object.assign(sh.uniforms, R.U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLabP;").replace("#include <project_vertex>", "#include <project_vertex>\n{ vec4 lp = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nlp = instanceMatrix * lp;\n#endif\nvLabP = ( modelMatrix * lp ).xyz; }");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + R.pars)
      .replace("vec4 diffuseColor = vec4( diffuse, opacity );", rich ? `vec4 diffuseColor = vec4( mix( diffuse, pow( diffuse, vec3( 2.2 ) ), uLab * ${LAB_RICH.toFixed(2)} ), opacity );` : "vec4 diffuseColor = vec4( diffuse, opacity );")
      .replace("#include <color_fragment>", m.userData.deep ? `diffuseColor.rgb *= mix( vColor, pow( vColor, vec3( 2.2 ) ), uLab * ${LAB_RICH.toFixed(2)} );` : "#include <color_fragment>")   // (the same for things coloured point by point, where it's asked for)
      .replace("#include <lights_fragment_end>", R.frag + "\n#include <lights_fragment_end>")
      // clear glass still shows what it reflects
      .replace("#include <tonemapping_fragment>", (m.transparent ? "if ( uLab > 0.0 ) { vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float gl = clamp( max( sp.r, max( sp.g, sp.b ) ), 0.0, 1.0 ), rim = pow( 1.0 - abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 2.2 ); if ( opacity < 0.6 ) gl_FragColor.a *= 0.42 + 1.5 * rim; gl_FragColor.a = clamp( gl_FragColor.a + gl * ( 1.0 - gl_FragColor.a ), 0.0, 1.0 ); }\n" : "") + "#include <tonemapping_fragment>");
  };
  m.customProgramCacheKey = () => R.key + rich + !!m.userData.deep + m.transparent + (own ? wasKey + was.toString().length : ""); m.needsUpdate = true; return m;
}
// everything in the room. A few materials (the shared glass, the glassware) are used in more than one room: each room has its own copy of those
function roomLitAll(R, root) {
  if (!LAB_ON) return;
  const one = m => {
    if (!m || !m.isMeshStandardMaterial || m.userData.labLit === R.key) return m; if (!m.userData.labLit) return roomLitMat(R, m);
    if (!R.copies.has(m)) { const c = m.clone(); if (m.labWas) c.onBeforeCompile = m.labWas; delete c.userData.labLit; c.defines = Object.assign({}, m.defines); R.copies.set(m, roomLitMat(R, c)); } return R.copies.get(m);
  };
  (root || R.root).traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
}

/* ---- working it out (js/core/bake.js does the work, beside the page) ---- */
// lights as points, each with the way it faces and its size
function roomSources(R) {
  const S = [], add = (g, x, y, z, nx, ny, nz, area) => S.push([g, x, y, z, nx, ny, nz, area]), few = LIGHT ? 0.6 : 1, W = R.win;
  if (R.ceil) for (let i = -R.ceil.nx; i <= R.ceil.nx; i++) for (let j = -R.ceil.nz; j <= R.ceil.nz; j++) add(0, i * R.ceil.dx, R.h - 0.06, j * R.ceil.dz, 0, -1, 0, R.ceil.hl * R.ceil.hw * 4);
  (R.panels || []).forEach(([x, z, hl, hw]) => { const n = Math.max(2, Math.round(9 * few * hl / 3.9)); for (let i = 0; i < n; i++) add(0, x - hl + (i + 0.5) / n * hl * 2, R.h - 0.06, z, 0, -1, 0, hl * hw * 4 / n * 2.6); });
  if (W) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(1, R.x0 + 0.08, W.y0 + (j + 0.5) / 3 * (W.y1 - W.y0), W.z0 + (i + 0.5) / 4 * (W.z1 - W.z0), 1, 0, 0, (W.y1 - W.y0) * (W.z1 - W.z0) / 12 * 3.4);
  if (R.cove) [[R.z0, R.z1, 1], [R.x0, R.x1, 0]].forEach(([a, b, left]) => { const n = Math.round(12 * few * (b - a) / 9.6); for (let i = 0; i < n; i++) { const v = a + (i + 0.5) / n * (b - a); if (left) add(2, R.x0 + 0.16, R.cove - 0.08, v, 0.5, -0.86, 0, (b - a) / n * 0.30); else add(2, v, R.cove - 0.08, R.z0 + 0.16, 0, -0.86, 0.5, (b - a) / n * 0.30); } });
  // a light on a wall: along its length, mostly down and out, and a little up and down the wall behind it
  R.fittings.forEach(([x, y, z, hl, left]) => { const n = LIGHT ? 2 : 4; for (let i = 0; i < n; i++) { const v = -hl + (i + 0.5) / n * hl * 2, px = left ? R.x0 + 0.22 : x + v, pz = left ? z + v : R.z0 + 0.22; add(2, px, y - 0.05, pz, left ? 0.6 : 0, -0.8, left ? 0 : 0.6, hl * 2 / n * 0.62); add(2, px, y + 0.05, pz, 0, 1, 0, hl * 2 / n * 0.16); } });
  if (R.more) R.more(add, few);
  return S;
}
// everything that stands still and stops light, as it's built. (Merging a room's meshes loses which are its walls and floor, which
// don't count, so for a room that's worked out later than it's merged this is done first and kept as R.parts)
function roomParts(R) {
  const inv = new THREE.Matrix4(), parts = []; R.root.updateMatrixWorld(true); inv.makeTranslation(0, -R.y(), 0);
  R.root.traverse(o => {
    if (!o.isMesh || !o.visible || o.isInstancedMesh || !o.castShadow || [].concat(o.material)[0].transparent) return; for (let p = o; p && p !== R.root; p = p.parent) if (p.userData.shell || p.userData.noNav || (R.still && !R.still(p))) return;
    const g = o.geometry; parts.push({ P: g.attributes.position.array, ix: g.index && g.index.array, m: inv.clone().multiply(o.matrixWorld).elements });
  });
  return parts;
}
function roomBake(R) {
  if (!LAB_ON || R.bake.asked) return; R.bake.asked = true;
  const job = { G: R.block || 0.08, X0: R.x0, Z0: R.z0, XS: R.x1 - R.x0, ZS: R.z1 - R.z0, H: R.h, LIGHT, closed: !!R.closed, step: R.step, px: R.px, cove: R.cove || 0, S: roomSources(R), parts: R.parts || roomParts(R) }, src = "js/core/bake.js";
  R.parts = null;
  const here = () => { const go = () => { R.bake.job = window.roomWork(job); }; if (window.roomWork) { go(); return; } const s = document.createElement("script"); s.src = src; s.onload = go; document.head.appendChild(s); };   // (run here, a few milliseconds at a time)
  try { const w = new Worker(src); w.onmessage = e => { roomBaked(R, e.data); w.terminate(); }; w.onerror = () => { w.terminate(); if (!R.bake.done && !R.bake.job) here(); }; w.postMessage(job); } catch (err) { here(); }
}
function roomBakeStep(R, ms) { const t0 = performance.now(); while (R.bake.job && performance.now() - t0 < ms) { const r = R.bake.job.next(); if (r.done) { R.bake.job = null; roomBaked(R, r.value); } } }
function roomBaked(R, r) {
  const flat = (px, w, h) => { const t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, U = R.U;
  const deep = a => { const t = new THREE.DataTexture3D(a, r.nx, r.ny, r.nz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  U.uMapFloor.value = flat(r.floor, r.NX, r.NZ); U.uMapBack.value = flat(r.back, r.NX, r.V); U.uMapLeft.value = flat(r.left, r.NZ, r.V); if (r.right) { U.uMapRight.value = flat(r.right, r.NZ, r.V); U.uMapFront.value = flat(r.front, r.NX, r.V); } U.uVol.value = deep(r.vol); U.uVolDir.value = deep(r.dir); R.bake.done = true; R.bake.ms = r.ms || 0;
}

// behind the loading card: wait for it (not for ever), so the room is first seen in its own light
async function roomSettle(R, at) {
  const t0 = performance.now(); if (!LAB_ON || !R.bake.asked) return;
  while (!R.bake.done && performance.now() - t0 < 6000) { if (R.bake.job) roomBakeStep(R, 12); at(Math.min(0.95, (performance.now() - t0) / 3000)); await nextFrame(); }
  if (R.bake.done) R.U.uBaked.value = 1;
}

/* ---- the sunlight's own shadows: the room seen from the sun, drawn once, and again while something crosses the light ---- */
function roomSunMap(R) {
  const S = R.sun || (R.sun = { cam: new THREE.OrthographicCamera(-1.9, 1.9, 1.9, -1.9, 0.5, 9), rt: null, at: 0, stale: true }), W = R.win, U = R.U;
  if (!S.rt) { S.rt = new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); S.rt.depthTexture = new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType); U.uSunMap.value = S.rt.depthTexture; S.m = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); }
  const c = S.cam, w = new THREE.Vector3(R.x0, (W.y0 + W.y1) / 2, (W.z0 + W.z1) / 2); c.position.copy(w).addScaledVector(R.beam, -0.45); c.lookAt(w); c.updateMatrixWorld(); c.updateProjectionMatrix();
  U.uSunM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  const hid = []; R.root.traverse(o => { if (o.visible && (o.isPoints || o.isLine || o.isSprite || (o.isMesh && (!o.castShadow || [].concat(o.material)[0].transparent)))) { o.visible = false; hid.push(o); } });
  const wasT = renderer.getRenderTarget(), wasM = scene.overrideMaterial, wasA = renderer.shadowMap.autoUpdate, others = scene.children.filter(o => o !== R.root && o.visible);
  others.forEach(o => { o.visible = false; }); scene.overrideMaterial = S.m; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(S.rt); renderer.clear(); renderer.render(scene, c);
  renderer.setRenderTarget(wasT); scene.overrideMaterial = wasM; renderer.shadowMap.autoUpdate = wasA; others.forEach(o => { o.visible = true; }); hid.forEach(o => { o.visible = true; }); S.stale = false;
}

/* ---- High graphics: the room mirrored in its polished floor ---- */
const FLOOR_MIRROR = { rt: null, at: 0, cam: new THREE.PerspectiveCamera(), on: QUALITY === "high" };
function roomMirror(R) {
  const M = FLOOR_MIRROR, U = R.U, size = renderer.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, size.x >> 1), h = Math.max(2, size.y >> 1);
  if (!M.rt) { M.rt = new THREE.WebGLMultisampleRenderTarget(w, h, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, format: THREE.RGBAFormat }); M.rt.samples = 4; M.rt.texture.encoding = THREE.sRGBEncoding; }
  U.uFloorTex.value = M.rt.texture;
  if (M.rt.width !== w || M.rt.height !== h) M.rt.setSize(w, h);
  // the camera, turned upside down below the floor; its near plane is tilted to lie in the floor
  const c = M.cam, Y = R.y() + 0.002, m = camera.matrixWorld.elements, p = new THREE.Vector3(m[12], 2 * Y - m[13], m[14]), f = new THREE.Vector3(-m[8], m[9], -m[10]), u = new THREE.Vector3(-m[4], m[5], -m[6]);
  c.up.copy(u); c.position.copy(p); c.lookAt(p.clone().add(f)); c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix);
  U.uFloorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, Y, 0)).applyMatrix4(c.matrixWorldInverse), v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements;
  const q = new THREE.Vector4((Math.sign(v.x) + P[8]) / P[0], (Math.sign(v.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); v.multiplyScalar(2 / v.dot(q)); P[2] = v.x; P[6] = v.y; P[10] = v.z + 1 - 0.003; P[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  const hide = [...R.hide(), ...scene.children.filter(o => o !== R.root && !o.isLight)].filter(o => o.visible), T = renderer.getRenderTarget(), A = renderer.shadowMap.autoUpdate, clr = renderer.getClearAlpha();
  const was = U.uMirror.value; hide.forEach(o => { o.visible = false; }); U.uMirror.value = 0; renderer.shadowMap.autoUpdate = false; renderer.setClearAlpha(0); renderer.setRenderTarget(M.rt); renderer.clear(); renderer.render(scene, c);
  renderer.setRenderTarget(T); renderer.setClearAlpha(clr); renderer.shadowMap.autoUpdate = A; hide.forEach(o => { o.visible = true; }); U.uMirror.value = was;
}

/* ---- the sunbeam in the air: how far each line of sight goes through it, worked out for each pixel ---- */
function roomShaft(R) {
  const B = R.beam, W = R.win, far = W.y1 / -B.y, at = (z, y, t) => [R.x0 + B.x * t, y + B.y * t, z + B.z * t], V = []; [0, far].forEach(t => [[W.z0, W.y0], [W.z1, W.y0], [W.z1, W.y1], [W.z0, W.y1]].forEach(([z, y]) => V.push(...at(z, y, t))));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0]);
  const n = v => v.toFixed(4), zc = (W.z0 + W.z1) / 2, U = R.U, shaft = R.shaft = { mesh: null, dust: null };
  shaft.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, depthTest: true, blending: THREE.AdditiveBlending, uniforms: { uSun: U.uSun, uLabY: U.uLabY, uTime: { value: 0 }, uThick: { value: 0.05 } },
    vertexShader: "varying vec3 vP; void main() { vec4 p = modelMatrix * vec4( position, 1.0 ); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `varying vec3 vP; uniform vec3 uSun; uniform float uLabY, uTime, uThick;
      vec2 slab( float o, float d, float a, float b ) { float i = 1.0 / ( abs( d ) < 1e-5 ? 1e-5 : d ), p = ( a - o ) * i, q = ( b - o ) * i; return vec2( min( p, q ), max( p, q ) ); }
      vec3 inBeam( vec3 p ) { float t = ( p.x - ${n(R.x0)} ) / ${n(B.x)}; return vec3( t, p.z - ${n(B.z)} * t, p.y - ${n(B.y)} * t ); }
      float through( vec3 o, vec3 d, float a, float b, float y ) { vec2 x = slab( o.x, d.x, 0.0, ${n(far)} ), z = slab( o.y, d.y, a, b ), h = slab( o.z, d.z, ${n(W.y0 + 0.06)}, ${n(W.y1 - 0.06)} ); float t0 = max( max( x.x, z.x ), max( h.x, 0.0 ) ), t1 = min( min( x.y, z.y ), h.y ); if ( y < 0.0 ) t1 = min( t1, -( cameraPosition.y - uLabY ) / y ); return max( 0.0, t1 - t0 ); }
      void main() { vec3 c = cameraPosition - vec3( 0.0, uLabY, 0.0 ), d = normalize( vP - cameraPosition ), o = inBeam( c ), e = inBeam( c + d ) - o;
        float s = through( o, e, ${n(W.z0 + 0.06)}, ${n(zc - 0.03)}, d.y ) + through( o, e, ${n(zc + 0.03)}, ${n(W.z1 - 0.06)}, d.y );
        float fade = 0.35 + 0.65 * smoothstep( 0.0, 3.4, vP.y - uLabY ); gl_FragColor = vec4( uSun * s * uThick * 0.115 * fade, 1.0 ); gl_FragColor.rgb = gl_FragColor.rgb / ( 1.0 + gl_FragColor.rgb ); gl_FragColor.a = max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) ); }` }));
  Object.assign(shaft.mesh.userData, { noNav: true, noSample: true, keep: true }); shaft.mesh.material.userData.noGlow = true; shaft.mesh.renderOrder = 6; R.root.add(shaft.mesh);
  // dust drifting through it
  const N = LIGHT ? 26 : 70, P = [], S = []; for (let i = 0; i < N; i++) { P.push(...at(W.z0 + 0.1 + Math.random() * (W.z1 - W.z0 - 0.2), W.y0 + 0.1 + Math.random() * (W.y1 - W.y0 - 0.2), Math.random() * far * 0.92)); S.push(Math.random()); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); dg.setAttribute("aSeed", new THREE.Float32BufferAttribute(S, 1));
  shaft.dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSun: U.uSun, uTime: shaft.mesh.material.uniforms.uTime, uPx: { value: 600 } },
    vertexShader: "attribute float aSeed; uniform float uTime, uPx; varying float vA; void main() { float s = aSeed * 60.0; vec3 p = position + vec3( sin( uTime * 0.13 + s ), sin( uTime * 0.17 + s * 1.7 ), cos( uTime * 0.11 + s * 2.3 ) ) * 0.12; vA = 0.35 + 0.65 * pow( 0.5 + 0.5 * sin( uTime * ( 0.6 + aSeed ) + s ), 3.0 ); vec4 m = modelViewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * m; gl_PointSize = clamp( uPx * ( 0.006 + 0.006 * aSeed ) / -m.z, 1.0, 9.0 ); }",
    fragmentShader: "uniform vec3 uSun; varying float vA; void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0, a = vA * smoothstep( 1.0, 0.2, r ); gl_FragColor = vec4( min( vec3( 1.0 ), uSun * 0.22 ) * a, a * 0.8 ); }" }));
  shaft.dust.frustumCulled = false; shaft.dust.renderOrder = 7; Object.assign(shaft.dust.userData, { noNav: true, noSample: true, keep: true }); R.root.add(shaft.dust);
}

/* ---- each frame, for each room ---- */
const _labCol = new THREE.Color();
function roomLightFrame(R, dt, time) {
  const U = R.U, here = R.root.visible && !worldOn && !spaceOn; U.uLab.value = here ? 1 : 0; if (!here) return; U.uLabY.value = R.y();
  if (R.bake.job) roomBakeStep(R, Math.min(40, Math.max(LIGHT ? 5 : 7, dt * 250)));   // (a quarter of the frame when frames are long)
  else if (R.bake.done && U.uBaked.value < 1) U.uBaked.value = Math.min(1, U.uBaked.value + dt / 1.2);
  // the lights come up and go down over half a second
  const want = night ? 1 : 0; if (R.dim < 0) R.dim = want; R.dim += Math.sign(want - R.dim) * Math.min(Math.abs(want - R.dim), dt / 0.6);
  const k = R.dim * R.dim * (3 - 2 * R.dim), mix = (u, n) => U[u].value.setRGB(...R.day[n]).lerp(_labCol.setRGB(...R.night[n]), k);
  mix("uCeil", "ceil"); mix("uSky", "sky"); mix("uCove", "cove"); mix("uLamp", "lamp"); mix("uVoid", "void"); if (R.win) mix("uSun", "sun"); U.uDirect.value = R.day.direct + (R.night.direct - R.day.direct) * k;
  if (R.fixture) R.fixture(k); if (R.shaft) { R.shaft.mesh.material.uniforms.uTime.value = time || 0; R.shaft.mesh.material.uniforms.uThick.value = U.uBaked.value; R.shaft.dust.material.uniforms.uPx.value = renderer.domElement.height * camera.projectionMatrix.elements[5] * 0.5; }
  if (R.win) { const near = !!R.inSun && R.inSun(), S = R.sun; if (!S || S.stale || (near && ++S.at % 3 === 0) || (!near && S.near)) roomSunMap(R); R.sun.near = near; }
  // (it's the room drawn a second time, so every other frame; on the stairs, when two rooms are in view, only the ground floor's)
  if (FLOOR_MIRROR.on && R.hide && postWanted() && U.uBaked.value > 0 && !(lvl && R !== ROOM_LIGHTS[0])) { if (FLOOR_MIRROR.at++ % 2 === 0 || !U.uMirror.value) roomMirror(R); U.uMirror.value = Math.min(1, U.uMirror.value + dt * 3); } else U.uMirror.value = 0;
}
function roomLightFrames(dt, time) { if (LAB_ON) ROOM_LIGHTS.forEach(R => roomLightFrame(R, dt, time)); }
