/* js/core/places.js — Indoor places you reach from the campus (the NCA LC lab, the library). Each registers in PLACES
   with how to build it (and, for the loading card, its title, what building it is called, and whether it is built yet),
   set up its view, and leave it; enterPlace() and leavePlace() handle the fades and the UI.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const PLACES = {};
function setPlaceUI(name) {
  const P = PLACES[name], inside = !!P;
  if (inside) foldIntro();
  levelBtn.hidden = inside; particleBtn.hidden = inside;
  hint.textContent = inside ? P.hint : HINT_UP;
  document.getElementById("eyebrow").textContent = inside ? P.eyebrow : "kogason2010 · lab 01";
  if (osFrame) osFrame.style.visibility = inside ? "hidden" : "";
}
// Doors take you outside. A menu choice or deep link can go directly between
// indoor rooms without generating the campus, its textures or its lighting.
function clearIndoorPlace() {
  const previous = PLACES[level];
  if (previous) {
    previous.group.visible = false;
    if (previous.exit) previous.exit();
  }
  level = "up";
  teardownWorld();  // also restores the indoor camera, lighting and shadow bounds
}

function enterPlace(name) {
  const P = PLACES[name];
  if (!P || worldBusy || lvl || deskOpen || pMode) return;
  if (!prepareRoom(name, () => enterPlace(name))) return;
  if (!worldOn && level === "up") {
    labView = { pos: camera.position.clone(), tgt: controls.target.clone() };
    if (TOUR.on && TOUR.labHome) labView = TOUR.labHome;
  }
  worldBusy = true;
  setHover(null);
  controls.enabled = false;
  const walkIn = () => {
    clearIndoorPlace();
    lab.visible = false; basement.visible = false; P.group.visible = true; level = name;
    focusHome = null; tween = null; controls.enabled = true;
    P.enter();
    setPlaceUI(name); labelsEl.hidden = false; hint.hidden = false;
  };
  fade(true, 420, async () => {
    // the first time in, the building is built behind the loading card
    if (P.built && !P.built()) await runWithLoader(P.title, "Walking in", [[P.building || "Building the room", () => P.build()], ["Getting the view ready", at => { walkIn(); return warmUp(at); }, 3], ...(P.settle ? [P.settle] : [])]);
    else { P.build(); walkIn(); }
    fade(false, 600, () => { worldBusy = false; });
  });
}

function returnToLab() {
  if (worldBusy || !PLACES[level] || deskOpen) return;
  worldBusy = true;
  setHover(null);
  controls.enabled = false;
  fade(true, 420, async () => {
    clearIndoorPlace();
    // A visit via the campus leaves the lab door open. This shortcut skips
    // the walk back through it, so close it while the view is still faded.
    doorGoal = 0;
    updateDoor(1);
    lab.visible = true; await firstLab();
    setPlaceUI(null);
    if (osFrame) placeOsFrame();
    camera.position.copy(labView.pos);
    controls.target.copy(labView.tgt);
    camera.lookAt(controls.target);
    controls.minDistance = 8;
    controls.enabled = true;
    labelsEl.hidden = false;
    hint.hidden = false;
    fade(false, 600, () => { worldBusy = false; });
  });
}

// Back out onto the campus beside the building, including on a first outdoor visit.
function leavePlace() {
  const P = PLACES[level];
  if (!P || worldBusy || deskOpen) return;
  if (!prepareRoom("campus", leavePlace)) return;
  treeTextures();
  worldBusy = true; focusHome = null; tween = null; closeSheet(true); setHover(null);
  labelsEl.hidden = true; hint.hidden = true; controls.enabled = false;
  P.leave(() => fade(true, 420, async () => {
    P.group.visible = false; P.exit && P.exit(); level = "up"; setPlaceUI(null);
    if (P.door) P.door.hinted = true;
    await showCampus(P.spawn);
    fade(false, 600, () => { worldBusy = false; });
  }));
}
