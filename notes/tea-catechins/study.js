"use strict";

// Shimadzu L583A, Tables 1–5. Arrays are [Yabukita, Benifuuki].
// null denotes < LLOQ in the leaf table and an unreported RSD in the precision table.
const targets = [
  { id: "C", name: "Catechin", leaf: [0.03, 0.13], range: "0.100–25.05", rsd: [1.30, 1.15] },
  { id: "EC", name: "Epicatechin", leaf: [1.26, 1.12], range: "0.110–27.5", rsd: [0.89, 1.21] },
  { id: "GC", name: "Gallocatechin", leaf: [0.25, 0.16], range: "0.101–25.3", rsd: [1.19, 1.21] },
  { id: "EGC", name: "Epigallocatechin", leaf: [3.69, 3.21], range: "0.109–54.5", rsd: [0.82, 0.87] },
  { id: "CG", name: "Catechin gallate", leaf: [null, null], range: "0.0990–24.75", rsd: [null, null] },
  { id: "ECG", name: "Epicatechin gallate", leaf: [1.62, 2.15], range: "0.0982–24.55", rsd: [1.01, 1.19] },
  { id: "GCG", name: "Gallocatechin gallate", leaf: [null, null], range: "0.107–26.75", rsd: [null, null] },
  { id: "EGCG", name: "Epigallocatechin gallate", leaf: [7.70, 8.83], range: "0.992–99.2", rsd: [0.98, 1.15] },
  { id: "ECG3″Me", name: "Epicatechin 3-O-(3″-O-methyl)gallate", leaf: [null, 0.44], range: "0.053–13.25", rsd: [null, 1.90] },
  { id: "EGCG3″Me", name: "Epigallocatechin 3-O-(3″-O-methyl)gallate", leaf: [null, 1.39], range: "0.050–25", rsd: [null, 1.45] },
  { id: "Caffeine", name: "Caffeine", leaf: [3.30, 3.85], range: "1.012–50.6", rsd: [0.83, 1.12] }
];

function difference([y, b]) {
  if (y === null && b === null) return "Both results are below the reporting limit. Neither can be treated as zero.";
  if (y === null || b === null) return "One result is below the reporting limit, so a numerical difference is unavailable.";
  return `${b > y ? "Benifuuki" : "Yabukita"} contains ${Math.abs(b - y).toFixed(2)} g/100 g more in this comparison.`;
}

function teaStudy() {
  programChart({
    name: "Pump composition", unit: "% B", ticks: [0, 20, 40, 60, 80],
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
  compound.onchange = () => {
    const t = targets[compound.selectedIndex];
    for (const row of contents.rows) row.classList.toggle("selected", row.sectionRowIndex === compound.selectedIndex);
    document.querySelector("#difference").innerHTML = `<strong>${t.name}</strong> ${difference(t.leaf)}`;
    precision.value = t.id;
    precision.onchange();
  };
  precision.onchange = () => {
    const t = targets[precision.selectedIndex];
    const nm = ["GC", "EGC"].includes(t.id) ? 242 : 272;
    document.querySelector("#channel").textContent = nm + " nm";
    const format = value => value === null ? "—" : value.toFixed(2) + "%";
    document.querySelector("#performance").innerHTML = `
      <dt>Linear range</dt><dd>${t.range} µg/mL</dd>
      <dt>R²</dt><dd>${t.id === "EGCG3″Me" ? "0.9998" : "0.9999"}</dd>
      <dt>Yabukita RSD</dt><dd>${format(t.rsd[0])}</dd>
      <dt>Benifuuki RSD</dt><dd>${format(t.rsd[1])}</dd>`;
    const insight = t.rsd.includes(null)
      ? "The authors omit precision where leaf content is below the quantitation limit."
      : "Both cultivars have reported repeatability data for this compound (n = 7).";
    document.querySelector("#precisionNote").innerHTML = `<strong>${t.name}</strong> ${insight}`;
  };
  compound.value = "EGCG";
  compound.onchange();
  startTour();
}
document.addEventListener("DOMContentLoaded", teaStudy);
