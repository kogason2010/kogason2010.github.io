/* js/campus/water.js — The reflective pond, with lily pads, reeds, a jetty and ducks.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// pond and fountain
function buildWater() {
  /* ---- water: a reflective pond, then the fountain ---- */
  const wc = canvasOf(256, 256), wcg = wc.getContext("2d"), wimg = wcg.createImageData(256, 256), waves = Array.from({ length: 9 }, () => [((Math.random() * 7) | 0) + 1, ((Math.random() * 7) | 0) - 3, Math.random() * 6.28, 0.4 + Math.random() * 0.6]);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let hgt = 0; waves.forEach(([kx, ky, ph, a]) => { hgt += a * Math.sin((kx * x + ky * y) / 256 * 6.283 + ph); }); const v = (hgt / 9 * 0.5 + 0.5) * 255, i = (y * 256 + x) * 4; wimg.data[i] = wimg.data[i + 1] = wimg.data[i + 2] = v; wimg.data[i + 3] = 255; }
  wcg.putImageData(wimg, 0, 0);
  const waterN = normalFrom(wc, 3);
  flat(new THREE.CircleGeometry(8.6, 64), mat(0x6b5d44, { roughness: 1 }), -30, 0.014, 30);   // a muddy bank under the stones
  flat(new THREE.RingGeometry(9.6, 11.2, 72), aged("flag"), -30, 0.016, 30);
  if (THREE.Water && !LIGHT) {
    FX.pond = new THREE.Water(new THREE.CircleGeometry(8.1, 64), { textureWidth: 256, textureHeight: 256, waterNormals: waterN, sunDirection: SUN_DIR.clone(), sunColor: 0xffffff, waterColor: 0x3d7f86, distortionScale: 1.4, fog: true, alpha: 1.0 });
    FX.pond.material.uniforms.size.value = 5.5; FX.pond.rotation.x = -Math.PI / 2; FX.pond.position.set(-30, 0.05, 30); world.add(FX.pond);
    // The reflection draws the campus a second time, so: only from within 70 m, only every third frame, or every tenth from
    // further off (the last one stays on the water in between), and without the grass, far trees, leaf cards, flowers,
    // people, spray and whatever would be too small to make out in it (near: how big things look from the pond).
    const reflect = FX.pond.onBeforeRender; let frame = 0, skip = null;
    FX.pond.onBeforeRender = function (...a) {
      if (Math.hypot(camera.position.x + 30, camera.position.z - 30) > 70 || frame++ % (Math.hypot(camera.position.x + 30, camera.position.z - 30) > 32 ? 10 : 3)) return;
      if (!skip) { skip = [FX.grass, FX.ivy, FX.jets, ...(FX.people || []), ...CULL.sizes.map(q => q.mesh)]; const c = new THREE.Vector3(), near = o => { const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); c.copy(s.center).applyMatrix4(o.matrixWorld); return s.radius / Math.max(1, Math.hypot(c.x + 30, c.z - 30) - s.radius); };
        world.traverse(o => { if (o.isMesh && o.material && !FX.chunks.some(ch => ch.meshes.includes(o)) && o !== FX.pond && o !== FX.skyDome && (o.material.alphaTest > 0 || (o.geometry.attributes.position && o.geometry.attributes.position.count && !(near(o) > 0.12)))) skip.push(o); }); }
      const was = skip.map(o => o.visible), saved = FX.chunks.map(ch => ch.meshes[0].visible);
      skip.forEach(o => { o.visible = false; }); FX.chunks.forEach(ch => { const v = !ch.far && Math.hypot(ch.sphere.center.x + 30, ch.sphere.center.z - 30) < 30 + ch.sphere.radius; ch.meshes.forEach(m => { m.visible = v; }); });
      reflect.apply(this, a);
      skip.forEach((o, i) => { o.visible = was[i]; }); FX.chunks.forEach((ch, i) => ch.meshes.forEach(m => { m.visible = saved[i]; }));
    };
  } else {
    const pw = waterN.clone(); pw.needsUpdate = true; pw.repeat.set(3, 3);
    flat(new THREE.CircleGeometry(8.1, 64), new THREE.MeshStandardMaterial({ color: 0x3f7f88, roughness: 0.05, metalness: 0.2, normalMap: pw, normalScale: new THREE.Vector2(0.5, 0.5) }), -30, 0.05, 30);
  }
  CAMPUS.ponds.push([-30, 30, 8]); CAMPUS.circles.push([-30, 30, 8.25, "pond"]);
  const padMat = mat(0x4f8f3e, { roughness: 0.55 }), flowerPad = mat(0xf3d6e4, { roughness: 0.5 });
  for (let i = 0; i < 18; i++) { const a = rnd() * 6.28, r = 1.8 + rnd() * 5.4, x = -30 + Math.cos(a) * r, z = 30 + Math.sin(a) * r; flat(new THREE.CircleGeometry(0.26 + rnd() * 0.2, 14, 0.35, 5.7), padMat, x, 0.07, z).rotation.z = rnd() * 6.28; if (i % 4 === 0) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.08, 7), flowerPad); f.position.set(x, 0.1, z); world.add(f); } }
  const reedGeo = new THREE.ConeGeometry(0.02, 1, 4); reedGeo.translate(0, 0.5, 0); paint(reedGeo, (x, y, z, c) => c.setRGB(0.06 + y * 0.14, 0.1 + y * 0.14, 0.03 + y * 0.03));
  const reeds = new THREE.InstancedMesh(reedGeo, windy(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.06, 0.2), 420), rm = new THREE.Matrix4();
  // reeds grow in clumps round the edge, not an even fence: 16 clumps of varied size, gaps between them
  const clumps = Array.from({ length: 16 }, (_, k) => ({ a: (k + rnd() * 0.6) / 16 * 6.283, n: 0.4 + rnd() * 1.2, h: 0.6 + rnd() * 0.7 }));
  for (let i = 0; i < 420; i++) { const cl = clumps[i % 16], a = cl.a + (rnd() - 0.5) * 0.26 * cl.n, r = 7.55 + Math.pow(rnd(), 1.5) * 1.0, s = (0.3 + rnd() * 0.75) * cl.h * (1 - Math.abs(a - cl.a) * 1.6); rm.compose(V(-30 + Math.cos(a) * r, 0, 30 + Math.sin(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.25, 0, (rnd() - 0.5) * 0.25)), V(1, s, 1)); reeds.setMatrixAt(i, rm); }
  reeds.castShadow = true; world.add(reeds);
  buildPondEdge();
  buildFountain(waterN);
}

// The pond's edge and life: stones round the bank, a wooden jetty out from the path toward the plaza, three ducks.
// (Its own random numbers, so the rest of the campus keeps its layout.)
function buildPondEdge() {
  const R = seeded(4040), PX = -30, PZ = 30, AJ = -Math.PI / 4;   // the jetty points at the plaza
  // stones: lumpy, flattened, greys and browns, in loose groups round the water's edge, none where the jetty is
  const sg = new THREE.IcosahedronGeometry(1, 1), sp = sg.attributes.position, d = new THREE.Vector3();
  for (let i = 0; i < sp.count; i++) { d.set(sp.getX(i), sp.getY(i), sp.getZ(i)).normalize(); const k = 0.75 + fbm(d.x * 2 + 3, d.y * 2, d.z * 2, 3) * 0.6; sp.setXYZ(i, d.x * k, d.y * k, d.z * k); }
  sg.computeVertexNormals();
  const SN = 110, stones = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ roughness: 0.9 }), SN), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0, a = 0; i < SN; i++) {
    a += 0.03 + R() * (R() < 0.15 ? 0.35 : 0.07); if (Math.abs(Math.atan2(Math.sin(a - AJ), Math.cos(a - AJ))) < 0.13) a += 0.26;
    const r = 8.05 + R() * 0.4, s = 0.12 + Math.pow(R(), 2) * 0.32;
    tmp.compose(V(PX + Math.cos(a) * r, s * 0.12, PZ + Math.sin(a) * r), q.setFromEuler(e.set(R() * 0.4, R() * 6.283, R() * 0.4)), V(s * (1 + R() * 0.5), s * 0.55, s));
    stones.setMatrixAt(i, tmp); const v = 0.16 + R() * 0.16; stones.setColorAt(i, c.setRGB(v * (1 + R() * 0.15), v * 0.95, v * (0.82 + R() * 0.1)));
  }
  stones.castShadow = stones.receiveShadow = true; world.add(stones);
  // the jetty: deck planks on two stringers, posts down into the water, the end posts standing proud
  const jg = new THREE.Group(); jg.position.set(PX, 0, PZ); jg.rotation.y = -AJ; world.add(jg);
  const wood = mat(0x6a4a30, { roughness: 0.85 }), dark = mat(0x45331f, { roughness: 0.9 }), R0 = 5.9, R1 = 10.5;
  for (let x = R0; x < R1; x += 0.155) box(0.14, 0.05, 1.4, R() < 0.2 ? dark : wood, x, 0.33, 0, jg).rotation.y = (R() - 0.5) * 0.02;
  [-0.55, 0.55].forEach(z => box(R1 - R0, 0.12, 0.1, dark, (R0 + R1) / 2, 0.25, z, jg));
  for (let x = R0 + 0.1; x < R1; x += 1.1) [-0.68, 0.68].forEach(z => { const end = x < R0 + 0.3; cyl(0.07, 0.08, end ? 0.95 : 0.55, dark, x, end ? 0.2 : 0.03, z, jg, 10); });
  [8.8, 9.9].forEach(r => CAMPUS.circles.push([PX + Math.cos(AJ) * r, PZ + Math.sin(AJ) * r, 0.75, "bench"]));
  // ducks: a mallard pair and a brown one, paddling slow circles and bobbing (updatePond)
  FX.ducks = [[0x6b5638, 0x1f5c3a, 3.2], [0x8a6f50, 0x6b5638, 4.6], [0x6b5638, 0x1f5c3a, 2.2]].map(([body, head, rad], i) => {
    const g = new THREE.Group(); world.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat(body, { roughness: 0.8 })); b.scale.set(0.2, 0.1, 0.12); b.position.y = 0.05; b.castShadow = true; g.add(b);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 8), mat(body, { roughness: 0.8 })); tail.rotation.z = Math.PI / 2 + 0.5; tail.position.set(-0.2, 0.09, 0); g.add(tail);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), mat(head, { roughness: 0.5 })); h.position.set(0.15, 0.17, 0); g.add(h);
    if (head !== body) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), mat(0xf2f2ee)); ring.rotation.y = Math.PI / 2; ring.rotation.z = 0.4; ring.position.set(0.13, 0.12, 0); g.add(ring); }
    box(0.08, 0.025, 0.05, 0xe8a43a, 0.23, 0.16, 0, g);
    g.traverse(o => { if (o.isMesh) o.userData.keep = true; });   // they move: not merged with the static campus
    g.userData = { cx: PX + (R() - 0.5) * 3, cz: PZ + (R() - 0.5) * 3, rad, sp: (0.08 + R() * 0.05) * (i % 2 ? 1 : -1), ph: R() * 6.283 };
    return g;
  });
}
// per frame (from updateFountain): the ducks paddle round, facing the way they go
function updatePond(dt, time) {
  (FX.ducks || []).forEach(g => { const u = g.userData, a = u.ph + time * u.sp; g.position.set(u.cx + Math.cos(a) * u.rad, 0.05 + Math.sin(time * 2.1 + u.ph) * 0.012, u.cz + Math.sin(a) * u.rad); g.rotation.y = -a - (u.sp > 0 ? Math.PI / 2 : -Math.PI / 2); g.rotation.z = Math.sin(time * 1.7 + u.ph) * 0.04; });
}

/* ---- shared with the fountain (fountain.js) ---- */
// a smooth tiling noise (a wrapped grid of random values, eased between), w x w, n cells across
function tileNoise(w, n, R) {
  const cell = Array.from({ length: n * n }, () => R()), out = new Float32Array(w * w), sm = t => t * t * (3 - 2 * t), C = (i, j) => cell[((j + n) % n) * n + ((i + n) % n)];
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const fx = x / w * n, fy = y / w * n, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
    out[y * w + x] = (C(x0, y0) * (1 - tx) + C(x0 + 1, y0) * tx) * (1 - ty) + (C(x0, y0 + 1) * (1 - tx) + C(x0 + 1, y0 + 1) * tx) * ty;
  }
  return out;
}
// a grey texture (linear) from a function of x, y in 0..1
function greyTex(w, h, fn) {
  const c = canvasOf(w, h), g = c.getContext("2d"), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.max(0, Math.min(255, fn(x, y) * 255)), i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return { tex: t, canvas: c };
}
// geometries with position, normal, uv and an index, joined into one
function joinGeos(list) {
  let nv = 0, ni = 0; list.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), ix = new Uint32Array(ni); let v = 0, k = 0;
  list.forEach(g => { pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2); const a = g.index.array; for (let i = 0; i < a.length; i++) ix[k++] = a[i] + v; v += g.attributes.position.count; });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
