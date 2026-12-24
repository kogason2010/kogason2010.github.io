/* js/library/finish.js — How a frame of the library gets to the screen on High and Medium graphics. The room is drawn with
   all the range of its light, from the shade under a desk to the sky in a window. Then the sunbeams are added: for every
   pixel the line of sight is followed through the air, and each step of it that the sun reaches (by its shadow map) glows a
   little, so the beams have the windows' bars in them and a robot flying through one casts a shadow down it. Then the soft
   shade in corners (js/core/post.js), a glow round what's bright, and the film curve the campus has (js/core/scene.js).
   On High the polished floor also reflects the room, which is drawn a second time, upside down, every other frame.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LIBFIN = { ok: LIB_ON && !LIGHT && POST.ok && !!renderer.getContext().getExtension("EXT_color_buffer_float"), beams: true, mirror: QUALITY === "high", target: null, at: 0 };
if (LIBFIN.ok) {
  const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, rt = () => new THREE.WebGLRenderTarget(4, 4, o);
  const main = LIBFIN.target = new THREE.WebGLMultisampleRenderTarget(4, 4, o); main.samples = Math.min(QUALITY === "high" && (window.devicePixelRatio || 1) < 1.75 ? 4 : 2, renderer.capabilities.maxSamples || 4); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const airA = rt(), airB = rt(), g4a = rt(), g4b = rt(), g16a = rt(), g16b = rt(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const pass = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false }), val = v => ({ value: v });
  const steps = QUALITY === "high" ? 34 : 18;
  const beams = pass(`
    precision highp sampler2DShadow; uniform sampler2DShadow tSun; uniform sampler2D tD, uNoise; uniform mat4 uSunM, uInv; uniform vec3 uCam, uTo; uniform float uTime; varying vec2 vUv;
    void main() {
      float z = texture2D(tD, vUv).x; vec4 e = uInv * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0); vec3 d = e.xyz / e.w - uCam; float far = min(length(d), 38.0); d = normalize(d);
      float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum = 0.0, dt = far / float(${steps});
      for (int i = 0; i < ${steps}; i ++) { vec3 p = uCam + d * (float(i) + j) * dt; vec4 s = uSunM * vec4(p, 1.0); if (dot(p.xz, p.xz) > 262.0) continue; float a = texture2D(uNoise, p.xz * 0.045 + vec2(uTime * 0.0022, p.y * 0.031)).r, b = texture2D(uNoise, p.zy * 0.11 - vec2(0.0, uTime * 0.004)).g; sum += texture(tSun, vec3(s.xy, s.z - 0.0008)) * (0.35 + 1.5 * a * b * 2.0); }
      float c = dot(d, uTo), phase = 0.55 + 0.75 * pow(max(c, 0.0), 4.0) + 0.25 * c * c; gl_FragColor = vec4(vec3(sum * dt * phase), 1.0);
    }`, { tSun: val(null), tD: val(main.depthTexture), uNoise: LIB_NOISE, uSunM: val(null), uInv: val(new THREE.Matrix4()), uCam: val(new THREE.Vector3()), uTo: val(new THREE.Vector3()), uTime: val(0) });
  // smoothed along x, then y, but not across the edge of something nearer
  const smooth_ = pass(`uniform sampler2D tC, tD; uniform vec2 uDir; uniform float uNear, uFar; varying vec2 vUv; float Z(float d) { return (uNear * uFar) / (uFar - (uFar - uNear) * d); }
    void main() { float z = Z(texture2D(tD, vUv).x), s = 0.0, w = 0.0; for (int i = -5; i <= 5; i ++) { vec2 u = vUv + uDir * float(i); float k = exp(-float(i * i) / 14.0) * exp(-abs(Z(texture2D(tD, u).x) - z) / (0.06 * z)); s += texture2D(tC, u).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.0); }`, { tC: val(null), tD: val(main.depthTexture), uDir: val(new THREE.Vector2()), uNear: val(0.1), uFar: val(100) });
  const spread = pass(`uniform sampler2D tC; uniform vec2 uDir; uniform float uCut; varying vec2 vUv;
    void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -8; i <= 8; i ++) { float k = exp(-float(i * i) / 26.0); vec3 c = min(texture2D(tC, vUv + uDir * float(i)).rgb, vec3(9.0)); float l = max(c.r, max(c.g, c.b)); s += c * max(0.0, l - uCut) / max(l, 1e-3) * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }`, { tC: val(null), uDir: val(new THREE.Vector2()), uCut: val(0) });
  const last = pass(`uniform sampler2D tC, tAO, tAir, tG1, tG2, tD; uniform vec2 uPx; uniform float uNear, uFar; uniform vec3 uSunC; uniform float uExposure, uAO, uAir; varying vec2 vUv; ${LOOK_GLSL}
    float Z(vec2 u) { return (uNear * uFar) / (uFar - (uFar - uNear) * texture2D(tD, u).x); }
    // the beams were drawn at half size: take them from whichever neighbours are as far off as this pixel is
    float air() { float z = Z(vUv), s = 0.0, w = 1e-4; for (int i = 0; i < 5; i ++) { vec2 o = i == 0 ? vec2(0.0) : i == 1 ? vec2(1.5, 0.5) : i == 2 ? vec2(-0.5, 1.5) : i == 3 ? vec2(-1.5, -0.5) : vec2(0.5, -1.5), u = vUv + o * uPx; float k = exp(-abs(Z(u) - z) / (0.04 * z)) + 1e-3; s += texture2D(tAir, u).r * k; w += k; } return s / w; }
    void main() {
      vec3 c = texture2D(tC, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); if (uAO > 0.0) c *= mix(vec3(1.0), pow(vec3(texture2D(tAO, vUv).r), vec3(0.88, 1.0, 1.12)), uAO * (1.0 - 0.6 * smoothstep(0.5, 2.0, l)));
      c += (uAir > 0.0 ? uSunC * air() * uAir : vec3(0.0)) + texture2D(tG1, vUv).rgb * 0.16 + texture2D(tG2, vUv).rgb * 0.13; vec2 v = vUv - 0.5; c *= 1.0 - 0.42 * dot(v, v);
      c = lookFinish(c, uExposure); c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; gl_FragColor = vec4(c, 1.0);
    }`, { tC: val(main.texture), tAO: val(null), tAir: val(airA.texture), tD: val(main.depthTexture), uPx: val(new THREE.Vector2()), uNear: val(0.1), uFar: val(100), tG1: val(g4b.texture), tG2: val(g16b.texture), uSunC: val(new THREE.Color()), uExposure: val(1), uAO: val(0.9), uAir: val(0.012) });
  // dust turning over in the beams: each speck shows only while the sun is on it
  {
    const n = QUALITY === "high" ? 1500 : 600, R = seeded(404), P = new Float32Array(n * 3), K = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const r = Math.sqrt(R()) * 13.2, a = R() * 6.2832; P.set([Math.cos(a) * r, 0.4 + R() * 13, Math.sin(a) * r], i * 3); K.set([R(), R()], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aK", new THREE.BufferAttribute(K, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { tSun: beams.uniforms.tSun, uSunM: beams.uniforms.uSunM, uTime: beams.uniforms.uTime, uTo: beams.uniforms.uTo, uC: last.uniforms.uSunC, uH: val(800) },
      vertexShader: `precision highp sampler2DShadow; uniform sampler2DShadow tSun; uniform mat4 uSunM; uniform float uTime, uH; uniform vec3 uTo; attribute vec2 aK; varying float vL;
        void main() { float t = uTime * (0.05 + 0.05 * aK.x) + aK.y * 40.0; vec3 p = position + vec3(sin(t * 1.3 + aK.x * 9.0), sin(t) * 0.8 + sin(t * 2.3) * 0.2, cos(t * 1.1 + aK.y * 7.0)) * 0.55; vec4 s = uSunM * vec4(p, 1.0), v = viewMatrix * vec4(p, 1.0); float c = max(0.0, dot(normalize(p - cameraPosition), uTo));
          vL = texture(tSun, vec3(s.xy, s.z - 0.0008)) * (0.35 + 0.65 * pow(max(0.0, sin(uTime * (0.4 + aK.x) + aK.y * 30.0)), 3.0)) * (0.5 + 1.6 * c * c * c) * smoothstep(0.4, 1.4, -v.z); float px = uH * (0.0035 + 0.004 * aK.x) / max(0.3, -v.z); vL *= min(1.0, px * px * 0.45); gl_PointSize = max(1.5, px * 1.6); gl_Position = vL > 0.004 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: "uniform vec3 uC; varying float vL; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; gl_FragColor = vec4(uC * vL * 0.22 * exp(-3.0 * dot(q, q)), 1.0); }" });
    const dust = LIBFIN.dust = new THREE.Points(g, m); dust.frustumCulled = false; dust.visible = false; dust.renderOrder = 5;
  }
  const size = new THREE.Vector2(), fit = (t, w, h) => { w = Math.max(1, w | 0); h = Math.max(1, h | 0); if (t.width !== w || t.height !== h) t.setSize(w, h); }, draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(sc, cam); };
  LIBFIN.render = function () {
    renderer.getDrawingBufferSize(size); const W = size.x, H = size.y, tm = renderer.toneMapping, mu = spread.uniforms; fit(main, W, H); renderer.info.autoReset = false; renderer.info.reset();
    renderer.toneMapping = THREE.NoToneMapping; if (LIBFIN.mirror && !POST.off) { if (LIBFIN.at++ % 2 === 0 || !LBU.uMirror.value) libMirror(W, H); } else LBU.uMirror.value = 0;
    const rich = !POST.off, D = LIBFIN.dust; if (!D.parent) library.add(D); if (D.visible = rich && !!sun.shadow.map) { const u = beams.uniforms; u.tSun.value = sun.shadow.map.texture; u.uSunM.value = sun.shadow.matrix; u.uTo.value.copy(LIBFX.sunFrom); u.uTime.value = performance.now() / 1000; last.uniforms.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity); D.material.uniforms.uH.value = H; }
    renderer.setRenderTarget(main); renderer.render(scene, camera); D.visible = false; renderer.toneMapping = tm;
    if (rich) last.uniforms.tAO.value = POST.occlusion(main.depthTexture, W, H, 0.7, 44); last.uniforms.uAO.value = rich ? 0.7 : 0;
    const air = LIBFIN.beams && rich; if (air) {
      fit(airA, W >> 1, H >> 1); fit(airB, W >> 1, H >> 1); const u = beams.uniforms; u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uCam.value.setFromMatrixPosition(camera.matrixWorld); draw(beams, airA);
      const v = smooth_.uniforms; v.uNear.value = camera.near; v.uFar.value = camera.far; v.tC.value = airA.texture; v.uDir.value.set(2 / W, 0); draw(smooth_, airB); v.tC.value = airB.texture; v.uDir.value.set(0, 2 / H); draw(smooth_, airA);
    } last.uniforms.uAir.value = air ? LIBFIN.air || 0.0085 : 0;
    fit(g4a, W >> 2, H >> 2); fit(g4b, W >> 2, H >> 2); fit(g16a, W >> 4, H >> 4); fit(g16b, W >> 4, H >> 4);
    mu.tC.value = main.texture; mu.uCut.value = 1.1; mu.uDir.value.set(4 / W, 0); draw(spread, g4a); mu.tC.value = g4a.texture; mu.uCut.value = 0; mu.uDir.value.set(0, 4 / H); draw(spread, g4b); mu.tC.value = g4b.texture; mu.uDir.value.set(16 / W, 0); draw(spread, g16a); mu.tC.value = g16a.texture; mu.uDir.value.set(0, 16 / H); draw(spread, g16b);
    last.uniforms.uExposure.value = libExposure(); last.uniforms.uPx.value.set(1 / W, 1 / H); last.uniforms.uNear.value = camera.near; last.uniforms.uFar.value = camera.far; draw(last, null); renderer.info.autoReset = true;
  };
  // the room, upside down below the floor (as the lab's own floor does it: js/lab/light.js)
  const M = { rt: null, cam: new THREE.PerspectiveCamera() };
  function libMirror(W, H) {
    const w = Math.max(2, W >> 1), h = Math.max(2, H >> 1); if (!M.rt) { M.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }); LBU.uMirrorTex.value = M.rt.texture; } fit(M.rt, w, h);
    const c = M.cam, Y = 0.002, m = camera.matrixWorld.elements, p = new THREE.Vector3(m[12], 2 * Y - m[13], m[14]), f = new THREE.Vector3(-m[8], m[9], -m[10]); c.up.set(-m[4], m[5], -m[6]); c.position.copy(p); c.lookAt(p.clone().add(f)); c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix);
    LBU.uMirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, Y, 0)).applyMatrix4(c.matrixWorldInverse), v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), P = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(v.x) + P[8]) / P[0], (Math.sign(v.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); v.multiplyScalar(2 / v.dot(q)); P[2] = v.x; P[6] = v.y; P[10] = v.z + 1 - 0.003; P[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const T = renderer.getRenderTarget(), A = renderer.shadowMap.autoUpdate; LIBFX.floor.visible = false; LBU.uMirror.value = 0; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(M.rt); renderer.render(scene, c); renderer.setRenderTarget(T); renderer.shadowMap.autoUpdate = A; LIBFX.floor.visible = true; LBU.uMirror.value = 1;
  }
}
const libExposure = () => { const k = Math.max(0, libNight); return LIB_DAY.expo + (LIB_NIGHT.expo - LIB_DAY.expo) * k; };
// Without the finishing passes (Light graphics) the materials do the film curve themselves
function drawLibrary() {
  libCrowds(); if (LIBFIN.ok) { LIBFIN.render(); return; }
  const tm = renderer.toneMapping, ex = renderer.toneMappingExposure; renderer.toneMapping = LIB_ON ? THREE.CustomToneMapping : tm; if (LIB_ON) renderer.toneMappingExposure = libExposure(); renderer.render(scene, camera); renderer.toneMapping = tm; renderer.toneMappingExposure = ex;
}
