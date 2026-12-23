/* js/campus/finish.js — How a frame of the campus gets to the screen. On High and Medium graphics it's drawn into an
   off-screen image with more range than a screen has, then finished: on High the distance goes a little out of focus, the
   brightest things glow, and the picture gets the campus's film curve and colours (LOOK_GLSL in js/core/scene.js). Light
   graphics and older browsers get the same colours straight from the materials, without the extra passes.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LENS = {
  ok: !LIGHT && renderer.capabilities.isWebGL2 && !!renderer.getContext().getExtension("EXT_color_buffer_float"),
  blur: QUALITY === "high",   // the soft distance (turned off for the visit if frames run long: atmosphere.js)
  maxBlur: 5, range: 62,      // how soft, in pixels on a 900-pixel-high view, and over how many metres it builds up
};
if (LENS.ok) {
  const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const main = LENS.target = new THREE.WebGLMultisampleRenderTarget(4, 4, o);
  main.samples = Math.min(QUALITY === "high" && (window.devicePixelRatio || 1) < 1.75 ? 4 : 2, renderer.capabilities.maxSamples || 4); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const soft = new THREE.WebGLRenderTarget(4, 4, o), glowA = new THREE.WebGLRenderTarget(4, 4, o), glowB = new THREE.WebGLRenderTarget(4, 4, o);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  // the distance, blurred: a disc of samples whose size grows with depth. Things in front stay sharp and don't smear into it
  const blurFar = pass(`
    uniform sampler2D tC, tD; uniform float uNear, uFar, uFocus, uRange, uMax, uSky; uniform vec2 uPx; varying vec2 vUv;
    float size(vec2 u) { float d = texture2D(tD, u).x, z = (uNear * uFar) / (uFar - (uFar - uNear) * d); if (d >= 1.0) return uSky * uMax;   // (at night the sky stays sharp, for the stars)
      return clamp((z - uFocus) / uRange, 0.0, 1.0) * uMax; }
    void main() {
      vec3 here = texture2D(tC, vUv).rgb; float r = size(vUv);
      if (r < 0.6) { gl_FragColor = vec4(here, 1.0); return; }
      vec3 s = min(here, vec3(12.0)); float w = 1.0;
      for (int i = 1; i < 36; i++) {
        float a = float(i) * 2.39996, k = sqrt(float(i) / 36.0) * r; vec2 u = vUv + vec2(cos(a), sin(a)) * k * uPx;
        vec3 t = min(texture2D(tC, u).rgb, vec3(12.0)); float g = smoothstep(k - 1.5, k + 0.5, size(u) + 0.01) * (1.0 + 1.2 * smoothstep(1.0, 4.0, max(t.r, max(t.g, t.b)))); s += t * g; w += g;
      }
      gl_FragColor = vec4(s / w, 1.0);
    }`, { tC: { value: main.texture }, tD: { value: main.depthTexture }, uNear: { value: 0.1 }, uFar: { value: 100 }, uFocus: { value: 12 }, uRange: { value: 60 }, uMax: { value: 5 }, uSky: { value: 1 }, uPx: { value: new THREE.Vector2() } });
  // what's brighter than uCut, spread wide (once across, once down, at a quarter of the size)
  const spread = pass(`
    uniform sampler2D tC; uniform vec2 uDir; uniform float uCut; varying vec2 vUv;
    void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -9; i <= 9; i++) { float k = exp(-float(i * i) / 34.0); s += max(min(texture2D(tC, vUv + uDir * float(i)).rgb, vec3(8.0)) - uCut, 0.0) * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }`,
    { tC: { value: null }, uDir: { value: new THREE.Vector2() }, uCut: { value: 0 } });
  const last = pass(`uniform sampler2D tC, tGlow; uniform float uExposure, uGlow; varying vec2 vUv; ${LOOK_GLSL}
    void main() { gl_FragColor = vec4(lookFinish(texture2D(tC, vUv).rgb + texture2D(tGlow, vUv).rgb * uGlow, uExposure), 1.0); }`,
    { tC: { value: null }, tGlow: { value: glowB.texture }, uExposure: { value: LOOK_DAY }, uGlow: { value: 0.5 } });
  const size = new THREE.Vector2(), fit = (t, w, h) => { if (t.width !== w || t.height !== h) t.setSize(w, h); }, draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(sc, cam); };
  LENS.render = function () {
    renderer.getDrawingBufferSize(size); const W = size.x, H = size.y, w4 = Math.max(1, W >> 2), h4 = Math.max(1, H >> 2), blur = LENS.blur && DRV.y < 6;   // (up in the air you want to see the view)
    fit(main, W, H); if (blur) fit(soft, W, H); fit(glowA, w4, h4); fit(glowB, w4, h4);
    renderer.info.autoReset = false; renderer.info.reset();
    renderer.setRenderTarget(main); renderer.render(scene, camera);
    if (blur) {
      const u = blurFar.uniforms; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uFocus.value = CAM.dist + 9 + DRV.y * 4; u.uRange.value = LENS.range; u.uSky.value = FX.night ? 0 : 1; u.uMax.value = LENS.maxBlur * H / 900; u.uPx.value.set(1 / W, 1 / H);
      draw(blurFar, soft);
    }
    spread.uniforms.tC.value = main.texture; spread.uniforms.uCut.value = 0.9; spread.uniforms.uDir.value.set(5.4 / W, 0); draw(spread, glowA);
    spread.uniforms.tC.value = glowA.texture; spread.uniforms.uCut.value = 0; spread.uniforms.uDir.value.set(0, 5.4 / H); draw(spread, glowB);
    last.uniforms.tC.value = blur ? soft.texture : main.texture; last.uniforms.uExposure.value = FX.night ? LOOK_NIGHT : LOOK_DAY; last.uniforms.uGlow.value = FX.night ? 0.8 : 0.5;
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
