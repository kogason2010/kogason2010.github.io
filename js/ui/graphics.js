/* js/ui/graphics.js — The graphics settings: how sharp the picture is and how much is drawn. Both start on Auto, which
   suits them to the device and adjusts as you go (js/ui/perf.js, js/campus/atmosphere.js). Whatever is picked here is kept
   and remembered in this browser. A resolution takes effect at once; a new level of detail reloads the page.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const gfxEl = document.getElementById("gfx"), gfxBtn = document.getElementById("gfxBtn");
const inGraphics = el => !!(el && el.closest && el.closest("#gfx"));   // (typing in the panel isn't driving: js/campus/drive.js)
const DETAIL_NAME = { light: "Light", medium: "Medium", high: "High" };
const DETAIL_NOTE = {
  light: "Thinner grass, fewer trees and leaves. The smoothest, and easiest on a battery.",
  medium: "Fuller grass, trees and ivy, finer robots, and soft shadows indoors.",
  high: "The thickest grass and ivy, a softly blurred distance outside, and a floor that mirrors the lab. Best with a dedicated graphics card.",
};
// the usual sizes that are smaller than this view's own, then the view's own
function resolutionChoices() {
  const own = Math.min(stage.clientWidth, stage.clientHeight) * (window.devicePixelRatio || 1);
  return ["auto", ...[360, 480, 720, 1080, 1440, 2160].filter(p => p < own * 0.96), "full"];
}
const resolutionName = r => r === "auto" ? "Auto" : r === "full" ? "Full" : r === 2160 ? "4K" : r + "p";
function setResolution(r) {
  RESOLUTION = r; store("labResolution", r === "auto" ? null : String(r));
  renderer.setPixelRatio(pixelRatioFor(worldOn || spaceOn ? dprStart() : PIXELS_MAX)); PERF.cap = 9;
  renderGraphics();
}
function renderGraphics() {
  const list = resolutionChoices(), own = Math.min(stage.clientWidth, stage.clientHeight) * (window.devicePixelRatio || 1);
  // a size picked in a bigger window (or on another screen) than this one is the same as Full here
  const now = list.includes(RESOLUTION) ? RESOLUTION : "full", detail = QUALITY_CHOSEN ? QUALITY : "auto";
  const opts = (name, values, on, label) => values.map(v => `<label><input type="radio" name="${name}" value="${v}"${v === on ? " checked" : ""}><span>${label(v)}</span></label>`).join("");
  const had = document.activeElement && gfxEl.contains(document.activeElement) && document.activeElement.name;
  document.getElementById("gfxRes").innerHTML = opts("gfxRes", list, now, resolutionName);
  document.getElementById("gfxDetail").innerHTML = opts("gfxDetail", ["auto", "light", "medium", "high"], detail, v => v === "auto" ? "Auto" : DETAIL_NAME[v]);
  if (had) { const f = gfxEl.querySelector(`input[name="${had}"]:checked`); if (f) f.focus({ preventScroll: true }); }
  document.getElementById("gfxResNote").textContent = now === "auto" ? "Adjusts as you go, to keep things moving smoothly."
    : now === "full" ? `Every pixel of this window (${Math.round(own)} lines). The sharpest, and the most work.` : "Stays at this size. Lower is smoother, higher is sharper.";
  document.getElementById("gfxDetailNote").textContent = (detail === "auto" ? `${DETAIL_NAME[QUALITY]} suits this device. ` : "") + DETAIL_NOTE[QUALITY] + " Changing this reloads the page.";
}
// what's being drawn, and how often, twice a second while the panel is open
let gfxFrames = 0, gfxSince = 0;
function countFrames(t) {
  if (gfxEl.hidden) return;
  requestAnimationFrame(countFrames); gfxFrames++;
  if (t - gfxSince < 500) return;
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()), fps = Math.round(gfxFrames * 1000 / (t - gfxSince)); gfxFrames = 0;
  if (gfxSince) document.getElementById("gfxNow").textContent = `${Math.round(s.x)} × ${Math.round(s.y)} · ${fps} fps`;
  gfxSince = t;
}
function setGraphicsOpen(open) {
  if (open === !gfxEl.hidden) return;
  gfxEl.hidden = !open; gfxBtn.setAttribute("aria-expanded", String(open));
  if (!open) return;
  if (!placesMenu.hidden) setPlacesOpen(false);
  renderGraphics(); gfxSince = gfxFrames = 0; requestAnimationFrame(countFrames);
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()); document.getElementById("gfxNow").textContent = `${Math.round(s.x)} × ${Math.round(s.y)}`;
  gfxEl.querySelector("input:checked").focus({ preventScroll: true });
}
gfxBtn.addEventListener("click", () => setGraphicsOpen(gfxEl.hidden));
document.getElementById("gfxClose").addEventListener("click", () => { setGraphicsOpen(false); gfxBtn.focus({ preventScroll: true }); });
// (caught on its way down, before Escape can mean "go back to the lab" to anything else)
document.addEventListener("keydown", e => { if (e.key !== "Escape" || gfxEl.hidden) return; e.stopImmediatePropagation(); setGraphicsOpen(false); gfxBtn.focus({ preventScroll: true }); }, true);
gfxEl.addEventListener("change", e => {
  const { name, value } = e.target;
  if (name === "gfxRes") setResolution(Number(value) || value);
  else if (name === "gfxDetail") setQuality(value);
});
window.addEventListener("resize", () => { if (!gfxEl.hidden) renderGraphics(); });
