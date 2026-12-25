/* js/ui/links.js — Links straight to a place: kogason2010.github.io/?go=library opens the lab and heads for the library
   (also ?go=nca, ?go=math, ?go=campus, ?go=basement, ?go=station, ?go=space). The address bar and the page title follow you as you move about,
   so copying the address shares wherever you are, and a bookmark or the history is named for the room.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const GO_ALIAS = { nca: "chem", chemistry: "chem", maths: "math", mathematics: "math", outside: "campus", sfc: "basement", downstairs: "basement", orbit: "space", "kogason-1": "station" };
// the address of a place (the lab is the plain address)
function placeLink(p) {
  const u = new URL(location.href); u.hash = "";
  if (p === "lab") u.searchParams.delete("go"); else u.searchParams.set("go", p === "chem" ? "nca" : p);
  return u.href;
}
(function () {
  const asked = (new URLSearchParams(location.search).get("go") || "").toLowerCase(), dest = GO_ALIAS[asked] || asked;
  if (dest && dest !== "lab" && PLACE_LIST.some(p => p.id === dest)) {
    // Defer only until the initial camera is set up. A monitor iframe or a slow
    // optional asset should not postpone navigation or interrupt later actions.
    // (DOMContentLoaded: every deferred script has run by then, main.js included, however slowly it arrived)
    document.addEventListener("DOMContentLoaded", () => requestAnimationFrame(() => {
      if (!travel && !TOUR.on && location.hash !== "#tour") travelTo(dest);
      liftArrivalCard();
    }), { once: true });
  } else liftArrivalCard();
  // the loading card index.html put up for the link: the trip's own fade takes it down on arrival; if the trip couldn't
  // start or gave up (a room that wouldn't load), it comes down here to show the lab instead of staying up
  function liftArrivalCard() {
    const html = document.documentElement; if (!html.classList.contains("arriving")) return;
    const id = setInterval(() => {
      if (travel || worldBusy) return;
      clearInterval(id); html.classList.remove("arriving");
      if (herePlace() !== dest && fadeEl.classList.contains("on")) fade(false, 300, () => {});
    }, 300);
  }
  // keep the address and the title in step with where you are (not mid-journey)
  const TITLE = document.title;
  let shown = dest || "lab", titled = "lab";
  setInterval(() => {
    const here = herePlace(); if (travel || worldBusy) return;
    if (here !== titled) { titled = here; const p = PLACE_LIST.find(x => x.id === here); document.title = here === "lab" || !p ? TITLE : `${p.name} · ${TITLE}`; }
    if (here === shown) return;
    shown = here; try { history.replaceState(null, "", placeLink(here)); } catch (e) { /* some embeds forbid it: fine */ }
  }, 700);
})();
