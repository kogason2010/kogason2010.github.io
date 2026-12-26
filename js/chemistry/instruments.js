/* js/chemistry/instruments.js — The NCA benches, and the order its instruments are built in. Each instrument is its own
   file in instruments/nca-* (a function this calls); the robot assembly line is js/chemistry/assembly.js.
   Front faces point toward +z (back bench) or +x (left wall).
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

function buildChemInstruments() {
  const T = CH.top, BZ = -3.8, BF = -3.41;               // bench top, back-bench centre line, bench front
  const steelM = { metalness: 0.6, roughness: 0.35 };

  /* ---- back bench: base cabinets with an epoxy top (an open steel frame under the mass spec) ---- */
  box(4.75, T - 0.06, 0.78, C.cab, -1.58, (T - 0.06) / 2, BZ, chem);
  for (let x = -3.95; x < 0.75; x += 0.78) { box(0.76, T - 0.28, 0.014, C.cab, x + 0.39, (T - 0.28) / 2 + 0.1, BF - 0.003, chem, { roughness: 0.55 }); box(0.12, 0.014, 0.03, C.steel, x + 0.39, T - 0.24, BF + 0.015, chem, steelM); }
  box(6.95, 0.06, 0.82, C.epoxy, -0.48, T - 0.03, BZ, chem);
  [[0.85, -4.12], [0.85, -3.48], [2.92, -4.12], [2.92, -3.48]].forEach(([x, z]) => box(0.06, T - 0.06, 0.06, 0x56636b, x, (T - 0.06) / 2, z, chem, steelM));
  box(2.1, 0.04, 0.68, 0x56636b, 1.88, 0.22, BZ, chem, steelM);                                  // lower shelf of the steel frame
  // shelf above the bench with spare bottles and column boxes
  box(5.2, 0.04, 0.32, 0xeef1ef, -1.2, 2.55, -4.04, chem); [-3.6, -1.2, 1.2].forEach(x => box(0.03, 0.18, 0.28, 0xb9c3c8, x, 2.46, -4.04, chem));
  {
    const W = new Ware(chem, 0.8), S = 2.57, Z = -4.03; [["water", 0x1f5fb0], ["water", 0x1f5fb0], ["acn", 0x1f5fb0], ["acn", 0x1f5fb0], ["meoh", 0x2f8f4e], ["ipa", 0xd9a21b]].forEach(([of, cap], i) => bottle(-3.66 + i * 0.165, S, Z, 0.068, 0.255, 0xe8eef1, cap, W, { of, fill: 0.92, face: (i % 3 - 1) * 0.08 })); [["fa", 0x24292d], ["tfa", 0xc23a3a]].forEach(([of, cap], i) => bottle(-2.70 + i * 0.105, S, Z, 0.038, 0.135, 0xe8eef1, cap, W, { of, fill: 0.7 }));
    [[-2.42, 0, INK.blue, "C18\n2.1 × 100 mm, 1.7 µm"], [-2.425, 1, INK.red, "Phenyl-hexyl\n2.1 × 100 mm, 1.7 µm"], [-2.21, 0, INK.green, "HILIC\n2.1 × 150 mm, 1.7 µm"], [-2.215, 1, INK.blue, "C18\n4.6 × 150 mm, 5 µm"], [-2.205, 2, INK.yellow, "SEC\n4.6 × 300 mm, 1.7 µm"], [-2.0, 0, INK.orange, "C8\n4.6 × 150 mm, 5 µm"]].forEach(([x, k, c, t]) => columnBox(W, x, S + k * 0.0595, Z, (k % 2) * 0.03, c, t));
    gloveBox(W, -1.66, S, Z, 0.03, "S", 0x7a5fc0); gloveBox(W, -1.655, S + 0.106, Z, -0.02, "M", 0x4a6fd0); wipes(W, -1.40, S, Z, 0.06); tipBox(W, -1.02, S, Z + 0.02, 0, INK.yellow, 0); [["LC-MS methods\nSmall molecules", 0x1f5f9c], ["Column log", 0x51616c], ["Preventive maintenance\nLC systems", 0x2f7f5a], ["SDS\nSolvents", 0xd9a21b]].forEach(([t, c], i) => binder(W, 0.42 + i * 0.076, S, Z + (i % 2) * 0.01, 0, c, t, 0.070, 0.335, 0.262)); W.done();
  }

  // the instruments, in the order their tags are listed
  buildUhplc(); buildLcWorkstation(); buildIntegratedLc(); buildLcMs();
  buildSolventCabinet(); buildColumnStorage(); buildPrepLc(); buildSamplePrep();

  // the floor tape keeps a walkway clear in front of the instruments; a solvent waste carboy sits below the UHPLC
  { const W = new Ware(chem); carboy(W, -1.12, 0, -3.18, -0.15, 0.15, 0.42, { fill: 0.42 }); W.done(); }
}
