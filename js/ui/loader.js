/* js/ui/loader.js — The loading card. Going somewhere new for the first time (the campus, NCA, the library, the maths
   building, space) builds it while the screen is faded out; this card sits on the fade with where you're going, a
   progress bar that moves between the build's steps, what it's doing, and a tip. Also the keyboard shortcut for a hard
   refresh, written for the visitor's computer.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const loaderEl = document.getElementById("loader");
const IS_MAC = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || "");
const NO_KEYS = window.matchMedia("(hover: none)").matches;   // phones and tablets: no keyboard shortcut to offer
// the hard-refresh shortcut as keycaps
function refreshKeys() { return `<span class="keys">${(IS_MAC ? ["⌘", "Shift", "R"] : ["Ctrl", "Shift", "R"]).map(k => `<kbd>${k}</kbd>`).join("<span>+</span>")}</span>`; }
document.querySelectorAll(".refresh-keys").forEach(el => { el.innerHTML = refreshKeys(); });

const REFRESH_TIP = NO_KEYS
  ? "This lab is updated often. If something looks out of date, reload the page to get the newest version."
  : `This lab is updated often. If something looks out of date, press ${refreshKeys()} to load the newest version.`;
const LOAD_TIPS = [
  "Use <b>Places</b> in the top corner to jump straight to any building.",
  NO_KEYS ? "Hold <b>Fly</b> to take off and see the campus from above." : "Hold <b>Space</b> to take off and see the campus from above.",
  "Things have gone missing around campus. A hint appears when you're close to one.",
  "Turn the <b>lights off</b> for night: windows glow and the fountain lights up.",
  "Every glowing tag opens something: an instrument, a project, a tool you can use.",
];
let loaderTips = 0, loading = 0;
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
function setLoaderProgress(p) { loaderEl.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(3)); }

// the first time you come to the lab, when a link took you somewhere else to begin with
async function firstLab() { if (!labReady) await runWithLoader("The lab", "Coming in", [["Getting the view ready", at => readyLab(at)]]); }
// Show the card (the screen is already faded) and run steps, [label, fn, share], a frame apart so the bar and label can move
// between them. A step may take its time (return a promise) and say how far it has got; share: how much of the bar it's
// worth (1 if not given). A step that throws is logged and skipped, so the fade never gets stuck. While the card is up the
// view behind it isn't drawn (js/main.js).
async function runWithLoader(title, eyebrow, steps) {
  document.getElementById("loaderTitle").textContent = title;
  document.getElementById("loaderEyebrow").textContent = eyebrow;
  // the first tip fits where you're going: the campus explains its game, the library its tags
  const first = { Campus: LOAD_TIPS[2], Library: LOAD_TIPS[4], Orbit: "Fly through all eight gates, or up into the lit hatch under the station to go aboard.", "KOGASON-1": "Float up to anything with a tag, and look in on the cupola: its windows face the Earth.",
    NCA: "Press <b>Inject</b> at the LC workstation and watch the chromatogram build.", Mathematics: "The glowing lattice is a real simulation. Its panel has a slider that changes the physics." }[title] || "Select <b>Library</b> indoors to search the app notes and tools.";
  const tip = loaderTips === 0 ? first
    : loaderTips % 3 === 2 ? REFRESH_TIP : LOAD_TIPS[(loaderTips * 2 + Math.floor(Math.random() * 2)) % LOAD_TIPS.length];
  document.getElementById("loaderTip").innerHTML = tip; loaderTips++;
  setLoaderProgress(0.04); loaderEl.hidden = false; loading++;
  await nextFrame(); await nextFrame();
  const all = steps.reduce((a, s) => a + (s[2] || 1), 0); let done = 0;
  for (let i = 0; i < steps.length; i++) {
    document.getElementById("loaderStep").textContent = steps[i][0] + "…";
    const from = done, share = steps[i][2] || 1, at = p => setLoaderProgress(0.04 + 0.94 * (from + share * p) / all); done += share; at(0);
    await nextFrame();
    try { await steps[i][1](at); } catch (err) { console.error(err); }
  }
  setLoaderProgress(1); document.getElementById("loaderStep").textContent = "Ready"; loading--;
  await nextFrame();
}
