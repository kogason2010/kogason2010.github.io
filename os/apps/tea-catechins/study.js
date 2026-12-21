"use strict";

// Shimadzu L583A, Tables 1–5. Arrays are [Yabukita, Benifuuki].
// null denotes < LLOQ in the leaf table and an unreported RSD in the precision table.
const targets = [
  { id: "C", r2: "0.9999", name: "Catechin", leaf: [0.03, 0.13], range: "0.100–25.05", rsd: [1.30, 1.15] },
  { id: "EC", r2: "0.9999", name: "Epicatechin", leaf: [1.26, 1.12], range: "0.110–27.5", rsd: [0.89, 1.21] },
  { id: "GC", r2: "0.9999", name: "Gallocatechin", leaf: [0.25, 0.16], range: "0.101–25.3", rsd: [1.19, 1.21] },
  { id: "EGC", r2: "0.9999", name: "Epigallocatechin", leaf: [3.69, 3.21], range: "0.109–54.5", rsd: [0.82, 0.87] },
  { id: "CG", r2: "0.9999", name: "Catechin gallate", leaf: [null, null], range: "0.0990–24.75", rsd: [null, null] },
  { id: "ECG", r2: "0.9999", name: "Epicatechin gallate", leaf: [1.62, 2.15], range: "0.0982–24.55", rsd: [1.01, 1.19] },
  { id: "GCG", r2: "0.9999", name: "Gallocatechin gallate", leaf: [null, null], range: "0.107–26.75", rsd: [null, null] },
  { id: "EGCG", r2: "0.9993", name: "Epigallocatechin gallate", leaf: [7.70, 8.83], range: "0.992–99.2", rsd: [0.98, 1.15] },
  { id: "ECG3″Me", r2: "0.9999", name: "Epicatechin 3-O-(3″-O-methyl)gallate", leaf: [null, 0.44], range: "0.053–13.25", rsd: [null, 1.90] },
  { id: "EGCG3″Me", r2: "0.9998", name: "Epigallocatechin 3-O-(3″-O-methyl)gallate", leaf: [null, 1.39], range: "0.050–25", rsd: [null, 1.45] },
  { id: "Caffeine", r2: "0.9999", name: "Caffeine", leaf: [3.30, 3.85], range: "1.012–50.6", rsd: [0.83, 1.12] }
];

function difference([y, b]) {
  if (y === null && b === null) return "Both results are below the reporting limit. Neither can be treated as zero.";
  if (y === null || b === null) return "One result is below the reporting limit, so a numerical difference is unavailable.";
  return `${b > y ? "Benifuuki" : "Yabukita"} contains ${Math.abs(b - y).toFixed(2)} g/100 g more in this comparison.`;
}

function teaStudy() {
  programChart({
    name: "Pump composition", startAt: 11.25,
    readout: (t, b) => 'A ' + (100 - b).toFixed(1) + '% · B ' + b.toFixed(1) + '% · ' + (t * 0.8).toFixed(2) + ' mL',
    unit: "% B", ticks: [0, 20, 40, 60, 80],
    times: [0, 10, 12.5, 20, 20.01, 25, 25.01, 30], levels: [20, 20, 35, 35, 70, 70, 20, 20]
  });
  const compound = document.querySelector("#compound");
  const precision = document.querySelector("#precision");
  const contents = document.querySelector("#contents");
  function bar(value) {
    if (value === null) return "<td>&lt; LLOQ</td>";
    return `<td style="--width:${100 * value / 9}%">${value.toFixed(2)}</td>`;
  }
  for (const target of targets) {
    for (const select of [compound, precision]) {
      const option = new Option(target.id, target.id);
      const stops = select === compound ? ["EGCG", "EGCG3″Me"] : ["EGC", "EGCG"];
      if (stops.includes(target.id)) option.dataset.tour = "";
      select.add(option);
    }
    const row = contents.insertRow();
    row.innerHTML = `<th scope="row"><button>${target.id}</button></th>${target.leaf.map(bar).join("")}`;
    row.querySelector("button").onclick = () => {
      compound.value = target.id;
      compound.onchange();
    };
  }
  const channel = t => ["GC", "EGC"].includes(t.id) ? 242 : 272;
  const channels = [...document.querySelectorAll("#channels button")];
  function filter(nm) {
    channels.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.nm === nm)));
    targets.forEach((target, i) => {
      const excluded = nm !== "all" && String(channel(target)) !== nm;
      contents.rows[i].hidden = excluded;
      compound.options[i].hidden = excluded;
    });
  }
  channels.forEach(btn => {
    btn.onclick = () => {
      filter(btn.dataset.nm);
      if (compound.selectedOptions[0].hidden) compound.selectedIndex = [...compound.options].findIndex(o => !o.hidden);
      compound.onchange();
    };
  });
  filter("all");
  compound.onchange = () => {
    if (compound.selectedOptions[0].hidden) filter("all");
    const t = targets[compound.selectedIndex];
    for (const row of contents.rows) row.classList.toggle("selected", row.sectionRowIndex === compound.selectedIndex);
    document.querySelector("#difference").innerHTML = `<strong>${t.name}</strong> ${difference(t.leaf)}`;
    precision.value = t.id;
    precision.onchange();
  };
  precision.onchange = () => {
    const t = targets[precision.selectedIndex];
    const nm = channel(t);
    document.querySelector("#channel").textContent = nm + " nm";
    const format = value => value === null ? "—" : value.toFixed(2) + "%";
    document.querySelector("#performance").innerHTML = `
      <dt>Linear range</dt><dd>${t.range} µg/mL</dd>
      <dt>R²</dt><dd>${t.r2}</dd>
      <dt>Yabukita RSD</dt><dd>${format(t.rsd[0])}</dd>
      <dt>Benifuuki RSD</dt><dd>${format(t.rsd[1])}</dd>`;
    const insight = t.rsd.includes(null)
      ? "The authors omit precision where leaf content is below the quantitation limit."
      : "Both cultivars have reported repeatability data for this compound (n = 7).";
    document.querySelector("#precisionNote").innerHTML = `<strong>${t.name}</strong> ${insight}`;
  };
  compound.value = "EGCG";
  compound.onchange();
  blendExplorer();
  startTour();
}
document.addEventListener("DOMContentLoaded", teaStudy);

function blendMass(target, percent) {
  const [y, b] = target.leaf;
  if (y === null || b === null || !Number.isFinite(percent) || percent < 0 || percent > 100) return null;
  const yMass = y * (100 - percent) / 100;
  const bMass = b * percent / 100;
  return { yMass, bMass, total: yMass + bMass };
}

function blendExplorer() {
  const select = document.querySelector("#blend");
  const ratio = document.querySelector("#ratio");
  const rows = targets.filter(t => !t.leaf.includes(null)).map(t => {
    const row = document.createElement("div");
    row.innerHTML = `<div class="meter-caption"><span>${t.id}</span><output></output></div>
      <div class="meter"><i></i><i></i></div>`;
    document.querySelector("#mix-bars").append(row);
    return { target: t, result: row.querySelector("output"), parts: row.querySelectorAll("i") };
  });
  function update() {
    const percent = ratio.valueAsNumber;
    document.querySelector("#percent").textContent = percent + "%";
    document.querySelector("#recipe").textContent =
      (100 - percent) + " g Yabukita + " + percent + " g Benifuuki";
    select.value = [0, 50, 100].includes(percent) ? String(percent) : "custom";
    for (const { target, result, parts } of rows) {
      const { yMass, bMass, total } = blendMass(target, percent);
      result.textContent = total.toFixed(3);
      result.setAttribute("aria-label", target.name + ", " + result.textContent + " grams per 100 grams");
      parts[0].style.width = (100 * yMass / 9) + "%";
      parts[1].style.width = (100 * bMass / 9) + "%";
    }
  }
  select.onchange = () => { ratio.value = select.value; update(); };
  ratio.oninput = update;
  update();
}
