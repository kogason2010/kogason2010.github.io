/* js/ui/places-menu.js — The Places menu and direct indoor travel.
   Doors still lead outside; the station is by way of the campus and orbit, in one go.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const PLACE_LIST = [
  { id: "lab", name: "Kogason Lab", note: "Instruments, the robot, the projects" },
  { id: "basement", name: "Basement SFC suite", note: "Supercritical fluid chromatography" },
  { id: "campus", name: "Campus", note: "Drive the robot outside" },
  { id: "chem", name: "NCA", note: "The LC lab, with a live LC run" },
  { id: "library", name: "Library", note: "Every project, shelved by technique" },
  { id: "math", name: "Mathematics", note: "Yang–Mills and the mass gap" },
  { id: "station", name: "Space station", note: "KOGASON-1, the lab in orbit" },
  { id: "space", name: "Low Earth orbit", note: "Fly round it, and through the gates" },
];
const placesBtn = document.getElementById("placesBtn"), placesMenu = document.getElementById("placesMenu");
const herePlace = () => spaceOn ? (ABD.on ? "station" : "space") : worldOn ? "campus" : level === "up" ? "lab" : level === "down" ? "basement" : level;
function renderPlaces() {
  const here = herePlace();
  placesMenu.innerHTML = `<button type="button" role="menuitem" class="pm-tour" data-tour><b>Take the tour</b><span>Every room, in a few minutes</span></button>` + PLACE_LIST.map(p =>
    `<button type="button" role="menuitem" data-place="${p.id}"${p.id === here ? ' aria-current="true"' : ""}><b>${p.name}</b><span>${p.id === here ? "You're here" : p.note}</span></button>`).join("") +
    `<button type="button" role="menuitem" class="pm-gfx" data-graphics><b>Graphics settings</b><span>Resolution and detail</span></button>`;
}
function setPlacesOpen(open) {
  if (open) { renderPlaces(); setGraphicsOpen(false); }   // (they open in the same corner)
  placesMenu.hidden = !open; placesBtn.setAttribute("aria-expanded", String(open));
  if (open) { const f = placesMenu.querySelector("button:not([aria-current])"); if (f) f.focus({ preventScroll: true }); }
}
placesBtn.addEventListener("click", e => { e.stopPropagation(); setPlacesOpen(placesMenu.hidden); });
document.addEventListener("click", e => { if (!placesMenu.hidden && !placesMenu.contains(e.target)) setPlacesOpen(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !placesMenu.hidden) { setPlacesOpen(false); placesBtn.focus(); } });
// the arrow keys move through the menu, as in any menu (Home and End jump to the ends); Tab leaves it and closes it
placesMenu.addEventListener("keydown", e => {
  if (e.key === "Tab") { setPlacesOpen(false); return; }
  const items = [...placesMenu.querySelectorAll('[role^="menuitem"]')], i = items.indexOf(document.activeElement);
  const n = e.key === "ArrowDown" ? (i + 1) % items.length : e.key === "ArrowUp" ? (i - 1 + items.length) % items.length : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1;
  if (n < 0) return;
  e.preventDefault(); items[n].focus();
});
placesMenu.addEventListener("click", e => { if (e.target.closest("[data-graphics]")) { setPlacesOpen(false); setGraphicsOpen(true); return; } const b = e.target.closest("[data-place]"); if (!b) return; setPlacesOpen(false); travelTo(b.dataset.place); });

// up there, which is reached by way of the campus. While you're on the way the screen stays covered (js/campus/drive.js), so it's one journey
const skyward = d => d === "space" || d === "station";
const passing = () => !!travel && skyward(travel.dest) && worldOn && herePlace() !== travel.dest;
// one step toward the destination each time nothing else is moving, until we arrive (or give up if 20 s pass and no step gets going)
let travel = null;
function cancelTravel() {
  if (travel) clearInterval(travel.id);
  travel = null;
}
function travelTo(dest, onArrival) {
  cancelTravel();
  if (herePlace() === dest && !worldBusy) {
    if (onArrival) onArrival();
    return;
  }
  foldIntro();
  if (deskOpen) closeDesktop();
  if (pMode) setParticleMode(false);
  if (wsOpen) closeWorkstation(); if (sfcAppOpen) closeSfcApp(); if (lcAppOpen) closeLcApp(); if (readerOpen) closeReader();
  closeSheet();
  const now = performance.now();
  travel = { dest, onArrival, t0: now, tick: now, id: setInterval(travelStep, 150) };
  travelStep();
}
function travelStep() {
  const T = travel; if (!T) return;
  // a long frame (building a room, or a slow device drawing the campus for the first time) holds this timer up too: that
  // isn't the journey stalling, so it doesn't count toward giving up
  const now = performance.now(); if (T.tick && now - T.tick > 1000) T.t0 += now - T.tick; T.tick = now;
  if (worldBusy || lvl || deskOpen || pMode || camTween || P?.points.visible) { T.t0 = now; return; }      // still moving: wait for it to finish
  if (now - T.t0 > 20000) { cancelTravel(); if (fadeEl.classList.contains("on")) fade(false, 400, () => {}); return; }
  const here = herePlace(), d = T.dest;
  if (here === d) {
    cancelTravel();
    if (T.onArrival) T.onArrival();
    return;
  }
  if (here === "basement") goLevel("up");
  else if (Object.hasOwn(PLACES, d)) enterPlace(d);
  else if (here === "lab") { if (d === "basement") goLevel("down"); else enterWorld(); }
  else if (here === "space" || here === "station") { if (d === "station") goAboard(); else if (d === "space") goOutside(); else if (d === "campus") leaveSpace(); else exitWorld(); }
  else if (here === "campus") { if (skyward(d)) enterSpace(); else exitWorld(); }
  else if (d === "lab" || d === "basement") returnToLab();
  else leavePlace();
}
