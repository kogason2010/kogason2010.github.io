/* js/library/visit.js — The library as a place on the campus: drive through its doors to arrive in the reading room.
   Inside, the camera orbits the room's centre (look all the way round, zoom in toward an alcove, or out for the whole
   room). Sunlight comes in beams through the high windows, or moonlight with the lights off. The bronze doors lead back out.
   The robots reading, shelving and minding the desk, and the things on the desks, are in life.js; the light is in light.js.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const library = new THREE.Group(); library.visible = false; scene.add(library);
let libraryBuilt = false;

// what moves about in here, for the kept shadows (js/core/shadows.js)
function libMovers() { return [...LIBLIFE.live.map(o => ({ o, r: 1.5, up: 0.8 })), { o: LIBFX.centre, r: 1.9, up: 1.2 }]; }
const LIB_VIEW = { pos: new THREE.Vector3(0, 5.8, -12.2), tgt: new THREE.Vector3(0, 4.8, 1.5), minD: 3.5, maxD: 21 };
// narrow screens get a wider field of view (about 80° across where it fits) and a higher, further starting view
const libAspect = () => stage.clientWidth / Math.max(1, stage.clientHeight);
const libFov = () => Math.min(78, Math.max(55, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(40)) / libAspect()))));
// the camera stays inside the room: within the ring of columns, and under the dome
const LIB_CAM_R = 12.4;
function libClampCamera() {
  const p = camera.position, r = Math.hypot(p.x, p.z);
  if (r > LIB_CAM_R) { p.x *= LIB_CAM_R / r; p.z *= LIB_CAM_R / r; }
  const top = libDomeY(Math.hypot(p.x, p.z)) - 1.6;
  if (p.y > top) p.y = top;
  if (p.y < 0.8) p.y = 0.8;
}
let libSaved = null;
function buildLibrary() {
  if (libraryBuilt) return;
  libraryBuilt = true;
  const before = hotspots.length;
  buildLibraryRoom();
  const libHot = hotspots.slice(before);
  buildLibraryLife();
  const keep = new Set([LIBFX.oculus, LIBFX.clock, LIBFX.centre, ...LIBLIFE.live]);
  library.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { if (LIB_ON && m.isMeshStandardMaterial) o.receiveShadow = true; libLit(m); }); });
  libHot.forEach(h => mergeStatic(h.group, keep));
  mergeStatic(library, new Set([...keep, ...libHot.map(h => h.group)])); libBake();
  libHot.forEach(addHotButton);
}
function libHomeView() {
  const a = libAspect(), pos = LIB_VIEW.pos.clone(); pos.y = a < 0.8 ? 9.0 : a < 1.25 ? 7.4 : pos.y;
  camera.fov = libFov(); camera.updateProjectionMatrix();
  camera.position.copy(pos); controls.target.copy(LIB_VIEW.tgt); camera.lookAt(LIB_VIEW.tgt); controls.minDistance = LIB_VIEW.minD;
  libClampCamera();
}
PLACES.library = {
  title: "Library", building: "Shelving the application notes", built: () => libraryBuilt,
  group: library, build: buildLibrary, settle: ["Letting the light in", at => libSettle(at)], home: libHomeView, minD: LIB_VIEW.minD, spawn: LIB_SPAWN, door: LIB_DOOR, eyebrow: "Portfolio · library · app notes",
  hint: "Drag to look around · scroll or pinch to zoom · tap an alcove or the central desk to browse the projects",
  enter() {
    libSaved = { minA: controls.minAzimuthAngle, maxA: controls.maxAzimuthAngle, minP: controls.minPolarAngle, maxP: controls.maxPolarAngle, maxD: controls.maxDistance };
    Object.assign(controls, { minAzimuthAngle: -Infinity, maxAzimuthAngle: Infinity, minPolarAngle: 0.3, maxPolarAngle: 1.52, maxDistance: LIB_VIEW.maxD });
    camera.fov = libFov(); camera.far = 200; camera.updateProjectionMatrix();
    bgGroup.visible = false;
    if (LIB_ON) { Object.assign(sun.shadow.camera, { left: -18.4, right: 18.4, top: 17, bottom: -14, near: 10, far: 72 }); shadowRes(QUALITY === "high" ? 3072 : LIGHT ? 1536 : 2048); sun.shadow.bias = -0.0009; LIBFX.sunFrom = null; libNight = -1; keepShadows({ root: library, moving: libMovers() }); libLight(0); LIB_SEEN.stale = true; }
    else { sun.position.set(3, 40, 5); sun.target.position.set(0, 0, 0); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 10, far: 60 }); }
    sun.shadow.camera.updateProjectionMatrix(); LIB_VIEW.finished = true;
    hemi.color.setHex(0xfff1dc); hemi.groundColor.setHex(0x8a6a4a);
    libHomeView();
  },
  leave(done) { closeReader(); animateCamera(new THREE.Vector3(0, 3.2, -6), new THREE.Vector3(0, 2.4, -16), 1.4, done); },
  exit() {
    if (libSaved) Object.assign(controls, { minAzimuthAngle: libSaved.minA, maxAzimuthAngle: libSaved.maxA, minPolarAngle: libSaved.minP, maxPolarAngle: libSaved.maxP, maxDistance: libSaved.maxD });
    controls.minDistance = 8; bgGroup.visible = true; keepShadows(null); shadowRes(LIGHT ? 1024 : 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0;
  },
};
// while inside: light levels follow the Lights switch, desk lamps glow brighter at night; the view follows the window size
function updateLibrary(dt, time) {
  if (!libLight(dt)) { hemi.intensity = night ? 0.32 : 0.82; sun.intensity = night ? 0.12 : 0.95; fill.intensity = night ? 0.05 : 0.2; }
  updateLibraryLife(dt);
  const f = libFov(); if (Math.abs(camera.fov - f) > 0.1) { camera.fov = f; camera.updateProjectionMatrix(); }
  libClampCamera(); if (LIB_ON) { camera.updateMatrixWorld(); if ((LIB_SEEN.stale && (libNight === 0 || libNight === 1)) || LIB_SEEN.side < 6) libLook(); }
}
