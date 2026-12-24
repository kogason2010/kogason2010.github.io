/* js/space/sky.js — What's far away: the stars, the Milky Way, the Sun and the Moon.
   The 8,874 stars are the real ones, every star the naked eye can see, each in its place with its own brightness and colour
   (assets/space/stars.bin). They don't twinkle: that's the air's doing, and there isn't any. The Milky Way has its real
   outline (assets/space/milky-way.webp), with clouds and dust worked out here. The Moon is drawn from its seas and craters,
   where they are on the side that faces us. It and the Sun are four times their real size, or they'd be specks.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// shared by everything drawn in space
const SPU = {
  uSun: { value: ORB.sun }, uMoon: { value: ORB.moon }, uSky: { value: ORB.toSky }, uGround: { value: ORB.toGround }, uTime: { value: 0 }, uDay: { value: 1 },
  uExpo: { value: 0.6 }, uDirect: { value: 0 },   // (uDirect: 1 where there are no finishing passes, and each thing puts on the film look itself)
  uSkyGain: { value: 0.4 }, uStarGain: { value: 20 }, uNoise: { value: null }, uMilky: { value: null }, uFace: { value: null },
};
const SP_E0 = 10;   // sunlight
const SP_OUT = `uniform float uExpo, uDirect; ${LOOK_GLSL}
vec4 spOut(vec3 c, float a) { if (uDirect > 0.5) c = lookFinish(c, uExpo); return vec4(c, a); }`;
// one shape that covers the view, as far away as can be, with the direction each pixel looks in
const SP_FAR = `varying vec3 vDir; uniform mat4 uView; void main() { vec4 p = uView * vec4(position.xy, 1.0, 1.0); vDir = p.xyz; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
const spView = { value: new THREE.Matrix4() };   // from the screen to directions here
function spLook() { const e = spView.value.copy(camera.matrixWorld).setPosition(0, 0, 0); e.multiply(camera.projectionMatrixInverse); }   // (js/space/finish.js, before each frame)

/* ---------- the Moon's face ---------- */
// [name, longitude east, latitude north, half its width, half its height, turned, how dark], in degrees
const MARIA = [["Imbrium", -16, 34, 18, 16, 0, 1], ["Serenitatis", 18, 27, 10.5, 10, 0, 1], ["Tranquillitatis", 31, 8, 13, 10, -0.4, 1], ["Crisium", 59, 17, 8, 6.4, 0, 1], ["Fecunditatis", 52, -5, 8.5, 12, 0.2, 0.9], ["Nectaris", 34, -15, 5.4, 5.4, 0, 0.9], ["Nubium", -16, -20, 11, 10, 0, 0.85], ["Humorum", -38.6, -24, 6.6, 6.6, 0, 1], ["Cognitum", -23, -10, 6.4, 6, 0, 0.85], ["Procellarum", -55, 18, 15, 27, 0.15, 0.85], ["Procellarum, south", -45, -4, 14, 11, 0, 0.8], ["Insularum", -31, 7, 9, 7, 0, 0.75], ["Vaporum", 3.6, 13, 4.2, 4, 0, 0.8], ["Frigoris", 0, 56, 26, 3.6, 0, 0.7], ["Sinus Medii", 1.5, 2, 5, 3.4, 0, 0.7], ["Sinus Roris", -52, 50, 9, 5, 0.3, 0.6], ["Grimaldi", -68.3, -5.5, 3, 3.6, 0, 1], ["Plato", -9.3, 51.6, 1.9, 1.5, 0, 1], ["Humboldtianum", 81, 57, 4, 4, 0, 0.7], ["Smythii", 87, -1.5, 5, 5, 0, 0.8]];
// [name, longitude, latitude, how wide its bright splash is, how bright, how many rays]
const RAYED = [["Tycho", -11.4, -43.3, 7, 1, 13], ["Copernicus", -20.1, 9.6, 5.5, 0.85, 14], ["Kepler", -38, 8.1, 4, 0.75, 10], ["Aristarchus", -47.5, 23.7, 2.6, 1, 6], ["Langrenus", 61, -8.9, 4, 0.5, 8], ["Proclus", 46.8, 16.1, 2.4, 0.8, 6], ["Stevinus", 54, -32.5, 2.6, 0.7, 8], ["Anaxagoras", -10, 73.5, 3, 0.6, 8], ["Menelaus", 16, 16.3, 1.5, 0.6, 4], ["Byrgius A", -63.7, -24.5, 2.2, 0.8, 7]];
function moonFace() {
  return ctex(1024, 1024, (g, w) => {
    const rnd = seeded(1969), R = w / 2, D = Math.PI / 180, at = (lon, lat) => [R + R * Math.cos(lat * D) * Math.sin(lon * D), R - R * Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)];
    g.fillStyle = "#a9a7a2"; g.fillRect(0, 0, w, w);
    const ring = (lon, lat, a, b, turn, n, wob) => { g.beginPath(); const p1 = rnd() * 9, p2 = rnd() * 9, p3 = rnd() * 9; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, k = 1 + wob * (0.5 * Math.sin(t * 3 + p1) + 0.3 * Math.sin(t * 5 + p2) + 0.2 * Math.sin(t * 9 + p3)), x = Math.cos(t) * a * k, y = Math.sin(t) * b * k, c = Math.cos(turn), s = Math.sin(turn), la = lat + x * s + y * c, lo = lon + (x * c - y * s) / Math.max(0.25, Math.cos(la * D)), [X, Y] = at(lo, la); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.closePath(); };
    // the highlands, mottled and pitted
    for (let i = 0; i < 1500; i++) { const lon = rnd() * 180 - 90, lat = Math.asin(rnd() * 2 - 1) / D, r = 1 + rnd() * 5; ring(lon, lat, r, r, 0, 16, 0.25); g.fillStyle = rnd() < 0.5 ? `rgba(235,232,224,${0.03 + rnd() * 0.05})` : `rgba(90,90,92,${0.03 + rnd() * 0.05})`; g.fill(); }
    // the seas: dark basalt, a little bluer or browner from one to the next
    [1.12, 1, 0.86].forEach((k, j) => MARIA.forEach(([, lon, lat, a, b, turn, dark], i) => { ring(lon, lat, a * k, b * k, turn, 60, 0.13); g.fillStyle = `rgba(${i % 3 === 0 ? "66,68,76" : i % 3 === 1 ? "78,74,72" : "70,70,74"},${[0.28, 0.46, 0.34][j] * dark})`; g.fill(); }));
    for (let i = 0; i < 500; i++) { const lon = rnd() * 130 - 75, lat = rnd() * 80 - 25, r = 0.6 + rnd() * 2.4; ring(lon, lat, r * 1.6, r, rnd() * 3, 14, 0.3); g.fillStyle = `rgba(${rnd() < 0.5 ? "150,148,144" : "60,60,66"},${0.04 + rnd() * 0.06})`; g.fill(); }
    // craters: more, and plainer, in the south
    for (let i = 0; i < 2600; i++) { const lon = rnd() * 180 - 90, lat = Math.asin(Math.pow(rnd(), 0.8) * 2 - 1) / D * (rnd() < 0.6 ? -1 : 1), sea = MARIA.some(m => Math.hypot((lon - m[1]) * Math.cos(lat * D) / m[3], (lat - m[2]) / m[4]) < 1), r = 0.25 + Math.pow(rnd(), 5) * 3.4; if (sea && rnd() < 0.86) continue; ring(lon, lat, r, r, 0, 18, 0.03); g.fillStyle = `rgba(80,80,82,${0.16 + rnd() * 0.12})`; g.fill(); g.strokeStyle = `rgba(226,223,214,${0.16 + rnd() * 0.2})`; g.lineWidth = 0.8; g.stroke(); }
    // young craters, with rays thrown a long way
    RAYED.forEach(([, lon, lat, r, bright, n]) => {
      const p = new THREE.Vector3(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)), e = new THREE.Vector3(0, 1, 0).cross(p).normalize(), u = p.clone().cross(e);
      for (let i = 0; i < n * 3; i++) { const a = (Math.floor(i / 3) + rnd() * 0.25) / n * 6.283, len = r * (1.2 + rnd() * (i % 3 ? 2.2 : 7)) * D; for (let k = 0; k < 26; k++) { const d = len * k / 26, q = p.clone().multiplyScalar(Math.cos(d)).addScaledVector(e, Math.sin(d) * Math.cos(a)).addScaledVector(u, Math.sin(d) * Math.sin(a)); if (q.z < 0.05) break; g.fillStyle = `rgba(240,238,230,${bright * 0.10 * (1 - k / 26)})`; g.beginPath(); g.arc(R + q.x * R + rnd() * 2, R - q.y * R + rnd() * 2, 2.4 + rnd() * 3, 0, 7); g.fill(); } }
      const [X, Y] = at(lon, lat), gr = g.createRadialGradient(X, Y, 0, X, Y, r * D * R * 1.3); gr.addColorStop(0, `rgba(250,248,240,${0.85 * bright})`); gr.addColorStop(0.35, `rgba(240,238,230,${0.4 * bright})`); gr.addColorStop(1, "rgba(235,232,224,0)"); g.fillStyle = gr; g.fillRect(X - 90, Y - 90, 180, 180); ring(lon, lat, r * 0.16, r * 0.16, 0, 20, 0.02); g.fillStyle = "rgba(96,96,98,0.8)"; g.fill();
    });
  });
}

/* ---------- the Milky Way, worked out once into the six sides of a cube ---------- */
// directions among the stars: right ascension and declination, in degrees
const spStar = (ra, dec) => orbAim(ra * _RAD, dec * _RAD, new THREE.Vector3()), glv = v => `vec3(${v.toArray().map(x => x.toFixed(5)).join(", ")})`;
function milkyWay(map) {
  const S = QUALITY === "high" ? 1024 : LIGHT ? 384 : 640, rt = new THREE.WebGLCubeRenderTarget(S, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), pole = spStar(192.86, 27.13), core = spStar(266.4, -29.0), side = pole.clone().cross(core);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tMap: { value: map }, uNoise: SPU.uNoise },
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tMap, uNoise; varying vec3 vP;
      float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      vec4 cloud(vec3 d, float s) { vec3 w = pow(abs(d), vec3(6.0)); w /= w.x + w.y + w.z; return texture2D(uNoise, d.yz * s) * w.x + texture2D(uNoise, d.zx * s + 0.37) * w.y + texture2D(uNoise, d.xy * s + 0.71) * w.z; }
      float smudge(vec3 d, vec3 c, float r, float k) { float a = acos(clamp(dot(d, c), -1.0, 1.0)); return k * exp(-a * a / (r * r)); }
      void main() {
        vec3 d = normalize(vP); vec4 a = cloud(d, 1.3), b = cloud(d, 4.1), c = cloud(d, 11.0);
        vec3 q = normalize(d + ((a.rgb - 0.5) * 0.05 + (b.rgb - 0.5) * 0.02)); float ra = atan(q.y, q.x), dec = asin(q.z);
        float m = texture2D(tMap, vec2(ra / 6.2831853 + 0.5, dec / 3.1415927 + 0.5)).r;
        float lat = asin(clamp(dot(q, ${glv(pole)}), -1.0, 1.0)), away = acos(clamp(dot(d, ${glv(core)}), -1.0, 1.0));   // from the plane of the galaxy, and from its middle
        float thick = exp(-abs(lat) / 0.26) * 0.055 * (0.5 + a.r), grain = 0.15 + 1.7 * smoothstep(0.25, 0.8, b.r * 0.5 + c.g * 0.5), v = m * m * 1.05 * grain + m * 0.13 * (0.4 + a.g) + thick * (0.6 + 0.6 * exp(-away * 1.2));
        float lane = smoothstep(0.52, 0.80, a.g * 0.5 + b.g * 0.35 + c.r * 0.22) * exp(-lat * lat / 0.012) * smoothstep(2.4, 0.3, away) * 0.85; v *= 1.0 - lane;   // dust, in front of the light
        vec3 warm = mix(vec3(0.55, 0.72, 1.0), vec3(1.0, 0.76, 0.48), clamp(exp(-away * 1.0) * 1.05 + (b.g - 0.5) * 0.7, 0.0, 1.0)); warm = mix(warm, vec3(1.0, 0.55, 0.35), lane * 0.6);
        vec3 col = warm * v; float hii = smoothstep(0.70, 0.82, b.b * 0.5 + c.b * 0.5) * m; col += vec3(0.9, 0.18, 0.28) * hii * 0.12;   // glowing hydrogen
        col += vec3(0.80, 0.88, 1.0) * (smudge(q, ${glv(spStar(80.9, -69.8))}, 0.040, 0.13) * grain * grain + smudge(q, ${glv(spStar(79.5, -69.2))}, 0.014, 0.10) * grain + smudge(d, ${glv(spStar(84.7, -69.1))}, 0.004, 0.25) + smudge(q, ${glv(spStar(13.2, -72.8))}, 0.019, 0.10) * grain * grain);   // the Magellanic Clouds
        col += vec3(1.0, 0.88, 0.74) * smudge(d, ${glv(spStar(10.68, 41.27))}, 0.010, 0.16) + vec3(1.0, 0.5, 0.6) * smudge(d, ${glv(spStar(83.82, -5.39))}, 0.007, 0.35);   // Andromeda, and Orion's nebula
        vec3 k = d * 420.0, i = floor(k); float s = h31(i); vec3 o = fract(k) - 0.5; float star = step(0.9965 - 0.045 * min(1.0, v * 1.8), s) * smoothstep(0.42, 0.0, length(o)); col += star * (0.10 + 0.35 * pow(h31(i + 7.0), 6.0)) * mix(vec3(1.0, 0.85, 0.7), vec3(0.75, 0.85, 1.0), h31(i + 3.0));   // the stars too faint to see one by one
        gl_FragColor = vec4(sqrt(clamp(col, 0.0, 1.0)), 1.0);
      }` });
  const s = new THREE.Scene(), box_ = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), m), cam = new THREE.CubeCamera(0.1, 10, rt), T = renderer.getRenderTarget(), tm = renderer.toneMapping; s.add(box_); renderer.toneMapping = THREE.NoToneMapping; cam.update(renderer, s); renderer.setRenderTarget(T); renderer.toneMapping = tm; m.dispose(); box_.geometry.dispose(); return rt.texture;
}

/* ---------- putting it together ---------- */
const SP_AIR_PLACE = "";   // (the Earth's air dims and reddens what's behind it: js/space/earth.js draws over this)
function buildSky(parent, stars) {
  SPU.uFace.value = moonFace();
  const far = new THREE.PlaneGeometry(2, 2), size = 4;
  const back = SPX.sky = new THREE.Mesh(far, new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, depthWrite: false, toneMapped: false, uniforms: { ...SPU, uView: spView }, vertexShader: SP_FAR, fragmentShader: `
    varying vec3 vDir; uniform vec3 uSun, uMoon; uniform mat3 uSky; uniform float uSkyGain; uniform samplerCube uMilky; uniform sampler2D uFace; ${SP_OUT}
    const float SUN_A = ${(0.267 * size * Math.PI / 180).toFixed(5)}, MOON_A = ${(0.259 * size * Math.PI / 180).toFixed(5)};
    void main() {
      vec3 d = normalize(vDir), s = uSky * d; vec3 m = textureCube(uMilky, s).rgb; vec3 c = m * m * uSkyGain;
      float a = acos(clamp(dot(d, uSun), -1.0, 1.0)), px = length(fwidth(d)) * 0.8;
      // the Sun: a white disc a little dimmer at its edge, and the glare round it that any lens gives
      float disc = smoothstep(SUN_A + px, SUN_A - px, a), mu = sqrt(max(0.0, 1.0 - a * a / (SUN_A * SUN_A))); c += vec3(1.0, 0.97, 0.92) * disc * 260.0 * (0.4 + 0.6 * mu);
      c += vec3(1.0, 0.95, 0.88) * (0.0075 / (0.0010 + a * a * 9.0) * exp(-a * 6.0) + 0.012 * exp(-a * 2.5));
      // the Moon, its north toward the pole star, lit from where the Sun is
      vec3 q = normalize(uMoon); float b = acos(clamp(dot(d, q), -1.0, 1.0)); if (b < MOON_A + px * 2.0) {
        vec3 n = normalize(vec3(0.0, 0.0, 1.0) * uSky), e = normalize(cross(n, q)), u = cross(q, e); vec2 p = vec2(-dot(d, e), dot(d, u)) / sin(MOON_A); float r2 = min(dot(p, p), 1.0), z = sqrt(1.0 - r2);
        vec3 N = -e * p.x + u * p.y - q * z; vec3 f = texture2D(uFace, p * 0.496 + 0.5).rgb; f *= f; float lit = max(0.0, dot(N, uSun)), flat_ = lit / (lit + z * 0.6 + 0.02) * 1.5;   // (the Moon's dust shines nearly as brightly at the edge as in the middle)
        vec3 col = f * (flat_ * 5.2 * vec3(1.0, 0.98, 0.94) + 0.035 * vec3(0.55, 0.72, 1.0)); c = mix(c, col, smoothstep(MOON_A + px, MOON_A - px, b)); }
      gl_FragColor = spOut(c, 1.0);
    }` })); back.frustumCulled = false; back.renderOrder = -30; parent.add(back);
  // the stars: as much light as each really gives, in the colour of its heat
  const n = stars.byteLength / 6 | 0, dv = new DataView(stars), P = new Float32Array(n * 3), C = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    orbAim(dv.getUint16(i * 6, true) / 65535 * Math.PI * 2, dv.getUint16(i * 6 + 2, true) / 65535 * Math.PI - Math.PI / 2, v).toArray(P, i * 3);
    const mag = dv.getUint8(i * 6 + 4) / 30 - 1.5, bv = dv.getUint8(i * 6 + 5) / 100 - 0.4, T = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)), light = Math.pow(10, -0.4 * mag * 0.70);   // (Ballesteros' formula. The faintest are helped a little, as a long exposure would)
    const t = T / 100, r = t <= 66 ? 1 : 1.292936 * Math.pow(t - 60, -0.1332047592), g = t <= 66 ? 0.39008 * Math.log(t) - 0.63184 : 1.129891 * Math.pow(t - 60, -0.0755148492), b = t >= 66 ? 1 : t <= 19 ? 0 : 0.543207 * Math.log(t - 10) - 1.196254;
    C.set([r, g, b].map(x => Math.pow(Math.min(1, Math.max(0, x)), 1.9) * light), i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aLight", new THREE.BufferAttribute(C, 3));
  SPX.stars = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { ...SPU, uPx: SPX.px = { value: 1 } }, vertexShader: `
    attribute vec3 aLight; uniform mat3 uSky; uniform float uPx, uStarGain; uniform vec3 uMoon; varying vec3 vC; varying float vR;
    void main() { vec3 d = position * uSky; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * d, 1.0); float l = max(aLight.r, max(aLight.g, aLight.b)), s = clamp(1.5 + 1.7 * pow(l, 0.30), 1.6, 5.4) * uPx;
      vC = aLight * uStarGain / (s * s) * uPx * uPx; vC *= smoothstep(${(0.262 * size * Math.PI / 180).toFixed(5)}, ${(0.268 * size * Math.PI / 180).toFixed(5)}, acos(clamp(dot(d, normalize(uMoon)), -1.0, 1.0))); vR = s; gl_PointSize = s + 1.0; gl_Position = vec4(p.xy, p.w * 0.999999, p.w); }`,
    fragmentShader: `varying vec3 vC; varying float vR; ${SP_OUT} void main() { vec2 q = (gl_PointCoord - 0.5) * (vR + 1.0) / vR * 2.0; float a = exp(-3.2 * dot(q, q)); if (a < 0.01) discard; gl_FragColor = spOut(vC * a, 1.0); }` })); SPX.stars.frustumCulled = false; SPX.stars.renderOrder = -29; parent.add(SPX.stars);
}
