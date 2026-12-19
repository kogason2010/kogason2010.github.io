"use strict";

// A622, Tables 1–3. Retain published color and bitterness independently
// of the results obtained from the rounded absorbances.
const samples = [
  { id: "A", style: "Belgian white", a430: 0.310, a700: 0.008, a275: 0.253, srm: 3.9, ebc: 7.7, bu: 12.5 },
  { id: "B", style: "Pilsner", a430: 0.482, a700: 0.008, a275: 0.661, srm: 6.1, ebc: 12.1, bu: 33.0 },
  { id: "C", style: "IPA", a430: 0.725, a700: 0.013, a275: 1.146, srm: 9.2, ebc: 18.1, bu: 57.5 },
  { id: "D", style: "Pale ale", a430: 1.078, a700: 0.051, a275: 0.838, srm: 13.7, ebc: 27.0, bu: 42.0 }
];

function screenColor(a430, a700) {
  if (!(a430 > 0 && a700 >= 0 && Number.isFinite(a430) && Number.isFinite(a700))) return null;
  const srm = 12.7 * a430, ebc = 1.97 * srm;
  const ratio = 100 * a700 / a430;
  if (!Number.isFinite(ratio) || !Number.isFinite(ebc)) return null;
  // Include equality at 0.039, allowing for machine precision.
  const limit = 0.039 * a430;
  return { ratio, limit, passes: a700 <= limit + 2 * Number.EPSILON * limit, srm, ebc };
}

function beerStudy() {
  const wavelength = document.querySelector("#wavelength");
  const optics = {
    430: ["#8e9dff", "Color intensity", "Use this reading to calculate SRM and EBC."],
    700: ["#ff6657", "Check for haze", "Compare residual absorbance at 700 nm with 0.039 × A₄₃₀."],
    275: ["#d1a6ff", "Bitterness", "The measured fraction is the isooctane layer after extraction."]
  };
  wavelength.onchange = () => {
    const nm = wavelength.value;
    const [color, title, text] = optics[nm];
    const uv = nm === "275";
    document.querySelector(".beam").style.setProperty("--beam", color);
    document.querySelector("#purpose").innerHTML = `<strong>${title}</strong> ${text}`;
    document.querySelector("#optics").innerHTML = `
      <dt>Wavelength</dt><dd>${nm} nm</dd>
      <dt>Blank</dt><dd>${uv ? "Isooctane" : "Distilled water"}</dd>
      <dt>Cell contents</dt><dd>${uv ? "Isooctane extract" : "Deaerated beer"}</dd>`;
  };
  const sample = document.querySelector("#sample");
  const preset = document.querySelector("#preset");
  const table = document.querySelector("#samples");
  const a430 = document.querySelector("#a430"), a700 = document.querySelector("#a700");
  const check = document.querySelector("#check");
  function bar(value, max) {
    return `<td style="--width:${100 * value / max}%">${value.toFixed(1)}</td>`;
  }
  samples.forEach((s, i) => {
    for (const select of [sample, preset]) {
      const option = new Option(s.id + " · " + s.style, s.id);
      if (["C", "D"].includes(s.id)) option.dataset.tour = "";
      select.add(option);
    }
    const row = table.insertRow();
    row.innerHTML = `<th scope="row"><button>${s.id}</button></th>
      ${bar(s.srm, 15)}${bar(s.ebc, 30)}${bar(s.bu, 60)}`;
    row.querySelector("button").onclick = () => {
      sample.selectedIndex = i;
      sample.onchange();
    };
  });
  const custom = new Option("Custom readings", "custom");
  custom.disabled = true;
  preset.add(custom);
  function calculate() {
    const result = screenColor(a430.valueAsNumber, a700.valueAsNumber);
    if (!result) {
      check.textContent = "Enter finite absorbances with A₄₃₀ above zero and A₇₀₀ at or above zero.";
      return;
    }
    const { passes, ratio, limit, srm, ebc } = result;
    const insight = preset.value === "D"
      ? "The paper lists 0.051 after filtration. This exceeds the printed criterion, so the published color needs review."
      : passes ? "This pair meets the paper’s turbidity criterion." : "Clarify the sample and remeasure before reporting color.";
    check.innerHTML = `
      <p class="verdict ${passes ? "" : "review"}">${ratio.toFixed(2)}% · ${passes ? "Pass" : "Review"}</p>
      <p>A₇₀₀ limit ≤ ${limit.toPrecision(5)}. ${insight}</p>
      <div class="reading"><strong>${srm.toFixed(2)} SRM · ${ebc.toFixed(2)} EBC</strong>
        ${passes ? "Calculated color" : "Calculation only · turbidity screen failed"}</div>`;
  }
  a430.oninput = a700.oninput = () => {
    preset.value = "custom";
    calculate();
  };
  preset.onchange = () => {
    const s = samples[preset.selectedIndex];
    a430.value = s.a430.toFixed(3);
    a700.value = s.a700.toFixed(3);
    calculate();
  };
  sample.onchange = () => {
    const s = samples[sample.selectedIndex];
    for (const row of table.rows) row.classList.toggle("selected", row.sectionRowIndex === sample.selectedIndex);
    document.querySelector("#absorbance").innerHTML = `
      <strong>${s.style}${s.id === "D" ? " · color after filtration" : ""}</strong>
      A₄₃₀ ${s.a430.toFixed(3)} · A₇₀₀ ${s.a700.toFixed(3)}<br>
      Extract A₂₇₅ ${s.a275.toFixed(3)} × 50 = ${(s.a275 * 50).toFixed(2)} IBU`;
    preset.value = s.id;
    preset.onchange();
  };
  wavelength.onchange();
  sample.value = "D";
  sample.onchange();
  startTour();
}
document.addEventListener("DOMContentLoaded", beerStudy);
