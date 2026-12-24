/* js/campus/helix.js — The DNA sculpture at the plaza's edge, and the round bench it stands in. Two bronze strands and
   coloured glass bases, to scale: B-form DNA, right-handed, 10.5 base pairs a turn and 3.4 angstroms apart, the two
   grooves as wide as they should be. The bases are drawn from their real atomic positions, with a brass pin for every
   hydrogen bond: two between A and T, three between G and C.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// Read upward, three letters at a time, it says something: ATG starts, TAA stops, and between them are the amino acids
// threonine, arginine, glutamate, asparagine, threonine. Look up their one-letter codes.
const HELIX = { x: 6.8, z: -6.8, code: "ATGACCCGTGAAAACACCTAA", twist: 360 / 10.5, rise: 3.4, scale: 0.056 };   // scale: metres to the angstrom
// Each base's rings, and the atoms that hold hands across the pair, in the standard frame for a base pair: angstroms, x
// toward the major groove, y toward its own strand (Olson and others, J. Mol. Biol. 2001). c1: where it joins the strand
const BASES = {
  A: { c1: [-2.479, 5.346], ring: [[-1.291, 4.498], [0.024, 4.897], [0.877, 3.902], [0.071, 2.771], [0.369, 1.398], [-0.668, 0.532], [-1.912, 1.023], [-2.320, 2.290], [-1.267, 3.124]], bonds: [[1.611, 0.909], [-0.668, 0.532]], color: 0x2f9a4a },
  G: { c1: [-2.477, 5.399], ring: [[-1.289, 4.551], [0.023, 4.962], [0.870, 3.969], [0.071, 2.833], [0.424, 1.460], [-0.700, 0.641], [-1.999, 1.087], [-2.342, 2.364], [-1.265, 3.177]], bonds: [[1.554, 0.955], [-0.700, 0.641], [-2.949, 0.139]], color: 0xe0a326 },
  C: { c1: [-2.477, 5.402], ring: [[-1.285, 4.542], [-1.472, 3.158], [-0.391, 2.344], [0.837, 2.868], [1.056, 4.275], [-0.023, 5.068]], bonds: [[1.875, 2.027], [-0.391, 2.344], [-2.628, 2.709]], color: 0x2a6fc4 },
  T: { c1: [-2.481, 5.354], ring: [[-1.284, 4.500], [-1.462, 3.135], [-0.298, 2.407], [0.994, 2.897], [1.106, 4.338], [-0.024, 5.057]], bonds: [[1.944, 2.119], [-0.298, 2.407]], color: 0xc23a32 },
};
const PAIR = { A: "T", T: "A", G: "C", C: "G" };
const PHOSPHATE = [0.81, 8.86, -2.08];   // where strand one's phosphate is, in the same frame (B-DNA fibre model)

function buildSculpture() {
  const g = FX.dna = new THREE.Group(), S = HELIX.scale, N = HELIX.code.length, PI = Math.PI, bins = new Map(), put = (m, geo, cast) => { const k = m.uuid + (cast === false); if (!bins.has(k)) bins.set(k, { m, cast, list: [] }); if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]); bins.get(k).list.push(geo); };
  g.position.set(HELIX.x, 1.02, HELIX.z); world.add(g);
  const std = (c, r, m, o) => outdoors(new THREE.MeshStandardMaterial(Object.assign({ color: tint(c), roughness: r, metalness: m }, o || {}))), env = (m, v) => { m.userData.env = v; return m; };
  const bronze = env(aged("bronze", { roughness: 0.5, metalness: 0.55 }), 0.5), gold = env(std(0xe0ab4a, 0.24, 1), 1.0), brass = env(std(0xc99a45, 0.3, 1), 0.9);
  // a point of base pair k (x, y, z in angstroms in its own frame) in the sculpture's; the helix climbs right-handed
  const at = (k, x, y, z) => { const a = k * HELIX.twist * PI / 180, c = Math.cos(a), s = Math.sin(a); return V((x * c - y * s) * S, (k * HELIX.rise + (z || 0) + 3.2) * S, -(x * s + y * c) * S); };
  const P = [k => at(k, PHOSPHATE[0], PHOSPHATE[1], PHOSPHATE[2]), k => at(k, PHOSPHATE[0], -PHOSPHATE[1], -PHOSPHATE[2])];

  // the strands: flat bronze bars bent round the axis, thinning to a point at the top, set into the turntable at the foot
  const bar = (f, k0, k1) => {
    const n = LIGHT ? 90 : 200, M = LIGHT ? 8 : 12, pos = [], ix = [], p = V(0, 0, 0), q = V(0, 0, 0), T = V(0, 0, 0), O = V(0, 0, 0), B = V(0, 0, 0);
    for (let i = 0; i <= n; i++) { const k = k0 + (k1 - k0) * i / n; p.copy(f(k)); q.copy(f(k + 0.01)); T.subVectors(q, p).normalize(); O.set(p.x, 0, p.z).normalize(); B.crossVectors(T, O).normalize(); O.crossVectors(B, T); const w = Math.min(1, (k1 - k) / 1.3 + 0.02); if (p.y < 0) p.y = Math.max(p.y, -0.05);
      for (let j = 0; j < M; j++) { const [c, s] = squircle(j / M * 2 * PI, 3); pos.push(p.x + (B.x * c * 0.088 + O.x * s * 0.030) * w, p.y + (B.y * c * 0.088 + O.y * s * 0.030) * w, p.z + (B.z * c * 0.088 + O.z * s * 0.030) * w); if (i) { const a = (i - 1) * M + j, b = (i - 1) * M + (j + 1) % M; ix.push(a, b, a + M, b, b + M, a + M); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.setIndex(ix); geo.computeVertexNormals(); return geo;
  };
  P.forEach(f => put(bronze, bar(f, -1.6, N - 0.4)));

  // the bases: plates of coloured glass in brass rims, tied to the strands, pinned to each other
  const plates = {}; Object.entries(BASES).forEach(([b, q]) => { const m = plates[b] = env(new THREE.MeshStandardMaterial({ color: tint(q.color), roughness: 0.22, metalness: 0, transparent: true, opacity: 0.88, emissive: tint(q.color), emissiveIntensity: 0.45 }), 0.35); m.userData.glow = [0.45, 1.9]; FX.windowMats.push(m); });
  for (let k = 0; k < N; k++) {
    const b1 = HELIX.code[k], b2 = PAIR[b1];
    [[b1, 1], [b2, -1]].forEach(([b, s], strand) => {
      const q = BASES[b], ring = q.ring.map(([x, y]) => [x, y * s]), cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cy = ring.reduce((a, p) => a + p[1], 0) / ring.length, fat = ring.map(([x, y]) => [x + (x - cx) * 0.16, y + (y - cy) * 0.16]);   // a little larger than the ring of atoms, so the plate reads
      const plate = new THREE.ExtrudeGeometry(shapeOf(soften(fat, 0.22, 2)), { depth: 0.62, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -0.31), A = plate.attributes.position;
      for (let i = 0; i < A.count; i++) { const v = at(k, A.getX(i), A.getY(i), A.getZ(i)); A.setXYZ(i, v.x, v.y, v.z); } plate.computeVertexNormals(); put(plates[b], plate);
      put(brass, wire(soften(fat.map(([x, y]) => [x + (x - cx) * 0.10, y + (y - cy) * 0.10]), 0.2, 2).map(([x, y]) => at(k, x, y, 0)), 0.0075, true, 5), false);
      // the sugar's place: a stem from the strand to the base
      const p0 = P[strand](k + s * 0.5), c1 = at(k, q.c1[0], q.c1[1] * s, 0), n = at(k, ring[0][0], ring[0][1], 0); p0.lerp(c1, 0.07); put(bronze, wire([p0, p0.clone().lerp(c1, 0.55).add(V(0, 0.012, 0)), c1, n], 0.018, false, 7)); put(bronze, new THREE.SphereGeometry(0.030, 12, 8).translate(c1.x, c1.y, c1.z));
      const o = P[strand](k), d = V(o.x, 0, o.z).normalize(); put(gold, new THREE.SphereGeometry(0.040, 14, 10).translate(o.x + d.x * 0.030, o.y, o.z + d.z * 0.030));   // a gold stud for each phosphate
    });
    BASES[b1].bonds.forEach((p, i) => { const a = at(k, p[0], p[1], 0), b = at(k, BASES[b2].bonds[i][0], -BASES[b2].bonds[i][1], 0); put(gold, wire([a.clone().lerp(b, -0.12), b.clone().lerp(a, -0.12)], 0.010, false, 6), false); });
  }
  put(bronze, new THREE.LatheGeometry([[0.60, -0.10], [0.63, -0.08], [0.63, -0.03], [0.60, 0.0], [0.30, 0.025], [0, 0.03]].map(p => new THREE.Vector2(p[0], p[1])), 56));   // the turntable
  bins.forEach(({ m, cast, list }) => { const q = new THREE.Mesh(joinGeos(list), m); q.castShadow = cast !== false; q.receiveShadow = true; g.add(q); });
  buildHelixBench(bronze);
  CAMPUS.circles.push([HELIX.x, HELIX.z, 1.05, "sculpture"]); CAMPUS.later.push([HELIX.x, HELIX.z, 1.5, "sculpture"]); blobs.push([HELIX.x, HELIX.z, 4.2, 4.2, 0]);
}

// What it stands on: a moulded stone drum with four bronze plaques, and a round oak bench on scrolled bronze legs
function buildHelixBench(bronze) {
  const { x, z } = HELIX, PI = Math.PI, stone = aged("dressed", { roughness: 0.85 }), oak = aged("teak", { roughness: 0.6 }), list = { stone: [], bronze: [], oak: [] }, lathe = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
  list.stone.push(lathe([[1.02, 0], [1.02, 0.09], [0.98, 0.13], [0.90, 0.16], [0.86, 0.22], [0.84, 0.30], [0.84, 0.66], [0.87, 0.72], [0.92, 0.76], [0.93, 0.82], [0.89, 0.87], [0.74, 0.91], [0, 0.93]], 72));
  // the seat: five rings of slats in eight lengths, on eight legs
  for (let k = 0; k < 8; k++) {
    const a0 = k * PI / 4 + 0.012, a1 = (k + 1) * PI / 4 - 0.012;
    [0.955, 1.055, 1.155, 1.255, 1.355].forEach((r, i) => { const w = 0.084, y = 0.452 - Math.abs(i - 1.7) * 0.004, n = 10, sh = [], b = 0.010; for (let j = 0; j <= n; j++) sh.push([Math.cos(a0 + (a1 - a0) * j / n) * (r + w - b), Math.sin(a0 + (a1 - a0) * j / n) * (r + w - b)]); for (let j = n; j >= 0; j--) sh.push([Math.cos(a0 + (a1 - a0) * j / n) * (r + b), Math.sin(a0 + (a1 - a0) * j / n) * (r + b)]); list.oak.push(new THREE.ExtrudeGeometry(shapeOf(sh), { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 2, curveSegments: 1 }).rotateX(-PI / 2).translate(0, y - 0.022, 0)); });
    const a = k * PI / 4, leg = pts => wire(pts.map(([r, y]) => V(r, y, 0)), 0.021, false, 7).rotateY(-a); list.bronze.push(leg([[0.86, 0.425], [1.15, 0.418], [1.42, 0.425]]), leg([[1.40, 0.42], [1.43, 0.30], [1.36, 0.17], [1.33, 0.08], [1.38, 0.018], [1.44, 0.03]]), leg([[0.86, 0.24], [1.02, 0.26], [1.18, 0.36], [1.34, 0.41]]), new THREE.TorusGeometry(0.062, 0.013, 6, 20, 5.2).translate(1.22, 0.29, 0).rotateY(-a));
  }
  Object.entries(list).forEach(([k, geos]) => { const g = joinGeos(geos.map(q => { if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); return q; })), m = new THREE.Mesh(g, { stone, bronze, oak }[k]); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; world.add(m); });
  // the plaques: what it is, and how to read it
  const plate = lines => ctex(768, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, "#5a4122"); l.addColorStop(0.5, "#7b5a30"); l.addColorStop(1, "#4d371d"); g.fillStyle = l; g.fillRect(0, 0, w, h); g.strokeStyle = "#c79a52"; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.textAlign = "center"; lines.forEach(([t, f, y]) => { g.font = f; g.fillStyle = "rgba(0,0,0,0.5)"; g.fillText(t, w / 2 + 2, y + 2, w - 60); g.fillStyle = "#eccb86"; g.fillText(t, w / 2, y, w - 60); }); });
  const big = "700 46px Georgia, 'Times New Roman', serif", mid = "400 31px Georgia, serif", it = "italic 400 31px Georgia, serif", A = plate([["B-DNA · 21 base pairs", big, 82], ["two full turns, right-handed", mid, 134], ["560 million times life size", it, 190]]), B = plate([["ATG ACC CGT GAA AAC ACC TAA", "700 42px 'Courier New', monospace", 96], ["Read it upward, three letters at a time", it, 160], ["A–T: two pins · G–C: three", "400 27px Georgia, serif", 206]]);
  [0, 1, 2, 3].forEach(i => { const a = PI * 0.25 + i * PI / 2 + PI, g = new THREE.CylinderGeometry(0.850, 0.850, 0.23, 20, 1, true, a - 0.40, 0.80), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: i % 2 ? B : A, roughness: 0.45, metalness: 0.25 })); m.position.set(x, 0.60, z); m.receiveShadow = true; world.add(m); });
  // where the robots may sit: facing the fountain, and either side
  [-0.75, -0.75 + 1.25, -0.75 - 1.25].forEach(a => CAMPUS.seats.push([x + Math.sin(a) * 1.20, z + Math.cos(a) * 1.20, a]));
}

/* ---- the benches round the plaza and along the paths: cast-iron ends, a curved seat and back of oak slats ---- */
let benchParts = null;
function benchModel(parent) {
  if (!benchParts) {
    const PI = Math.PI, iron = mat(0x100e0b, { roughness: 0.6, metalness: 0.4 }), oak = aged("teak", { roughness: 0.62 }), W = 1.78, side = [], slats = [];
    const c = (pts, r) => wire(pts.map(([z, y]) => V(0, y, z)), r || 0.017, false, LIGHT ? 4 : 6);
    [c([[0.27, 0.012], [0.21, 0.03], [0.20, 0.14], [0.25, 0.28], [0.22, 0.425]], 0.020), c([[-0.33, 0.012], [-0.27, 0.03], [-0.24, 0.16], [-0.20, 0.30], [-0.205, 0.42], [-0.245, 0.60], [-0.30, 0.80], [-0.345, 0.875], [-0.385, 0.865]], 0.020), c([[-0.205, 0.405], [-0.06, 0.385], [0.10, 0.40], [0.22, 0.425]], 0.018),
      c([[-0.255, 0.645], [-0.08, 0.685], [0.12, 0.675], [0.245, 0.625], [0.27, 0.565], [0.235, 0.525], [0.195, 0.545]], 0.018), c([[0.22, 0.425], [0.165, 0.50], [0.17, 0.59], [0.13, 0.672]], 0.014), c([[-0.22, 0.17], [-0.05, 0.25], [0.08, 0.24], [0.21, 0.16]], 0.013), new THREE.TorusGeometry(0.052, 0.011, 6, 18).rotateY(PI / 2).translate(0, 0.30, 0.0), new THREE.TorusGeometry(0.060, 0.011, 6, 18).rotateY(PI / 2).translate(0, 0.535, -0.03)].forEach(g => side.push(g));
    const end = joinGeos(side), rod = new THREE.CylinderGeometry(0.010, 0.010, W - 0.16, 6).rotateZ(PI / 2).translate(0, 0.17, -0.02), ends = [-1, 1].map(s => end.clone().translate(s * (W / 2 - 0.08), 0, 0));
    const slat = (y, z, a, w) => { const sh = soften([[-w / 2, -0.014], [w / 2, -0.014], [w / 2, 0.014], [-w / 2, 0.014]], 0.12, 1), g = new THREE.ExtrudeGeometry(shapeOf(sh), { depth: W, bevelEnabled: false, curveSegments: 1 }).rotateY(PI / 2).translate(-W / 2, 0, 0); return g.rotateX(a).translate(0, y, z); };
    [[0.440, 0.215, 0.22], [0.424, 0.120, 0.08], [0.418, 0.022, 0], [0.420, -0.076, -0.06], [0.434, -0.168, -0.22]].forEach(([y, z, a]) => slats.push(slat(y, z, a, 0.084))); [[0.555, -0.212, 1.35], [0.655, -0.237, 1.30], [0.755, -0.266, 1.25], [0.845, -0.312, 1.02]].forEach(([y, z, a]) => slats.push(slat(y, z, a, 0.082)));
    benchParts = [[joinGeos([...ends, rod]), iron], [joinGeos(slats.map(g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; })), oak]];
  }
  benchParts.forEach(([g, m]) => { const q = new THREE.Mesh(g.clone(), m); q.castShadow = q.receiveShadow = true; parent.add(q); });
}
