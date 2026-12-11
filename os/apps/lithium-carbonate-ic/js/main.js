/* Trace anions in lithium carbonate: charts and tables. Plain JavaScript, no dependencies. Data comes from data/lc-data.js (window.LC). */
(function () {
  "use strict";
  const LC = window.LC;
  const COLORS = { Fluoride: "#63d3ff", Chloride: "#7ee0a8", Nitrite: "#ffd36e", Bromide: "#ff9d6e", Nitrate: "#8ea2ff", Phosphate: "#c39bff", Sulfate: "#ff7fb6" };
  const TRACE_COLORS = { std10: "#e9eef4", sample1: "#63d3ff", sample2: "#3aa8d8", blank: "#97a3b3", std50: "#ffb877", spike1: "#7ee0a8", spike2: "#4fb884" };
  const SHORT = { Fluoride: "F⁻", Chloride: "Cl⁻", Nitrite: "NO₂⁻", Bromide: "Br⁻", Nitrate: "NO₃⁻", Phosphate: "PO₄³⁻", Sulfate: "SO₄²⁻" };
  const css = getComputedStyle(document.documentElement);
  const C = { line: "rgba(160,185,215,.13)", strong: "rgba(170,195,225,.35)", muted: "#97a3b3", dim: "#6f7b8c", text: "#e9eef4", mono: css.getPropertyValue("--mono") || "monospace" };
  const $ = (s, el = document) => el.querySelector(s);
  const fmt = (v, d = 1) => v == null || Number.isNaN(v) ? "–" : v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---- canvas helper: crisp at any DPR, redraws on resize ---- */
  function surface(host, draw) {
    const cv = $("canvas", host), ctx = cv.getContext("2d");
    const s = { cv, ctx, w: 0, h: 0, draw: () => {} };
    s.draw = () => { const dpr = Math.min(window.devicePixelRatio || 1, 2); const r = host.getBoundingClientRect();
      s.w = r.width; s.h = r.height; cv.width = Math.round(s.w * dpr); cv.height = Math.round(s.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, s.w, s.h); draw(ctx, s.w, s.h); };
    new ResizeObserver(() => s.draw()).observe(host);
    return s;
  }
  function niceTicks(lo, hi, n = 5) {
    const span = hi - lo || 1, step0 = span / n, mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= n) || 10 * mag;
    const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(+v.toFixed(10));
    return { ticks: out, step };
  }
  function axes(ctx, P, w, h, xr, yr, xl, yl, xFmt, yFmt) {
    ctx.font = `11px ${C.mono}`; ctx.lineWidth = 1;
    const X = (v) => P.l + (v - xr[0]) / (xr[1] - xr[0]) * (w - P.l - P.r), Y = (v) => h - P.b - (v - yr[0]) / (yr[1] - yr[0]) * (h - P.t - P.b);
    const yt = niceTicks(yr[0], yr[1], 5), xt = niceTicks(xr[0], xr[1], Math.max(4, Math.floor((w - P.l - P.r) / 80)));
    ctx.fillStyle = C.dim; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    yt.ticks.forEach((v) => { const y = Math.round(Y(v)) + .5; ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(P.l, y); ctx.lineTo(w - P.r, y); ctx.stroke(); ctx.fillText(yFmt(v, yt.step), P.l - 8, y); });
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    xt.ticks.forEach((v) => { const x = Math.round(X(v)) + .5; ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(x, h - P.b); ctx.lineTo(x, h - P.b + 4); ctx.stroke(); ctx.fillText(xFmt(v, xt.step), x, h - P.b + 8); });
    ctx.strokeStyle = C.strong; ctx.beginPath(); ctx.moveTo(P.l, h - P.b + .5); ctx.lineTo(w - P.r, h - P.b + .5); ctx.stroke();
    ctx.fillStyle = C.muted; ctx.textAlign = "right"; ctx.fillText(xl, w - P.r, h - P.b + 24);
    ctx.save(); ctx.translate(14, P.t); ctx.rotate(-Math.PI / 2); ctx.textAlign = "right"; ctx.textBaseline = "top"; ctx.fillText(yl, 0, 0); ctx.restore();
    return { X, Y };
  }
  const decimals = (step) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  function showReadout(el, html, x, y, host) {
    el.innerHTML = html; el.classList.add("show");
    const r = host.getBoundingClientRect(), bw = el.offsetWidth, bh = el.offsetHeight;
    el.style.left = Math.min(Math.max(x + 14, 0), r.width - bw) + (x + 14 + bw > r.width ? -(bw + 28) : 0) + "px";
    el.style.top = Math.max(0, Math.min(y - bh - 10, r.height - bh)) + "px";
  }

  /* ---- ion chips ---- */
  $("#ion-list").innerHTML = LC.analytes.map((a) => `<span class="ion"><i style="background:${COLORS[a.name]}"></i>${a.name} ${SHORT[a.name]}</span>`).join("");

  /* ================= Chromatogram viewer ================= */
  const PRESETS = {
    std: { on: ["std10"], range: [0, 11], caption: "10 ppm seven-anion standard. Fluoride, chloride, nitrite, bromide and nitrate elute in the first 5.5 minutes; phosphate and sulfate follow at 8.1 and 9.5 minutes." },
    sample: { on: ["sample1", "sample2", "blank"], range: [0, 11], caption: "The 1.0 g/L lithium carbonate solution (both injections) against the water blank. The peaks before fluoride, at 1.7 and 2.4 minutes, do not coincide with any of the seven anions. The negative dips at 6.2 minutes and at sulfate's retention time (9.45 minutes) appear only in the lithium carbonate runs; no anion peak rises above the noise." },
    spike: { on: ["std50", "spike1", "spike2"], range: [0, 11], caption: "The spiked sample (50 ppm of each anion in 0.5 g/L lithium carbonate) overlaid on the 50 ppm check standard injected alongside it. The peaks match in height and retention time." },
  };
  const chromHost = $("#chrom"), chromRead = $(".readout", chromHost);
  const state = { on: new Set(PRESETS.std.on), range: [0, 11], drag: null, hover: null };
  const traceById = Object.fromEntries(LC.traces.map((t) => [t.id, t]));
  const tbar = $("#chrom-traces");
  tbar.innerHTML = '<span class="label-sm">Traces</span>' + LC.traces.map((t) =>
    `<button class="chip" data-trace="${t.id}" aria-pressed="false"><i style="background:${TRACE_COLORS[t.id]}"></i>${esc(t.label)}</button>`).join("");
  const P = { l: 64, r: 16, t: 18, b: 44 };
  let chromGeom = null;
  const chrom = surface(chromHost, (ctx, w, h) => {
    const [x0, x1] = state.range, dt = LC.dt;
    const on = LC.traces.filter((t) => state.on.has(t.id));
    let lo = Infinity, hi = -Infinity;
    on.forEach((t) => { const i0 = Math.max(0, Math.floor(x0 / dt)), i1 = Math.min(t.y.length - 1, Math.ceil(x1 / dt));
      for (let i = i0; i <= i1; i++) { const v = t.y[i]; if (v < lo) lo = v; if (v > hi) hi = v; } });
    if (!on.length) { lo = 0; hi = 1; }
    const pad = (hi - lo) * .08 || .1; const yr = [lo - pad, hi + pad * 2.2];
    const { X, Y } = axes(ctx, P, w, h, [x0, x1], yr, "min", "µS/cm", (v, s) => v.toFixed(decimals(s)), (v, s) => v.toFixed(Math.min(3, decimals(s))));
    chromGeom = { X, Y, x0, x1 };
    ctx.save(); ctx.beginPath(); ctx.rect(P.l, P.t - 6, w - P.l - P.r, h - P.t - P.b + 6); ctx.clip();
    // anion retention windows
    const showIds = on.some((t) => t.id.startsWith("std") || t.id.startsWith("spike"));
    ctx.font = `10.5px ${C.mono}`; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    LC.analytes.forEach((a) => { const x = X(a.rt); if (x < P.l || x > w - P.r) return;
      ctx.strokeStyle = COLORS[a.name] + (showIds ? "55" : "30"); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, P.t + 14); ctx.lineTo(x, h - P.b); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = COLORS[a.name]; ctx.fillText(SHORT[a.name], x, P.t + 12); });
    // traces
    on.forEach((t) => { ctx.strokeStyle = TRACE_COLORS[t.id]; ctx.lineWidth = 1.5; ctx.beginPath();
      const i0 = Math.max(0, Math.floor(x0 / dt) - 1), i1 = Math.min(t.y.length - 1, Math.ceil(x1 / dt) + 1);
      for (let i = i0; i <= i1; i++) { const x = X(i * dt), y = Y(t.y[i]); i === i0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); });
    // drag box / hover line
    if (state.drag) { const a = Math.min(state.drag.a, state.drag.b), b = Math.max(state.drag.a, state.drag.b);
      ctx.fillStyle = "rgba(99,211,255,.08)"; ctx.fillRect(a, P.t, b - a, h - P.t - P.b); }
    if (state.hover != null && !state.drag) { const x = X(state.hover); ctx.strokeStyle = C.strong; ctx.beginPath(); ctx.moveTo(x, P.t); ctx.lineTo(x, h - P.b); ctx.stroke();
      on.forEach((t) => { const i = Math.round(state.hover / dt); if (t.y[i] == null) return; ctx.fillStyle = TRACE_COLORS[t.id]; ctx.beginPath(); ctx.arc(x, Y(t.y[i]), 3, 0, 7); ctx.fill(); }); }
    ctx.restore();
  });
  function syncChips() { tbar.querySelectorAll("[data-trace]").forEach((b) => b.setAttribute("aria-pressed", state.on.has(b.dataset.trace))); }
  function applyPreset(k) {
    const p = PRESETS[k]; state.on = new Set(p.on); state.range = p.range.slice();
    $("#chrom-presets").querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.preset === k));
    $("#chrom-caption").textContent = p.caption; syncChips(); chrom.draw();
  }
  $("#chrom-presets").addEventListener("click", (e) => { const b = e.target.closest("[data-preset]"); if (b) applyPreset(b.dataset.preset); });
  tbar.addEventListener("click", (e) => { const b = e.target.closest("[data-trace]"); if (!b) return; const id = b.dataset.trace;
    state.on.has(id) ? state.on.delete(id) : state.on.add(id); $("#chrom-presets").querySelectorAll("[data-preset]").forEach((x) => x.setAttribute("aria-pressed", "false")); syncChips(); chrom.draw(); });
  document.querySelectorAll("[data-goto]").forEach((a) => a.addEventListener("click", () => applyPreset(a.dataset.goto)));
  const cv = $("canvas", chromHost);
  const tAt = (clientX) => { const r = cv.getBoundingClientRect(), x = clientX - r.left; const { x0, x1 } = chromGeom;
    return { x, t: x0 + (x - P.l) / (r.width - P.l - P.r) * (x1 - x0) }; };
  cv.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") return; const { x } = tAt(e.clientX); state.drag = { a: x, b: x }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => {
    const { x, t } = tAt(e.clientX);
    if (state.drag) { state.drag.b = x; chromRead.classList.remove("show"); chrom.draw(); return; }
    if (t < state.range[0] || t > state.range[1]) { state.hover = null; chromRead.classList.remove("show"); chrom.draw(); return; }
    state.hover = Math.round(t / LC.dt) * LC.dt; chrom.draw();
    const i = Math.round(t / LC.dt), rows = LC.traces.filter((tr) => state.on.has(tr.id)).map((tr) =>
      `<div class="r"><i style="background:${TRACE_COLORS[tr.id]}"></i>${fmt(tr.y[i], 4)}</div>`).join("");
    showReadout(chromRead, `<div>${fmt(i * LC.dt, 2)} min</div>${rows}`, x, e.clientY - cv.getBoundingClientRect().top, chromHost);
  });
  cv.addEventListener("pointerup", (e) => { if (!state.drag) return; const a = Math.min(state.drag.a, state.drag.b), b = Math.max(state.drag.a, state.drag.b);
    if (b - a > 12) { const ta = tAt(a + cv.getBoundingClientRect().left).t, tb = tAt(b + cv.getBoundingClientRect().left).t; state.range = [Math.max(0, ta), Math.min(11, tb)]; }
    state.drag = null; chrom.draw(); });
  cv.addEventListener("pointerleave", () => { state.hover = null; chromRead.classList.remove("show"); chrom.draw(); });
  cv.addEventListener("dblclick", () => { state.range = [0, 11]; chrom.draw(); });
  applyPreset("std");

  /* ================= Calibration ================= */
  let calIdx = 0;
  const calHost = $("#cal"), calRead = $(".readout", calHost);
  $("#cal-pick").innerHTML = '<span class="label-sm">Anion</span>' + LC.analytes.map((a, i) =>
    `<button class="chip" data-i="${i}" aria-pressed="${i === 0}"><i style="background:${COLORS[a.name]}"></i>${a.name}</button>`).join("");
  let calPts = [];
  const CP = { l: 72, r: 16, t: 18, b: 44 };
  const cal = surface(calHost, (ctx, w, h) => {
    const a = LC.analytes[calIdx], col = COLORS[a.name];
    const f = (x) => a.a * x * x + a.b * x + a.c;
    const ymax = Math.max(f(105), ...a.levels.map((l) => Math.max(...l.areas))) * 1.05;
    const { X, Y } = axes(ctx, CP, w, h, [0, 105], [0, ymax], "ppm", "area", (v) => v, (v) => v >= 1000 ? (v / 1000) + "k" : v);
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= 105; x += .5) { const px = X(x), py = Y(f(x)); x === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); } ctx.stroke();
    calPts = [];
    a.levels.forEach((l) => l.areas.forEach((ar) => { const px = X(l.level), py = Y(ar); calPts.push({ px, py, l, ar });
      ctx.fillStyle = "#07090d"; ctx.strokeStyle = C.text; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, 4, 0, 7); ctx.fill(); ctx.stroke(); }));
    // inset: 0-10 ppm
    const iw = Math.min(230, (w - CP.l - CP.r) * .42), ih = Math.min(150, (h - CP.t - CP.b) * .42), ix = CP.l + 18, iy = CP.t + 8;
    ctx.fillStyle = "rgba(11,16,23,.94)"; ctx.strokeStyle = C.line; ctx.fillRect(ix, iy, iw, ih); ctx.strokeRect(ix + .5, iy + .5, iw, ih);
    const im = Math.max(f(10.5), ...a.levels.filter((l) => l.level <= 10).flatMap((l) => l.areas)) * 1.1;
    const IX = (x) => ix + 10 + x / 10.5 * (iw - 20), IY = (y) => iy + ih - 18 - y / im * (ih - 30);
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); for (let x = 0; x <= 10.5; x += .1) { x === 0 ? ctx.moveTo(IX(x), IY(f(x))) : ctx.lineTo(IX(x), IY(f(x))); } ctx.stroke();
    a.levels.filter((l) => l.level <= 10).forEach((l) => l.areas.forEach((ar) => { ctx.fillStyle = C.text; ctx.beginPath(); ctx.arc(IX(l.level), IY(ar), 2.5, 0, 7); ctx.fill(); }));
    ctx.fillStyle = C.muted; ctx.font = `10.5px ${C.mono}`; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("0–10 ppm", ix + 8, iy + 6);
    ctx.textAlign = "center"; [1, 5, 10].forEach((x) => ctx.fillText(x, IX(x), iy + ih - 14));
  });
  function renderCal() {
    const a = LC.analytes[calIdx];
    $("#cal-eq").innerHTML = `${esc(a.name)} ${SHORT[a.name]} <span>· RT ${fmt(a.rt, 2)} min</span><br>area = ${a.a}·x² + ${a.b}·x + ${a.c}<br><span>R² =</span> ${a.r2.toFixed(5)}`;
    $("#cal-table").innerHTML = "<thead><tr><th>Nominal (ppm)</th><th>Mean area</th><th>RSD (%)</th><th>Reads (ppm)</th><th>Accuracy (%)</th></tr></thead><tbody>" +
      a.levels.map((l) => { const cls = Math.abs(l.acc - 100) <= 15 ? "ok" : Math.abs(l.acc - 100) <= 30 ? "" : "warn";
        return `<tr><td>${l.level}</td><td>${fmt(l.area, 0)}</td><td>${fmt(l.rsd, 1)}</td><td>${fmt(l.conc, l.level < 10 ? 2 : 1)}</td><td class="${cls}">${fmt(l.acc, 1)}</td></tr>`; }).join("") + "</tbody>";
    $("#cal-pick").querySelectorAll("[data-i]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.i === calIdx));
    cal.draw();
  }
  $("#cal-pick").addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) { calIdx = +b.dataset.i; renderCal(); } });
  const calCv = $("canvas", calHost);
  calCv.addEventListener("pointermove", (e) => { const r = calCv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const p = calPts.find((q) => Math.hypot(q.px - x, q.py - y) < 9);
    if (!p) return calRead.classList.remove("show");
    showReadout(calRead, `${p.l.level} ppm standard<br>area ${fmt(p.ar, 0)}`, p.px, p.py, calHost); });
  calCv.addEventListener("pointerleave", () => calRead.classList.remove("show"));
  renderCal();

  /* ================= Results table ================= */
  const NOISE = 30;
  $("#res-table").innerHTML = "<thead><tr><th>Anion</th><th>RT (min)</th><th>Area, inj. 1</th><th>Area, inj. 2</th><th>In solution (ppm)</th><th>In solid (µg/g)</th></tr></thead><tbody>" +
    LC.analytes.map((a, k) => { const ar = LC.sample.inj.map((inj) => inj[k]).map((r) => r.detected && r.area >= NOISE ? fmt(r.area, 0) : "n.d.");
      return `<tr><td><span class="dot" style="background:${COLORS[a.name]}"></span>${a.name}</td><td>${fmt(a.rt, 2)}</td><td>${ar[0]}</td><td>${ar[1]}</td><td>&lt; 1.0</td><td>&lt; 1,000</td></tr>`; }).join("") + "</tbody>";

  /* ================= Spike recovery bars ================= */
  const S = LC.spike;
  const SERIES = [{ k: "rec_brk", label: "Spike recovery", col: "#7ee0a8" }];
  $("#bar-legend").innerHTML = SERIES.map((s) => `<span class="chip" style="cursor:default"><i style="background:${s.col}"></i>${s.label}</span>`).join("") +
    '<span class="chip" style="cursor:default"><i style="background:rgba(126,224,168,.35)"></i>EPA 300.0 window, 80–120%</span>';
  const barHost = $("#bars"), barRead = $(".readout", barHost);
  let barRects = [];
  const BP = { l: 56, r: 16, t: 18, b: 44 };
  const bars = surface(barHost, (ctx, w, h) => {
    const n = S.length, yr = [0, 130];
    const Y = (v) => h - BP.b - (v - yr[0]) / (yr[1] - yr[0]) * (h - BP.t - BP.b);
    ctx.fillStyle = "rgba(126,224,168,.07)"; ctx.fillRect(BP.l, Y(120), w - BP.l - BP.r, Y(80) - Y(120));
    ctx.font = `11px ${C.mono}`; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    [0, 20, 40, 60, 80, 100, 120].forEach((v) => { const y = Math.round(Y(v)) + .5; ctx.strokeStyle = v === 100 ? C.strong : v === 80 || v === 120 ? "rgba(126,224,168,.45)" : C.line;
      ctx.setLineDash(v === 80 || v === 120 ? [4, 4] : []); ctx.beginPath(); ctx.moveTo(BP.l, y); ctx.lineTo(w - BP.r, y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = C.dim; ctx.fillText(v + "%", BP.l - 8, y); });
    const gw = (w - BP.l - BP.r) / n, bw = Math.min(34, gw * .42);
    barRects = [];
    S.forEach((s, i) => { const cx = BP.l + gw * (i + .5);
      SERIES.forEach((se, j) => { const x = cx + (j - SERIES.length / 2) * (bw + 3) + 1.5, v = s[se.k], y = Y(v);
        ctx.fillStyle = se.col; ctx.fillRect(x, y, bw, Y(yr[0]) - y); ctx.globalAlpha = 1;
        barRects.push({ x, y, w: bw, h: Y(yr[0]) - y, s, se }); });
      ctx.fillStyle = COLORS[s.name]; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText(w < 560 ? SHORT[s.name] : s.name, cx, h - BP.b + 10); });
  });
  const barCv = $("canvas", barHost);
  barCv.addEventListener("pointermove", (e) => { const r = barCv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const b = barRects.find((q) => x >= q.x - 2 && x <= q.x + q.w + 2 && y >= q.y - 6 && y <= q.y + q.h);
    if (!b) return barRead.classList.remove("show");
    showReadout(barRead, `${b.s.name}<br>${b.se.label}: <b>${fmt(b.s[b.se.k], 1)}%</b><br>expected 50 ppm`, x, y, barHost); });
  barCv.addEventListener("pointerleave", () => barRead.classList.remove("show"));

  /* ---- reveal on scroll, active nav ---- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  // ?still shows every section at once (for screenshots and printing)
  if (/[?&]still\b/.test(location.search)) {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
  }
  else document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  const links = [...document.querySelectorAll(".nav__links a")];
  const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id)); }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("section.block").forEach((s) => so.observe(s));
  void bars;
})();
