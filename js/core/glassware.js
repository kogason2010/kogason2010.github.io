/* js/core/glassware.js — Bottles, flasks, beakers and vials that look like glass with something in them.
   Each vessel is one mesh. Its shader follows the line of sight through it: bent going into the liquid, across to the far
   side (or the surface, the bottom, or a tube standing in it), and bent again on the way out, by Snell's law with water's
   index, 1.33. So a full bottle turns the room behind it upside down, as a real one does, a rod looks broken at the
   surface, and a coloured solution is deeper through the middle than at its edges (Beer and Lambert's law).
   On High graphics what's behind is the picture drawn so far (GLASS_VIEW, filled in by js/core/post.js); on Medium it's the
   room's own walls, windows and lights (labSee in js/core/room-light.js); Light graphics keeps to plain tinted glass.
   Caps, labels and markings from one shelf are gathered up by a Ware and drawn together.
   Shared by the site and the offline instrument viewer. Sizes are in metres; angles are measured from the front (+z).
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- the picture so far, for glass to bend ---------- */
const GLASS_VIEW = {
  U: { uSeen: { value: null }, uSeenOn: { value: 0 }, uPrint: { value: null } }, rt: null, from: null, W: 0, H: 0, drawn: [], live: false, broken: false,
  // before the room is drawn: from is the antialiased picture it's drawn into, W by H
  begin(from, W, H) {
    this.live = false; this.U.uSeenOn.value = 0; if (this.broken || typeof QUALITY === "undefined" || QUALITY !== "high" || LIGHT) return;
    if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false }); this.rt.texture.encoding = THREE.LinearEncoding; }   // (it's sampled as it was drawn: already as it looks on screen)
    if (this.W !== W || this.H !== H) { this.rt.setSize(W, H); this.W = W; this.H = H; } renderer.setRenderTarget(this.rt);   // (makes it, the first time)
    this.from = from; this.drawn.length = 0; this.live = true; this.U.uSeen.value = this.rt.texture; this.U.uSeenOn.value = 1;
  },
  end() { this.live = false; this.U.uSeenOn.value = 0; },
  // just before a vessel is drawn: copy what's there. All of it for the first; after that only round a vessel with other glass behind it
  copy(r, mesh, camera) {
    if (!this.live || r.getRenderTarget() !== this.from) return; const W = this.W, H = this.H; let box = [0, 0, W, H];
    const s = mesh.geometry.boundingSphere, c = GLASS_VIEW.c.copy(s.center).applyMatrix4(mesh.matrixWorld), rad = s.radius * mesh.matrixWorld.getMaxScaleOnAxis(), far = -GLASS_VIEW.d.copy(c).applyMatrix4(camera.matrixWorldInverse).z;
    c.project(camera); const px = rad / Math.max(0.05, far) * camera.projectionMatrix.elements[5] * H / 2, x = (c.x * 0.5 + 0.5) * W, y = (c.y * 0.5 + 0.5) * H, mine = [x - px, y - px, x + px, y + px];
    const over = this.drawn.some(b => b[0] < mine[2] && b[2] > mine[0] && b[1] < mine[3] && b[3] > mine[1]), first = !this.drawn.length; this.drawn.push(mine); if (!first && !over) return;
    if (!first) { const k = px * 0.8; box = [mine[0] - k, mine[1] - k, mine[2] + k, mine[3] + k].map((v, i) => Math.round(THREE.MathUtils.clamp(v, 0, i % 2 ? H : W))); if (box[2] - box[0] < 1 || box[3] - box[1] < 1) return; }
    const gl = r.getContext(), a = r.properties.get(this.from), b = r.properties.get(this.rt), src = a.__webglMultisampledFramebuffer || a.__webglFramebuffer; if (!src || !b.__webglFramebuffer) return;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, src); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.__webglFramebuffer); gl.blitFramebuffer(...box, ...box, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, src);
    if (first && !this.checked) { this.checked = true; if (gl.getError()) { this.broken = true; this.end(); } }   // (a browser that won't: the room's own walls and lights stand in)
  },
  c: new THREE.Vector3(), d: new THREE.Vector3(),
};

/* ---------- glass ---------- */
// each vessel carries, on every point: aLiquid: the liquid's colour (as through the middle of the vessel, kept as through 10 cm), and how high it stands (-1: empty);
// aShape: its inside, as x² + z² = A + By + Cy² (a cylinder, a cone or a ball), and where the bottom is;
// aRod: something standing in it: x, z, radius, and how far it leans (0: a solvent line with its inlet filter); aPaper: a paper label's angle round
// it, half its width as an angle, and its bottom and top (so its back can be seen from behind); aPart: 0 the outside, 1 the liquid's surface,
// 2 the inside, 3 something printed on it, 4 the back of a label, 5 a flat pane, 6 ground glass; aBase: where it stands, if several small ones share a mesh, and how light the shelf under it is (for Medium graphics, which can't see it)
const GLASS_PARS = `
uniform mat4 modelMatrix, projectionMatrix; uniform sampler2D uSeen, uPrint; uniform float uSeenOn;
varying vec4 vLiquid, vShape, vRod, vPaper, vAt4; varying vec3 vEye; varying vec4 vBase; varying vec2 vPrint;
#define vAt vAt4.xyz
#define vPart vAt4.w
vec3 asSeen( vec3 c ) {
	#ifdef TONE_MAPPING
		c = toneMapping( c );
	#endif
	return linearToOutputTexel( vec4( max( c, 0.0 ), 1.0 ) ).rgb;
}
vec3 through( vec3 c, vec3 k ) { return pow( pow( max( c, 0.0 ), vec3( 2.2 ) ) * k, vec3( 0.4545 ) ); }   // light that has come through something coloured
// what's seen along d from p, outside the vessel (in its own space, standing on y = 0)
vec3 past( vec3 p, vec3 d, vec3 air ) {
	float t = 1.2, on = 0.0;
	#ifdef LABMAP   // (as far as the room's walls, or a bit over a metre)
		vec3 wd = mat3( modelMatrix ) * d, w3 = ( mix( LO, HI, step( 0.0, wd ) ) - ( vLabP - vec3( 0.0, uLabY, 0.0 ) ) ) / ( wd + vec3( equal( wd, vec3( 0.0 ) ) ) * 1e-4 ); float wt = min( w3.x, w3.z ); if ( wt > 0.0 ) t = min( t, wt );
	#endif
	if ( d.y < -0.001 && p.y > 0.0 ) { float b = p.y / - d.y; if ( b < t ) { t = b; on = 1.0; } }
	vec4 c = projectionMatrix * viewMatrix * modelMatrix * vec4( p + d * t + vBase.xyz, 1.0 ); vec2 q = c.xy / max( c.w, 0.001 ) * 0.5 + 0.5, e = min( q, 1.0 - q );
	float k = uSeenOn * step( 0.001, c.w ) * smoothstep( 0.0, 0.03, min( e.x, e.y ) ); vec3 far = vec3( 0.0 );
	if ( k < 1.0 ) {
		#ifdef LABMAP
			far = on > 0.5 ? asSeen( air * vBase.w ) : asSeen( mix( air * ( 0.5 + 0.3 * d.y ), labSee( vLabP - vec3( 0.0, uLabY, 0.0 ), normalize( mat3( modelMatrix ) * d ), 0.12 ), uLab ) );
		#else
			far = asSeen( air * ( on > 0.5 ? 0.5 : 0.62 + 0.38 * d.y ) );
		#endif
	}
	return k > 0.0 ? mix( far, texture2D( uSeen, q ).rgb, k ) : far;
}
// from p on the inside of the wall or on the surface, along d in the liquid, to wherever the light came from
vec3 inLiquid( vec3 p, vec3 d, vec3 air ) {
	float path = 0.0; vec3 c = vec3( 0.0 ); bool out_ = false;
	for ( int i = 0; i < 3; i ++ ) {
		float a = dot( d.xz, d.xz ) - vShape.z * d.y * d.y, b = dot( p.xz, d.xz ) - 0.5 * vShape.y * d.y - vShape.z * p.y * d.y, k = dot( p.xz, p.xz ) - vShape.x - vShape.y * p.y - vShape.z * p.y * p.y, q = b * b - a * k, t = 9.0;
		if ( q > 0.0 && abs( a ) > 1e-6 ) { q = sqrt( q ); vec2 r = vec2( - b - q, - b + q ) / a; if ( r.x > r.y ) r = r.yx; t = a > 0.0 ? max( r.y, 0.0 ) : r.x > 2e-3 ? r.x : r.y > 2e-3 ? r.y : 9.0; }   // (it starts on the outside of the wall, so for a straight one it is the far crossing)
		float up = d.y > 1e-4 ? ( vLiquid.w - p.y ) / d.y : 9.0, down = d.y < -1e-4 ? ( vShape.w - p.y ) / d.y : 9.0, least = max( 0.0, min( t, min( up, down ) ) );
		if ( vRod.z > 0.0 ) {   // the tube or rod standing in it
			vec3 ax = normalize( vec3( vRod.w, 1.0, 0.0 ) ), o = p - vec3( vRod.x, 0.0, vRod.y ), dn = d - ax * dot( d, ax ), on = o - ax * dot( o, ax ); float R = vRod.z; bool foot = false;
			for ( int j = 0; j < 2; j ++ ) {
				float A = dot( dn, dn ), B = dot( on, dn ), Q = B * B - A * ( dot( on, on ) - R * R );
				if ( Q > 0.0 ) { float h = ( - B - sqrt( Q ) ) / A; vec3 at = p + d * h; bool here = vRod.w != 0.0 || ( j == 0 ? at.y > vShape.w + 0.012 && at.y < vShape.w + 0.05 : at.y > vShape.w + 0.04 ); if ( h > 0.0 && h < least && here ) { vec3 n = normalize( on + dn * h ); float l = 0.55 + 0.45 * n.y - 0.35 * dot( n, d ); return through( asSeen( air * l * ( vRod.w != 0.0 ? vec3( 0.78, 0.86, 0.86 ) : ( j == 0 ? vec3( 0.40, 0.42, 0.44 ) : vec3( 0.86, 0.88, 0.88 ) ) ) ), pow( vLiquid.rgb, vec3( ( path + h ) * 10.0 ) ) ); } }
				if ( vRod.w != 0.0 ) break; R = vRod.z * 0.38;
			}
		}
		path += least; p += d * least;
		if ( least == down ) { c = past( p, d, air ) * 0.72; out_ = true; break; }
		if ( vPaper.y > 0.0 && least == t && p.y > vPaper.z && p.y < vPaper.w ) { float w = atan( p.x, p.z ) - vPaper.x; w = abs( atan( sin( w ), cos( w ) ) ); if ( w < vPaper.y ) { c = asSeen( air * 0.62 ); out_ = true; break; } }   // (the back of its own label)
		vec3 n = least == up ? vec3( 0.0, 1.0, 0.0 ) : normalize( vec3( p.x, - 0.5 * vShape.y - vShape.z * p.y, p.z ) ), e = refract( d, - n, 1.33 );
		if ( dot( e, e ) < 0.5 ) { d = reflect( d, - n ); continue; }   // (too steep to get out: it's turned back inside)
		c = past( p, e, air ); out_ = true; break;
	}
	if ( ! out_ ) c = past( p, d, air );
	vec3 k = pow( vLiquid.rgb, vec3( path * 10.0 ) ); float lost = 1.0 - dot( k, vec3( 0.3333 ) );
	return through( c, k ) + asSeen( air * pow( vLiquid.rgb, vec3( max( 0.95, path * 9.0 ) ) ) * 0.60 ) * smoothstep( 0.02, 0.60, lost );   // (a coloured solution scatters a little of the light it's in, so it shows against a dark bench)
}`;
const GLASS_MAIN = `
{
	vec3 d = normalize( vAt - vEye ), n = normalize( normalize( vNormal ) * mat3( viewMatrix ) * mat3( modelMatrix ) ), air = irradiance * RECIPROCAL_PI, shine = gl_FragColor.rgb; float nv = clamp( - dot( n, d ), 0.0, 1.0 );
	vec3 tint = vColor; float coloured = smoothstep( 0.05, 0.3, max( tint.r, max( tint.g, tint.b ) ) - min( tint.r, min( tint.g, tint.b ) ) ), wall = pow( 1.0 - nv, 3.0 );
	bool wet = vLiquid.w > 0.0 && ( vPart > 0.5 ? vPart < 1.5 : vAt.y < vLiquid.w );
	if ( vPart > 5.5 ) { gl_FragColor = vec4( asSeen( air * 0.80 ) * 0.62 + shine * 0.2, 0.62 ); return; }   // ground glass
	if ( vPart > 4.5 ) { float a = 0.05 + 0.30 * wall; gl_FragColor = vec4( asSeen( air * 0.85 ) * a + shine, a ); return; }   // a flat pane
	if ( vPart > 2.5 ) { vec4 t = vPart > 3.5 ? vec4( vec3( 0.80 ), 1.0 ) : texture2D( uPrint, vPrint ); if ( t.a < 0.02 ) discard; gl_FragColor = vec4( asSeen( pow( t.rgb / max( t.a, 0.02 ), vec3( 2.2 ) ) * air * 1.05 ) * t.a + shine * 0.35 * t.a, t.a ); return; }
	#if GLASSY == 0
		vec3 body = asSeen( air * 0.75 ); float a = wet ? 0.82 : 0.05 + 0.50 * wall; vec3 c = wet ? through( body, pow( vLiquid.rgb, vec3( 1.2 ) ) ) : body;
		if ( coloured > 0.0 ) { a = mix( a, wet ? 0.95 : 0.82, coloured ); c = through( c, tint * tint ); }
		gl_FragColor = vec4( c * a + shine, a );
	#else
		// right at its edge a wall is seen along its length: it gathers light from off to the side, and shows as a line
		float edge = smoothstep( wet ? 0.34 : 0.48, 0.12, nv ); vec3 c = vec3( 0.0 ), aside = vec3( 0.0 ); float a = 1.0;
		if ( edge > 0.0 || vPart > 1.5 ) aside = past( vAt, normalize( d - n * 0.9 + vec3( 0.0, 0.25, 0.0 ) ), air ) * ( 0.46 + 0.5 * smoothstep( 0.2, 0.04, nv ) );
		if ( wet ) { c = inLiquid( vAt - n * 0.001, refract( d, n, 0.75 ), air ); if ( vPart < 0.5 ) c = mix( c, aside, edge * 0.8 ); }
		else if ( coloured > 0.0 && vPart < 0.5 ) {   // coloured glass, above the liquid: the surface below, or straight through
			float t = vLiquid.w > 0.0 && d.y < -0.001 ? ( vLiquid.w - vAt.y ) / d.y : 9.0; vec3 p = vAt + d * t; float R = vShape.x + vShape.y * p.y + vShape.z * p.y * p.y;
			c = t < 9.0 && dot( p.xz, p.xz ) < R ? inLiquid( p, refract( d, vec3( 0.0, 1.0, 0.0 ), 0.75 ), air ) : past( vAt, normalize( d - n * 0.10 * ( 1.0 - nv ) ), air ); c = mix( c, aside, edge * 0.6 );
		} else { a = ( vPart > 1.5 ? 0.02 : 0.045 ) + 0.80 * edge; c = mix( asSeen( air * 0.9 ), aside, edge ); }
		if ( coloured > 0.0 && vPart < 0.5 ) c = through( c, pow( tint, vec3( 1.25 / max( nv, 0.4 ) ) ) );
		gl_FragColor = vec4( c * a + shine, a );
	#endif
}`;
function glassMaterial() {
  const plain = typeof LIGHT !== "undefined" && LIGHT;
  const m = new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.045, metalness: 0, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  m.defines = Object.assign({}, m.defines, { GLASSY: plain ? 0 : 1 }); m.userData.noHover = true; m.userData.trueColor = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, GLASS_VIEW.U);
    sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; if ( aPart > 0.5 && aPart < 1.5 ) transformed.y += max( aLiquid.w, 0.0 );").replace("#include <common>", "#include <common>\nattribute vec4 aLiquid, aShape, aRod, aPaper; attribute vec4 aBase; attribute float aPart; attribute vec2 aPrint; varying vec4 vLiquid, vShape, vRod, vPaper, vAt4, vBase; varying vec3 vEye; varying vec2 vPrint;")
      .replace("#include <project_vertex>", "vec3 inOwn = transformed; transformed += aBase.xyz;\n#include <project_vertex>\nvLiquid = aLiquid; vShape = aShape; vRod = aRod; vPaper = aPaper; vPrint = aPrint; vBase = aBase; vAt4 = vec4( inOwn, aPart );  { mat3 m = mat3( modelMatrix ); vEye = ( cameraPosition - modelMatrix[ 3 ].xyz ) * m / dot( m[ 0 ], m[ 0 ] ) - aBase.xyz; }");
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_pars_begin>", "#include <lights_pars_begin>\n/*glass*/").replace("void main() {", GLASS_PARS + "\nvoid main() {").replace("#include <encodings_fragment>", "#include <encodings_fragment>" + GLASS_MAIN);
  };
  return m;
}
const vesselGlass = glassMaterial();
const TINT = { clear: 0xf4faf8, amber: 0x9c4a10, green: 0x8fd6b0, blue: 0x5f8fd0 };
// before it's drawn, each vessel sees to it that the picture behind it is up to date
function glassSeen(r, s, camera) { if (GLASS_VIEW.live) GLASS_VIEW.copy(r, this, camera); }

/* ---------- shapes ---------- */
const FINE = !PLAIN_SHAPES;
// turned on a lathe, with sharp corners where the outline turns sharply. mod(angle, y, r) can move a point: [r, y]
function turnGeo(prof, seg, mod, a0, a1) {
  seg = FINE ? seg || 40 : Math.min(18, seg || 18); const from = a0 || 0, sweep = a1 === undefined ? Math.PI * 2 : a1 - from, rows = [], n = prof.length, dirs = prof.slice(1).map((p, i) => { const dx = p[0] - prof[i][0], dy = p[1] - prof[i][1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  let along = 0; const total = prof.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - prof[i][0], p[1] - prof[i][1]), 0) || 1;
  prof.forEach((p, i) => {   // each point once if the outline bends gently there, twice if it's a corner
    if (i) along += Math.hypot(p[0] - prof[i - 1][0], p[1] - prof[i - 1][1]) / total; const a = dirs[i - 1], b = dirs[i], v = along;
    if (a && b && a[0] * b[0] + a[1] * b[1] > 0.62) { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); rows.push([p, [x / l, y / l], v, 1]); }
    else { if (a) rows.push([p, a, v, b ? 0 : 1]); if (b) rows.push([p, b, v, 1]); }
  });
  const pos = [], nor = [], uv = [], idx = [], S = seg + 1;
  rows.forEach(([p, q, v]) => { for (let i = 0; i < S; i++) {
    const a = from + i / seg * sweep, s = Math.sin(a), c = Math.cos(a); let r = p[0], y = p[1], nx = q[0] * s, ny = q[1], nz = q[0] * c;
    if (mod) { const m = mod(a, y, r), e = 1e-3, m2 = mod(a + e, y, r), m1 = mod(a - e, y, r), dr = (m2[0] - m1[0]) / (2 * e); r = m[0]; y = m[1]; if (r > 1e-5 && q[0]) { nx -= dr / r * c * q[0]; nz += dr / r * s * q[0]; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; } }
    pos.push(r * s, y, r * c); nor.push(nx, ny, nz); uv.push(i / seg, v);
  } });
  for (let j = 0; j < rows.length - 1; j++) { if (!rows[j][3]) continue; for (let i = 0; i < seg; i++) { const a = j * S + i, b = a + S; if (rows[j][0][0] > 1e-6) idx.push(a, a + 1, b + 1); if (rows[j + 1][0][0] > 1e-6) idx.push(a, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const at3 = (x, y, z, ry, rx, rz) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, "YXZ")).setPosition(x || 0, y || 0, z || 0);
// an arc through points, rounded: for shoulders and lips. [r, y] from a to b, curving out (k > 0) or in
const bend = (a, b, k, n) => { n = n || 6; const out = [], dx = b[0] - a[0], dy = b[1] - a[1]; for (let i = 1; i < n; i++) { const t = i / n, s = 4 * t * (1 - t) * k; out.push([a[0] + dx * t + dy * s, a[1] + dy * t - dx * s]); } return out; };

/* ---------- a shelf or bench of things, gathered up so they're drawn together (on: how light the shelf is, 0 to 1; a black bench if it isn't said) ---------- */
const PLASTIC = {
  plastic: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.40, metalness: 0.02 }),
  soft: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.28, metalness: 0.75 }),
};
Object.values(PLASTIC).forEach(m => { m.userData.noHover = m.userData.deep = true; });
class Ware {
  constructor(parent, on) { this.parent = parent || lab; this.M = null; this.on = on; this.parts = { plastic: [], soft: [], steel: [], label: [], shade: [] }; this.glass = []; }
  // things made in here are placed by m as a whole: something built facing the front can stand anywhere, turned any way
  within(m, make) { const was = this.M; this.M = was ? was.clone().multiply(m) : m; make(this); this.M = was; return this; }
  // the vessels made in here (a rack of vials, all the same shape) share one mesh
  together(make) {
    const was = this.batch; this.batch = []; make(this); const L = this.batch; this.batch = was; if (!L.length) return this;
    const m = vesselMesh(L[0][0], L.map(([, ...q]) => q).sort((a, b) => a[3] - b[3])); m.castShadow = false; this.parent.add(m); if (this.M) m.applyMatrix4(this.M); this.glass.push(m); return this;   // (the back row first)
  }
  // a coloured part: finish is plastic, soft (rubber, card, cloth, foam) or steel; m places it
  add(finish, g, color, m) { if (m) g.applyMatrix4(m); if (this.M) g.applyMatrix4(this.M); this.parts[finish].push([g, new THREE.Color(color).toArray().map(v => Math.round(v * 255))]); return this; }
  box(finish, w, h, d, color, x, y, z, ry, edge) { return this.add(finish, boxGeo(w, h, d, FINE ? edge : 0), color, at3(x, y, z, ry)); }
  tube(finish, pts, r, color, m) { return this.add(finish, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, "centripetal"), pts.length * (FINE ? 8 : 4), r, FINE ? 8 : 5, false), color, m); }
  // something printed (a rectangle of the shared sheet, from printed()), on a curve of radius r facing angle a, or flat if r is 0
  label(cell, w, h, r, x, y, z, a, tilt) {
    if (!cell) return this; const arc = r ? w / r : 0, g = r ? new THREE.CylinderGeometry(r, r, h, Math.max(3, Math.ceil(arc * 9)), 1, true, -arc / 2, arc) : new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, cell[0] + uv.getX(i) * (cell[2] - cell[0]), cell[1] + uv.getY(i) * (cell[3] - cell[1]));
    g.applyMatrix4(at3(x, y, z, a, tilt)); if (this.M) g.applyMatrix4(this.M); this.parts.label.push([g]); return this;
  }
  // where something stands: the soft dark patch under it
  shade(x, y, z, r, dark, r2) { if (FINE) { const g = new THREE.PlaneGeometry(r * 2.9, (r2 || r) * 2.9).applyMatrix4(at3(x, y + 0.0012, z, 0, -Math.PI / 2)); if (this.M) g.applyMatrix4(this.M); this.parts.shade.push([g]); } return this; }
  vessel(parts, o, x, y, z, turn) { if (this.on !== undefined && o.on === undefined) o.on = this.on; if (this.batch) { this.batch.push([parts, o, x, y, z]); return this; } const m = vessel(parts, o, x, y, z, this.parent, turn); if (this.M) m.applyMatrix4(this.M); this.glass.push(m); return this; }
  done() {
    // one mesh out of a list of parts, sharing their points; the directions and colours are kept small
    const put = (list, m, uv) => {
      if (!list.length) return null; const n = list.reduce((t, [g]) => t + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Int16Array(n * 4), more = uv ? new Float32Array(n * 2) : new Uint8Array(n * 3), idx = []; let o = 0;
      list.forEach(([g, c]) => { const k = g.attributes.position.count, N = g.attributes.normal; pos.set(g.attributes.position.array, o * 3); for (let i = 0; i < k; i++) { nor[(o + i) * 4] = N.getX(i) * 32767; nor[(o + i) * 4 + 1] = N.getY(i) * 32767; nor[(o + i) * 4 + 2] = N.getZ(i) * 32767; if (!uv) more.set(c, (o + i) * 3); } if (uv) more.set(g.attributes.uv.array, o * 2); if (g.index) for (const i of g.index.array) idx.push(o + i); else for (let i = 0; i < k; i++) idx.push(o + i); o += k; });
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true)); g.setAttribute(uv ? "uv" : "color", uv ? new THREE.BufferAttribute(more, 2) : new THREE.BufferAttribute(more, 3, true)); g.setIndex(idx);
      const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; q.userData.keep = true; this.parent.add(q); return q;
    };
    const P = this.parts, out = ["plastic", "soft", "steel"].map(k => put(P[k], PLASTIC[k])); const l = put(P.label, printMat(), true); if (l) l.castShadow = false;
    const s = put(P.shade, shadeMat(), true); if (s) { s.renderOrder = -1; s.castShadow = s.receiveShadow = false; s.userData.noSample = s.userData.noNav = true; } this.parts = null; return [...out, l, s, ...this.glass].filter(Boolean);
  }
}
let shadeM = null; function shadeMat() {
  return shadeM || (shadeM = Object.assign(new THREE.MeshBasicMaterial({ map: tex((g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * 0.5); [[0, 0.52], [0.60, 0.46], [0.69, 0.30], [0.76, 0.17], [0.84, 0.08], [0.92, 0.025], [1, 0]].forEach(([t, a]) => q.addColorStop(t, `rgba(0,0,0,${a})`)); g.clearRect(0, 0, w, w); g.fillStyle = q; g.fillRect(0, 0, w, w); }, 128, 128), color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), { userData: { noGlow: true, noHover: true } }));
}
/* One vessel. parts: [{ prof, part, mod, seg }], outlines to turn, from the inside out. o: { glass, liquid, level, shape, rod (as above),
   prints: [{ cell, w, h, r, y, a, top }]: labels and markings on it: how wide and high, at what radius (top: another one, for its upper edge), how far up and round; paper: it can be seen from behind } */
function vessel(parts, o, x, y, z, parent, turn) { const m = vesselMesh(parts, [[o, 0, 0, 0]]); m.position.set(x, y, z); if (turn) m.rotation.y = turn; m.castShadow = o.liquid !== undefined && o.liquid !== null; (parent || lab).add(m); return m; }
// the same outline once for each of list, [o, x, y, z]: what differs (its liquid and how full it is, its glass) is kept once a vessel
function vesselMesh(parts, list) {
  const pos = [], nor = [], part = [], pr = [], idx = [], o0 = list[0][0]; let paper = [0, 0, 0, 0];
  const put = (g, k, uv) => { const c = g.attributes.position.count, q = g.attributes.uv, n = part.length, P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < c * 3; i++) { pos.push(P[i]); nor.push(N[i]); } for (let i = 0; i < c; i++) { part.push(k); if (uv) pr.push(q.getX(i), q.getY(i)); else pr.push(0, 0); } if (g.index) for (const i of g.index.array) idx.push(n + i); else for (let i = 0; i < c; i++) idx.push(n + i); };
  const prints = (o0.prints || []).filter(p => p && p.cell).map(p => { const arc = p.w / p.r, g = new THREE.CylinderGeometry(p.top || p.r, p.r, p.h, Math.max(3, Math.ceil(arc * 9)), 1, true, -arc / 2 + (p.a || 0), arc), uv = g.attributes.uv; g.translate(0, p.y, 0); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.cell[0] + uv.getX(i) * (p.cell[2] - p.cell[0]), p.cell[1] + uv.getY(i) * (p.cell[3] - p.cell[1])); if (p.paper) { paper = [p.a || 0, arc / 2, p.y - p.h / 2, p.y + p.h / 2]; const b = g.clone(), ix = b.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } put(b, 4); } return g; });
  if (prints.length) { printSheet(); GLASS_VIEW.U.uPrint.value = PRINT.t; }
  parts.forEach(p => put(p.geo || turnGeo(p.prof, p.seg || 44, p.mod), p.part || 0)); prints.forEach(g => put(g, 3, true));
  const g = new THREE.InstancedBufferGeometry(), F = (k, a, w) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, w)), each = (k, w, f) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), w)); g.instanceCount = list.length; g.setIndex(idx); F("position", pos, 3); F("normal", nor, 3); F("aPart", part, 1); F("aPrint", pr, 2);
  each("color", 3, ([o]) => new THREE.Color(o.glass === undefined ? TINT.clear : o.glass).toArray()); each("aLiquid", 4, ([o]) => liquidOf(o, o.level)); each("aShape", 4, ([o]) => o.shape || [1, 0, 0, 0]); each("aRod", 4, ([o]) => o.rod || [0, 0, 0, 0]); each("aPaper", 4, () => paper); each("aBase", 4, ([o, x, y, z]) => [x, y, z, o.on === undefined ? 0.12 : o.on]);
  const B = new THREE.Box3(), v = new THREE.Vector3(), b0 = new THREE.Box3().setFromArray(pos); list.forEach(([, x, y, z]) => B.union(b0.clone().translate(v.set(x, y, z)))); g.boundingBox = B; g.boundingSphere = B.getBoundingSphere(new THREE.Sphere());
  const m = new THREE.Mesh(g, vesselGlass); m.receiveShadow = false; m.onBeforeRender = glassSeen; m.userData.keep = true; m.userData.shape = o0.shape; return m;
}
// a liquid's colour and level as the shader wants them: the colour is what's seen through the middle of the vessel, so it's turned into the colour of 10 cm of it
function liquidOf(o, level) {
  if (o.liquid === undefined || o.liquid === null) return [1, 1, 1, -1]; const s = o.shape || [1, 0, 0, 0], y = (o.level || level) * 0.5, across = 2 * Math.sqrt(Math.max(1e-5, s[0] + s[1] * y + s[2] * y * y));
  return [...new THREE.Color(o.liquid).toArray().map(v => Math.pow(Math.max(v, 0.02), 0.1 / across)), level];
}
// fill a vessel (one made by itself) to a level, with a colour
function fillVessel(m, level, color) { const a = m.geometry.attributes.aLiquid; a.array.set(liquidOf({ liquid: color, shape: m.userData.shape, level: 0.12 }, level)); a.needsUpdate = true; }
// the liquid's surface, r across: flat, and drawn up a little where it meets the glass (the meniscus). The shader lifts it to the level
const surface = r => ({ prof: [[r, 0.0016], [r - 0.0007, 0.0006], [r - 0.002, 0.0001], [r * 0.6, 0], [0, 0]], part: 1 });
// a length of open tubing, r across the outside, from its lower end up: placed by m
const tubing = (r, len, m, wall) => { const i = r - (wall || Math.max(0.0012, r * 0.09)), g = turnGeo([[i, 0], [r, 0], [r, len], [i, len], [i, 0]], 28); return { geo: m ? g.applyMatrix4(m) : g }; };
const coneShape = (r0, y0, r1, y1, bottom) => { const k = (r1 - r0) / (y1 - y0), a = r0 - k * y0; return [a * a, 2 * a * k, k * k, bottom]; };   // the inside of a cone through (r0, y0) and (r1, y1)
const ballShape = (r, y, bottom) => [r * r - y * y, 2 * y, -1, bottom];   // the inside of a ball centred y up

/* ---------- printing: labels and markings, all on one sheet ---------- */
const PRINT = { size: 0, sky: new Uint16Array(256), cells: new Map(), c: null, t: null, m: null };
function printMat() {
  if (!PRINT.m) { printSheet(); PRINT.m = new THREE.MeshStandardMaterial({ map: PRINT.t, roughness: 0.62, metalness: 0, alphaTest: 0.42, side: THREE.DoubleSide }); PRINT.m.alphaToCoverage = true; PRINT.m.userData.noHover = PRINT.m.userData.trueColor = true; } return PRINT.m;
}
function printSheet() {
  if (PRINT.c) return; PRINT.size = typeof QUALITY !== "undefined" && QUALITY !== "high" ? 1024 : 2048; PRINT.c = document.createElement("canvas"); PRINT.c.width = PRINT.c.height = PRINT.size; PRINT.t = new THREE.CanvasTexture(PRINT.c); PRINT.t.encoding = THREE.sRGBEncoding; PRINT.t.anisotropy = 8;
}
// draw something w by h (on a 2048 sheet) once, and say where it is: [u0, v0, u1, v1]
function printed(key, w, h, draw) {
  if (PRINT.cells.has(key)) return PRINT.cells.get(key); printSheet(); const k = PRINT.size / 2048, S = 2048, W = w + 6, H = h + 6;
  // wherever it fits highest up: sky is how far down the sheet is used, in columns 8 wide
  const n = Math.ceil(W / 8), sky = PRINT.sky; let bx = -1, by = S; for (let i = 0; i + n <= 256; i++) { let q = 0; for (let k = i; k < i + n; k++) if (sky[k] > q) q = sky[k]; if (q < by) { by = q; bx = i; } }
  if (bx < 0 || by + H > S) { console.warn("The sheet of labels is full: " + key); return null; } sky.fill(by + H, bx, bx + n); const x = bx * 8 + 3, y = by + 3, g = PRINT.c.getContext("2d"); g.save(); g.scale(k, k); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.textAlign = "left"; g.textBaseline = "alphabetic"; draw(g, w, h); g.restore(); PRINT.t.needsUpdate = true;
  const c = [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S]; PRINT.cells.set(key, c); return c;
}
const fitText = (g, s, x, y, w, px, weight, font) => { do { g.font = `${weight || 700} ${px}px ${font || "Arial, Helvetica, sans-serif"}`; } while (g.measureText(s).width > w && --px > 7); g.fillText(s, x, y); return px; };

/* What's in the bottles. n: name, f: formula, cas: its CAS number, mw: g/mol, g: GHS hazard pictograms (1 to 9, as in GHS01 to GHS09),
   s: the signal word, q: grade, v: how much, c: the label's colour, amber: kept from the light, solid: a powder in a plastic jar */
const REAGENTS = {
  acn: { n: "Acetonitrile", f: "CH₃CN", cas: "75-05-8", mw: "41.05", g: [2, 7], s: "Danger", q: "LC-MS grade", v: "2.5 L", c: "#1f5fa8" },
  meoh: { n: "Methanol", f: "CH₃OH", cas: "67-56-1", mw: "32.04", g: [2, 6, 8], s: "Danger", q: "LC-MS grade", v: "2.5 L", c: "#2f8f4e" },
  water: { n: "Water", f: "H₂O", cas: "7732-18-5", mw: "18.02", g: [], s: "", q: "LC-MS grade", v: "2.5 L", c: "#4a90c8" },
  ipa: { n: "2-Propanol", f: "(CH₃)₂CHOH", cas: "67-63-0", mw: "60.10", g: [2, 7], s: "Danger", q: "HPLC grade", v: "1 L", c: "#d9a21b" },
  etoh: { n: "Ethanol", f: "C₂H₅OH", cas: "64-17-5", mw: "46.07", g: [2, 7], s: "Danger", q: "Absolute", v: "1 L", c: "#d9731b" },
  acetone: { n: "Acetone", f: "(CH₃)₂CO", cas: "67-64-1", mw: "58.08", g: [2, 7], s: "Danger", q: "ACS reagent", v: "1 L", c: "#c23a3a" },
  hexane: { n: "n-Hexane", f: "C₆H₁₄", cas: "110-54-3", mw: "86.18", g: [2, 7, 8, 9], s: "Danger", q: "HPLC grade", v: "2.5 L", c: "#6a55a8", amber: true },
  etoac: { n: "Ethyl acetate", f: "CH₃COOC₂H₅", cas: "141-78-6", mw: "88.11", g: [2, 7], s: "Danger", q: "HPLC grade", v: "1 L", c: "#1f8a8a", amber: true },
  dcm: { n: "Dichloromethane", f: "CH₂Cl₂", cas: "75-09-2", mw: "84.93", g: [7, 8], s: "Warning", q: "HPLC grade", v: "1 L", c: "#7a4a9a", amber: true },
  fa: { n: "Formic acid", f: "HCOOH", cas: "64-18-6", mw: "46.03", g: [2, 5, 6], s: "Danger", q: "LC-MS grade", v: "50 mL", c: "#c23a3a", amber: true },
  tfa: { n: "Trifluoroacetic acid", f: "CF₃COOH", cas: "76-05-1", mw: "114.02", g: [5, 7], s: "Danger", q: "HPLC grade", v: "100 mL", c: "#a8321f", amber: true },
  hcl: { n: "Hydrochloric acid", f: "HCl, 1 M", cas: "7647-01-0", mw: "36.46", g: [5], s: "Warning", q: "Volumetric", v: "1 L", c: "#a8321f" },
  h3po4: { n: "Phosphoric acid", f: "H₃PO₄, 85%", cas: "7664-38-2", mw: "98.00", g: [5, 7], s: "Danger", q: "HPLC grade", v: "500 mL", c: "#b0561f" },
  nacl: { n: "Sodium chloride", f: "NaCl", cas: "7647-14-5", mw: "58.44", g: [], s: "", q: "ACS reagent", v: "500 g", c: "#1f5fa8", solid: true },
  naoh: { n: "Sodium hydroxide", f: "NaOH", cas: "1310-73-2", mw: "40.00", g: [5], s: "Danger", q: "Pellets", v: "500 g", c: "#c23a3a", solid: true },
  nahco3: { n: "Sodium bicarbonate", f: "NaHCO₃", cas: "144-55-8", mw: "84.01", g: [], s: "", q: "ACS reagent", v: "1 kg", c: "#4a90c8", solid: true },
  kh2po4: { n: "Potassium phosphate", f: "KH₂PO₄", cas: "7778-77-0", mw: "136.09", g: [], s: "", q: "Monobasic", v: "250 g", c: "#2f8f4e", solid: true },
  nh4fo: { n: "Ammonium formate", f: "NH₄HCO₂", cas: "540-69-2", mw: "63.06", g: [7], s: "Warning", q: "LC-MS grade", v: "50 g", c: "#d9a21b", solid: true },
  citric: { n: "Citric acid", f: "C₆H₈O₇", cas: "77-92-9", mw: "192.12", g: [7], s: "Warning", q: "Anhydrous", v: "500 g", c: "#d9731b", solid: true },
};
// a hazard pictogram: a red diamond with a black picture on white, s across
function hazard(g, k, cx, cy, s) {
  g.save(); g.translate(cx, cy); const h = s / 2; g.beginPath(); g.moveTo(0, -h); g.lineTo(h, 0); g.lineTo(0, h); g.lineTo(-h, 0); g.closePath(); g.fillStyle = "#fff"; g.fill(); g.strokeStyle = "#d8232a"; g.lineWidth = s * 0.075; g.lineJoin = "miter"; g.stroke(); g.fillStyle = g.strokeStyle = "#111"; g.lineWidth = s * 0.05; g.lineCap = "round"; const u = s / 40, P = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * u, y * u) : g.moveTo(x * u, y * u))); }, dot = (x, y, r) => { g.beginPath(); g.arc(x * u, y * u, r * u, 0, 7); g.fill(); };
  if (k === 2) { g.beginPath(); g.moveTo(0, -11 * u); g.bezierCurveTo(9 * u, -3 * u, 8 * u, 6 * u, 3 * u, 7 * u); g.bezierCurveTo(5 * u, 3 * u, 1 * u, 1 * u, 0, -2 * u); g.bezierCurveTo(-1 * u, 2 * u, -4 * u, 3 * u, -2 * u, 7 * u); g.bezierCurveTo(-9 * u, 5 * u, -7 * u, -3 * u, 0, -11 * u); g.fill(); g.fillRect(-8 * u, 8.6 * u, 16 * u, 1.9 * u); }
  else if (k === 7) { P([-2, -10], [2, -10], [1.2, 3], [-1.2, 3]); g.closePath(); g.fill(); dot(0, 7.5, 2.2); }
  else if (k === 6) { g.beginPath(); g.ellipse(0, -4 * u, 6 * u, 6.4 * u, 0, 0, 7); g.fill(); g.fillRect(-3.4 * u, 0, 6.8 * u, 4 * u); g.fillStyle = "#fff"; dot(-2.4, -4, 1.7); dot(2.4, -4, 1.7); g.strokeStyle = "#111"; P([-8, 5], [8, 10]); g.stroke(); P([8, 5], [-8, 10]); g.stroke(); }
  else if (k === 4) { g.save(); g.rotate(0.70); g.beginPath(); g.moveTo(-12 * u, -3.6 * u); g.lineTo(6 * u, -3.6 * u); g.quadraticCurveTo(9 * u, -3.4 * u, 9.6 * u, -1.5 * u); g.lineTo(13 * u, -1.5 * u); g.lineTo(13 * u, 1.5 * u); g.lineTo(9.6 * u, 1.5 * u); g.quadraticCurveTo(9 * u, 3.4 * u, 6 * u, 3.6 * u); g.lineTo(-12 * u, 3.6 * u); g.closePath(); g.fill(); g.restore(); }
  else if (k === 5) { g.fillRect(-11 * u, 5 * u, 9 * u, 2.4 * u); P([1, 7.6], [4, 4.6], [10, 4.6], [10, 7.6]); g.closePath(); g.fill(); g.save(); g.rotate(-0.5); g.fillRect(-10 * u, -9 * u, 8 * u, 3 * u); g.restore(); g.save(); g.rotate(0.5); g.fillRect(2 * u, -9 * u, 8 * u, 3 * u); g.restore(); [[-5, -2], [-6, 1.6], [5.4, -2], [6.4, 1.2]].forEach(p => dot(...p, 1.1)); }
  else if (k === 8) { dot(0, -8, 2.8); P([-7, 9], [-5.6, -2], [-2, -4.6], [2, -4.6], [5.6, -2], [7, 9]); g.closePath(); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1.2 * u; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; P([Math.cos(a) * 3.8, 2 + Math.sin(a) * 3.8], [-Math.cos(a) * 3.8, 2 - Math.sin(a) * 3.8]); g.stroke(); } }
  else if (k === 9) { g.fillRect(-11 * u, 5 * u, 22 * u, 1.5 * u); P([-5, 5], [-5, -8]); g.stroke(); P([-5, -2], [-9, -6]); g.stroke(); P([-5, -4], [-1.6, -8]); g.stroke(); g.beginPath(); g.ellipse(4 * u, 1 * u, 5 * u, 2.4 * u, 0.3, 0, 7); g.fill(); P([8, 2], [11, -1], [11, 5]); g.closePath(); g.fill(); }
  g.restore();
}
// a reagent label, 236 by 176
function reagentLabel(key) {
  const R = REAGENTS[key]; if (!R) return null;
  return printed("r:" + key, 236, 176, (g, w, h) => {
    g.fillStyle = "#fbfbf8"; g.fillRect(0, 0, w, h); g.fillStyle = R.c; g.fillRect(0, 0, w, 30); g.fillRect(0, h - 7, w, 7); g.fillStyle = "#fff"; g.font = "700 15px Arial, sans-serif"; g.fillText("KOGASON", 9, 21); g.font = "400 12px Arial, sans-serif"; g.textAlign = "right"; g.fillText(R.q, w - 9, 20); g.textAlign = "left";
    g.fillStyle = "#15191c"; fitText(g, R.n, 9, 57, w - 18, 25); g.fillStyle = "#3a4248"; fitText(g, R.f, 9, 78, 130, 17, 600);
    g.fillStyle = "#4a5258"; g.font = "400 11.5px Arial, sans-serif"; g.fillText("CAS " + R.cas, 9, 97); g.fillText("M " + R.mw + " g/mol", 9, 112); g.fillStyle = "#15191c"; g.font = "700 18px Arial, sans-serif"; g.fillText(R.v, 9, 135);
    let bx = 9; for (let i = 0; i < 26; i++) { const q = 1 + ((i * 7 + R.n.length * 3) % 3); g.fillRect(bx, 143, q, 18); bx += q + 1 + ((i * 5) % 2); }
    const n = R.g.length; if (n) { const s = n > 2 ? 44 : 50; R.g.forEach((k, i) => hazard(g, k, n > 2 ? w - 74 + (i % 2) * 47 : w - 85 + i * 53, n > 2 ? 91 + Math.floor(i / 2) * 47 - (n === 3 && i === 2 ? 0 : 0) : 101, s)); g.fillStyle = "#c8202a"; g.textAlign = "center"; if (n < 3) { g.font = "700 15px Arial, sans-serif"; g.fillText(R.s.toUpperCase(), w - 58, 148); } else if (n === 3) { g.font = "700 11.5px Arial, sans-serif"; g.fillText(R.s.toUpperCase(), w - 27, 143); } }
    else { g.fillStyle = "#6a7278"; g.textAlign = "center"; g.font = "400 11px Arial, sans-serif"; g.fillText("Not classified", w - 56, 104); g.fillText("as hazardous", w - 56, 118); }
  });
}
// a strip of colored lab tape with handwriting on it
const TAPES = { white: "#f4f1e6", yellow: "#f3d94e", blue: "#8fc3ea", green: "#a6d8a0", pink: "#f2a9bd", orange: "#f5b768" };
const tapeLabel = (txt, col) => printed("t:" + txt + col, 190, 44, (g, w, h) => { g.fillStyle = TAPES[col] || col || TAPES.white; g.fillRect(0, 0, w, h); g.globalAlpha = 0.10; g.fillStyle = "#000"; for (let i = 0; i < w; i += 5) g.fillRect(i, 0, 1, h); g.globalAlpha = 1; g.fillStyle = "#1c2a5a"; g.save(); g.translate(w / 2, h * 0.68); g.rotate(-0.02); g.textAlign = "center"; fitText(g, txt, 0, 0, w - 16, 25, 600, "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive"); g.restore(); });
// white markings baked onto the glass: lines with numbers (marks: [height from 0 to 1, long, text]), and a patch to write on
const enamel = (key, w, h, draw) => printed("e:" + key, w, h, (g, W, H) => { g.fillStyle = g.strokeStyle = "#f6f8f8"; draw(g, W, H); });
// (a beaker's stop short of what it's called, as real ones do)
function scaleMarks(key, top, step, unit, note) {
  return enamel("s" + key, 118, 196, (g, w, h) => {
    const n = Math.round(top / step); g.font = "700 17px Arial, sans-serif"; for (let i = 1; i <= n; i++) { if (i === n && key[0] === "b") break; const y = h - 8 - i / n * (h - 46), long = i % 2 === 0 || n < 5; g.fillRect(4, y - 1.6, long ? 44 : 26, 3.2); if (long) g.fillText(String(i * step), 54, y + 6); } g.font = "700 19px Arial, sans-serif"; g.fillText(top + " " + (unit || "mL"), 6, 20); if (note) { g.font = "600 11px Arial, sans-serif"; g.fillText(note, 6, 34); }
  });
}

/* ---------- caps ---------- */
// a screw cap with a grip round it: r, h; n: how many ribs
function capGeo(r, h, n) {
  if (!FINE) return turnGeo([[r, 0], [r, h * 0.94], [r * 0.94, h], [0, h]], 14); const k = Math.max(18, Math.round(n || r * 900)), d = Math.min(0.0012, r * 0.045);
  return turnGeo([[r * 0.97, 0], [r, h * 0.05], [r, h * 0.16], [r, h * 0.17], [r, h * 0.86], [r * 0.98, h * 0.94], [r * 0.92, h], [r * 0.86, h * 0.99], [0, h * 0.985]], k * 3, (a, y, q) => [q - (y > h * 0.165 && y < h * 0.90 ? d * (1 + Math.cos(a * k)) : 0), y]);
}

/* ---------- the vessels. Each takes a parent, or a Ware to go in with the rest of a shelf ---------- */
const wareIn = (parent, make) => { if (parent instanceof Ware) { make(parent); return parent; } const W = new Ware(parent); make(W); return W.done(); };
const taped = (t, w, r, y, a) => t ? { cell: tapeLabel(...t), w, h: w * 44 / 190, r, y, a, paper: false } : null;
// a dip in the rim to pour from, at angle sp, reach out from the top part of the wall
const spout = (sp, h, from, reach, wide) => (a, y, q) => { if (y < h * from) return [q, y]; let d = a - sp; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = Math.exp(-d * d / wide) * Math.pow((y - h * from) / (h * (1 - from)), 2); return [q + reach * k, y - h * 0.012 * k]; };
function beaker(x, y, z, r, h, liquid, fill, parent, o) {
  o = o || {}; return wareIn(parent, W => {
    const t = Math.min(0.0045, r * 0.05), i = r - t, L = h * (fill || 0), lip = spout(o.spout === undefined ? 2.2 : o.spout, h, 0.80, r * 0.19, 0.05), ml = o.ml || 600, f = o.face === undefined ? 0.12 : o.face, parts = [];
    if (liquid != null) parts.push(surface(i - 0.0004)); parts.push({ prof: [[r * 1.035, h * 0.995], [i * 1.01, h * 0.972], [i, h * 0.93], [i, r * 0.16], [i * 0.93, t * 1.6], [0, t * 1.2]], part: 2, mod: lip });
    parts.push({ prof: [[0, 0.0008], [r * 0.80, 0.0008], [r * 0.90, 0], [r * 0.975, r * 0.05], [r, r * 0.15], [r, h * 0.92], [r * 1.015, h * 0.965], [r * 1.05, h * 0.99], [r * 1.055, h * 0.998], [r * 1.04, h * 1.002], [r * 1.02, h * 0.996]], mod: lip });
    W.vessel(parts, { liquid, level: L, shape: [i * i, 0, 0, t], rod: o.rod, glass: o.glass, prints: [FINE && { cell: scaleMarks("b" + ml, ml, ml / 6), w: r * 1.02, h: h * 0.60, r: r + 0.0006, y: h * 0.50, a: f }, taped(o.tape, r * 1.1, r + 0.0008, h * 0.66, f - 1.0)] }, x, y, z); W.shade(x, y, z, r);
  });
}
// an Erlenmeyer flask, r at its widest
function flask(x, y, z, r, liquid, parent, o) {
  o = o || {}; return wareIn(parent, W => {
    const t = Math.min(0.004, r * 0.04), L = o.level || r * 0.72, cone = [[r * 0.95, r * 0.26], [r * 0.36, r * 1.62]], wide = q => r * 0.95 - r * 0.59 * (q - r * 0.26) / (r * 1.36), i0 = [r * 0.95 - t, r * 0.26], i1 = [r * 0.36 - t, r * 1.62], ml = o.ml || 250, parts = [], y0 = r * 0.34, h = r * 1.0;
    if (liquid != null) parts.push(surface(wide(L) - t - 0.0006)); parts.push({ prof: [[r * 0.375, r * 2.40], [r * 0.30, r * 2.34], [r * 0.28, r * 2.24], [r * 0.28, r * 1.80], ...bend([r * 0.28, r * 1.80], i1, -0.05, 3), i1, i0, [r * 0.93 - t, r * 0.12], [r * 0.80, t * 1.5], [0, t]], part: 2 });
    parts.push({ prof: [[0, 0.0008], [r * 0.80, 0.0008], [r * 0.90, 0], [r * 0.985, r * 0.055], [r, r * 0.13], [r * 0.985, r * 0.195], ...cone, ...bend(cone[1], [r * 0.31, r * 1.84], -0.05, 3), [r * 0.31, r * 1.84], [r * 0.31, r * 2.24], [r * 0.335, r * 2.32], [r * 0.385, r * 2.375], [r * 0.395, r * 2.40], [r * 0.38, r * 2.42], [r * 0.36, r * 2.40]] });
    W.vessel(parts, { liquid, level: L, shape: coneShape(...i0, ...i1, t), glass: o.glass, prints: [FINE && { cell: scaleMarks("f" + ml, ml, ml / 5), w: r * 0.72, h, r: wide(y0) + 0.0008, top: wide(y0 + h) + 0.0008, y: y0 + h / 2, a: o.face || 0 }, taped(o.tape, r * 0.60, r * 0.31 + 0.0006, r * 2.02, o.face || 0)] }, x, y, z); W.shade(x, y, z, r);
    if (o.bung) W.add("soft", turnGeo([[0, 0], [r * 0.24, 0], [r * 0.34, r * 0.42], [0, r * 0.42]], 24), o.bung, at3(x, y + r * 2.26, z));
  });
}
// a volumetric flask: a round body, one line on a long neck, a stopper
function volFlask(x, y, z, r, liquid, parent, o) {
  o = o || {}; return wareIn(parent, W => {
    const t = 0.003, H = r * 4.3, n = r * 0.24, cy = r * 0.92, ml = o.ml || 100, L = o.level || r * 1.35, body = q => { const out = []; for (let i = 1; i <= 9; i++) { const a = -0.98 + i / 9 * 2.10; out.push([Math.cos(a) * (r - q), cy + Math.sin(a) * (r - q)]); } return out; }, B = body(0), parts = [];
    if (liquid != null) parts.push(surface(Math.sqrt(Math.max(1e-4, (r - t) * (r - t) - (L - cy) * (L - cy))) - 0.0006)); parts.push({ prof: [[n * 1.24, H * 0.996], [n - t, H * 0.97], [n - t, r * 2.3], ...body(t).reverse().slice(0, 8)], part: 2 });
    parts.push({ prof: [[0, 0.004], [r * 0.40, 0.003], [r * 0.50, 0], [r * 0.60, 0.006], ...B, ...bend(B[8], [n, r * 2.35], -0.09, 5), [n, r * 2.35], [n, H * 0.95], [n * 1.22, H * 0.975], [n * 1.3, H * 0.99], [n * 1.22, H]] });
    W.vessel(parts, { liquid, level: L, shape: ballShape(r - t, cy, 0.004), glass: o.glass, prints: FINE ? [{ cell: enamel("ring", 60, 8, (g, w, h) => g.fillRect(0, h * 0.25, w, h * 0.5)), w: n * 6.2, h: 0.004, r: n + 0.0006, y: r * 3.02 }, { cell: enamel("vol" + ml, 150, 74, (g, w) => { g.textAlign = "center"; g.font = "700 34px Arial, sans-serif"; g.fillText(String(ml), w / 2, 30); g.font = "600 16px Arial, sans-serif"; g.fillText("mL  20 °C", w / 2, 50); g.font = "700 15px Arial, sans-serif"; g.fillText("CLASS A", w / 2, 68); }), w: r * 0.80, h: r * 0.40, r: r + 0.0010, y: cy + r * 0.02, a: o.face || 0 }] : [] }, x, y, z);
    W.shade(x, y, z, r * 0.8); W.add("plastic", turnGeo([[0, 0], [n * 0.72, 0], [n * 0.9, r * 0.34], [n * 1.28, r * 0.36], [n * 1.32, r * 0.5], [n * 1.1, r * 0.56], [0, r * 0.56]], 20), o.stopper || 0x2f6fb5, at3(x, y + H - r * 0.32, z));
  });
}
// a measuring cylinder on its foot
function measuring(x, y, z, r, h, liquid, fill, parent, o) {
  o = o || {}; return wareIn(parent, W => {
    const t = 0.0026, i = r - t, b = 0.012, L = b + (h - b) * (fill || 0), ml = o.ml || 100, lip = spout(-2.0, h, 0.95, r * 0.42, 0.12), parts = [];
    if (liquid != null) parts.push(surface(i - 0.0004)); parts.push({ prof: [[r * 1.12, h], [i, h * 0.985], [i, b * 1.1], [0, b]], part: 2, mod: lip }, { prof: [[r * 0.9, b * 0.7], [r, b * 1.3], [r, h * 0.98], [r * 1.12, h * 0.996], [r * 1.14, h], [r * 1.08, h * 1.002]], mod: lip });
    W.vessel(parts, { liquid, level: L, shape: [i * i, 0, 0, b], prints: [FINE && { cell: enamel("cyl" + ml, 64, 400, (g, w, q) => { for (let k = 0; k <= 50; k++) { const yy = q - 4 - k / 50 * (q - 36), five = k % 5 === 0; g.fillRect(2, yy - 1, five ? 30 : 17, 2.2); if (k && k % 10 === 0) { g.font = "700 14px Arial, sans-serif"; g.fillText(String(k / 50 * ml), 35, yy + 5); } } g.font = "700 15px Arial, sans-serif"; g.fillText(ml + " mL", 2, 14); }), w: r * 1.5, h: (h - b) * 0.86, r: r + 0.0005, y: b + (h - b) * 0.43, a: o.face || 0 }] }, x, y, z); W.shade(x, y, z, r * 2);
    W.add("plastic", turnGeo([[0, 0], [r * 2.05, 0], [r * 2.12, 0.002], [r * 2.12, 0.005], [r * 1.5, 0.009], [r * 1.05, 0.014], [0, 0.014]], 6), o.foot || 0x2f6fb5, at3(x, y, z, 0.3)); W.add("plastic", turnGeo([[r * 1.01, 0], [r * 1.5, 0], [r * 1.5, 0.008], [r * 1.01, 0.008]], 6), o.foot || 0x2f6fb5, at3(x, y + h * 0.86, z, 0.3));
  });
}
// a bottle's outline: straight sides, rounded shoulders, a neck
const bottleOut = (r, h, neck, sh) => { const top = h * 0.86; return [[0, 0.002], [r * 0.72, 0.002], [r * 0.84, 0], [r * 0.95, r * 0.05], [r, r * 0.16], [r, h * sh * 0.96], [r, h * sh], ...[0.16, 0.34, 0.52, 0.70, 0.86].map(t => { const c = t * Math.PI / 2; return [neck + (r - neck) * Math.cos(c), h * sh + (top - h * sh) * Math.sin(c)]; }), [neck, top], [neck, h]]; };
/* A reagent bottle, h to its neck. color picks what it is, as it always has: amber glass, or clear glass with a liquid of that
   colour. o: { of: which reagent (REAGENTS), fill: 0 to 1, face: which way its label looks, tape: [words, colour] } */
function bottle(x, y, z, r, h, color, cap, parent, o) {
  o = o || {}; const R = REAGENTS[o.of] || {}, solid = R.solid || o.solid, amber = R.amber || o.amber || color === C.amber || color === 0x8a4b1d; return wareIn(parent, W => {
    const face = o.face || 0, neck = solid ? r * 0.74 : r * 0.40, sh = solid ? 0.78 : 0.62, cell = o.label || (o.of ? reagentLabel(o.of) : null), w = Math.min(r * 2.3, h * sh * 0.80 * 236 / 176), lh = w * 176 / 236, ly = h * sh * 0.50;
    if (solid) { W.add("plastic", turnGeo(bottleOut(r, h, neck, sh), 40), 0xf1f2ee, at3(x, y, z)); if (cell) W.label(cell, w, lh, r + 0.0008, x, y + ly, z, face); if (o.tape) W.label(tapeLabel(...o.tape), r * 1.5, r * 0.35, r + 0.0011, x, y + h * sh * 0.92, z, face + 0.2); }
    else {
      const t = Math.min(0.0035, r * 0.045), i = r - t, L = h * sh * (o.fill === undefined ? 0.82 : o.fill), parts = [], liq = color === 0xe8eef1 || color === 0xe9eef0 || amber || o.of ? 0xf2f9fc : color, wet = o.fill !== 0; if (wet) parts.push(surface(i - 0.0004)); parts.push({ prof: bottleOut(r, h, neck, sh) });
      W.vessel(parts, { glass: amber ? TINT.amber : o.glass, liquid: wet ? liq : null, level: L, shape: [i * i, 0, 0, 0.005], rod: o.rod, prints: [cell && { cell, w, h: lh, r: r + 0.0008, y: ly, a: face, paper: true }, taped(o.tape, r * 1.5, r + 0.0011, h * sh * 0.95, face + 0.2)] }, x, y, z);
    }
    W.shade(x, y, z, r); const cr = neck * (solid ? 1.10 : 1.30), ch = solid ? h * 0.15 : Math.max(h * 0.10, neck * 0.9), cy = y + h - ch * 0.72; W.add("plastic", capGeo(cr, ch), cap, at3(x, cy, z, face)); if (!solid && FINE) W.add("plastic", turnGeo([[neck, 0], [cr * 1.02, 0.0004], [cr * 1.02, 0.0045], [neck, 0.006]], 32), cap, at3(x, cy - 0.0065, z));   // (the ring that breaks off when it's first opened)
  });
}
// a lab bottle for a solution made up here: clear, a wide neck with a ring to pour over, a blue cap, white markings
function mediaBottle(x, y, z, r, h, liquid, fill, parent, o) {
  o = o || {}; return wareIn(parent, W => {
    const t = 0.0035, i = r - t, L = h * 0.68 * (fill === undefined ? 0.8 : fill), n = r * 0.46, parts = [], cc = o.cap || 0x1f5fb0, ml = o.ml || 500, f = o.face || 0; if (liquid != null) parts.push(surface(i - 0.0004)); parts.push({ prof: bottleOut(r, h, n, 0.68) });
    const marks = FINE && { cell: enamel("m" + ml, 150, 176, (g, w, q) => { g.font = "700 24px Arial, sans-serif"; g.fillText(ml + " mL", 4, 24); g.globalAlpha = 0.85; g.fillRect(50, 44, 92, 88); g.globalAlpha = 1; for (let k = 1; k <= 5; k++) { const yy = q - 8 - (k - 1) * 27; g.fillRect(4, yy, 24, 3); g.font = "600 12px Arial, sans-serif"; g.fillText(String(Math.round(ml / 5 * k)), 4, yy - 4); } }), w: r * 1.25, h: r * 1.25 * 176 / 150, r: r + 0.0007, y: h * 0.34, a: f };
    W.vessel(parts, { liquid, level: L, shape: [i * i, 0, 0, 0.005], glass: o.glass, rod: o.rod, prints: [marks, taped(o.tape, r * 1.45, r + 0.0010, h * 0.60, f + 0.05)] }, x, y, z); W.shade(x, y, z, r);
    W.add("plastic", turnGeo([[n, 0], [n * 1.36, 0.001], [n * 1.40, 0.004], [n * 1.30, 0.007], [n, 0.008]], 36), cc, at3(x, y + h * 0.89, z)); if (!o.open) W.add("plastic", capGeo(n * 1.32, h * 0.115), cc, at3(x, y + h * 0.925, z));
  });
}
// a mobile-phase bottle on top of an LC: its cap takes the line, which runs down to a filter at the bottom. Says how high its top is
const solventLabel = (txt, col) => printed("s:" + txt + col, 150, 96, (g, w, h) => { g.fillStyle = "#fbfbf8"; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, 16); g.fillStyle = "#1a2228"; g.textAlign = "center"; const l = txt.split("\n"); l.forEach((s, i) => fitText(g, s, w / 2, l.length > 1 ? (i ? 78 : 50) : 72, w - 12, l.length > 1 && i ? 21 : l.length > 1 ? 32 : 50)); });
function solventBottle(parent, x, y, z, r, h, liquid, label, labelCol, cap, o) {
  o = o || {}; const cc = cap || 0x2f6fb5; wareIn(parent, W => {
    const t = 0.003, i = r - t, n = r * 0.46, L = h * 0.70 * (o.fill === undefined ? 0.80 : o.fill), rx = r * 0.18, rz = r * 0.10, w = Math.min(r * 1.9, h * 0.40), f = o.face || 0;
    W.vessel([surface(i - 0.0004), { prof: bottleOut(r, h, n, 0.70) }], { liquid: 0xf0f8fc, level: L, shape: [i * i, 0, 0, 0.005], rod: [rx, rz, Math.min(0.010, r * 0.13), 0], glass: o.glass, prints: [label && { cell: solventLabel(label, labelCol), w, h: w * 96 / 150, r: r + 0.0008, y: h * 0.38, a: f, paper: true }, FINE && { cell: enamel("sv", 40, 150, (g, q, k) => { for (let j = 0; j < 8; j++) g.fillRect(4, k - 8 - j * 18, j % 2 ? 18 : 30, 3); }), w: r * 0.42, h: h * 0.46, r: r + 0.0006, y: h * 0.36, a: f + 1.35 }] }, x, y, z);
    W.shade(x, y, z, r); W.add("plastic", capGeo(n * 1.30, h * 0.12), cc, at3(x, y + h * 0.93, z)); W.tube("plastic", [[x + rx, y + 0.045, z + rz], [x + rx, y + h * 0.6, z + rz], [x + rx, y + h * 1.0, z + rz]], Math.min(0.0038, r * 0.05), 0xe8ecec); W.add("steel", turnGeo([[0, 0], [0.8, 0], [1, 0.1], [1, 0.9], [0.7, 1], [0, 1]].map(p => [p[0] * Math.min(0.010, r * 0.13), 0.008 + p[1] * 0.038]), 16), 0x9aa2a6, at3(x + rx, y, z + rz));   // the line and its inlet filter
    [[rx, rz], [-r * 0.16, -r * 0.05]].forEach(([dx, dz], k) => W.add("plastic", turnGeo([[0, 0], [0.008, 0], [0.008, 0.012], [0.005, 0.016], [0, 0.016]].map(p => [p[0] * Math.min(1, r * 14), p[1]]), 6), k ? 0xe9eef0 : 0x2b3136, at3(x + dx, y + h * 1.05, z + dz)));
  }); return y + h + h * 0.16;
}
// a squeeze bottle with its bent spout. what: the usual colours tell them apart
const WASH = { water: ["WATER", "DEIONIZED", 0xf4f6f6, "#2f6fb5"], acetone: ["ACETONE", "FLAMMABLE", 0xc23a3a, "#c23a3a"], ethanol: ["ETHANOL 70%", "FLAMMABLE", 0xe07a20, "#d9731b"], ipa: ["2-PROPANOL", "FLAMMABLE", 0xe8c22a, "#b08a10"], methanol: ["METHANOL", "FLAMMABLE · TOXIC", 0x2f9a56, "#2f8f4e"] };
function washBottle(x, y, z, r, h, what, parent, face) {
  const [n, sub, cap, ink] = WASH[what], a = face || 0; return wareIn(parent, W => {
    W.add("plastic", turnGeo([[0, 0.002], [r * 0.8, 0.002], [r * 0.9, 0], [r, r * 0.12], [r, h * 0.70], ...bend([r, h * 0.70], [r * 0.50, h * 0.90], 0.16, 6), [r * 0.50, h * 0.90], [r * 0.50, h * 0.95]], 40), 0xeef1ee, at3(x, y, z)); W.shade(x, y, z, r); W.add("plastic", capGeo(r * 0.60, h * 0.13), cap, at3(x, y + h * 0.92, z));
    W.tube("plastic", [[0, -0.01, 0], [0, h * 0.20, 0], [0, h * 0.30, r * 0.16], [0, h * 0.30, r * 0.7], [0, h * 0.22, r * 1.35], [0, h * 0.12, r * 1.8]], r * 0.085, what === "water" ? 0xe9ecec : cap, at3(x, y + h * 1.05, z, a - 1.2));
    W.label(printed("w:" + what, 190, 120, (g, w) => { g.fillStyle = ink; g.textAlign = "center"; fitText(g, n, w / 2, 50, w - 10, 36, 800); g.font = "700 16px Arial, sans-serif"; g.fillText(sub, w / 2, 76); g.fillRect(12, 90, w - 24, 5); }), r * 1.75, r * 1.75 * 120 / 190, r + 0.0008, x, y + h * 0.38, z, a);
  });
}
// a 2 mL autosampler vial, s times life size: a screw cap with a septum in it. y is what it stands on
function vial(x, y, z, s, liquid, cap, parent, o) {
  o = o || {}; const r = 0.0058 * s, h = 0.032 * s; return wareIn(parent, W => {
    const i = r * 0.86, L = h * (o.fill === undefined ? 0.52 : o.fill), parts = liquid == null ? [] : [{ prof: [[i, r * 0.10], [i * 0.8, 0], [0, 0]], part: 1, seg: o.bare ? 12 : 16 }]; parts.push({ prof: [[0, 0.0004], [r * 0.86, 0], [r, r * 0.14], [r, h * 0.72], [r * 0.92, h * 0.76], [r * 0.74, h * 0.80], [r * 0.74, h * 0.92]], seg: o.bare ? 12 : 20 });
    W.vessel(parts, { liquid, level: L, shape: [i * i, 0, 0, r * 0.2], glass: o.glass, prints: [FINE && !o.bare && { cell: enamel("vial", 60, 44, (g, w, q) => { g.globalAlpha = 0.94; g.fillRect(2, 2, w - 4, q - 4); g.globalAlpha = 1; g.fillStyle = "#8a9298"; [12, 21, 30].forEach(yy => g.fillRect(8, yy, w - 16, 1.4)); }), w: r * 1.5, h: h * 0.24, r: r + 0.0004, y: h * 0.52, a: o.face || 0 }] }, x, y, z);
    W.add("plastic", o.bare ? turnGeo([[r * 0.90, 0], [r * 0.92, h * 0.17], [r * 0.80, h * 0.19], [r * 0.5, h * 0.19]], 12) : capGeo(r * 0.92, h * 0.19, 22), cap, at3(x, y + h * 0.82, z)); W.add("soft", turnGeo([[r * 0.5, 0], [r * 0.5, 0.0006 * s], [0, 0.0006 * s]], o.bare ? 8 : 14), o.septum || 0xf0ede6, at3(x, y + h * 1.008, z));
  });
}
// a capped plastic tube with a pointed end (15 or 50 mL), standing in a rack: y is its tip
function falcon(x, y, z, r, h, liquid, cap, parent, fill) {
  return wareIn(parent, W => {
    const t = r * 0.09, i = r - t, c = h * 0.16, L = c + (h - c) * (fill === undefined ? 0.4 : fill), parts = []; if (liquid != null) parts.push(surface(i - 0.0003)); parts.push({ prof: [[0, 0], [r * 0.18, 0.001], [r * 0.9, c * 0.94], [r, c * 1.1], [r, h]], seg: 24 });
    W.vessel(parts, { liquid, level: L, shape: [i * i, 0, 0, c * 0.4], prints: [FINE && { cell: enamel("fal", 60, 150, (g, w, q) => { for (let k = 0; k < 10; k++) g.fillRect(3, q - 8 - k * 14, k % 2 ? 14 : 24, 2.5); g.globalAlpha = 0.85; g.fillRect(32, 40, 26, 80); }), w: r * 1.5, h: h * 0.55, r: r + 0.0004, y: h * 0.5 }] }, x, y, z); W.add("plastic", capGeo(r * 1.13, h * 0.12, 28), cap, at3(x, y + h * 0.95, z));
  });
}
