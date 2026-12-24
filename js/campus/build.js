/* js/campus/build.js — Builds the whole campus the first time you step outside, in named steps, in this order (later parts rely on earlier ones:
   trees avoid paths and buildings, lamps avoid trees, the grass mask needs everything), then merges static meshes.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// The campus is built in these steps, in this order; the loading card names each one as it runs. The longer ones are done
// a part at a time, with a frame between, so the page doesn't freeze.
const inTurn = (...parts) => async at => { for (let i = 0; i < parts.length; i++) { if (i) { at(i / parts.length); await nextFrame(); } parts[i](); } };
const WORLD_STEPS = [
  ["Raising the sky", () => {
    worldBuilt = true;
    rnd = seeded(20261019);
    blobTex = ctex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "rgba(20,30,20,0.55)"); r.addColorStop(0.55, "rgba(20,30,20,0.25)"); r.addColorStop(1, "rgba(20,30,20,0)"); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    buildSky();
  }],
  ["Laying the paths", inTurn(() => buildGround(), () => buildPaths())],
  ["Filling the fountain", inTurn(() => buildWater(), () => buildPlaza())],
  ["Putting up the buildings", inTurn(() => buildBuildings(), () => buildLabFront(), () => buildNcaFront(), () => buildMathFront(), () => buildLibraryFront()), 4],
  ["Opening the café", () => buildCafe()],
  ["Parking the cars", inTurn(() => buildParking(), () => buildSculpture()), 2],
  ["Laying out the garden", () => { buildGarden(); buildBenches(); }],
  ["Growing the trees", () => buildTrees()],
  ["Planting the shrubs", () => { CAMPUS.circles = CAMPUS.circles.filter(c => c[3] !== "plan").concat(CAMPUS.later); buildShrubsAndHedge(); }, 1],
  ["Lighting the lamps", () => { buildLamps(); buildContactShadows(); }, 0.5],
  ["Growing the grass", inTurn(() => buildGrass(), () => { buildLife(); buildGameplay(); }, () => buildCampusBots(), () => { buildCafeStaff(); buildPuffs(); })],
  ["Tidying up", () => {
    const spread = []; world.traverse(o => { if (o.isInstancedMesh && !o.userData.cull && !FX.chunks.some(ch => ch.meshes.includes(o))) spread.push(o); }); const half = new Map(); spread.forEach(o => { const cards = shrubKit && o.material === shrubKit.cardMat, geo = o.geometry; if (cards && !half.has(geo)) half.set(geo, halfCards(geo)); byArea(o).forEach(p => { if (cards) bySize(p, 1, [[75, p.geometry], [0, sameShape(half.get(geo), p.geometry.boundingSphere)]]); }); });
    world.traverse(o => { if (o.isInstancedMesh && !o.userData.cull) o.frustumCulled = false; if (o.material && o.material.isMeshStandardMaterial && (o.material.userData.env || !FX.windowMats.includes(o.material))) o.material.envMapIntensity = o.material.userData.env || 0.55; });
    buildRobot();
    mergeStatic(FX.dna, new Set());
    // the sculpture turns, so its shadow is drawn every frame: a coarse copy of it, never seen itself, does that
    { const cast = []; FX.dna.traverse(o => { if (o.isMesh && o.castShadow) { cast.push(o); o.castShadow = false; } }); FX.dna.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(FX.dna.matrixWorld).invert(), g = joinGeos(cast.map(o => coarse(o.geometry, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), 0.075)));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.castShadow = true; m.userData.keep = true; FX.dna.add(m); }
    mergeStatic(world, new Set([FX.dna, wbot, wSpotShadow, burstRing, FX.pond, FX.skyDome, FX.grass, wSpotLayer, ...finds.map(f => f.g), ...finds.map(f => f.ring), ...FX.birds, ...FX.butterflies]));
    const big = []; world.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.geometry.isInstancedBufferGeometry && o !== FX.skyDome && !(o.userData.hgt) && (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) > 15000) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 30) big.push(o); } });
    big.forEach(o => byPlace(o, o.geometry.boundingSphere.radius > 200 ? 90 : 24));
    cullReady();
  }],
];
// hundreds of small static meshes (benches, car parts, steps, poles) become a handful of merged ones: far fewer draw calls
function mergeStatic(root, keep) {
  const live = new Set([...FX.windowMats, ...FX.carLights, ...(FX.carLamps || []), FX.lampLens]);
  const id = t => (t ? t.uuid : "");
  const key = (o, m) => live.has(m) ? m.uuid : [m.type, m.color && m.color.getHex(), m.roughness, m.metalness, id(m.map), id(m.normalMap), id(m.roughnessMap), id(m.metalnessMap), id(m.emissiveMap), m.emissive && m.emissive.getHex(),
    m.transparent, m.opacity, m.side, m.vertexColors, m.flatShading, m.envMapIntensity, m.alphaTest, m.depthWrite, m.clearcoat, m.toneMapped, m.userData.aged, o.castShadow, o.receiveShadow, o.renderOrder].join("|");
  const groups = new Map(), victims = [];
  const walk = o => {
    if (keep.has(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.userData.keep && !o.onBeforeRender.toString().includes("reflect") && !Array.isArray(o.material) && !o.material.onBeforeCompile.toString().includes("uWind")) {
      const names = Object.keys(o.geometry.attributes);
      if (names.every(n => n === "position" || n === "normal" || n === "uv") && names.includes("normal") && !o.material.isShaderMaterial) {
        const k = key(o, o.material); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); victims.push(o);
      }
    }
    o.children.slice().forEach(walk);
  };
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(); root.children.slice().forEach(walk);
  let merged = 0;
  // things of one material that are spread about are joined area by area, so the areas out of view needn't be drawn
  const lists = [], tris = o => (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, mid = new THREE.Vector3();
  groups.forEach(list => {
    if (root !== world || list.reduce((a, o) => a + tris(o), 0) < 900) { lists.push(list); return; }
    const areas = new Map(), few = [];
    list.forEach(o => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); mid.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); const k = Math.floor((mid.x + 12) / 24) + "_" + Math.floor((mid.z + 12) / 24); if (!areas.has(k)) areas.set(k, []); areas.get(k).push(o); });
    areas.forEach(a => { if (areas.size > 1 && a.reduce((t, o) => t + tris(o), 0) < 250) few.push(...a); else lists.push(a); }); if (few.length) lists.push(few);
  });
  lists.forEach(list => {
    if (list.length < 2) return;
    let n = 0; const parts = list.map(o => { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); n += g.attributes.position.count; return g; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let off = 0;
    parts.forEach(g => { const c = g.attributes.position.count; pos.set(g.attributes.position.array, off * 3); nor.set(g.attributes.normal.array, off * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2); off += c; g.dispose(); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder; if (list[0].userData.baseEmissive) m.userData.baseEmissive = list[0].userData.baseEmissive; root.add(m);
    // the originals are gone from the scene: free their buffers (the lab has already drawn them by the time it merges)
    list.forEach(o => { o.parent.remove(o); o.geometry.dispose(); }); merged += list.length;
  });
  FX.merged = (FX.merged || 0) + merged;
}
function segDist(x, z, p) { const dx = p[2] - p[0], dz = p[3] - p[1], L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L2)); return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t); }
function hitAt(x, z, r) { return CAMPUS.circles.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + r) || CAMPUS.boxes.some(b => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r); }
