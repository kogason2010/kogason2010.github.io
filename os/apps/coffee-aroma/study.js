"use strict";

// 01-01123-EN, Table 3 and Figs. 7–8. These are individual transitions,
// not a full MRM acquisition method or a simulated chromatogram.
const aromas = [
  { name: "5-Methylfurfural", ions: ["110.00", "53.00"], higher: "Arabica", descriptor: "Toasted sugar and almond" },
  { name: "Acetoin", ions: ["45.00", "43.00"], higher: "Arabica", descriptor: "Creamy, buttery" },
  { name: "Furaneol acetate", ions: ["128.10", "85.00"], higher: "Arabica", descriptor: "Caramel-like" },
  { name: "p-Vinylguaiacol", ions: ["150.10", "135.10"], higher: "Robusta", descriptor: "Clove and spice" }
];
const holdouts = [
  ["Kilimanjaro", 100], ["Brazil Bourbon", 100], ["Mandheling G1", 100], ["Brazil No.2 #18", 85]
];

function coffeeStudy() {
  programChart({
    name: "GC oven temperature", startAt: 15,
    readout: (t, temp) => temp.toFixed(1) + ' °C · ' + (t < 5 ? 'Initial hold' : t < 25 ? 'Ramp 10 °C/min' : 'Final hold'),
    unit: "°C", ticks: [50, 100, 150, 200, 250],
    times: [0, 5, 25, 35], levels: [50, 50, 250, 250]
  });
  const aroma = document.querySelector("#aroma");
  const brand = document.querySelector("#brand");
  const scores = document.querySelector("#scores");
  for (const entry of aromas) {
    const option = new Option(entry.name);
    option.dataset.tour = "";
    aroma.add(option);
  }
  aroma.onchange = () => {
    const { ions, higher, descriptor } = aromas[aroma.selectedIndex];
    document.querySelector("#ions").innerHTML = `
      <div><strong>${ions[0]}</strong>Q1 · precursor</div>
      <span aria-hidden="true">→</span>
      <div><strong>${ions[1]}</strong>Q3 · product</div>`;
    document.querySelector("#tendency").innerHTML = `
      <strong>${descriptor}</strong> This compound tended to give a larger peak area in the ${higher} samples.`;
  };
  holdouts.forEach(([name, score], i) => {
    const option = new Option(name);
    if (i === 0 || i === 3) option.dataset.tour = "";
    brand.add(option);
    const row = scores.insertRow();
    row.innerHTML = `<th scope="row"><button>${name}</button></th><td style="--width:${score}%">${score}</td>`;
    row.querySelector("button").onclick = () => {
      brand.selectedIndex = i;
      brand.onchange();
    };
  });
  brand.onchange = () => {
    const i = brand.selectedIndex;
    for (const row of scores.rows) row.classList.toggle("selected", row.sectionRowIndex === i);
    const training = holdouts.filter((_, k) => k !== i).map(([name]) => name);
    document.querySelector("#prediction").innerHTML = `
      <strong>Arabica · score ${holdouts[i][1]}</strong> The prediction matched the declared species.`;
    document.querySelector("#training").textContent =
      "Training brands included " + [...training, "Vietnam Robusta and Java Robusta"].join(", ") + ".";
  };
  aroma.onchange();
  brand.selectedIndex = 3;
  brand.onchange();
  coffeePath();
  startTour();
}
document.addEventListener("DOMContentLoaded", coffeeStudy);

function coffeePath() {
  const select = document.querySelector("#spme");
  const diagram = document.querySelector("#sampler");
  const buttons = [...document.querySelectorAll("#path-steps button")];
  const stages = [
    ["Sealed vial", "The study used 1 g of milled beans per vial. Volatile compounds move into the headspace."],
    ["Headspace sampling", "The coating collects volatile compounds above the coffee. The fiber stays clear of the grounds."],
    ["Thermal desorption", "The hot inlet releases compounds from the fiber. Helium carries them into the column."]
  ];
  document.querySelector("#volatiles").innerHTML = Array.from({ length: 14 }, (_, i) =>
    `<circle cx="${82 + (i * 47) % 95}" cy="${165 + (i * 21) % 53}" r="${2 + i % 3}" style="animation-delay:-${i * .37}s"/>`).join("");
  function update() {
    const index = select.selectedIndex;
    const [label, description] = stages[index];
    diagram.dataset.stage = select.value;
    document.querySelector("#spme-step").textContent = "0" + (index + 1) + " / 03";
    document.querySelector("#spme-readout").innerHTML = `<strong>${label}</strong>${description}`;
    buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === index)));
  }
  select.onchange = update;
  buttons.forEach((b, i) => { b.onclick = () => { select.selectedIndex = i; update(); }; });
  update();
}
