/* js/campus/buildings.js — Where the campus's buildings stand, what they have in common (steps, planted beds, what the robot
   bumps into and lands on). How each one looks is in its own file: library-front.js, nca-front.js, math-front.js and
   lab-front.js, all built with js/campus/masonry.js. (The café is all in cafe.js.)
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// What every building has. door: which side its entrance is on; doorZ slides it along to meet its path; beds: how far from the
// door the planting starts; trim: its steps' stone; high: how high its roof goes, roofAt(x, z): its roof's height at a point
function plot({ x, z, w, d, name, door, doorX, doorZ, beds, trim, high, roofAt, core }) {
  wbox(w - 0.62, core, d - 0.62, 0x15110d, x, core / 2, z, { roughness: 1 });   // dark inside, behind the glass and the doors
  const s = { n: [0, -d / 2, Math.PI], s: [0, d / 2, 0], e: [w / 2, 0, Math.PI / 2], w: [-w / 2, 0, -Math.PI / 2] }[door];
  const ex = doorX != null ? doorX : x + s[0], ez = doorZ != null ? doorZ : z + s[1], ry = s[2], fx = Math.sin(ry), fz = Math.cos(ry);
  // a landing at door height and two steps down to the path, with a low wall either side
  const ent = new THREE.Group(), LH = 0.42; ent.position.set(ex, 0, ez); ent.rotation.y = ry; world.add(ent);
  box(4.2, LH, 1.1, trim, 0, LH / 2, 0.67, ent); box(4.2, LH * 2 / 3, 0.38, trim, 0, LH / 3, 1.41, ent); box(4.2, LH / 3, 0.38, trim, 0, LH / 6, 1.79, ent);
  [-2.16, 2.16].forEach(dx => box(0.14, LH + 0.08, 1.88, trim, dx, (LH + 0.08) / 2, 1.06, ent));
  // planted beds either side of the steps, to near each corner
  const along = (px, pz) => (px - ex) * Math.cos(ry) - (pz - ez) * Math.sin(ry);
  const ends = door === "s" || door === "n" ? [along(x - w / 2, ez), along(x + w / 2, ez)] : [along(ex, z - d / 2), along(ex, z + d / 2)];
  entranceBeds(ex, ez, ry, beds || 2.5, -Math.min(...ends) - 0.6, Math.max(...ends) - 0.6);
  CAMPUS.boxes.push([x - w / 2 - 0.2, z - d / 2 - 0.2, x + w / 2 + 0.2, z + d / 2 + 0.2, "building", high, roofAt]);
  CAMPUS.steps.push({ x: ex, z: ez, ry });   // the robots and the vacuum climb these
  [-2.16, 2.16].forEach(dx => {   // the low walls are solid
    const a = [ex + (dx - 0.07) * Math.cos(ry) + 0.12 * Math.sin(ry), ez - (dx - 0.07) * Math.sin(ry) + 0.12 * Math.cos(ry)], b = [ex + (dx + 0.07) * Math.cos(ry) + 2.0 * Math.sin(ry), ez - (dx + 0.07) * Math.sin(ry) + 2.0 * Math.cos(ry)];
    CAMPUS.boxes.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), "wall", 0.5]);
  });
  CAMPUS.bldg.push({ x, z, w, d, name, door: [ex + fx * 0.6, ez + fz * 0.6] });
}

function buildBuildings() {
  FX.ivy = new THREE.Group(); world.add(FX.ivy);
  // (in this order: the planting beside each door draws from one stream of random numbers)
  plot({ x: LABB.x, z: LABB.z, w: LABB.w, d: LABB.d, name: "Kogason Lab", door: "s", trim: aged("trim"), high: 11.8, roofAt: labRoofAt, core: 6.6 });
  plot({ x: NCA.x, z: NCA.z, w: NCA.w, d: NCA.d, name: "NCA", door: "w", doorZ: 0, trim: aged("dressed"), high: 15, roofAt: ncaRoofAt, core: 8.4 });
  plot({ x: MATHB.x, z: MATHB.z, w: MATHB.w, d: MATHB.d, name: "Mathematics", door: "e", doorZ: 0, trim: aged("dressed"), high: 10.6, roofAt: () => MATHB.top + 0.08, core: 9.5 });
  CAMPUS.boxes.push([MATHB.x - MATHB.half, MATHB.z - MATHB.long, MATHB.x + MATHB.half, MATHB.z + MATHB.long, "building", MATHB.ridge, mathRoofAt]);   // its roof light stands on the roof
  plot({ x: LIBR.x, z: LIBR.z, w: LIBR.w, d: LIBR.d, name: "Library", door: "n", beds: 7.4, trim: aged("trim", null, LIBR_PLACE), high: 12.8, roofAt: libraryRoofAt, core: 9.4 });
}   // (their fronts: buildLabFront and the rest, in js/campus/build.js's next steps)
