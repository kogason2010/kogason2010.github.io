/* js/campus/atmosphere.js — Day/night lighting outside, per-frame effects (wind, water, fountain, wildlife), tree culling and adaptive resolution.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// light the campus for day or night
const LAB_HEMI = { sky: hemi.color.clone(), ground: hemi.groundColor.clone() };
function applyWorldNight(nightOn) {
  FX.night = nightOn; shadeView(); followSun(true);
  scene.environment = nightOn ? FX.envNight : FX.envDay;
  scene.fog.color.setHex(nightOn ? 0x4a4a78 : 0xd8b498); scene.fog.density = nightOn ? 0.006 : 0.0042;
  hemi.color.setHex(nightOn ? 0x5a6cc8 : 0x8fa6d8); hemi.groundColor.setHex(nightOn ? 0x3a2a2a : 0x4a3f2c); hemi.intensity = nightOn ? 1.5 : 0.95;
  sun.color.setHex(nightOn ? 0x8ea2ff : 0xff9038); sun.intensity = nightOn ? 0.9 : 4.0; fill.intensity = 0;   // golden hour; after dark, the moon
  FX.leafFill.value.setRGB(...(nightOn ? [0.13, 0.16, 0.24] : [0.36, 0.33, 0.18]));
  STONE.lamp.value.setRGB(...(nightOn ? [5.5, 1.78, 0.33] : [1.3, 0.42, 0.08]));   // the lanterns by the doors
  FX.skyDome.material.uniforms.uNight.value = nightOn ? 1 : 0;
  FX.stars.visible = FX.moon.visible = nightOn; FX.fireflies.visible = nightOn; FX.motes.visible = !nightOn; FX.lampGlow.visible = nightOn; FX.lampPools.visible = nightOn;
  FX.lampLens.emissive.setHex(nightOn ? 0xffd9a0 : 0x000000);
  FX.windowMats.forEach(m => { if (m.userData.glow) m.emissiveIntensity = m.userData.glow[nightOn ? 1 : 0]; else if (m.emissiveMap) { m.emissive.setHex(nightOn ? 0xffd2a0 : 0x000000); m.emissiveIntensity = nightOn ? 1.9 : 0; } else m.emissive.setHex(nightOn ? 0x6b5434 : 0x000000); });
  FX.carLights.forEach(m => m.color.setHex(nightOn ? 0xfff2cc : 0x8a8f8f));
  FX.carLamps[0].emissive.setRGB(...(nightOn ? [5, 3.9, 2.2] : [0, 0, 0])); FX.carLamps[1].emissive.setRGB(...(nightOn ? [1.6, 0.04, 0.03] : [0, 0, 0]));   // on the two that drive about
  headlight.intensity = nightOn ? 2.4 : 0;
  mmEl.style.filter = nightOn ? "brightness(0.62) saturate(0.85)" : "";   // the minimap dims with the campus at night
  if (FX.pond) FX.pond.material.uniforms.sunDirection.value.copy(nightOn ? MOON_DIR : SUN_DIR);
  fountainNight(nightOn); horizonNight(nightOn);
}
function restoreLabLighting() {
  hemi.color.copy(LAB_HEMI.sky); hemi.groundColor.copy(LAB_HEMI.ground); scene.environment = null; renderer.toneMappingExposure = 0.95; setNight(night);
}
// per-frame campus effects
const _frustum = new THREE.Frustum(), _pv = new THREE.Matrix4();
// The sun's shadows cover a patch of campus round where you're looking: r metres each way, in a picture of `size` pixels.
// The still things in it are drawn once and kept (js/core/shadows.js), so it can be wide; it moves on when you near its edge.
const SHADES = { high: { r: 38, size: 3072 }, medium: { r: 28, size: 2048 }, light: { r: 24, size: 1536 } }, SHADE = { ...SHADES[QUALITY], x: 1e9, z: 1e9, night: null };
const _shX = new THREE.Vector3(), _shY = new THREE.Vector3(), _shC = new THREE.Vector3();
function followSun(now) {
  const LD = night ? MOON_DIR : SUN_DIR, f = camera.getWorldDirection(_shC), k = SHADE.r * 0.42 / Math.max(0.2, Math.hypot(f.x, f.z)), x = DRV.x + f.x * k, z = DRV.z + f.z * k;
  if (now || SHADE.night !== night || Math.hypot(x - SHADE.x, z - SHADE.z) > SHADE.r * 0.34) {
    // it moves by whole pixels of itself, so the edges of shadows stay put
    SHADE.night = night; SHADE.x = x; SHADE.z = z; const c = sun.shadow.camera, px = (c.right - c.left) / SHADE.size, py = (c.top - c.bottom) / SHADE.size;
    _shX.set(0, 1, 0).cross(LD).normalize(); _shY.crossVectors(LD, _shX); _shC.set(x, 0, z); const u = _shC.dot(_shX), v = _shC.dot(_shY); _shC.addScaledVector(_shX, Math.round(u / px) * px - u).addScaledVector(_shY, Math.round(v / py) * py - v);
    sun.target.position.copy(_shC); sun.position.copy(_shC).addScaledVector(LD, 70); staleShadows();
  }
}
// what the sun's picture takes in: the ground is seen at a slant, and walls and trees stand up from it
function shadeView() {
  const LD = night ? MOON_DIR : SUN_DIR, up = Math.sqrt(1 - LD.y * LD.y); Object.assign(sun.shadow.camera, { left: -SHADE.r, right: SHADE.r, top: SHADE.r * LD.y + 17 * up, bottom: -SHADE.r * LD.y - 1, near: 1, far: 170 }); sun.shadow.camera.updateProjectionMatrix();
}
// what moves about out here, for the kept shadows: how far each reaches, and how high its middle is
function campusMovers() {
  return [{ o: wbot, r: 0.6, up: 0.1 }, ...FX.bots.map(p => ({ o: p.root, r: 1.5 * p.o.h, up: p.biped ? 0.95 : 1.2 })), ...(CAFE.staff || []).map(p => ({ o: p.root, r: 1.4, up: 0.9 })), ...TRAFFIC.list.map(m => ({ o: m.car, r: 3.1, up: 0.8 })),
    ...FX.ducks.map(o => ({ o, r: 0.5, up: 0.1 })), ...finds.map(f => ({ o: f.g, r: 0.5, up: 0 })), { o: FX.dna, r: 2.6, up: 2.4 }, ...(FX.pole ? [{ o: FX.pole, r: 4.2, up: 0 }] : [])];
}
function cullTrees() {
  camera.updateMatrixWorld(); _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _frustum.setFromProjectionMatrix(_pv);
  const c = _shC.setFromMatrixPosition(camera.matrixWorld), k = renderer.domElement.height * camera.projectionMatrix.elements[5] / 2;
  FX.chunks.forEach(ch => {
    const inView = CULL.off || _frustum.intersectsSphere(ch.sphere); ch.meshes.forEach(m => { m.visible = inView; });
    // further off, where a leaf card is a few pixels across, the trees with half the cards
    if (inView && ch.less) { let d = 1e9; ch.at.forEach(t => { d = Math.min(d, Math.hypot(t[0] - c.x, t[1] - c.z)); }); const px = 0.45 * k / Math.hypot(d, c.y - 4), g = px > (ch.near ? 12 : 13.5) || CULL.off ? ch.full : ch.less; ch.near = g === ch.full; ch.meshes.forEach((m, i) => { m.geometry = g[i]; }); }
  });
}
// (their shadows are always the full trees')
function fullTrees() { FX.chunks.forEach(ch => ch.meshes.forEach((m, i) => { m.geometry = ch.full[i]; })); }
// Keep the frame rate up. When frames run long: first the soft distance and the contact shade go, then the resolution comes down, then the
// lawn thins. The resolution comes back when there's headroom, but not to where it was too slow (PERF.cap). What the
// visitor picked under Graphics is left alone. Light starts lower and may work its way up.
const DPR_MAX = 1.5, dprStart = () => (LIGHT ? 1 : DPR_MAX), PERF = { n: 0, sum: 0, good: 0, last: 0, cap: 9 };
function adaptResolution() {
  const now = performance.now(), ms = PERF.last ? now - PERF.last : 16; PERF.last = now;
  if (ms > 250) return;   // tab was hidden or paused
  PERF.sum += ms; PERF.n++;
  if (PERF.n < 45) return;
  const avg = PERF.sum / PERF.n, pr = renderer.getPixelRatio(), auto = RESOLUTION === "auto", max = Math.min(PERF.cap, pixelRatioFor(DPR_MAX)); PERF.sum = PERF.n = 0;
  if (avg > 24) {
    PERF.good = 0;
    if (!QUALITY_CHOSEN && LENS.ok && LENS.blur) LENS.blur = LENS.ao = false;
    else if (auto && pr > 0.7) { PERF.cap = Math.max(0.7, pr - 0.1); renderer.setPixelRatio(Math.max(0.7, pr - 0.2)); }
    else if (!QUALITY_CHOSEN && LAWN.share > 0.4) thinLawn(LAWN.share - 0.3);
  } else if (auto && avg < 17.5 && pr < max) { if (++PERF.good >= 3) { renderer.setPixelRatio(Math.min(max, pr + 0.1)); PERF.good = 0; } }
  else PERF.good = 0;
}
function updateWorldFx(dt, time) {
  cullTrees(); cullCampus(); cullLawn(); adaptResolution();
  FX.wind.value = time;
  FX.sunV.value.copy(FX.night ? MOON_DIR : SUN_DIR).transformDirection(camera.matrixWorldInverse); FX.sunCol.value.setRGB(...(FX.night ? [0.06, 0.08, 0.14] : [0.95, 0.85, 0.55]));
  FX.grassU.uPush.value.set(DRV.x, DRV.z, (0.42 + 0.9 * Math.min(DRV.y, 1)) * Math.max(0, 1 - DRV.y / 3.5));   // hovering low flattens a wider patch (downwash)
  if (FX.pond) FX.pond.material.uniforms.time.value += dt * 0.45;
  updateFountain(dt, time); updateCampusBots(dt); updateTraffic(dt, time); updateCafe(dt, time); updatePuffs();
  FX.dna.rotation.y += dt * 0.25;
  FX.birds.forEach(g => { const u = g.userData, a = time * u.sp + u.ph; g.position.set(u.cx + Math.cos(a) * u.r, u.y + Math.sin(a * 2.3) * 1.5, u.cz + Math.sin(a) * u.r); g.rotation.y = -a; const f = Math.sin(time * 9 + u.ph) * 0.6; u.l.rotation.z = f; u.rw.rotation.z = -f; });
  FX.butterflies.forEach(g => { const u = g.userData, t = time * u.sp + u.ph; g.position.set(u.cx + Math.sin(t * 1.3) * 1.6, 0.75 + Math.sin(t * 3.1) * 0.25, u.cz + Math.cos(t * 0.9) * 1.6); g.rotation.y = t * 1.3; const f = Math.sin(time * 18 + u.ph) * 1.0; u.a.rotation.y = f; u.b.rotation.y = -f; });
  if (FX.motes.visible) { const mp = FX.motes.geometry.attributes.position, b = FX.motes.userData.base; for (let i = 0; i < mp.count; i++) { const bx = b[i * 3], by = b[i * 3 + 1], bz = b[i * 3 + 2]; mp.setXYZ(i, DRV.x - 15 + ((bx + time * 0.25 - DRV.x + 15) % 30 + 30) % 30, 0.3 + (by + Math.sin(time * 0.5 + i) * 0.3), DRV.z - 15 + ((bz - DRV.z + 15) % 30 + 30) % 30); } mp.needsUpdate = true; }
  if (FX.fireflies.visible) { const fp = FX.fireflies.geometry.attributes.position, fc = FX.fireflies.geometry.attributes.color; FX.flySeeds.forEach(([x, y, z, ph], i) => { fp.setXYZ(i, x + Math.sin(time * 0.4 + ph) * 1.2, y + Math.sin(time * 0.7 + ph * 2) * 0.3, z + Math.cos(time * 0.35 + ph) * 1.2); const b = Math.max(0, Math.sin(time * 1.6 + ph * 3)) ** 3; fc.setXYZ(i, 0.9 * b, 1.0 * b, 0.45 * b); }); fp.needsUpdate = fc.needsUpdate = true; }
}
