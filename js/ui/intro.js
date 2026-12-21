/* Keep the entry points visible until the visitor starts exploring. */
"use strict";

const tagToggle = document.getElementById("tagToggle");
const tagMore = document.getElementById("tagMore");
function setIntroOpen(open) {
  tagEl.classList.toggle("collapsed", !open);
  tagMore.inert = !open;
  tagToggle.setAttribute("aria-expanded", String(open));
  tagToggle.setAttribute("aria-label", open ? "Hide the introduction" : "Show the introduction");
}
function foldIntro() { setIntroOpen(false); }
tagToggle.addEventListener("click", e => {
  e.stopPropagation();
  setIntroOpen(tagEl.classList.contains("collapsed"));
});
tagEl.addEventListener("click", () => {
  if (tagEl.classList.contains("collapsed")) setIntroOpen(true);
});
cv.addEventListener("pointerdown", foldIntro);
cv.addEventListener("wheel", foldIntro, { passive: true });
