/* js/campus/plaza.js — Plaza furnishings: flower beds and benches. (The DNA sculpture and the benches' design are in helix.js.)
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// flower beds and benches round the fountain
function buildPlaza() {
  /* ---- flower beds round the plaza, benches between the paths ---- */
  // each planter: low leafy clumps (planted with the shrubs, in plants.js) and flowers in two colours over them.
  // (The random draws here are the ones the trees were laid out after, so keep their number and order.)
  const fcols = [0xe8505b, 0xf7c548, 0xffffff, 0xb06ad9, 0xff8f3d, 0xf27ba6];
  for (let k = 0; k < 8; k++) {
    const a = (22.5 + k * 45) * Math.PI / 180, bx = Math.cos(a) * 6.7, bz = Math.sin(a) * 6.7;
    wcyl(1.5, 1.55, 0.34, aged("dressed"), bx, 0.17, bz, 40); flat(new THREE.CircleGeometry(1.42, 40), mat(0x4a3526, { roughness: 1 }), bx, 0.345, bz);
    for (let i = 0; i < 40; i++) { const r = Math.sqrt(rnd()) * 1.2, t = rnd() * 6.283, s = 0.8 + rnd() * 0.9; shrubs.push([bx + Math.cos(t) * r, 0.34, bz + Math.sin(t) * r, 0.7 + s * 0.3, "bedding", t * 7]); }
    for (let i = 0; i < 150; i++) { const r = Math.sqrt(rnd()) * 1.3, t = rnd() * 6.283; blooms.push([bx + Math.cos(t) * r, 0.56 + (rnd() * 0.16) * 0.6, bz + Math.sin(t) * r, fcols[(k + (i % 4 ? 0 : 3)) % fcols.length]]); }
    CAMPUS.circles.push([bx, bz, 1.6, "bed"]);
    bench(Math.cos(a) * 9.7, Math.sin(a) * 9.7, Math.atan2(Math.cos(a), Math.sin(a)));
  }
  function bench(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
    const m = new THREE.Group(); m.rotation.y = Math.PI; g.add(m); benchModel(m);   // (js/campus/helix.js; it faces the fountain)
    blobs.push([x, z, 2.2, 1.0, ry]); [-0.5, 0.5].forEach(s => CAMPUS.circles.push([x + Math.cos(ry) * s, z - Math.sin(ry) * s, 0.42, "bench"]));
    [-0.45, 0.45].forEach(s => CAMPUS.seats.push([x + Math.cos(ry) * s - Math.sin(ry) * 0.04, z - Math.sin(ry) * s - Math.cos(ry) * 0.04, ry + Math.PI]));   // facing the fountain (-z)
  }
}
