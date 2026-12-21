/* One-variable preview of the diet soda method. This stays independent of the
   workstation's active sample, last run and instrument state until explicitly applied. */
"use strict";

function trialPrediction(T) {
  const run = lcPredict({ sample: "drink", ...LC_SAMPLES.drink.ref, T });
  const asp = run.peaks.find(p => p.name === "Aspartame");
  const ben = run.peaks.find(p => p.name === "Benzoic acid");
  return { run, asp, ben, rs: lcResolution(asp, ben) };
}

// A fixed window and common vertical scale keep changes in position and height visible.
// The other three compounds elute before this window over the full slider range.
function trialTrace(signal, w = 600, h = 190) {
  const path = [];
  for (let x = 0; x <= w; x++) {
    const t = 5.2 + 0.8 * x / w;
    const y = h - 3 - signal(t) / 1.3 * (h - 6);
    path.push(x + " " + y.toFixed(2));
  }
  return "M" + path.join(" L");
}

(function () {
  const el = id => document.getElementById(id);
  const dialog = el("trial"), temp = el("trialTemp"), apply = el("trialContinue");
  const sample = LC_SAMPLES.drink, method = sample.ref;
  const example = trialPrediction(method.T + 5);
  el("runTrace").setAttribute("d", trialTrace(t => lcSignal(example.run, t) * 1.5, 118, 44));

  // Draw the reference once. The solid white line is total detector response.
  // The two coloured fills show each peak's contribution above the baseline.
  const ref = trialPrediction(method.T);
  el("trialRef").setAttribute("d", trialTrace(t => lcSignal(ref.run, t)));
  el("trialGrid").innerHTML = Array.from({ length: 9 }, (_, i) =>
    '<path d="M' + i * 75 + ' 0v190"/>').join("") +
    [0.3, 0.6, 0.9, 1.2].map(y => '<path d="M0 ' + (187 - y / 1.3 * 184) + 'h600"/>').join("");
  for (let i = 0; i <= 4; i++) {
    const tick = document.createElement("span");
    tick.textContent = (5.2 + 0.2 * i).toFixed(1);
    el("trialAxis").appendChild(tick);
  }
  el("trialDetector").textContent = "PDA " + sample.nm + " nm · relative signal";
  el("trialMethod").textContent = "C18 · " + method.b0 + "–" + method.b1 + "% acetonitrile in " +
    method.tG + " min · " + method.F.toFixed(2) + " mL/min · pH " + method.pH + ". Simulated data.";

  function update() {
    const T = Number(temp.value);
    const { run, asp, ben, rs } = trialPrediction(T);
    const goal = rs >= 1.5;
    const value = T + " °C";
    el("trialTempValue").textContent = value;
    temp.setAttribute("aria-valuetext", value);
    el("trialRef").style.visibility = T === method.T ? "hidden" : "";
    el("trialSignal").setAttribute("d", trialTrace(t => lcSignal(run, t)));
    for (const [id, peak] of [["trialA", asp], ["trialB", ben]]) {
      el(id).setAttribute("d", trialTrace(t => lcPeakSignal(peak, t)) + " V187 H0Z");
    }
    const a = asp.name + " " + asp.tR.toFixed(3) + " min";
    const b = ben.name + " " + ben.tR.toFixed(3) + " min";
    el("trialAsp").textContent = a;
    el("trialBen").textContent = b;
    const score = "Rs " + rs.toFixed(2);
    el("trialScore").textContent = score;
    el("trialChart").setAttribute("aria-label", "Simulated signal at " + value + ". " + a + ", " + b + ". " + score);
    dialog.classList.toggle("resolved", goal);
    const message = goal
      ? "Target reached. " + (asp.tR < ben.tR ? "Aspartame elutes first. Try cooling below 40 °C to reverse the order." :
        "Benzoic acid now elutes first. Try warming above 40 °C to reverse the order.")
      : rs < 0.5 ? "The peaks overlap. Try going 5 °C warmer or cooler." :
        "The peaks are moving apart. Keep adjusting to reach Rs 1.50.";
    el("trialResult").textContent = score + " · " + message;
  }

  el("quickRun").addEventListener("click", () => {
    if (worldBusy || lvl || travel || TOUR.on) return;
    setPlacesOpen(false);
    update();
    apply.disabled = !!(lc.run || lc.inject);
    apply.textContent = apply.disabled ? "LC run in progress" : "Use method in LC lab →";
    dialog.showModal();
  });
  temp.addEventListener("input", update);
  el("trialReset").addEventListener("click", () => { temp.value = method.T; update(); temp.focus(); });
  el("trialClose").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", e => e.stopPropagation());
  apply.addEventListener("click", () => {
    const T = Number(temp.value);
    dialog.close();
    foldIntro();
    if (pMode) setParticleMode(false);
    travelTo("chem", () => {
      if (lc.run || lc.inject || TOUR.on || deskOpen) return;
      lcSetSample("drink", { ...method, T });
      openLcApp();
    });
  });
})();
