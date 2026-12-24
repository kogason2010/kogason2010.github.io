/* js/campus/finish.js — How a frame of the campus gets to the screen. On High and Medium graphics it's drawn into an
   off-screen image with more range than a screen has, then finished: on High the distance goes a little out of focus, the
   brightest things glow, and the picture gets the campus's film curve and colours (LOOK_GLSL in js/core/scene.js). Light
   graphics and older browsers get the same colours straight from the materials, without the extra passes.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LENS = {
  ok: !LIGHT && renderer.capabilities.isWebGL2 && !!renderer.getContext().getExtension("EXT_color_buffer_float"),
  blur: QUALITY === "high",   // the soft distance (turned off for the visit if frames run long: atmosphere.js)
  ao: QUALITY === "high" && POST.ok,   // soft shade where things meet: under eaves, in window reveals, at the foot of walls and shrubs (js/core/post.js; it goes with the soft distance)
  maxBlur: 5, range: 62,      // how soft, in pixels on a 900-pixel-high view, and over how many metres it builds up
};
if (LENS.ok) {
  const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const main = LENS.target = new THREE.WebGLMultisampleRenderTarget(4, 4, o);
  main.samples = Math.min(QUALITY === "high" && (window.devicePixelRatio || 1) < 1.75 ? 4 : 2, renderer.capabilities.maxSamples || 4); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const soft = new THREE.WebGLRenderTarget(4, 4, o), glowA = new THREE.WebGLRenderTarget(4, 4, o), glowB = new THREE.WebGLRenderTarget(4, 4, o);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  // the distance, blurred, at half the size: a disc of samples whose size grows with depth. Things in front stay sharp and
  // don't smear into it; just inside their edges it holds what's behind them, so nothing of them leaks out when it's enlarged
  const DEPTH_GLSL = `uniform sampler2D tD; uniform float uNear, uFar, uFocus, uRange, uMax, uSky;
    float soft(vec2 u) { float d = texture2D(tD, u).x, z = (uNear * uFar) / (uFar - (uFar - uNear) * d); if (d >= 1.0) return uSky * uMax;   // (at night the sky stays sharp, for the stars)
      return clamp((z - uFocus) / uRange, 0.0, 1.0) * uMax; }`;
  const lens = { tD: { value: main.depthTexture }, uNear: { value: 0.1 }, uFar: { value: 100 }, uFocus: { value: 12 }, uRange: { value: 60 }, uMax: { value: 5 }, uSky: { value: 1 } };
  const blurFar = pass(`
    uniform sampler2D tC; uniform vec2 uPx; varying vec2 vUv; ${DEPTH_GLSL}
    void main() {
      vec3 here = min(texture2D(tC, vUv).rgb, vec3(12.0)); float r = soft(vUv), w = 1.0; vec3 s = here;
      if (r < 0.6) {
        vec2 q = uPx * 3.0; if (max(max(soft(vUv + q), soft(vUv - q)), max(soft(vUv + vec2(q.x, -q.y)), soft(vUv + vec2(-q.x, q.y)))) < 0.6) { gl_FragColor = vec4(here, 1.0); return; }
        r = 4.0; w = 0.02; s *= w;
      }
      for (int i = 1; i < 22; i++) {
        float a = float(i) * 2.39996, k = sqrt(float(i) / 22.0) * r; vec2 u = vUv + vec2(cos(a), sin(a)) * k * uPx;
        vec3 t = min(texture2D(tC, u).rgb, vec3(12.0)); float z = soft(u), g = (w < 0.5 ? step(0.6, z) : smoothstep(k - 1.5, k + 0.5, z + 0.01)) * (1.0 + 1.2 * smoothstep(1.0, 4.0, max(t.r, max(t.g, t.b)))); s += t * g; w += g;
      }
      gl_FragColor = vec4(s / w, 1.0);
    }`, { tC: { value: main.texture }, uPx: { value: new THREE.Vector2() }, ...lens });
  // what's brighter than uCut, spread wide (once across, once down, at a quarter of the size)
  const spread = pass(`
    uniform sampler2D tC; uniform vec2 uDir; uniform float uCut; varying vec2 vUv;
    void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -9; i <= 9; i++) { float k = exp(-float(i * i) / 34.0); s += max(min(texture2D(tC, vUv + uDir * float(i)).rgb, vec3(8.0)) - uCut, 0.0) * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }`,
    { tC: { value: null }, uDir: { value: new THREE.Vector2() }, uCut: { value: 0 } });
  const last = pass(`uniform sampler2D tC, tGlow, tSoft, tAO; uniform float uExposure, uGlow, uAO; uniform bool uBlur; varying vec2 vUv; ${DEPTH_GLSL} ${LOOK_GLSL}
    void main() {
      vec4 t = texture2D(tC, vUv); vec3 c = t.rgb;
      if (uAO > 0.0) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(1.0, texture2D(tAO, vUv).r, uAO * t.a * (1.0 - 0.5 * smoothstep(0.25, 1.1, l))); }   // (less where the sun shines straight on it; alpha says how much: none on the lawn, a little on leaves, where it would only speckle)
      if (uBlur) { float r = soft(vUv); if (r > 0.4) c = mix(c, texture2D(tSoft, vUv).rgb, smoothstep(0.4, 1.7, r)); }
      gl_FragColor = vec4(lookFinish(c + texture2D(tGlow, vUv).rgb * uGlow, uExposure), 1.0); }`,
    { tC: { value: main.texture }, tSoft: { value: soft.texture }, uBlur: { value: false }, tAO: { value: null }, uAO: { value: 0 }, ...lens, tGlow: { value: glowB.texture }, uExposure: { value: LOOK_DAY }, uGlow: { value: 0.5 } });
  const size = new THREE.Vector2(), fit = (t, w, h) => { if (t.width !== w || t.height !== h) t.setSize(w, h); }, draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(sc, cam); };
  LENS.render = function () {
    renderer.getDrawingBufferSize(size); const W = size.x, H = size.y, w4 = Math.max(1, W >> 2), h4 = Math.max(1, H >> 2), blur = LENS.blur && DRV.y < 6;   // (up in the air you want to see the view)
    fit(main, W, H); if (blur) fit(soft, W >> 1, H >> 1); fit(glowA, w4, h4); fit(glowB, w4, h4);
    renderer.info.autoReset = false; renderer.info.reset();
    renderer.setRenderTarget(main); renderer.render(scene, camera);
    if (blur) {
      const u = lens; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uFocus.value = CAM.dist + 9 + DRV.y * 4; u.uRange.value = LENS.range; u.uSky.value = FX.night ? 0 : 1; u.uMax.value = LENS.maxBlur * H / 900; blurFar.uniforms.uPx.value.set(1 / W, 1 / H);
      draw(blurFar, soft);
    }
    const shade = LENS.ao && DRV.y < 12; if (shade) last.uniforms.tAO.value = POST.occlusion(main.depthTexture, W, H, 0.85, 46);
    spread.uniforms.tC.value = main.texture; spread.uniforms.uCut.value = 0.9; spread.uniforms.uDir.value.set(5.4 / W, 0); draw(spread, glowA);
    spread.uniforms.tC.value = glowA.texture; spread.uniforms.uCut.value = 0; spread.uniforms.uDir.value.set(0, 5.4 / H); draw(spread, glowB);
    last.uniforms.uBlur.value = blur; last.uniforms.uAO.value = shade ? 0.8 : 0; last.uniforms.uExposure.value = FX.night ? LOOK_NIGHT : LOOK_DAY; last.uniforms.uGlow.value = FX.night ? 0.8 : 0.5;
    draw(last, null);
    renderer.info.autoReset = true;
  };
}
// draw the campus (js/main.js, once a frame while you're outside)
function drawCampus() {
  FX.skyDome.material.uniforms.uDirect.value = LENS.ok ? 0 : 1;
  renderer.toneMappingExposure = LENS.ok ? 0.56 : FX.night ? -1.56 : -0.56;   // (below zero: the materials finish the colours themselves, js/core/scene.js)
  if (LENS.ok) LENS.render(); else renderer.render(scene, camera);
}
