/* js/space/play.js — The buttons and sliders in the station's panels, for the exhibits that can be worked: tuning the
   quadrupole, a run on the GC, and what's in the spectrometer. The exhibits themselves are in js/space/exhibits.js.
   A panel with something to work has an empty <div data-work> in its text (js/space/aboard.js).
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const stiSeg = (name, opts, on) => `<div class="ws-seg sti-seg" role="group" aria-label="${name}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === on}">${t}</button>`).join("")}</div>`;
const stiPick = (el, v) => el.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === String(v))));
const STI_WORK = {
  stn_quad(el, q) {
    const name = k => `${QUAD.kinds[k][2]} ${Math.round(QUAD.kinds[k][0])}`;
    el.innerHTML = `${stiSeg("Tune to", [1, 0, 2].map(k => [Math.round(QUAD.kinds[k][0]), name(k)]), Math.round(QUAD.set))}
      <label class="m-slider"><span>Set to m/z <b data-r="set"></b></span><input type="range" min="160" max="265" step="1" data-r="tune"></label>
      <div class="sti-row"><button class="btn primary" type="button" data-r="scan">Scan 160 to 265</button><button class="btn" type="button" data-r="dc"></button></div><p class="sti-say" data-r="say" aria-live="polite"></p>`;
    const r = k => el.querySelector(`[data-r="${k}"]`), show = () => {
      const m = Math.round(QUAD.set), busy = !!q.scan; r("set").textContent = m; r("tune").value = m; stiPick(el.firstElementChild, busy ? "" : m); r("dc").textContent = QUAD.dc ? "Switch off the steady voltage" : "Switch the steady voltage back on"; r("scan").textContent = busy ? "Scanning…" : "Scan 160 to 265"; r("scan").disabled = busy;
      const through = QUAD.kinds.filter((_, k) => q.fate[k] === "through").map(k => k[2].toLowerCase()); if (busy) { if (!el.busy) r("say").textContent = "Both voltages are climbing together. Each ion gets its turn, and the board draws what reaches the detector."; } else r("say").textContent = !QUAD.dc ? `With only the radio-frequency field, it stops being a filter${through.length === 3 ? ": all three get through" : ", except for what's very light"}. Real instruments use it this way to carry every ion along.` : through.length ? `Only ${through.join(" and ")} gets through.` : "Nothing gets through at this setting."; el.busy = busy; };
    el.firstElementChild.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { q.set(+b.dataset.v); show(); } }); r("tune").addEventListener("input", e => { q.set(+e.target.value); show(); }); r("scan").addEventListener("click", () => { QUAD.dc = 1; q.start(); show(); }); r("dc").addEventListener("click", () => { q.set(QUAD.set, !QUAD.dc); show(); }); q.onChange = show; show();
  },
  stn_gc(el, q) {
    el.innerHTML = `${stiSeg("Oven", Object.entries(GCRUN.modes).map(([k, m]) => [k, m[0]]), q.mode)}<div class="sti-row"><button class="btn primary" type="button" data-r="go"></button></div><p class="sti-say" data-r="say" aria-live="polite"></p>`;
    const r = k => el.querySelector(`[data-r="${k}"]`); let said = ""; const show = () => {
      r("go").textContent = q.on ? "Start again" : "Inject"; const last = q.runs()[8].t, s = q.on ? "Nine straight-chain alkanes, from C8 to C16, are on their way through the column." : q.t < 0 ? "The sample is nine straight-chain alkanes, from C8 to C16, each one carbon longer than the last." : q.mode === "steady" ? `Held at one temperature, the first few crowd together and the last ones crawl. C16 would need ${Math.round(last)} minutes.` : "Warming as it goes, the oven brings each one out in its turn, evenly spaced and sharp."; if (s !== said) r("say").textContent = said = s; };
    el.firstElementChild.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; q.choose(b.dataset.v); stiPick(el.firstElementChild, q.mode); show(); }); r("go").addEventListener("click", () => { q.start(); show(); }); q.onChange = show; show();
  },
  stn_spec(el, q) {
    el.innerHTML = `${stiSeg("In the cell", Object.entries(SPECS).map(([k, s]) => [k, s.name]), q.of)}<label class="m-slider"><span>Strength <b data-r="k"></b></span><input type="range" min="0.25" max="2" step="0.05" value="${q.k}" data-r="str"></label><p class="sti-say" data-r="say" aria-live="polite"></p>`;
    const r = k => el.querySelector(`[data-r="${k}"]`), show = () => { r("k").textContent = `× ${q.k.toFixed(2)}`; r("str").disabled = q.of === "water"; const v = q.read(); r("say").textContent = q.of === "water" ? "Water lets all of it through, so this is what everything else is measured against." : `At ${v.at} nm, ${v.t < 1 ? "under 1" : Math.round(v.t)}% of the light gets through: an absorbance of ${v.a.toFixed(2)}.`; };
    el.firstElementChild.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; q.put(b.dataset.v); stiPick(el.firstElementChild, q.of); show(); }); r("str").addEventListener("input", e => { q.put(null, +e.target.value); show(); }); show();
  },
};
// a panel has just opened: give it its buttons (js/space/aboard.js asks)
function stiWork(key) { Object.values(STI.live).forEach(q => { q.onChange = null; }); const el = document.querySelector("#sheetBody [data-work], .sheet [data-work]"), f = STI_WORK[key]; if (el && f) { el.className = "sti-work"; f(el, STI.live[key.slice(4)]); } }
