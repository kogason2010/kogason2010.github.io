/* js/ui/labels.js — Floating tags, hover, clicking things in the scene, and the info sheet.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- Labels, hover, picking ---------- */
const labelsEl = document.getElementById("labels"), tagEl = document.querySelector(".tag"), toolsEl = document.querySelector(".tools");
// one floating tag per clickable group; rooms built later (the Chemistry lab) add theirs with addHotButton
function addHotButton(h) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "hot";
  const t = document.createElement("span"); t.className = "lbl"; t.textContent = h.label; b.appendChild(t);   // (a crowded tag hides its name: see main.js)
  b.addEventListener("click", () => openSection(h.key));
  b.addEventListener("pointerenter", () => setHover(h.key));
  b.addEventListener("pointerleave", () => setHover(null));
  labelsEl.appendChild(b); h.el = b;
  h.group.traverse(o => { if (o.isMesh && o.material.emissive && !o.material.userData.noHover) o.userData.baseEmissive = o.material.emissive.clone(); });
}
hotspots.forEach(addHotButton);

let hovered = null;
function setHover(key) {
  if (hovered === key) return;
  hovered = key;
  hotspots.forEach(h => {
    const on = h.key === key;
    h.el.classList.toggle("on", on);
    h.group.traverse(o => { if (o.isMesh && o.userData.baseEmissive) o.material.emissive.set(on ? 0x1d3358 : o.userData.baseEmissive); });
  });
  renderer.domElement.style.cursor = key ? "pointer" : "grab";
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const pickables = hotspots.map(h => h.group);
function toNDC(ev, out) {
  const r = renderer.domElement.getBoundingClientRect();
  out.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
}
function botHit(ev) {
  if (pMode || deskOpen || !lab.visible || level !== "up" || lvl) return false;
  toNDC(ev, ndc); ray.setFromCamera(ndc, camera);
  return ray.intersectObject(bot, true).length > 0;
}
// tapping open floor drops a mess for the robot to find
function floorHit(ev) {
  if (pMode || deskOpen || !lab.visible || reduce || level !== "up" || lvl) return;
  toNDC(ev, ndc); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(lab, true).find(h => h.object.isMesh && h.object.visible && !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.2 && h.object.parent !== spotLayer));
  if (hit && hit.point.y < 0.03) tapFloor(hit.point.x, hit.point.z);
}
function pick(ev) {
  if (pMode) return null;
  toNDC(ev, ndc);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(hotspots.filter(h => h.level === level).map(h => h.group), true)[0];
  if (!hit) return null;
  let o = hit.object; while (o && !o.userData.key) o = o.parent;
  return o ? o.userData.key : null;
}
let downAt = null;
const cv = renderer.domElement;
cv.addEventListener("pointermove", ev => {
  if (worldOn || worldBusy) return;
  toNDC(ev, pointerNDC); pointerIn = true;
  if (ev.pointerType === "mouse" && !downAt) { const k = pick(ev); setHover(k); botHover = !k && botHit(ev); cv.style.cursor = k || botHover ? "pointer" : "grab"; }
});
cv.addEventListener("pointerleave", () => { pointerIn = false; botHover = false; });
cv.addEventListener("pointerdown", ev => { downAt = { x: ev.clientX, y: ev.clientY }; toNDC(ev, pointerNDC); pointerIn = true; });
cv.addEventListener("pointerup", ev => {
  if (worldOn || worldBusy) { downAt = null; return; }
  if (downAt && Math.hypot(ev.clientX - downAt.x, ev.clientY - downAt.y) < 6) { if (botHit(ev)) pokeBot(); else { const k = pick(ev); if (k) openSection(k); else floorHit(ev); } }
  downAt = null;
  if (ev.pointerType !== "mouse") pointerIn = false;
});

/* ---------- Sheet ---------- */
const sheet = document.getElementById("sheet");
const hint = document.getElementById("hint");
// The hint says how to get about, in a touch screen's words on one. Once you've got going it fades, until there's a new one
const TOUCH = window.matchMedia("(hover: none)").matches; let hintTimer = 0;
function setHint(text) {
  if (TOUCH) text = text.replace("scroll or pinch to zoom", "pinch to zoom").replace("select a glowing", "tap a glowing");
  hint.textContent = text.split(" · ").map(s => s.length < 24 ? s.replace(/ /g, "\u00a0") : s).join(" · ");   // (the short parts stay whole when it takes two lines)
  clearTimeout(hintTimer); hintTimer = 0; hint.classList.remove("read");
}
function hintDone() { if (!hintTimer && !hint.hidden) hintTimer = setTimeout(() => hint.classList.add("read"), 8000); }
setHint(hint.textContent);
cv.addEventListener("pointerdown", hintDone); cv.addEventListener("wheel", hintDone, { passive: true });
window.addEventListener("keydown", e => { if (/^(Key[WASD]|Arrow|Space)/.test(e.code)) hintDone(); });
const sheetBody = document.getElementById("sheetBody");
function openSection(key, focusScene = true) {
  if (worldBusy || travel || deskOpen) return;   // (deskOpen: a workstation is open, or the camera is still on its way back from one, which must finish)
  if (key === "desktop") { openDesktop(); return; }
  if (key === "icpc") { openWorkstation(); return; }
  if (key === "stairs") { goLevel("down"); return; }
  if (key === "exit") { enterWorld(); return; }
  if (key === "sfcpc") { openSfcApp(); return; }
  if (key === "upstairs") { goLevel("up"); return; }
  if (key === "lcpc") { openLcApp(); return; }
  if (key === "chemExit" || key === "libExit" || key === "mathExit") { leavePlace(); return; }
  if (lvl) return;
  const s = SECTIONS[key]; if (!s) return;
  document.getElementById("sheetKicker").textContent = s.kicker;
  document.getElementById("sheetTitle").textContent = s.title;
  sheetBody.innerHTML = s.html;
  if (sheet.classList.contains("closed")) sheetOpener = document.activeElement;
  sheet.classList.remove("closed"); sheet.setAttribute("aria-hidden", "false"); sheet.inert = false; document.body.classList.add("sheet-open");
  hint.hidden = true;
  sheetBody.scrollTop = 0; if (sheetBody.scrollHeight > sheetBody.clientHeight + 2) sheetBody.tabIndex = 0; else sheetBody.removeAttribute("tabindex");   // (so the arrow keys can scroll it)
  if (focusScene) focusOn(hotspots.find(x => x.key === key));
  else unfocus();
  const field = key === "libCatalog" && document.getElementById("libSearch");
  (field || document.getElementById("closeBtn")).focus({ preventScroll: true });
}
// closing a panel yourself (its × or Escape) puts the keyboard focus back on whatever opened it, usually its tag
let sheetOpener = null;
function returnFocus() {
  const el = sheetOpener; sheetOpener = null;
  if (el && el !== document.body && el.isConnected && el.getClientRects().length) el.focus({ preventScroll: true });
}
function closeSheet(keepHint) {
  // (inert as well as hidden: the slid-away panel's close button mustn't take Tab focus off-screen)
  sheet.classList.add("closed"); sheet.setAttribute("aria-hidden", "true"); sheet.inert = true; document.body.classList.remove("sheet-open");
  if (!keepHint && !pMode) hint.hidden = false;
  unfocus();
}
sheetBody.addEventListener("click", e => { const to = e.target.closest("[data-section]"); if (to) { openSection(to.dataset.section, false); return; } if (e.target.closest("[data-particles]")) setParticleMode(true); if (e.target.closest("[data-sfcapp]")) openSfcApp(); if (e.target.closest("[data-lcapp]")) openLcApp(); });
document.getElementById("closeBtn").addEventListener("click", () => { closeSheet(); returnFocus(); });
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!document.getElementById("placesMenu").hidden || !document.getElementById("gfx").hidden) return;   // the Places menu and the graphics panel close themselves (js/ui/places-menu.js, js/ui/graphics.js); nothing else should go with them
  if (spaceOn && typeof aboardEscape === "function" && aboardEscape()) return;   // (aboard the station: js/space/aboard.js)
  if (worldOn) exitWorld(); else if (readerOpen) closeReader(); else if (lcAppOpen) closeLcApp(); else if (sfcAppOpen) closeSfcApp(); else if (wsOpen) closeWorkstation(); else if (deskOpen) closeDesktop(); else if (pMode) setParticleMode(false); else if (!sheet.classList.contains("closed")) { closeSheet(); returnFocus(); } else closeSheet();
});

// toolbar buttons that show only an icon on narrower screens (css/style.css) name themselves in a tooltip; the name is read
// when the pointer arrives because it changes ("Lights off" / "Lights on", "Go downstairs" / "Go upstairs")
document.querySelectorAll(".tools .compact").forEach(b => b.addEventListener("pointerenter", () => { const l = b.querySelector(".lbl"); if (l) b.title = l.textContent; }));
