/* js/lab/desktop.js — Flying into the monitor to KogasonOS, and, where the page can't simply go there, a card with the link.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const PORTFOLIO_URL = "https://kogason2010.github.io/os/";
const desk = document.getElementById("desk"), tbClock = document.getElementById("tbClock");
let deskOpen = false, savedView = null, camTween = null;
function tickClock() {
  const now = new Date();
  tbClock.innerHTML = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + "<br>" + now.toLocaleDateString();
}
setInterval(tickClock, 15000); tickClock();

function animateCamera(toPos, toTgt, dur, done) {
  camTween = { fromPos: camera.position.clone(), toPos, fromTgt: controls.target.clone(), toTgt, t: 0, dur, done };
  if (reduce) camTween.t = 1;
}
function openDesktop() {
  if (deskOpen) return;
  const home = focusHome ? { pos: focusHome.pos.clone(), tgt: focusHome.tgt.clone() } : { pos: camera.position.clone(), tgt: controls.target.clone() };
  focusHome = null;
  deskOpen = true;
  document.body.classList.add("os-mode");
  closeSheet(true); setHover(null);
  labelsEl.hidden = true; hint.hidden = true;
  tween = null; controls.enabled = false;
  savedView = home;
  const sb = new THREE.Box3().setFromObject(screenMesh), screenC = new THREE.Vector3(), ss = new THREE.Vector3();
  sb.getCenter(screenC); sb.getSize(ss);
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const fitH = (ss.y / 2) / tv, fitW = (ss.x / 2) / tv / camera.aspect;
  animateCamera(new THREE.Vector3(screenC.x, screenC.y, screenC.z + Math.max(fitH, fitW) * 1.02), screenC, 1.1, () => {
    if (EMBED && osLive) { enterOsFull(); return; }
    // Hosted on the same site (GitHub Pages): go straight to the desktop portfolio.
    if (/(^|\.)kogason2010\.github\.io$/.test(location.hostname)) { location.assign(PORTFOLIO_URL); return; }
    // Elsewhere (e.g. inside a viewer that blocks navigation): show a launch card with a real link.
    desk.hidden = false;
    requestAnimationFrame(() => desk.classList.add("show"));
    document.getElementById("launchLink").focus({ preventScroll: true });
  });
}
function closeDesktop(after) {
  if (!deskOpen || !savedView || wsOpen || sfcAppOpen) return;
  desk.classList.remove("show");
  setTimeout(() => {
    desk.hidden = true;
    animateCamera(savedView.pos, savedView.tgt, 1.0, () => {
      deskOpen = false; controls.enabled = true; controls.minDistance = 8;
      document.body.classList.remove("os-mode");
      labelsEl.hidden = pMode; if (!pMode) hint.hidden = false;
      if (typeof after === "function") after();
    });
  }, reduce ? 0 : 300);
}
document.getElementById("deskBack").addEventListener("click", () => closeDesktop());
