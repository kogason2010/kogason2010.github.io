/* js/campus/sky.js — The painted sky and its clouds, the light it casts, stars, the moon, and what lies beyond the hedge.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// The sky you see is painted by a shader: peach at the horizon through pale to deep blue, a glow round the sun, and
// drifting clouds lit from the sun's side; at night, dusk colours under a dark blue. The light things reflect comes from a
// physical sky with the same low sun (THREE.Sky), rendered once for day and once for night.
const SKY_FS = `
  uniform vec3 uSun; uniform float uNight, uTime, uDirect; varying vec3 vP;
  ${LOOK_GLSL}
  float cloudy(vec2 p) { return fb(p) + 0.03; }
  void main() {
    vec3 d = normalize(vP), sun = normalize(uSun); float y = max(d.y, 0.0), s = max(dot(d, sun), 0.0);
    vec2 u = d.xz / (y + 0.16) * 0.9 + uTime * vec2(0.0022, 0.0009), bent = u * 1.1 + cloudy(u * 0.7) * 1.1;
    float w = cloudy(bent), k = smoothstep(0.57, 0.82, w) * smoothstep(0.02, 0.22, y), lit = cloudy(bent + normalize(sun.xz) * 0.16);
    vec3 c;
    if (uNight < 0.5) {
      c = mix(vec3(1.25, 0.86, 0.54), vec3(0.62, 0.74, 0.86), smoothstep(0.0, 0.20, y)); c = mix(c, vec3(0.13, 0.34, 0.74), smoothstep(0.10, 0.75, y));
      c += vec3(1.1, 0.55, 0.22) * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.8);
      c = mix(c, mix(vec3(0.74, 0.60, 0.62), vec3(1.75, 1.30, 0.96), clamp((w - lit) * 5.0 + 0.55, 0.0, 1.0)), k * 0.85);
    } else {
      c = mix(vec3(0.95, 0.42, 0.30), vec3(0.20, 0.17, 0.42), smoothstep(0.0, 0.22, y)); c = mix(c, vec3(0.012, 0.028, 0.11), smoothstep(0.12, 0.7, y));
      c = mix(c, vec3(0.42, 0.22, 0.32) * (1.0 - y), k * 0.5);
    }
    gl_FragColor = vec4(uDirect > 0.5 ? lookFinish(c, uNight < 0.5 ? ${LOOK_DAY.toFixed(2)} : ${LOOK_NIGHT.toFixed(2)}) : c, 1.0);   // (uDirect: no finishing passes to come)
  }`;
function buildSky() {
  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), air = new THREE.Sky(), su = air.material.uniforms; air.scale.setScalar(1400); envScene.add(air);
  su.turbidity.value = 7; su.rayleigh.value = 2.6; su.mieCoefficient.value = 0.006; su.mieDirectionalG.value = 0.86; su.sunPosition.value.copy(SUN_DIR);
  FX.envDay = pm.fromScene(envScene, 0, 1, 3000).texture;
  su.turbidity.value = 2; su.rayleigh.value = 0.6; su.sunPosition.value.setFromSphericalCoords(1, THREE.MathUtils.degToRad(95), THREE.MathUtils.degToRad(118));
  FX.envNight = pm.fromScene(envScene, 0, 1, 3000).texture; pm.dispose();
  for (let i = 0; i < 80; i++) rnd();   // (the clouds used to take these numbers; taking them still keeps every tree where it was)
  { const N = 1600, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * 6.283, y = 0.08 + Math.random() * 0.92, r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 650, y * 650, Math.sin(a) * r * 650], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    FX.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: 0xe8efff, fog: false, transparent: true, opacity: 0.85, depthWrite: false })); FX.stars.visible = false; world.add(FX.stars); }
  FX.skyDome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { uSun: { value: SUN_DIR }, uNight: { value: 0 }, uTime: FX.wind, uDirect: { value: 0 }, uStone: { value: stoneNoise() } },
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: NOISE_GLSL + SKY_FS }));
  FX.skyDome.renderOrder = 9; world.add(FX.skyDome);   // painted last, so only where nothing stands in front of it
  { const mt = ctex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(255,252,236,1)"); r.addColorStop(0.16, "rgba(250,246,226,1)"); r.addColorStop(0.2, "rgba(200,214,255,0.35)"); r.addColorStop(1, "rgba(160,180,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    FX.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, fog: false, depthWrite: false, transparent: true })); FX.moon.position.set(-300, 230, -380); FX.moon.scale.setScalar(110); FX.moon.visible = false; world.add(FX.moon); }
  buildHorizon();
}

/* ---- what lies beyond the hedge: two ranges of mountains, a forest on the hills, a far-off town.
        The far things ignore the fog and are coloured for the haze themselves (FX.horizon; horizonNight swaps day and night).
        Its own random numbers, so the campus keeps its layout. ---- */
function buildHorizon() {
  const R = seeded(1729), H = FX.horizon = { ridges: [], town: null, townDay: null, townNight: null };
  // mountains: a ring of jagged ridge, haze at its foot, its colour at the top (vertex colours, set by horizonNight)
  [[640, 70, 120, 3.1, 0], [530, 35, 75, 5.3, 1]].forEach(([r, base, amp, freq, k]) => {
    const N = 360, pos = [], hgt = [], ix = [];
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const h = base + amp * Math.pow(fbm(ca * freq + 7 + k * 13, 0.5, sa * freq + 3, 5), 1.6) * 1.9;
      pos.push(ca * r, -30, sa * r, ca * r, h, sa * r); hgt.push(0, 1);
      if (i < N) { const v = i * 2; ix.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(pos.length).fill(1), 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: true }));
    m.userData = { hgt, far: !k }; m.renderOrder = -1; world.add(m); H.ridges.push(m);
  });
  // woods on the hills: lumpy dark crowns in clusters with clearings; the fog softens them with distance
  { const crown = new THREE.IcosahedronGeometry(3.6, 1), cp = crown.attributes.position, d = new THREE.Vector3();
    for (let i = 0; i < cp.count; i++) { d.set(cp.getX(i), cp.getY(i), cp.getZ(i)).normalize(); const k = 0.78 + fbm(d.x * 2.2 + 5, d.y * 2.2, d.z * 2.2, 3) * 0.5; cp.setXYZ(i, d.x * 3.6 * k, d.y * 3.6 * k * 0.8 + 4.2, d.z * 3.6 * k); }
    crown.computeVertexNormals();
    const im = new THREE.InstancedMesh(crown, new THREE.MeshLambertMaterial({ color: 0xffffff }), LIGHT ? 300 : 700), q = new THREE.Quaternion(), c = new THREE.Color();
    for (let i = 0; i < im.count; i++) {
      let x, z; do { const a = R() * Math.PI * 2, rr = 215 + Math.pow(R(), 0.7) * 170; x = Math.cos(a) * rr; z = Math.sin(a) * rr; } while (fbm(x * 0.012, 9, z * 0.012, 2) < 0.42);   // woods, with clearings
      const s = 0.9 + R() * 0.8; tmp.compose(V(x, hillH(x, z) - 1.2, z), q.setFromAxisAngle(UP, R() * 6.283), V(s * (0.9 + R() * 0.3), s * (0.8 + R() * 0.5), s)); im.setMatrixAt(i, tmp);
      const v = 0.6 + R() * 0.35; im.setColorAt(i, c.setRGB(0.07 * v, 0.15 * v, 0.05 * v));
    }
    im.receiveShadow = false; world.add(im);
  }
  // a small town far off past the library side, under the mountains: hazy by day, windows lit at night
  { const win = lit => ctex(128, 256, (g, w, h) => {
      g.fillStyle = lit ? "#665b84" : "#cdb09c"; g.fillRect(0, 0, w, h);
      for (let y = 8; y < h - 6; y += 14) for (let x = 6; x < w - 6; x += 12) { if (lit && R() < 0.55) continue; g.fillStyle = lit ? (R() < 0.7 ? "#ffd9a0" : "#dfe8ff") : "#b99a8a"; g.fillRect(x, y, 6, 8); }
    });
    H.townDay = new THREE.MeshBasicMaterial({ map: win(false), fog: false }); H.townNight = new THREE.MeshBasicMaterial({ map: win(true), fog: false });
    const parts = [], dirA = Math.atan2(0.94, 0.34);
    for (let i = 0; i < 38; i++) {
      const a = dirA + (R() - 0.5) * 0.28, r = 470 + R() * 40, w = 10 + R() * 22, h = 12 + Math.pow(R(), 2) * 60, b = new THREE.BoxGeometry(w, h, w * (0.7 + R() * 0.6));
      b.rotateY(-a + Math.PI / 2).translate(Math.cos(a) * r, h / 2 - 4, Math.sin(a) * r);
      const U = b.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, U.getX(k) * w / 40, U.getY(k) * h / 80); parts.push(b);
    }
    H.town = new THREE.Mesh(joinGeos(parts), H.townDay); H.town.renderOrder = -1; H.town.material.map.wrapS = H.town.material.map.wrapT = THREE.RepeatWrapping; world.add(H.town);
    H.townNight.map.wrapS = H.townNight.map.wrapT = THREE.RepeatWrapping;
  }
  horizonNight(false);
}
// day: mauve ranges fading into a warm haze, the far one paler; night: dark silhouettes against the last of the dusk
function horizonNight(on) {
  const H = FX.horizon; if (!H) return;
  H.ridges.forEach(m => {
    const top = on ? (m.userData.far ? [0.15, 0.12, 0.25] : [0.085, 0.075, 0.17]) : (m.userData.far ? [0.62, 0.47, 0.50] : [0.40, 0.32, 0.40]), foot = on ? [0.34, 0.21, 0.30] : [0.88, 0.66, 0.50];
    const C = m.geometry.attributes.color; m.userData.hgt.forEach((t, i) => C.setXYZ(i, ...(t ? top : foot))); C.needsUpdate = true;
  });
  if (H.town) H.town.material = on ? H.townNight : H.townDay;
}
