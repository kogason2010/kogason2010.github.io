"use strict";

// Piecewise linear interpolation of programmed setpoints. No measured signal
// or retention times are inferred from the time axis.
function programAt(times, levels, time) {
  const t = Math.min(times.at(-1), Math.max(times[0], time));
  const index = times.findIndex((end, i) => i > 0 && end >= t);
  const fraction = (t - times[index - 1]) / (times[index] - times[index - 1]);
  return levels[index - 1] + (levels[index] - levels[index - 1]) * fraction;
}

function programChart({ times, levels, ticks, unit, name, readout, startAt }) {
  const root = document.querySelector("#program");
  const chapter = root.closest("section");
  const end = times.at(-1);
  const x = t => 46 + t / end * 432;
  const y = v => 198 - (v - ticks[0]) * 164 / (ticks.at(-1) - ticks[0]);
  const line = times.map((t, i) => x(t) + "," + y(levels[i])).join(" ");
  const label = times.map((t, i) => t + " min, " + levels[i] + " " + unit).join(". ");
  root.innerHTML = `
    <svg viewBox="0 0 510 240" role="img" aria-label="${name}. ${label}">
      <defs><linearGradient id="fill" x2="0" y2="1">
        <stop stop-color="currentColor" stop-opacity=".28"/>
        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </linearGradient></defs>
      ${ticks.map(t => `<path d="M46 ${y(t)}h432" stroke="currentColor" opacity=".18"/>
        <text text-anchor="end" x="36" y="${y(t) + 5}">${t}</text>`).join("")}
      <polygon fill="url(#fill)" points="46,198 ${line} 478,198"/>
      <polyline fill="none" stroke="currentColor" stroke-width="3" points="${line}"/>
      ${times.map((t, i) => `<circle cx="${x(t)}" cy="${y(levels[i])}" r="4" fill="currentColor"/>
        ${i && t - times[i-1] < 0.1 ? "" : `<text text-anchor="middle" x="${x(t)}" y="225">${t}</text>`}`).join("")}
      <g class="cursor" stroke="var(--white)">
        <line y1="14" y2="199" stroke-dasharray="5 5" stroke-width="1.5"/>
        <circle r="12" fill="currentColor" opacity=".35" stroke="none"/>
        <circle r="6" fill="var(--bg)" stroke-width="3"/>
      </g>
    </svg>
    <div class="run-controls">
      <button type="button">Run</button>
      <input aria-label="Method time in minutes" type="range" min="0" max="${end}" step="0.01">
      <output></output>
    </div>
    <div class="track-caption"></div>
    <div class="meter" title="Solvent A and B proportions"><i></i></div>
    <div class="choices" aria-label="Program setpoints">${times.map(t =>
      `<button type="button" aria-label="Jump to ${t} minutes">${t}</button>`).join("")}</div>`;
  const canvas = root.querySelector("svg");
  const cursor = root.querySelector(".cursor");
  const button = root.querySelector(".run-controls button");
  const slider = root.querySelector("input");
  const marks = [...root.querySelectorAll(".choices button")];
  const output = root.querySelector("output");
  const caption = root.querySelector(".track-caption");
  const meter = root.querySelector(".meter");
  function seek(value) {
    slider.value = value;
    const t = slider.valueAsNumber;
    const level = programAt(times, levels, t);
    cursor.setAttribute("transform", `translate(${x(t)} 0)`);
    for (const dot of cursor.querySelectorAll("circle")) dot.setAttribute("cy", y(level));
    output.textContent = t.toFixed(2) + " min";
    caption.textContent = readout(t, level);
    slider.setAttribute("aria-valuetext", output.textContent + ", " + caption.textContent);
    meter.style.setProperty("--amount", (100 - level) + "%");
    marks.forEach((mark, i) => mark.setAttribute("aria-pressed", String(t === times[i])));
  }
  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    button.textContent = slider.valueAsNumber === end ? "Replay" : "Run";
    button.setAttribute("aria-pressed", "false");
  }
  function run(duration) {
    stop();
    if (slider.valueAsNumber === end) seek(0);
    const from = slider.valueAsNumber, begin = performance.now();
    button.textContent = "Pause";
    button.setAttribute("aria-pressed", "true");
    const draw = now => {
      const t = from + end * (now - begin) / duration;
      if (t >= end) {
        seek(end);
        stop();
      } else {
        seek(Math.max(0, t));
        frame = requestAnimationFrame(draw);
      }
    };
    frame = requestAnimationFrame(draw);
  }
  button.onclick = () => frame ? stop() : run(16000);
  function jump(time) { seek(time); stop(); }
  slider.oninput = () => jump(slider.valueAsNumber);
  marks.forEach((mark, i) => { mark.onclick = () => jump(times[i]); });
  function drag(e) {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(canvas.getScreenCTM().inverse());
    jump(Math.max(0, Math.min(end, end * (point.x - 46) / 432)));
  }
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); drag(e); };
  canvas.onpointermove = e => { if (canvas.hasPointerCapture(e.pointerId)) drag(e); };
  chapter.addEventListener("leavestudy", stop);
  chapter.addEventListener("pausestudy", stop);
  chapter.addEventListener("tourstep", e => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return jump(startAt);
    jump(0);
    run(e.detail.duration - 1100);
  });
  jump(startAt);
}
