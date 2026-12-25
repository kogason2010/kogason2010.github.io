/* js/space/finish.js — How a frame of space gets to the screen on High and Medium graphics. It's drawn with all the range
   of its light, from the Milky Way to the Sun's disc. Then what's bright glows, with the faint star-shaped flare and the
   ghosts a real lens gives when the Sun is in the picture, and the eye adjusts: slowly open for the night side, slowly shut
   for the day. Light graphics get the same colours straight from the materials.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const SPACEFIN = { ok: !LIGHT && renderer.capabilities.isWebGL2 && !!renderer.getContext().getExtension("EXT_color_buffer_float"), target: null, expo: 0.6 };
if (SPACEFIN.ok) {
  const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, rt = () => new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false });
  const main = SPACEFIN.target = new THREE.WebGLMultisampleRenderTarget(4, 4, o); main.samples = Math.min(QUALITY === "high" && (window.devicePixelRatio || 1) < 1.75 ? 4 : 2, renderer.capabilities.maxSamples || 4); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const g4a = rt(), g4b = rt(), g16a = rt(), g16b = rt(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const val = v => ({ value: v }), pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  const spread = pass(`uniform sampler2D tC; uniform vec2 uDir; uniform float uCut, uTop; varying vec2 vUv;
    void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -8; i <= 8; i ++) { float k = exp(-float(i * i) / 26.0); vec3 c = min(texture2D(tC, vUv + uDir * float(i)).rgb, vec3(uTop)); float l = max(c.r, max(c.g, c.b)); s += c * max(0.0, l - uCut) / max(l, 1e-3) * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }`, { tC: val(null), uDir: val(new THREE.Vector2()), uCut: val(0), uTop: val(60) });
  const last = pass(`uniform sampler2D tC, tG1, tG2, tAO; uniform float uAO; uniform vec2 uSunAt, uAspect; uniform vec3 uSunC; uniform float uExposure, uFlare; varying vec2 vUv; ${LOOK_GLSL}
    float ghost(vec2 p, float k, float r) { float d = length((vUv - 0.5 - (uSunAt - 0.5) * k) * uAspect); return smoothstep(r, r * 0.82, d) * (0.35 + 0.65 * smoothstep(r * 0.4, r, d)); }
    void main() {
      vec3 c = texture2D(tC, vUv).rgb; if (uAO > 0.0) c *= mix(1.0, texture2D(tAO, vUv).r, uAO * (1.0 - 0.75 * smoothstep(1.2, 4.0, max(c.r, c.g)))); c += texture2D(tG1, vUv).rgb * 0.13 + texture2D(tG2, vUv).rgb * 0.11;
      if (uFlare > 0.0) { vec2 q = (vUv - uSunAt) * uAspect; float r = length(q), a = atan(q.y, q.x), rays = pow(abs(cos(a * 3.0 + 0.35)), 90.0) * 0.6 + pow(abs(cos(a * 3.0 + 0.9)), 260.0) * 0.4 + pow(abs(sin(a * 11.0)), 24.0) * 0.05;
        c += uSunC * uFlare * (rays * 0.12 / (0.05 + r * 9.0) * exp(-r * 3.2) + 0.010 * exp(-((r - 0.42) * (r - 0.42) / 0.0004)) * vec3(0.6, 0.8, 1.0));
        c += uSunC * uFlare * (vec3(0.25, 0.5, 1.0) * ghost(vUv, -0.35, 0.030) * 0.030 + vec3(0.3, 1.0, 0.6) * ghost(vUv, -0.62, 0.055) * 0.012 + vec3(1.0, 0.45, 0.2) * ghost(vUv, 0.45, 0.018) * 0.030 + vec3(0.6, 0.4, 1.0) * ghost(vUv, -1.05, 0.10) * 0.007); }
      vec2 v = vUv - 0.5; c *= 1.0 - 0.36 * dot(v, v); c = lookFinish(c, uExposure); c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0);
    }`, { tC: val(main.texture), tG1: val(g4b.texture), tG2: val(g16b.texture), uSunAt: val(new THREE.Vector2()), uAspect: val(new THREE.Vector2(1, 1)), uSunC: val(new THREE.Color()), uFlare: val(0), uExposure: val(1), tAO: val(null), uAO: val(0) });
  const size = new THREE.Vector2(), fit = (t, w, h) => { w = Math.max(1, w | 0); h = Math.max(1, h | 0); if (t.width !== w || t.height !== h) t.setSize(w, h); }, draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(sc, cam); }, at = new THREE.Vector3();
  SPACEFIN.render = function () {
    renderer.getDrawingBufferSize(size); const W = size.x, H = size.y, tm = renderer.toneMapping; fit(main, W, H); renderer.info.autoReset = false; renderer.info.reset(); renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(main); renderer.render(scene, camera); renderer.toneMapping = tm;
    fit(g4a, W >> 2, H >> 2); fit(g4b, W >> 2, H >> 2); fit(g16a, W >> 4, H >> 4); fit(g16b, W >> 4, H >> 4); const u = spread.uniforms, cut = 0.55 / SPACEFIN.expo;
    u.tC.value = main.texture; u.uCut.value = cut; u.uDir.value.set(4 / W, 0); draw(spread, g4a); u.tC.value = g4a.texture; u.uCut.value = 0; u.uDir.value.set(0, 4 / H); draw(spread, g4b); u.tC.value = g4b.texture; u.uDir.value.set(16 / W, 0); draw(spread, g16a); u.tC.value = g16a.texture; u.uDir.value.set(0, 16 / H); draw(spread, g16b);
    // aboard the station, soft shade where things meet (js/core/post.js)
    { const shade = ABD.on && POST.ok && POST.ao; last.uniforms.uAO.value = shade ? 0.62 : 0; if (shade) last.uniforms.tAO.value = POST.occlusion(main.depthTexture, W, H, 0.26 - 0.13 * (ABD.sk || 0), 11); }
    // the Sun in the lens, unless something's in front of it
    const f = last.uniforms; at.copy(ORB.sun).multiplyScalar(500).add(camera.position).project(camera); const inView = at.z < 1 && Math.abs(at.x) < 1.25 && Math.abs(at.y) < 1.25; f.uSunAt.value.set(at.x / 2 + 0.5, at.y / 2 + 0.5); f.uAspect.value.set(W / H, 1);
    f.uSunC.value.copy(SPX.sunNow); f.uFlare.value = inView ? SPX.clear * THREE.MathUtils.smoothstep(1.25 - Math.max(Math.abs(at.x), Math.abs(at.y)), 0, 0.35) / SPACEFIN.expo * 0.55 : 0; f.uExposure.value = SPACEFIN.expo; draw(last, null); renderer.info.autoReset = true;
  };
}
function drawSpace() {
  spLook(); SPU.uExpo.value = SPACEFIN.expo; SPU.uDirect.value = SPACEFIN.ok ? 0 : 1; if (SPX.px) SPX.px.value = Math.max(1, renderer.getDrawingBufferSize(_spS).y / 900);
  if (SPACEFIN.ok) { SPACEFIN.render(); return; }
  const tm = renderer.toneMapping, ex = renderer.toneMappingExposure; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = SPACEFIN.expo; renderer.render(scene, camera); renderer.toneMapping = tm; renderer.toneMappingExposure = ex;
}
const _spS = new THREE.Vector2();
