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
    const displayRatio = !passes && ratio.toFixed(2) === "3.90" ? ">3.90" : ratio.toFixed(2);
    check.innerHTML = `
      <p class="verdict ${passes ? "" : "review"}">${displayRatio}% · ${passes ? "Pass" : "Review"}</p>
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
      Extract A₂₇₅ ${s.a275.toFixed(3)} × 50 = ${bitterness(s.a275).toFixed(2)} IBU`;
    preset.value = s.id;
    preset.onchange();
  };
  wavelength.onchange();
  sample.value = "D";
  sample.onchange();
  opticsExplorer(wavelength);
  bitternessExplorer();
  startTour();
}
document.addEventListener("DOMContentLoaded", beerStudy);

function transmittance(absorbance) {
  return 100 * 10 ** (-absorbance);
}

function bitterness(absorbance) {
  return 50 * absorbance;
}

function bitternessExplorer() {
  const extract = document.querySelector("#extract");
  const absorbance = document.querySelector("#a275");
  const table = document.querySelector("#differences");
  samples.forEach((s, i) => {
    const option = new Option(s.id + " · " + s.style, s.id);
    if (i === 0 || i === 2) option.dataset.tour = "";
    extract.add(option);
    const row = table.insertRow();
    row.innerHTML = `<th scope="row"><button>${s.id}</button></th>
      <td>${s.bu.toFixed(1)}</td><td>${bitterness(s.a275).toFixed(2)}</td>`;
    row.querySelector("button").onclick = () => { extract.value = s.id; extract.onchange(); };
  });
  const custom = new Option("Custom extract", "custom");
  custom.disabled = true;
  extract.add(custom);
  function render() {
    const a = absorbance.valueAsNumber;
    const ibu = bitterness(a);
    const s = samples.find(sample => sample.id === extract.value);
    document.querySelector("#extract-reading").textContent = a.toFixed(3);
    document.querySelector("#ibu").innerHTML = ibu.toFixed(2) + " <small>IBU</small>";
    document.querySelector("#ibu-fill").style.width = (ibu / 75 * 100) + "%";
    for (const row of table.rows) row.classList.toggle("selected", row.sectionRowIndex === extract.selectedIndex);
    document.querySelector("#calculated").innerHTML = `
      <strong>${a.toFixed(3)} × 50 = ${ibu.toFixed(2)} IBU</strong>
      ${s ? "The printed result for sample " + s.id + " is " + s.bu.toFixed(1) + " BU." : "Hypothetical reading for the same preparation and path length."}`;
  }
  extract.onchange = () => {
    absorbance.value = samples[extract.selectedIndex].a275;
    render();
  };
  absorbance.oninput = () => { extract.value = "custom"; render(); };
  extract.value = "C";
  extract.onchange();
}

function opticsExplorer(wavelength) {
  let sample = samples[2];
  const buttons = [...document.querySelectorAll("#cells button")];
  function update() {
    const nm = wavelength.value;
    const absorbance = sample["a" + nm];
    const percent = transmittance(absorbance);
    const beam = document.querySelector(".beam");
    beam.style.setProperty("--transmission", percent / 100);
    beam.style.setProperty("--liquid", nm === "275" ? "#fffce5" : ["#fff491","#eeb93f","#e78820","#a34c19"][samples.indexOf(sample)]);
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(samples[i] === sample)));
    document.querySelector("#transmitted").textContent = percent.toFixed(2) + "% T";
    document.querySelector("#measured").textContent = sample.style + " · A = " + absorbance.toFixed(3);
    document.querySelector("#through").style.width = percent + "%";
    document.querySelector("#filtered").hidden = sample.id !== "D" || nm === "275";
  }
  buttons.forEach((b, i) => { b.onclick = () => { sample = samples[i]; update(); }; });
  wavelength.addEventListener("change", update);
  update();
}
