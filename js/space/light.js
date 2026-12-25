/* js/space/light.js — How the station, the rocks and the robot are lit: by the Sun, which reddens and goes out as the Earth
   gets in its way, and by the Earth itself, a great blue-white lamp underneath by day. Polished things reflect both.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const SPL = { uShine: { value: new THREE.Color() }, uLimb: { value: new THREE.Color() }, uSunDir: { value: ORB.sun }, uLamps: { value: 0 }, uMoonDir: { value: ORB.moon }, uMoonC: { value: new THREE.Color() }, uFloods: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 0)) } };
const SPL_GLSL = `
uniform vec3 uShine, uLimb, uSunDir; uniform float uLamps; uniform vec4 uFloods[5]; uniform vec3 uMoonDir, uMoonC;
vec3 spAround(vec3 d, float rough) {   // what there is to see in direction d: the Earth's disc below, the bright edge of its air, and next to nothing above
  float c = -d.y, w = 0.02 + rough * 0.8, in_ = smoothstep(0.388 - w, 0.388 + w, c); vec2 s = uSunDir.xz / max(0.2, length(uSunDir.xz)); float side = 0.75 + 0.5 * dot(d.xz, s);
  float q = (c - 0.375) / (0.035 + rough * 0.7); return uShine * in_ * side + uLimb * exp(-q * q) * 0.05 / (0.05 + rough) * (0.4 + max(0.0, 1.2 * dot(d.xz, s))) + vec3(0.004, 0.005, 0.008); }`;
function spLit(m, o) {
  if (!m || !m.isMeshStandardMaterial || m.userData.space) return m; m.userData.space = true; o = o || {}; const was = m.onBeforeCompile, own = m.hasOwnProperty("onBeforeCompile") ? String(was).length : 0;
  m.onBeforeCompile = (s, r) => {
    if (own) was.call(m, s, r); Object.assign(s.uniforms, SPL, o.uniforms || {});
    if (o.vertex) s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + o.vertex[0]).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + o.vertex[1]);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + SPL_GLSL + (o.head || "")).replace("#include <lights_fragment_maps>", `{
      vec3 N = inverseTransformDirection( geometry.normal, viewMatrix ), V = inverseTransformDirection( geometry.viewDir, viewMatrix ); float below = 0.5 - 0.5 * N.y;
      irradiance += PI * ( uShine * pow( below, 1.3 ) * 0.85 + vec3( 0.006, 0.007, 0.010 ) + uMoonC * max( 0.0, dot( N, uMoonDir ) ) ); radiance += spAround( reflect( - V, N ), material.specularRoughness );
      if ( uLamps > 0.0 ) { vec3 P = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz; for ( int i = 0; i < 5; i ++ ) { vec3 l = uFloods[ i ].xyz - P; float d = dot( l, l ); irradiance += PI * uFloods[ i ].w * uLamps * vec3( 1.0, 0.80, 0.56 ) * 5.5 * max( 0.0, 0.15 + 0.85 * dot( N, l ) / sqrt( d ) ) / ( d + 5.0 ); } } }`);
    if (o.main) s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + o.main);
  };
  m.customProgramCacheKey = () => "space" + own + (o.key || ""); m.needsUpdate = true; return m;
}
// each frame: the Sun's light here, and the Earth's
SPX.sunNow = new THREE.Color(1, 1, 1);
function spaceLight(dt, now) {
  orbSunlight(SPX.sunNow); const lit = ORB.lit; sun.color.setRGB(1, 0.955, 0.90).multiply(SPX.sunNow); sun.intensity = SP_E0 / Math.PI * (lit > 0.002 ? 1 : 0);
  const e = Math.max(0, ORB.sun.y + 0.10) / 1.1; SPL.uShine.value.setRGB(0.40, 0.52, 0.70).multiplyScalar(SP_E0 / Math.PI * 0.62 * e); const d = THREE.MathUtils.smoothstep(ORB.sun.y, -0.48, -0.1); SPL.uLimb.value.setRGB(0.55, 0.62, 0.9).lerp(_oc.setRGB(1, 0.45, 0.18), 1 - THREE.MathUtils.smoothstep(ORB.sun.y, -0.35, 0.05)).multiplyScalar(d * 0.9);
  SPL.uLamps.value = 1 - THREE.MathUtils.smoothstep(ORB.sun.y, -0.40, -0.05); SPU.uDay.value = ORB.day;
  const full = 0.5 - 0.5 * ORB.sun.dot(ORB.moon); SPL.uMoonC.value.setRGB(0.62, 0.76, 1).multiplyScalar(0.10 * full * full * THREE.MathUtils.smoothstep(ORB.moon.y, -0.42, -0.36) * (1 - lit));   // moonlight: a great deal more than there really is, or you'd not see it
  let want = THREE.MathUtils.lerp(THREE.MathUtils.lerp(2.3, 0.62, Math.sqrt(lit)), 0.47, THREE.MathUtils.smoothstep(ORB.sun.y, -0.46, 0.10));   // (the ground goes dark a good while before the station does: that high up, you see the Sun round the edge)
  if (typeof ABD !== "undefined" && ABD.on) want = 0.62 + 0.9 * (1 - Math.min(1, CAB.dim)) * 0.6;   // (indoors, by the lamps)
  SPACEFIN.expo += (want - SPACEFIN.expo) * (now ? 1 : 1 - Math.exp(-dt * 0.9));
  const near = ORB.lat, tilt = Math.abs(near); EAR.aurora.value = tilt > 34 && ORB.sun.y < 0.25 ? 1 - 0.85 * THREE.MathUtils.smoothstep(ORB.sun.y, -0.1, 0.25) : 0;
  // by day, and while the Sun's in the sky, the stars all but go: the eye (or the camera) has closed down
  SPU.uSkyGain.value = 0.50 * (1 - 0.72 * lit) * (1 - 0.45 * ORB.day); SPU.uStarGain.value = 34 * (1 - 0.55 * lit) * (1 - 0.45 * ORB.day);
}
