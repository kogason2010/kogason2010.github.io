/* js/library/rotunda.js — The library's reading room: an octagon under a coffered dome, after the grand reading rooms of the
   nineteenth century. Eight bays, each an arch onto a book-lined alcove with a gallery and a tall window above, stand between
   pairs of marble columns with gilded capitals. Seven alcoves hold the shelves, one for each technique, with its emblem in
   the arch over the books; the eighth is the way in. The names round the gallery are people behind each technique.
   What it's made of is in kit.js, the furniture in furniture.js, the light in light.js, and who's in it in life.js.
   Built the first time you drive in. Coordinates: centre at the origin, the entrance bay toward −z.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const LIB = { R: 14, T: 1.0, H: 14.5, GAL: 7.0, ENT: 6, ARCH_W: 5.6, ARCH_SPRING: 3.25, UP_W: 4.8, UP_Y0: 7.08, UP_SPRING: 10.9, DEEP: 2.6 };
const LIB_WIN = { r: 16.3, w: 4.4, y0: 9.55, spring: 10.9, top: 13.1 };          // the windows over the gallery
const LIB_DOME = { r: 14.6, y: 14.5, h: 9.4, eye: 2.4 };                          // it springs from here; eye: the round window at its top
const LIB_RING = { r: 4.6, y: 12.7 };                                             // the ring of lamps
const LIBFX = { lamps: null, glow: [], crowds: [], twins: [], pane: null, centre: null, sunFrom: null };
const libBayAngle = k => k * Math.PI / 4;                                         // outward normal (cos θ, 0, sin θ)
const libBayDir = k => new THREE.Vector3(Math.cos(libBayAngle(k)), 0, Math.sin(libBayAngle(k)));
const libDomeY = r => LIB_DOME.y + LIB_DOME.h * Math.sqrt(Math.max(0, 1 - r * r / (LIB_DOME.r * LIB_DOME.r)));

// Whose names stand over each shelf (js/library/catalog.js), and in short what for:
const LIB_NAMES = {
  "": "MIKHAIL TSWETT",                                   // coloured plant pigments separated on a column of chalk; he named chromatography (1906)
  lc: "ARCHER MARTIN  ·  RICHARD SYNGE",                 // partition chromatography (1941; Nobel Prize in Chemistry 1952)
  lcms: "JOHN FENN  ·  KOICHI TANAKA",                   // electrospray, and soft laser desorption (Nobel Prize in Chemistry 2002)
  ic: "HAMISH SMALL",                                    // ion chromatography with suppressed conductivity (1975, with Stevens and Bauman)
  sfc: "ERNST KLESPER",                                  // the first supercritical fluid chromatography (1962, with Corwin and Turner)
  gc: "ERIKA CREMER  ·  ANTHONY JAMES",                  // gas chromatography: adsorption (1940s), and gas-liquid with Martin (1952)
  spec: "ROBERT BUNSEN  ·  GUSTAV KIRCHHOFF",            // chemical analysis by spectra (1860)
  tools: "ADA LOVELACE  ·  CHARLES BABBAGE",             // the first published program, for his Analytical Engine (1843)
};

// something that gives out light: its colour by day and with the lights off
function libGlow(day, dark, o) { const m = new THREE.MeshBasicMaterial(Object.assign({ color: 0xffffff, fog: false }, o)); m.userData.noGlow = false; LIBFX.glow.push([m, day, dark]); return m; }

/* ---------- pieces of the architecture ---------- */
// a scrolled bracket, h tall and standing out by `out` at its top
function libBracket(h, out, w) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(out * 0.22, h * 0.02); s.bezierCurveTo(out * 0.62, h * 0.10, out * 0.42, h * 0.40, out * 0.52, h * 0.55); s.bezierCurveTo(out * 0.60, h * 0.72, out * 1.05, h * 0.62, out, h * 0.90); s.lineTo(out, h); s.lineTo(0, h); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 8 }); g.clearGroups(); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2);   // out along +z
  const roll = (r, y, z) => lkTurn([[r, 0], [r, w * 1.12]], 14).applyMatrix4(lkAt(0, 0, 0, 0, 0, Math.PI / 2)).applyMatrix4(lkAt(w * 0.56, y, z));
  return lkJoin([g, roll(h * 0.13, h * 0.86, out * 0.9), roll(h * 0.07, h * 0.08, out * 0.22)]);
}
// one acanthus leaf, standing at the origin and curling forward (+z) at its tip: h tall, w wide
function libLeaf(h, w, curl) {
  const nu = LIGHT ? 4 : 8, nv = LIGHT ? 4 : 9;
  return lkSheet(nu, nv, (u, v) => {
    const s = u * 2 - 1, lobes = 0.80 + 0.20 * Math.abs(Math.sin(v * Math.PI * 3.5)), wide = w * 0.5 * Math.pow(Math.sin(Math.min(1, 0.16 + v * 0.95) * Math.PI * 0.86), 0.7) * lobes;
    const bend = v < 0.6 ? 0 : (v - 0.6) / 0.4, z = 0.10 * h * v + curl * h * (1 - Math.cos(bend * 2.3)) * 0.42, y = h * (v < 0.6 ? v : 0.6 + 0.24 * Math.sin(bend * 2.3));
    return [s * wide, y, z + (0.10 * Math.cos(s * Math.PI * 0.5) - 0.05 * Math.cos(s * Math.PI * 3)) * w * (0.4 + 0.6 * v)];
  });
}
// a gilded capital with two rows of leaves and a scroll at each corner; r: the shaft's radius at the top
function libCapital(r) {
  const h = r * 2.35, L = [lkTurn([[r * 0.98, 0], [r * 1.10, r * 0.03], [r * 1.12, r * 0.09], [r * 0.98, r * 0.14], [r * 0.96, r * 0.2], [r * 1.0, h * 0.6], [r * 1.22, h * 0.86]], 24)], leaf1 = libLeaf(h * 0.52, r * 0.88, 1), leaf2 = libLeaf(h * 0.82, r * 0.88, 0.9);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L.push(leaf1.clone().applyMatrix4(lkAt(Math.sin(a) * r, r * 0.12, Math.cos(a) * r, a)), leaf2.clone().applyMatrix4(lkAt(Math.sin(a + Math.PI / 8) * r * 0.98, r * 0.12, Math.cos(a + Math.PI / 8) * r * 0.98, a + Math.PI / 8))); }
  const spiral = lkSheet(LIGHT ? 14 : 26, 1, (u, v) => { const t = u * 9.5, q = r * 0.36 * Math.exp(-t * 0.19); return [(v - 0.5) * r * 0.26, Math.sin(t) * q, -Math.cos(t) * q + r * 0.2]; });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; [0, Math.PI].forEach(f => L.push(spiral.clone().applyMatrix4(lkAt(Math.sin(a) * r * 1.28, h * 0.80, Math.cos(a) * r * 1.28, a)).applyMatrix4(lkAt(0, 0, 0, 0)))); }
  const top = lkBoard(r * 2.95, r * 0.24, r * 2.95, r * 0.05).applyMatrix4(lkAt(0, h + r * 0.02, 0)); L.push(top); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; L.push(lkTurn([[0.001, r * 0.18], [r * 0.10, r * 0.17], [r * 0.2, r * 0.09], [r * 0.24, 0]].reverse(), 10).applyMatrix4(lkAt(Math.sin(a) * r * 1.46, h, Math.cos(a) * r * 1.46, a, Math.PI / 2))); }
  return { g: lkJoin(L), h: h + r * 0.14 };
}
// a whole column, base to capital, standing at the origin
function libColumn(parts, shaftM, r, h, M) {
  const cap = libCapital(r * 0.86), y1 = h - cap.h, e = r * 1.42;
  parts.add(LIBM.white, lkBoard(e * 2, r * 0.42, e * 2, r * 0.04).applyMatrix4(lkAt(0, r * 0.21, 0)), M);
  parts.add(LIBM.white, lkTurn([[r * 1.38, r * 0.42], ...lkArc(r * 1.24, r * 0.58, r * 0.16, -90, 90, 6), [r * 1.18, r * 0.76], ...lkArc(r * 1.22, r * 0.90, r * 0.10, 210, 150, 3), [r * 1.16, r * 1.0], ...lkArc(r * 1.10, r * 1.08, r * 0.09, -90, 90, 5), [r * 1.04, r * 1.18]], 32), M);
  const S = []; for (let i = 0; i <= 10; i++) { const t = i / 10; S.push([r * (1.0 - 0.14 * Math.pow(t, 1.8)), r * 1.18 + (y1 - r * 1.18) * t]); } parts.add(shaftM, lkTurn(S, 36), M);
  parts.add(LIBM.gold, cap.g.applyMatrix4(lkAt(0, y1, 0)), M);
}

/* ---------- drawings: the emblems over the shelves, the names, the bands ---------- */
// light blue and gold on midnight blue, as if in mosaic; each a picture of the technique, drawn to be right
const LIB_EMBLEM = {
  peaks(g, list, x0, x1, base, high, col) { g.beginPath(); for (let x = x0; x <= x1; x++) { const t = (x - x0) / (x1 - x0); let y = 0; list.forEach(([c, a, s]) => { y += a * Math.exp(-((t - c) ** 2) / (2 * s * s)); }); const Y = base - y * high; if (x === x0) g.moveTo(x, Y); else g.lineTo(x, Y); } g.strokeStyle = col; g.stroke(); },
  lc(g) {   // a packed column, two bands parted in it, and the chromatogram they make
    g.strokeStyle = "#f2c869"; g.lineWidth = 7; g.strokeRect(190, 168, 420, 52); g.fillStyle = "rgba(242,200,105,0.13)"; g.fillRect(190, 168, 420, 52); [[300, "#7fd3c8"], [392, "#f08a5a"], [500, "#c7a6ff"]].forEach(([x, c]) => { const w = g.createLinearGradient(x - 26, 0, x + 26, 0); w.addColorStop(0, "rgba(0,0,0,0)"); w.addColorStop(0.5, c); w.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = w; g.fillRect(x - 26, 172, 52, 44); });
    g.beginPath(); g.moveTo(120, 194); g.lineTo(186, 194); g.moveTo(614, 194); g.lineTo(700, 194); g.lineTo(700, 250); g.stroke(); g.lineWidth = 6; this.peaks(g, [[0.2, 0.62, 0.018], [0.42, 1, 0.022], [0.63, 0.46, 0.024], [0.82, 0.76, 0.027]], 250, 830, 440, 160, "#f7dc97");
  },
  lcms(g) {   // a mass spectrum, its peaks with their isotopes one charge apart
    g.strokeStyle = "#f7dc97"; g.lineWidth = 6; g.beginPath(); g.moveTo(170, 440); g.lineTo(860, 440); [[230, 60], [292, 118], [352, 86], [430, 256], [444, 150], [458, 52], [560, 190], [576, 122], [592, 48], [690, 130], [710, 96], [730, 42], [800, 58]].forEach(([x, h]) => { g.moveTo(x, 440); g.lineTo(x, 440 - h); }); g.stroke();
    g.strokeStyle = "#7fd3c8"; g.lineWidth = 5; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(270, 130); g.quadraticCurveTo(470, 110 + i * 22, 700, 160 + i * 30); g.stroke(); } g.beginPath(); g.moveTo(180, 112); g.lineTo(270, 130); g.lineTo(180, 148); g.closePath(); g.fillStyle = "#f2c869"; g.fill();
  },
  ic(g) {   // seven anions in the order they leave an anion exchanger, over a conductivity trace
    g.lineWidth = 6; this.peaks(g, [[0.1, 0.72, 0.014], [0.23, 1, 0.016], [0.36, 0.5, 0.018], [0.49, 0.58, 0.02], [0.62, 0.66, 0.022], [0.76, 0.42, 0.024], [0.9, 0.8, 0.025]], 170, 860, 440, 170, "#f7dc97");
    g.font = "600 34px Georgia, serif"; g.textAlign = "center"; g.fillStyle = "#7fd3c8"; ["F⁻", "Cl⁻", "NO₂⁻", "Br⁻", "NO₃⁻", "PO₄³⁻", "SO₄²⁻"].forEach((t, i) => g.fillText(t, 170 + 690 * [0.1, 0.23, 0.36, 0.49, 0.62, 0.76, 0.9][i], 205 + (i % 2) * 40 - (i > 1 && i < 5 ? 40 : 0)));
  },
  sfc(g) {   // carbon dioxide's phase diagram: triple point 217 K and 5 bar, critical point 304 K and 74 bar; pressure on a log scale
    const X = T => 230 + (T - 180) / 180 * 560, Y = P => 445 - (Math.log10(P) + 0.2) / 3.2 * 330; g.lineWidth = 6; g.strokeStyle = "#f7dc97";
    g.beginPath(); for (let T = 181; T <= 216.6; T += 2) { const P = 5.18 * Math.exp(3139 * (1 / 216.6 - 1 / T)); if (T === 181) g.moveTo(X(T), Y(P)); else g.lineTo(X(T), Y(P)); } g.lineTo(X(216.6), Y(5.18)); for (let T = 218; T <= 304.1; T += 3) g.lineTo(X(T), Y(5.18 * Math.exp(2008 * (1 / 216.6 - 1 / T)))); g.lineTo(X(304.1), Y(73.8)); g.stroke();
    g.beginPath(); g.moveTo(X(216.6), Y(5.18)); g.lineTo(X(222), Y(900)); g.stroke(); g.fillStyle = "rgba(127,211,200,0.28)"; g.fillRect(X(304.1), Y(900), X(360) - X(304.1), Y(73.8) - Y(900)); g.strokeStyle = "#7fd3c8"; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(X(304.1), Y(900)); g.lineTo(X(304.1), Y(73.8)); g.lineTo(X(360), Y(73.8)); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#f08a5a"; [[216.6, 5.18], [304.1, 73.8]].forEach(([T, P]) => { g.beginPath(); g.arc(X(T), Y(P), 12, 0, 7); g.fill(); }); g.font = "600 46px Georgia, serif"; g.textAlign = "center"; g.fillStyle = "#f7dc97"; g.fillText("CO₂", X(262), Y(300));
  },
  gc(g) {   // a coiled capillary, and its peaks
    g.strokeStyle = "#f2c869"; g.lineWidth = 5; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(512 + (i - 4) * 13, 178, 118, 66, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(180, 236); g.quadraticCurveTo(300, 236, 352, 210); g.moveTo(676, 210); g.quadraticCurveTo(730, 236, 850, 236); g.stroke();
    this.peaks(g, [[0.08, 0.6, 0.006], [0.17, 0.34, 0.006], [0.27, 1, 0.007], [0.34, 0.5, 0.007], [0.47, 0.78, 0.008], [0.55, 0.3, 0.008], [0.66, 0.62, 0.009], [0.78, 0.9, 0.01], [0.9, 0.42, 0.011]], 170, 860, 445, 145, "#f7dc97");
  },
  spec(g) {   // white light through a prism: violet is bent the most
    const c = ["#d8453a", "#ef8a34", "#f5d142", "#62b85a", "#3f8fd0", "#4a56b8", "#7d4aa8"]; c.forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.moveTo(566, 268); g.lineTo(880, 262 + i * 27); g.lineTo(880, 262 + (i + 1) * 27); g.closePath(); g.fill(); });
    g.strokeStyle = "#fff7e2"; g.lineWidth = 9; g.beginPath(); g.moveTo(150, 350); g.lineTo(464, 272); g.stroke(); g.strokeStyle = "rgba(255,247,226,0.5)"; g.beginPath(); g.moveTo(464, 272); g.lineTo(566, 268); g.stroke(); g.strokeStyle = "#f2c869"; g.lineWidth = 9; g.beginPath(); g.moveTo(512, 130); g.lineTo(632, 400); g.lineTo(392, 400); g.closePath(); g.stroke(); g.fillStyle = "rgba(127,211,200,0.16)"; g.fill();
  },
  tools(g) {   // two wheels in mesh, with as many teeth as they should have for their sizes, and a pair of dividers
    const wheel = (x, y, r, n, a0) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832, s = 6.2832 / n; [[-0.27, 0], [-0.16, 24], [0.16, 24], [0.27, 0]].forEach(([d, h]) => g.lineTo(x + Math.cos(a + d * s) * (r - 12 + h), y + Math.sin(a + d * s) * (r - 12 + h))); } g.closePath(); g.stroke(); g.beginPath(); g.arc(x, y, r * 0.28, 0, 7); g.stroke(); for (let i = 0; i < 5; i++) { const a = a0 + i * 1.2566; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.28, y + Math.sin(a) * r * 0.28); g.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); g.stroke(); } };
    g.strokeStyle = "#f2c869"; g.lineWidth = 7; wheel(430, 300, 120, 24, 0); g.strokeStyle = "#7fd3c8"; wheel(610, 300, 60, 12, Math.PI + Math.PI / 12);
    g.strokeStyle = "#f7dc97"; g.lineWidth = 8; g.beginPath(); g.moveTo(760, 150); g.lineTo(720, 430); g.moveTo(760, 150); g.lineTo(816, 430); g.stroke(); g.beginPath(); g.arc(760, 140, 14, 0, 7); g.stroke();
  },
};
function libEmblemTex(id) {
  return tex((g, w, h) => {
    const R = seeded(1000 + id.length * 7 + id.charCodeAt(0)), bg = g.createRadialGradient(w / 2, h, 40, w / 2, h, w * 0.62); bg.addColorStop(0, "#3373a8"); bg.addColorStop(1, "#16365f"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(242,205,120,${0.25 + R() * 0.6})`; const s = 1.5 + R() * 3; g.beginPath(); g.arc(R() * w, R() * h, s, 0, 7); g.fill(); }
    g.lineJoin = g.lineCap = "round"; LIB_EMBLEM[id](g); g.setLineDash([]); g.strokeStyle = "#e9b95a"; g.lineWidth = 16; g.beginPath(); g.arc(w / 2, h, w / 2 - 16, Math.PI, 0); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(w / 2, h, w / 2 - 44, Math.PI, 0); g.stroke(); g.fillStyle = "#e9b95a"; g.fillRect(0, h - 14, w, 14);
    // the joints between the tiles, and tiles that catch the light a little differently
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const v = R(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${v * 0.28})` : `rgba(255,244,210,${(v - 0.5) * 0.24})`; g.fillRect(x, y, 7, 7); } g.fillStyle = "rgba(6,12,22,0.5)"; for (let y = 7; y < h; y += 8) g.fillRect(0, y, w, 1); for (let x = 7; x < w; x += 8) g.fillRect(x, 0, 1, h);
  }, 1024, 512);
}
// cut-out letters: white where there's a letter
function libLetters(text, w, h, font, space) { const t = tex((g, cw, ch) => { g.clearRect(0, 0, cw, ch); g.font = font; if ("letterSpacing" in g) g.letterSpacing = (space || 6) + "px"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(text, cw / 2, ch / 2 + 2, cw - 20); }, w, h); t.anisotropy = 8; return t; }

/* ---------- the books ---------- */
// thirty-two bindings: red is how light the leather is, green where there's gold, blue where there's a label
function libSpineTex() {
  const R = seeded(5150), W = 1024, H = 1024, words = ["CHROMATOGRAPHY", "SPECTRA", "ANNALEN", "ELEMENTS", "SEPARATION", "PRINCIPLES", "ANALYSIS", "SOLUTIONS", "REACTIONS", "MEASURE", "PHYSICAL CHEMISTRY", "ATLAS", "TABLES", "THEORY", "JOURNAL", "PROCEEDINGS"];
  const t = tex((g, w, h) => {
    for (let k = 0; k < 32; k++) {
      const x = (k % 8) * 128, y = ((k / 8) | 0) * 256, c = 64 + x; g.save(); g.beginPath(); g.rect(x, y, 128, 256); g.clip(); g.fillStyle = "rgb(150,0,0)"; g.fillRect(x, y, 128, 256);
      const sh = g.createLinearGradient(x, 0, x + 128, 0); sh.addColorStop(0, "rgba(40,0,0,0.75)"); sh.addColorStop(0.28, "rgba(200,0,0,0.25)"); sh.addColorStop(0.5, "rgba(230,0,0,0.35)"); sh.addColorStop(0.78, "rgba(130,0,0,0.2)"); sh.addColorStop(1, "rgba(30,0,0,0.8)"); g.fillStyle = sh; g.fillRect(x, y, 128, 256);
      for (let i = 0; i < 260; i++) { const v = R() < 0.5 ? 60 : 235; g.fillStyle = `rgba(${v},0,0,${R() * 0.16})`; g.fillRect(x + R() * 128, y + R() * 256, 1 + R() * 5, 1 + R() * 12); }
      const gold = "rgb(190,255,0)", line = (Y, hh) => { g.fillStyle = gold; g.fillRect(x, y + Y, 128, hh); }, n = 3 + ((R() * 4) | 0), kind = k % 4;
      if (kind !== 3) for (let i = 1; i <= n; i++) { const Y = 14 + (228 / (n + 1)) * i; g.fillStyle = "rgba(245,0,0,0.5)"; g.fillRect(x, y + Y - 5, 128, 5); g.fillStyle = "rgba(20,0,0,0.6)"; g.fillRect(x, y + Y, 128, 5); if (kind) { line(Y - 9, 2); line(Y + 8, 2); } }
      line(8, kind === 2 ? 6 : 3); line(245, kind === 2 ? 6 : 3); if (kind === 2) { line(18, 2); line(236, 2); }
      const seg = 228 / (n + 1), at = 14 + seg * 1, word = words[(R() * words.length) | 0];
      if (kind < 3) { g.fillStyle = "rgb(120,0,255)"; g.fillRect(x, y + at + 11, 128, seg - 21); g.fillStyle = gold; g.font = "bold 17px Georgia, serif"; g.textAlign = "center"; g.fillText(word, c, y + at + seg / 2 + 6, 104); g.font = "bold 15px Georgia, serif"; if (n > 2) g.fillText(["I", "II", "III", "IV", "V", "VI", "VII", "VIII"][(R() * 8) | 0], c, y + 14 + seg * 2.5 + 5); }
      else { g.save(); g.translate(c, y + 128); g.rotate(-Math.PI / 2); g.fillStyle = gold; g.font = "bold 30px Georgia, serif"; g.textAlign = "center"; g.fillText(word, 0, 10, 180); g.restore(); }
      if (kind === 1 || kind === 2) for (let i = 2; i <= n; i++) { const Y = y + 14 + seg * (i + 0.5); g.fillStyle = gold; g.save(); g.translate(c, Y); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.fillStyle = "rgb(120,0,0)"; g.fillRect(-3, -3, 6, 6); g.restore(); [-26, 26].forEach(d => { g.fillStyle = gold; g.beginPath(); g.arc(c + d, Y, 3, 0, 7); g.fill(); }); }
      g.restore();
    }
  }, W, H); t.encoding = THREE.LinearEncoding; t.anisotropy = LIGHT ? 2 : 8; return t;
}
// one book: its rounded back towards +z, 1 by 1 by 1. Along its back the first of its coordinates runs 0 to 1; on the boards it's 2, on the pages 3
function libBookGeo(plain) {
  const n = plain ? 1 : QUALITY === "high" ? 4 : LIGHT ? 1 : 2, P = [], N = [], U = [], X = [], quad = (a, b, c, d, nn, uv) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...d); nn.forEach(q => N.push(...q)); uv.forEach(q => U.push(...q)); X.push(o, o + 1, o + 2, o, o + 2, o + 3); }, front = i => { const t = i / n * 2 - 1; return [t * 0.5, 0.5 - 0.10 * t * t, t * 0.75]; };
  for (let i = 0; i < n; i++) { const [x0, z0, a] = front(i), [x1, z1, b] = front(i + 1), f = v => [Math.sin(v * 0.9), 0, Math.cos(v * 0.9)]; quad([x0, -0.5, z0], [x1, -0.5, z1], [x1, 0.5, z1], [x0, 0.5, z0], n > 1 ? [f(a), f(b), f(b), f(a)] : [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], [[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1]]); }
  const u = [[2, 0], [2, 0], [2, 1], [2, 1]], p = [[3, 0], [3, 0], [3, 1], [3, 1]], z = 0.4; quad([0.5, -0.5, z], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, z], Array(4).fill([1, 0, 0]), u); quad([-0.5, -0.5, -0.5], [-0.5, -0.5, z], [-0.5, 0.5, z], [-0.5, 0.5, -0.5], Array(4).fill([-1, 0, 0]), u); quad([-0.5, 0.5, z], [0.5, 0.5, z], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5], Array(4).fill([0, 1, 0]), p);
  return lkGeo(P, N, U, X);
}
const LIB_LEATHERS = [0x6e1d22, 0x23412c, 0x4d2c17, 0x1c2d4a, 0x5b3712, 0x7a4720, 0x2f2347, 0x1f4648, 0x86612a, 0x3d1412, 0x8a2f22, 0x2b2b2f, 0xb9a479, 0x4a1b30];
const libBookM = () => LIBM.book || (LIBM.book = (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff }), at = libSpineTex(); m.userData.aged = "book"; LBU.uSpine = { value: at };
  return libLit(m, {
    key: "book", vhead: " attribute vec4 aBook; varying vec4 vBook; ", vmain: "vBook = aBook;", head: "varying vec4 vBook; uniform sampler2D uSpine;",
    surf: `float k = floor(vBook.a + 0.5); vec3 s = texture2D(uSpine, (vec2(mod(k, 8.0), floor(k / 8.0)) + vec2(clamp(q.x, 0.01, 0.99), clamp(q.y, 0.006, 0.994))) / vec2(8.0, 4.0)).rgb; float back = step(q.x, 1.5), page = step(2.5, q.x);
      col = vBook.rgb * (0.45 + 0.95 * mix(0.55, s.r, back)); rough = 0.52; vec3 lab = vBook.r > vBook.g * 1.6 ? vec3(0.012, 0.03, 0.02) : vec3(0.11, 0.012, 0.010); float g = smoothstep(0.35, 0.65, s.g) * back;
      col = mix(col, lab, smoothstep(0.4, 0.7, s.b) * back * (1.0 - g)); col = mix(col, vec3(0.86, 0.57, 0.20), g); metal = g * 0.9; rough = mix(rough, 0.30, g); col = mix(col, vec3(0.62, 0.52, 0.37) * (0.85 + 0.15 * sin(vLibP.x * 900.0 + vLibP.z * 900.0)), page); rough = mix(rough, 0.9, page);`,
  });
})());
// a row of books on a shelf from x0 to x1: `M` stands the shelf in its bay; bottom of the row, how tall it is and how deep
function libBookRow(list, R, M, x0, x1, y, z, tall, deep) {
  let x = x0, run = 0, col = 0, tile = 0, bh = 0, bw = 0, bd = 0;
  while (x < x1 - 0.03) {
    if (run <= 0) {   // they come in sets: the same binding a few times over
      run = R() < 0.35 ? 3 + ((R() * 9) | 0) : 1; col = LIB_LEATHERS[(R() * LIB_LEATHERS.length) | 0]; tile = (R() * 32) | 0; bh = tall * (0.62 + R() * 0.30); bw = 0.030 + R() * 0.036; bd = deep * (0.72 + R() * 0.26); if (R() < 0.05) { x += 0.05 + R() * 0.10; run = 0; continue; }
    }
    run--; if (x + bw > x1) break; const lean = run === 0 && R() < 0.10 ? 0.10 + R() * 0.1 : 0, h = bh * (1 - R() * 0.012);
    list.push({ m: new THREE.Matrix4().multiplyMatrices(M, lkAt(x + bw / 2 + lean * h * 0.5, y + h / 2 * Math.cos(lean), z + bd / 2 + (R() - 0.5) * 0.012, 0, 0, -lean, [bw, h, bd])), c: col, k: tile, v: 0.8 + R() * 0.4 }); x += bw + 0.0015 + lean * h;
  }
}
function libBooks(parent, list, solid) {
  if (!list.length) return null; const g = libBookGeo().clone(), a = new Float32Array(list.length * 4), im = new THREE.InstancedMesh(g, libBookM(), list.length), c = new THREE.Color(), box3 = new THREE.Box3(), p = new THREE.Vector3();
  list.forEach((b, i) => { im.setMatrixAt(i, b.m); c.setHex(b.c); a.set([Math.pow(c.r, 1.75) * b.v, Math.pow(c.g, 1.75) * b.v, Math.pow(c.b, 1.75) * b.v, b.k], i * 4); box3.expandByPoint(p.setFromMatrixPosition(b.m)); });
  if (!LIB_ON) list.forEach((b, i) => im.setColorAt(i, c.setHex(b.c))); g.setAttribute("aBook", new THREE.InstancedBufferAttribute(a, 4)); g.boundingSphere = box3.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 0.4; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = true; im.userData.keep = true; im.userData.cull = true; im.userData.solid = !!solid; im.renderOrder = 2.5; parent.add(im);
  if (!LIGHT) {   // flat-backed ones for further off
    const f = libBookGeo(true), far = new THREE.InstancedMesh(f, im.material, list.length); f.setAttribute("aBook", g.attributes.aBook); f.boundingSphere = g.boundingSphere; far.instanceMatrix = im.instanceMatrix; far.instanceColor = im.instanceColor; far.receiveShadow = true; far.renderOrder = 2.5; Object.assign(far.userData, { keep: true, cull: true }); parent.add(far); im.visible = false;
    parent.updateMatrixWorld(true); const at = g.boundingSphere.center.clone().applyMatrix4(parent.matrixWorld); LIBFX.twins.push({ x: at.x, z: at.z, near: 7, on: false, plain: [far], fine: [im] });
  }
  LIBFX.bookCount = (LIBFX.bookCount || 0) + list.length; return im;
}
// A bookcase: w wide and h tall, its back to −z, standing at M in its bay: plinth, fluted uprights, shelves, cornice
function libBookcase(parts, books, R, M, w, h, o) {
  o = o || {}; const W = LIBM.walnut, D = LIBM.walnutDark, d = 0.36, n = o.parts || Math.max(1, Math.round(w / 1.95)), base = o.base == null ? 0.26 : o.base, head = 0.30, up = 0.10, rows = o.rows || Math.round((h - base - head) / 0.36), rowH = (h - base - head) / rows, put = (m, g, x, y, z, ry) => parts.add(m, g.applyMatrix4(lkAt(x, y, z, ry)), M);
  put(D, lkBoard(w, h - 0.05, 0.03), 0, h / 2, 0.015); if (base) { put(W, lkBoard(w + 0.06, base, d + 0.05), 0, base / 2, d / 2 + 0.01); put(W, lkBoard(w + 0.09, 0.03, d + 0.08), 0, base, d / 2 + 0.01); }
  put(W, lkBoard(w, head - 0.12, d), 0, h - head / 2 - 0.06, d / 2); [[0.05, 0.05, 0.10], [0.05, 0.10, 0.055], [0.045, 0.15, 0.01]].forEach(([t, out, down]) => put(W, lkBoard(w + out * 1.4, t, d + out), 0, h - down - t / 2, d / 2 + out / 2)); put(LIBM.gold, lkBoard(w + 0.01, 0.014, 0.012), 0, h - head + 0.02, d + 0.004);
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + up / 2 + (w - up) * i / n; put(W, lkBoard(up, h - base - 0.12, d), x, base + (h - base - 0.12) / 2, d / 2);
    if (!LIGHT) for (let k = -1; k <= 1; k++) put(D, lkBoard(0.012, h - base - head - 0.24, 0.006, 0), x + k * 0.026, base + (h - base - head) / 2, d + 0.001);
    put(W, lkBoard(up + 0.03, 0.05, d + 0.025), x, h - head - 0.03, d / 2 + 0.012); if (i < n) for (let r = 0; r <= rows; r++) if (r || !base) put(W, lkBoard((w - up) / n - up + 0.02, 0.026, d - 0.03, 0.004), x + (w - up) / n / 2, base + r * rowH - 0.013, d / 2 - 0.01);
  }
  for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) { const x0 = -w / 2 + up + (w - up) * i / n + 0.006, x1 = x0 + (w - up) / n - up - 0.012; libBookRow(books, R, M, x0, x1, base + r * rowH + 0.002, 0.05, rowH - 0.03, 0.25); }
}

/* ---------- the windows ---------- */
// Outside: sky, a little cloud and the tops of trees, seen through old glass in small panes, with a border of colour
function libPane() {
  if (LIBFX.pane) return LIBFX.pane;
  return LIBFX.pane = new THREE.ShaderMaterial({
    uniforms: { uNoise: LIB_NOISE, uSky: LBU.uSky, uNight: { value: 0 }, uTime: { value: 0 } }, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vQ; varying vec3 vW; void main() { vQ = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D uNoise; uniform vec3 uSky; uniform float uNight, uTime; varying vec2 vQ; varying vec3 vW;
      void main() {
        vec2 cell = floor(vec2(vQ.x / 0.2444 + 0.5, (vQ.y - ${LIB_WIN.y0.toFixed(2)}) / 0.27)); vec2 h = texture2D(uNoise, cell * 0.137 + vW.xz * 0.0).rg - 0.5; vec3 d = normalize(vW - cameraPosition); d.xy += h * 0.05; d = normalize(d);
        float up = d.y, cl = texture2D(uNoise, d.xz / (0.35 + max(up, 0.0)) * 0.23 + uTime * 0.0004).r * 0.65 + texture2D(uNoise, d.xz / (0.35 + max(up, 0.0)) * 0.71).g * 0.35;
        vec3 day = mix(vec3(1.12, 0.98, 0.80), vec3(0.42, 0.66, 1.0), smoothstep(-0.05, 0.55, up)); day = mix(day, vec3(1.25, 1.15, 1.02), smoothstep(0.48, 0.72, cl) * 0.8); float tree = texture2D(uNoise, vec2(atan(d.z, d.x) * 0.9, 0.3)).r * 0.16 + texture2D(uNoise, vec2(atan(d.z, d.x) * 5.0, 0.7)).g * 0.05 - 0.02; day = mix(vec3(0.16, 0.22, 0.09), day, smoothstep(tree - 0.012, tree + 0.012, up));
        vec3 dark = mix(vec3(0.10, 0.12, 0.24), vec3(0.03, 0.05, 0.14), smoothstep(0.0, 0.6, up)); dark += vec3(0.9, 0.95, 1.2) * step(0.86, texture2D(uNoise, d.xz / (0.3 + max(up, 0.0)) * 3.1).b) * 0.5 * smoothstep(0.1, 0.4, up); dark *= smoothstep(tree - 0.012, tree + 0.012, up) * 0.94 + 0.06;
        vec3 c = mix(day * 1.55, dark * 0.55, uNight) * (0.86 + 0.5 * h.x + 0.2);
        // the border: amber and blue squares, and a coloured edge round the arch
        float x = abs(vQ.x), r = vQ.y > ${LIB_WIN.spring.toFixed(2)} ? length(vQ - vec2(0.0, ${LIB_WIN.spring.toFixed(2)})) : x, e = smoothstep(${(LIB_WIN.w / 2 - 0.26).toFixed(3)}, ${(LIB_WIN.w / 2 - 0.25).toFixed(3)}, r); float odd = mod(cell.x + cell.y, 2.0); vec3 tint = odd < 0.5 ? vec3(1.15, 0.62, 0.18) : vec3(0.22, 0.52, 0.95); c = mix(c, c * tint, e * 0.92);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
}
function libWindow(parts, panes) {
  const W = LIB_WIN, r = W.w / 2, z = -W.r, I = LIBM.iron, bar = (w, h, x, y) => parts.add(I, lkBoard(w, h, 0.09, 0.006).applyMatrix4(lkAt(x, y, z + 0.02)));
  const sh = new THREE.Shape(); lkArchPath(sh, r, W.y0, W.spring); const g = new THREE.ShapeGeometry(sh, 24); g.translate(0, 0, z - 0.03); panes.push(g);
  // stone frame and sill, thick iron bars, thin ones between small panes
  parts.add(LIBM.white, lkArch([[0.20, 0], [0.20, 0.10], [0.13, 0.14], [0.07, 0.14], [0.05, 0.08], [0, 0.08], [0, -0.1]], r, W.y0, W.spring, z + 0.02, 30)); parts.board(LIBM.white, W.w + 0.7, 0.16, 0.42, 0, W.y0 - 0.06, z + 0.16);
  const top = x => W.spring + Math.sqrt(Math.max(0, r * r - x * x)); [-r / 3, r / 3].forEach(x => bar(0.09, top(x) - W.y0, x, (top(x) + W.y0) / 2)); bar(W.w, 0.09, 0, W.spring);
  for (let i = 1; i < 18; i++) if (i % 6) { const x = -r + i / 18 * W.w; bar(0.018, top(x) - W.y0, x, (top(x) + W.y0) / 2); } for (let y = W.y0 + 0.27; y < W.top - 0.05; y += 0.27) if (Math.abs(y - W.spring) > 0.06) bar(2 * Math.sqrt(Math.max(0, r * r - Math.max(0, y - W.spring) ** 2)), 0.018, 0, y);
}

/* ---------- the dome ---------- */
function libDome(parts, roses) {
  const D = LIB_DOME, at = (a, t, deep) => { const c = Math.cos(t), s = Math.sin(t), nx = c / D.r, ny = s / D.h, l = Math.hypot(nx, ny), r = D.r * c + nx / l * deep, y = D.y + D.h * s + ny / l * deep; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  const bag = new Map(), quad = (m, a, b, c, d) => {   // facing the middle of the room
    if (!bag.has(m)) bag.set(m, { P: [], N: [], U: [], X: [] }); const G = bag.get(m), o = G.P.length / 3, u = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), v = new THREE.Vector3(...d).sub(new THREE.Vector3(...a)), n = u.clone().cross(v).normalize(), mid = new THREE.Vector3((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - D.y + 2, (a[2] + c[2]) / 2), flip = n.dot(mid) > 0; if (flip) n.negate();
    G.P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) G.N.push(n.x, n.y, n.z); const w = u.length(), h = v.length(), s = (a[0] + a[2]) * 0.7; G.U.push(s, a[1], s + w, a[1], s + w, a[1] + h, s, a[1] + h); if (flip) G.X.push(o, o + 2, o + 1, o, o + 3, o + 2); else G.X.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const N = 32, band = (m, t0, t1, deep, n) => { for (let i = 0; i < (n || 64); i++) { const a0 = i / (n || 64) * Math.PI * 2, a1 = (i + 1) / (n || 64) * Math.PI * 2; quad(m, at(a0, t0, deep), at(a1, t0, deep), at(a1, t1, deep), at(a0, t1, deep)); } };
  const P = LIBM.plaster, G2 = LIBM.gold, B = LIBM.blue; let t = 0.02; band(P, 0, 0.055, 0); band(G2, 0.055, 0.066, -0.03); t = 0.066;
  while (D.r * Math.cos(t) > 4.3) {
    const wide = Math.PI * 2 * D.r * Math.cos(t) / N, ds = Math.hypot(D.r * Math.sin(t), D.h * Math.cos(t)), dt = wide * 0.93 / ds, t1 = t + dt, step = wide * 0.055;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2, da = Math.PI * 2 / N, ring = (k, deep) => { const m = 0.115 + k; return [[a0 + da * m, t + dt * m], [a0 + da * (1 - m), t + dt * m], [a0 + da * (1 - m), t1 - dt * m], [a0 + da * m, t1 - dt * m]].map(p => at(p[0], p[1], deep)); };
      const out = [[a0, t], [a0 + da, t], [a0 + da, t1], [a0, t1]].map(p => at(p[0], p[1], 0)), join = (m, x, y) => { for (let e = 0; e < 4; e++) quad(m, x[e], x[(e + 1) % 4], y[(e + 1) % 4], y[e]); };
      const r0 = ring(0, 0), r1 = ring(0, step), g0 = ring(0.022, step), r2 = ring(0.085, step), r3 = ring(0.085, step * 2.2), r4 = ring(0.15, step * 2.2), r5 = ring(0.15, step * 3.4), r6 = ring(0.168, step * 3.4);
      join(P, out, r0); join(P, r0, r1); join(G2, r1, g0); join(P, g0, r2); join(P, r2, r3); join(P, r3, r4); join(P, r4, r5); join(G2, r5, r6); quad(B, ...r6);
      const c = at(a0 + da / 2, t + dt / 2, step * 3.4), n = new THREE.Vector3(-c[0] / (D.r * D.r), -(c[1] - D.y) / (D.h * D.h), -c[2] / (D.r * D.r)).normalize(); roses.push(new THREE.Matrix4().compose(new THREE.Vector3(...c), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1).multiplyScalar(wide * 0.155)));
    }
    t = t1;
  }
  const end = Math.acos(D.eye / D.r); band(G2, t, t + 0.012, -0.03); band(P, t + 0.012, end - 0.045, 0); for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, d = 0.055; quad(G2, at(a - d * 0.4, t + 0.03, -0.02), at(a + d * 0.4, t + 0.03, -0.02), at(a + d * 0.9, end - 0.05, -0.02), at(a - d * 0.9, end - 0.05, -0.02)); } band(G2, end - 0.045, end, -0.05);
  bag.forEach((g, m) => parts.add(m, lkGeo(g.P, g.N, g.U, g.X)));
}
// a gilded rose, one metre across, facing +z
function libRose() {
  if (LK.d < 0.45) { const P = [0, 0, 0.13], X = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.30 : 0.52; P.push(Math.sin(a) * r, Math.cos(a) * r, i % 2 ? 0.02 : 0.09); X.push(0, (i + 1) % 16 + 1, i + 1); } const g = lkGeo(P, new Array(P.length).fill(0), P.flatMap((_, i) => i % 3 ? [] : [P[i], P[i + 1]]), X), f = g.toNonIndexed(); f.computeVertexNormals(); return f; }   // (from far below)
  const L = [lkTurn([[0.17, 0], [0.16, 0.07], [0.10, 0.12], [0.001, 0.13]], 12).applyMatrix4(lkAt(0, 0, 0.05, 0, Math.PI / 2))], petal = (n, r, w, z) => { for (let i = 0; i < n; i++) L.push(lkSheet(LIGHT ? 2 : 4, LIGHT ? 2 : 4, (u, v) => { const s = u * 2 - 1, q = Math.sin(Math.min(1, v * 0.86 + 0.12) * Math.PI) * w; return [s * q, 0.10 + v * r, z + 0.10 * Math.sin(v * 2.6) - 0.06 * s * s]; }).applyMatrix4(lkAt(0, 0, 0, 0, 0, i / n * Math.PI * 2 + z * 3))); };
  petal(8, 0.42, 0.19, 0); petal(8, 0.26, 0.13, 0.06); return lkJoin(L);
}
// the glass at the top of the dome: a rose of coloured panes with a ring of six at its heart, for benzene
function libEyeTex() {
  return tex((g, w, h) => {
    const c = w / 2, R = seeded(66), cols = ["#f4c04e", "#e98a3a", "#c5432e", "#2f8f8a", "#2a5fa8", "#79b96a", "#f1e2b0"], sector = (r0, r1, a0, a1, col) => { const m = g.createRadialGradient(c, c, r0, c, c, r1); m.addColorStop(0, col); m.addColorStop(1, "#fff3cf"); g.fillStyle = col; g.beginPath(); g.arc(c, c, r1, a0, a1); g.arc(c, c, r0, a1, a0, true); g.closePath(); g.fill(); g.globalAlpha = 0.35; g.fillStyle = m; g.fill(); g.globalAlpha = 1; g.strokeStyle = "#17120c"; g.lineWidth = 7; g.stroke(); };
    g.fillStyle = "#17120c"; g.fillRect(0, 0, w, h); const S = c - 6;
    [[0.84, 1, 48, i => cols[[3, 6, 4, 6][i % 4]]], [0.62, 0.84, 24, i => cols[[0, 1, 0, 2][i % 4]]], [0.44, 0.62, 24, i => cols[[6, 4][i % 2]]], [0.27, 0.44, 12, i => cols[[3, 0][i % 2]]]].forEach(([r0, r1, n, f]) => { for (let i = 0; i < n; i++) sector(S * r0, S * r1, i / n * 6.2832, (i + 1) / n * 6.2832, f(i)); });
    g.fillStyle = "#f7ead0"; g.beginPath(); g.arc(c, c, S * 0.27, 0, 7); g.fill(); g.strokeStyle = "#8a2a1c"; g.lineWidth = 18; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; g.lineTo(c + Math.cos(a) * S * 0.20, c + Math.sin(a) * S * 0.20); } g.closePath(); g.stroke(); g.lineWidth = 10; g.beginPath(); g.arc(c, c, S * 0.115, 0, 7); g.stroke();
    for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"; g.fillRect(R() * w, R() * h, 3, 3); }
  }, 1024, 1024);
}

/* ---------- the floor ---------- */
// Marble laid in curving triangles that widen from the middle, as on old Roman floors, between bands of colour and brass
const LIB_FLOOR = `
  float r = length(q), a = atan(q.y, q.x); vec2 w = texture2D(uNoise, q * 0.13).rg - 0.5; vec4 n1 = texture2D(uNoise, q * 0.27 + w * 0.6), n2 = texture2D(uNoise, q.yx * 0.61 + w * 0.7 + 0.4); float broad = pow(1.0 - abs(2.0 * n1.r - 1.0), 12.0), hair = pow(1.0 - abs(2.0 * n2.g - 1.0), 20.0), px = max(fwidth(r), 1e-4);
  vec3 white = mix(vec3(0.80, 0.76, 0.68), vec3(0.42, 0.40, 0.37), clamp(broad * 0.55 + hair * 0.2, 0.0, 1.0)), grey = mix(vec3(0.24, 0.25, 0.24), vec3(0.60, 0.60, 0.56), clamp(broad * 0.7 + hair * 0.3, 0.0, 1.0)), green = mix(vec3(0.016, 0.055, 0.036), vec3(0.36, 0.52, 0.42), clamp(broad * 0.7 + hair * 0.35, 0.0, 1.0)), red = mix(vec3(0.19, 0.028, 0.016), vec3(0.62, 0.36, 0.26), clamp(broad * 0.8 + hair * 0.35, 0.0, 1.0)), gold = vec3(0.79, 0.52, 0.20);
  float N = 48.0; vec2 s = vec2(a * N / 6.2831853, log(max(r, 0.5)) * N / 6.2831853), f = fract(s), id = floor(s); float tri = abs(f.x - 0.5) * 2.0 - f.y, fw = max(fwidth(s.y), 1e-4) * 2.0, m = smoothstep(-fw, fw, -tri); m = mix(m, 0.5, smoothstep(0.25, 0.8, fw));
  vec3 field = mix(white, mix(grey, green, step(0.5, fract(id.y * 0.5))), m); field *= 0.93 + 0.14 * texture2D(uNoise, id * 0.173).r; field *= 1.0 - 0.55 * (1.0 - smoothstep(0.0, 0.012 + fw * 0.6, min(abs(tri), min(f.y, 1.0 - f.y)))) * (1.0 - smoothstep(0.2, 0.6, fw));
  col = field; rough = 0.13 + 0.07 * n1.b; metal = 0.0; vec3 band = vec3(0.0); float A = 0.0, M = 0.0;
  #define BAND(lo, hi, c) { float k = smoothstep(lo - px, lo + px, r) * (1.0 - smoothstep(hi - px, hi + px, r)); col = mix(col, c, k); }
  #define LINE(lo, hi) { float k = smoothstep(lo - px, lo + px, r) * (1.0 - smoothstep(hi - px, hi + px, r)); col = mix(col, gold, k); M = max(M, k); }
  BAND(5.15, 5.62, red) LINE(5.62, 5.66) BAND(5.66, 5.86, white) LINE(5.86, 5.89) BAND(8.36, 8.66, green) LINE(8.33, 8.36) LINE(8.66, 8.69) BAND(11.75, 12.35, red) LINE(11.70, 11.75) LINE(12.35, 12.40) BAND(12.40, 30.0, white) BAND(13.0, 13.14, green)
  { float k = abs(fract(a * 32.0 / 6.2831853) - 0.5) * 2.0, d = abs(r - 12.05) / 0.22 + k * 1.9; float g = 1.0 - smoothstep(0.92, 1.0, d); col = mix(col, white, g); }
  metal = M; rough = mix(rough, 0.25, M);`;

/* ---------- all of it ---------- */
function buildLibraryRoom() {
  libMaterials(); const M = LIBM, R = LIB.R, T = LIB.T, side = 2 * R * Math.tan(Math.PI / 8), rnd = seeded(77), bays = [];
  for (let k = 0; k < 8; k++) { const g = new THREE.Group(); g.rotation.y = -libBayAngle(k) - Math.PI / 2; library.add(g); bays.push(g); } LIBFX.bays = bays; library.updateMatrixWorld(true);
  const glowShelf = libGlow([3.4, 2.4, 1.3], [5.2, 3.5, 1.7]), alcoves = bays.filter((_, k) => k !== LIB.ENT);

  /* ---- the floor ---- */
  M.floor = libLit(new THREE.MeshStandardMaterial({ color: LIB_ON ? 0xffffff : 0xb9b2a4, roughness: 0.15 }), { key: "floor", at: "vLibP.xz", surf: LIB_FLOOR, head: "uniform sampler2D uMirrorTex; uniform mat4 uMirrorM; uniform float uMirror;",
    mirror: "if (uMirror > 0.5) { vec4 mp = uMirrorM * vec4(vLibP, 1.0); vec2 mu = mp.xy / mp.w + ln.xz * 0.05; vec3 c = textureLod(uMirrorTex, mu, 0.6 + rough * 5.0).rgb; radiance = c * 2.4; } else radiance *= 1.8;" });
  const floor = LIBFX.floor = new THREE.Mesh(new THREE.CircleGeometry(R / Math.cos(Math.PI / 8) + 0.6, 64).rotateX(-Math.PI / 2), M.floor); floor.receiveShadow = true; floor.renderOrder = 4; floor.userData.keep = floor.userData.solid = true; library.add(floor);

  /* ---- what every bay has: the wall with its two arches, the gallery, the window ---- */
  {
    const z = -R, make = () => { const p = new LibParts(), s = new THREE.Shape(), x = side / 2 + 0.42; s.moveTo(-x, -0.3); s.lineTo(x, -0.3); s.lineTo(x, LIB.H); s.lineTo(-x, LIB.H); s.lineTo(-x, -0.3);
    s.holes.push(lkArchPath(new THREE.Path(), LIB.ARCH_W / 2, -0.15, LIB.ARCH_SPRING), lkArchPath(new THREE.Path(), LIB.UP_W / 2, LIB.UP_Y0 - 0.05, LIB.UP_SPRING)); p.add(M.cream, lkPlate(s, T, z));
    // round the arches: three steps of white marble with a gold bead, a scroll at the top
    const mould = k => [[0.46 * k, 0], [0.46 * k, 0.12], [0.43 * k, 0.15], [0.38 * k, 0.15], [0.35 * k, 0.11], [0.24 * k, 0.11], [0.24 * k, 0.075], [0.12 * k, 0.075], [0.12 * k, 0.04], [0, 0.04], [0, -0.02]], bead = k => lkArc(0.30 * k, 0.105, 0.030, 0, 180, 5);
    p.add(M.white, lkArch(mould(1), LIB.ARCH_W / 2, 0.42, LIB.ARCH_SPRING, z, 40)); p.add(M.gold, lkArch(bead(1), LIB.ARCH_W / 2, 0.42, LIB.ARCH_SPRING, z, 40)); p.add(M.white, lkArch(mould(0.8), LIB.UP_W / 2, LIB.UP_Y0, LIB.UP_SPRING, z, 36)); p.add(M.gold, lkArch(bead(0.8), LIB.UP_W / 2, LIB.UP_Y0, LIB.UP_SPRING, z, 36));
    p.add(M.white, libBracket(0.74, 0.34, 0.34), lkAt(0, LIB.ARCH_SPRING + LIB.ARCH_W / 2 - 0.10, z)); p.add(M.white, libBracket(0.62, 0.32, 0.30), lkAt(0, LIB.UP_SPRING + LIB.UP_W / 2 - 0.08, z));
    [-1, 1].forEach(q => {
      // the foot of the wall, a panel of coloured marble in a frame, and a gilded rose over it
      const px = q * 4.22, w = side / 2 - LIB.ARCH_W / 2 - 0.5; p.board(M.red, w + 0.12, 0.42, 0.16, q * (LIB.ARCH_W / 2 + 0.44 + w / 2), 0.21, z + 0.08); p.board(M.white, w + 0.18, 0.09, 0.21, q * (LIB.ARCH_W / 2 + 0.44 + w / 2), 0.46, z + 0.10);
      p.board(M.siena, 1.0, 2.5, 0.03, px, 2.15, z + 0.015); [[1.24, 0.12, 0, 1.25], [1.24, 0.12, 0, -1.25], [0.12, 2.38, 0.56, 0], [0.12, 2.38, -0.56, 0]].forEach(([a, b, dx, dy]) => p.board(M.white, a, b, 0.07, px + dx, 2.15 + dy, z + 0.035)); p.board(M.green, 0.62, 1.9, 0.045, px, 2.15, z + 0.022);
      const ring = lkTurn([[0.34, 0], [0.34, 0.05], [0.42, 0.07], [0.50, 0.03], [0.50, 0]].reverse().map(v => [v[0], v[1]]), 32).applyMatrix4(lkAt(px + q * 0.05, 4.95, z, 0, Math.PI / 2)); p.add(M.white, ring); p.add(M.green, lkTurn([[0.36, 0.02], [0.001, 0.021]], 28).applyMatrix4(lkAt(px + q * 0.05, 4.95, z, 0, Math.PI / 2))); p.add(M.gold, libRose().applyMatrix4(lkAt(px + q * 0.05, 4.95, z + 0.02, 0, 0, 0, 0.52)));
      // upstairs: a panel between the bookcase and the arch's shoulder
      p.board(M.siena, 0.9, 0.9, 0.03, q * 4.0, 12.2, z + 0.015); [[1.1, 0.1, 0, 0.5], [1.1, 0.1, 0, -0.5], [0.1, 0.9, 0.5, 0], [0.1, 0.9, -0.5, 0]].forEach(([a, b, dx, dy]) => p.board(M.white, a, b, 0.06, q * 4.0 + dx, 12.2 + dy, z + 0.03)); p.add(M.gold, libRose().applyMatrix4(lkAt(q * 4.0, 12.2, z + 0.03, 0, 0, 0, 0.62)));
    });
    // the gallery: its ceiling, the beam the columns carry, with a cornice, and the floor
    p.add(M.white, lkRun([[0, 6.74], [0.96, 6.74], [0.96, 6.22], [1.35, 6.22], [1.35, 6.32], [1.38, 6.32], [1.38, 6.42], [1.41, 6.43], [1.42, 6.46], [1.36, 6.48], [1.36, 6.80], [1.39, 6.82], [1.41, 6.90], [1.50, 6.91], [1.50, 6.96], ...lkArc(1.50, 7.02, 0.07, -60, 30, 3), [1.60, 7.08]], R)); p.add(M.cream, lkRun([[1.60, 7.08], [0, 7.08]], R)); p.add(M.gold, lkRun([[1.415, 6.425], ...lkArc(1.40, 6.445, 0.022, -70, 70, 4), [1.415, 6.468]], R)); p.add(M.gold, lkRun([[1.505, 6.905], [1.525, 6.905], [1.525, 6.925], [1.505, 6.925]], R));
    { const n = LIGHT ? 36 : 74, L = 2 * (R - 1.45) * Math.tan(Math.PI / 8); for (let i = 0; i < n; i++) p.board(M.white, L / n * 0.55, 0.065, 0.07, (i + 0.5 - n / 2) * L / n, 6.865, z + 1.425, { e: 0 }); }
    for (let i = 0; i < 9; i++) p.board(M.white, 0.12, 0.09, 0.96, (i - 4) * 1.24, 6.695, z + 0.48);
    // the balustrade: turned balusters between posts, under a rail
    const post = i => (i - 2) * 2.52; for (let i = 0; i < 5; i++) { p.board(M.white, 0.30, 0.84, 0.26, post(i), 7.50, z + 1.42); p.board(M.siena, 0.17, 0.5, 0.27, post(i), 7.52, z + 1.42, { e: 0.004 }); }
    const bal = lkTurn([[0.052, 0], [0.052, 0.045], [0.034, 0.07], [0.028, 0.10], ...lkArc(0.030, 0.23, 0.036, -75, 75, 5).map(v => [v[0] + 0.004, 0.10 + (v[1] - 0.195) * 3.4]), [0.022, 0.36], [0.019, 0.50], [0.034, 0.52], [0.034, 0.545], [0.022, 0.56], [0.046, 0.60], [0.046, 0.64]], LIGHT ? 12 : 12); for (let i = 0; i < 4; i++) for (let j = 1; j < 9; j++) p.add(M.white, bal, lkAt(post(i) + 0.15 + j * (2.52 - 0.3) / 9, 7.22, z + 1.42, 0, 0, 0, [1.25, 1.06, 1.25]));
    p.add(M.white, lkRun([[1.28, 7.08], [1.56, 7.08], [1.56, 7.18], [1.53, 7.22], [1.31, 7.22], [1.28, 7.18], [1.28, 7.08]].slice(1).concat([[1.28, 7.08]]), R)); p.add(M.red, lkRun([[1.30, 7.90], [1.54, 7.90], [1.58, 7.94], ...lkArc(1.55, 7.99, 0.045, -60, 80, 4), [1.29, 8.035], [1.25, 7.99], [1.26, 7.94], [1.30, 7.90]], R));
    // the great cornice under the dome, with a blue and gold band and a row of brackets; lamps hide along its top
    p.add(M.white, lkRun([[0, 13.42], [0.06, 13.42], [0.06, 13.52], [0.10, 13.53], [0.10, 13.62], [0.13, 13.66], [0.08, 13.68]], R)); p.add(M.white, lkRun([[0.08, 14.06], [0.12, 14.08], [0.16, 14.14], [0.52, 14.16], [0.52, 14.26], ...lkArc(0.54, 14.38, 0.12, -80, 20, 5), [0.70, 14.44], [0.70, 14.50]], R)); p.add(M.gold, lkRun([[0.135, 13.64], ...lkArc(0.13, 13.665, 0.024, -60, 60, 3), [0.13, 13.69]], R)); p.add(M.gold, lkRun([[0.525, 14.17], [0.55, 14.17], [0.55, 14.20], [0.525, 14.20]], R));
    const br = libBracket(0.20, 0.36, 0.12); for (let i = 0; i < 17; i++) p.add(M.white, br, lkAt((i - 8) * 0.655, 13.96, z + 0.12));
    return p; }, plain = lkFar(make); make().twin(bays, plain, 7, { order: 2 });
    const fr = new LibParts(); M.frieze = libLit(new THREE.MeshStandardMaterial({ map: libFriezeTex(), roughness: 0.45, metalness: 0.25 })); { const g = lkRun([[0.082, 13.68], [0.082, 14.06]], R), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 0.76, u.getY(i) / 0.38); fr.add(M.frieze, g); } fr.build(bays, { shadow: false });
    // the window's own wall, set back, the vault in front of it, and a low bookcase under it
    const w = new LibParts(), panes = [], ws = new THREE.Shape(), bx = LIB.UP_W / 2 + 0.3; ws.moveTo(-bx, 7); ws.lineTo(bx, 7); ws.lineTo(bx, 13.8); ws.lineTo(-bx, 13.8); ws.lineTo(-bx, 7); ws.holes.push(lkArchPath(new THREE.Path(), LIB_WIN.w / 2, LIB_WIN.y0, LIB_WIN.spring)); w.add(M.cream, lkPlate(ws, 0.3, -LIB_WIN.r + 0.0));
    w.add(M.cream, lkArch([[0, 0], [0, -(LIB_WIN.r - R - T) - 0.05]], LIB.UP_W / 2, LIB.UP_Y0 - 0.05, LIB.UP_SPRING, z - T, 30)); w.board(M.walnutDark, LIB.UP_W, 0.06, LIB_WIN.r - R, 0, LIB.UP_Y0 - 0.02, -(LIB_WIN.r + R) / 2); libWindow(w, panes); w.build(bays, { order: 3 });
    const pane = libPane(); bays.forEach(b => { const q = new THREE.Mesh(panes[0], pane); q.renderOrder = 3; q.userData.keep = true; b.add(q); });
  }

  /* ---- the columns, in pairs at the corners, downstairs and up, and what stands behind them ---- */
  {
    const Rv = R / Math.cos(Math.PI / 8), make = () => { const p = new LibParts();
    [-0.66, 0.66].forEach(o => { p.board(M.white, 0.98, 0.72, 0.98, o, 0.36, 0); p.board(M.white, 1.04, 0.10, 1.04, o, 0.05, 0); p.board(M.white, 1.04, 0.08, 1.04, o, 0.76, 0); p.board(M.red, 0.66, 0.42, 1.0, o, 0.38, 0, { e: 0.004 }); p.board(M.red, 1.0, 0.42, 0.66, o, 0.38, 0, { e: 0.004 }); libColumn(p, M.red, 0.315, 6.22 - 0.80, lkAt(o, 0.80, 0)); libColumn(p, M.green, 0.25, 13.42 - 7.98, lkAt(o * 0.92, 7.98, 0)); p.board(M.white, 0.80, 0.90, 0.80, o * 0.92, 7.53, 0); });
    p.board(M.white, 2.1, 0.62, 0.76, 0, 13.73, 0); p.board(M.white, 2.3, 0.30, 0.98, 0, 14.28, 0.02);
    // a flat pillar of cream marble behind each pair, right up
    p.board(M.cream, 2.3, 5.42, 0.4, 0, 3.51, -0.72); p.board(M.cream, 2.1, 6.4, 0.4, 0, 10.3, -0.72);
    return p; }, plain = lkFar(make), groups = []; for (let k = 0; k < 8; k++) { const a = libBayAngle(k) + Math.PI / 8, g = new THREE.Group(); g.position.set(Math.cos(a) * (Rv - 1.10), 0, Math.sin(a) * (Rv - 1.10)); g.rotation.y = -a - Math.PI / 2; library.add(g); groups.push(g); } make().twin(groups, plain, 7, { order: 1 });
  }

  /* ---- the dome, the glass at its top, the ledge it springs from, the ring of lamps ---- */
  {
    const p = new LibParts(), roses = [], D = LIB_DOME; libDome(p, roses); const o = new THREE.Shape(), Rv = R / Math.cos(Math.PI / 8) + 0.8; for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; if (i) o.lineTo(Math.cos(a) * Rv, Math.sin(a) * Rv); else o.moveTo(Math.cos(a) * Rv, Math.sin(a) * Rv); } const h = new THREE.Path(); h.absarc(0, 0, 13.4, 0, Math.PI * 2, true); o.holes.push(h); p.add(M.plaster, new THREE.ShapeGeometry(o, 48).rotateX(-Math.PI / 2).translate(0, 14.49, 0));
    p.build(library, { order: 4 }).forEach(m => { m.castShadow = false; }); const rp = new LibParts(); rp.add(M.gold, lkFar(libRose)); rp.repeat(library, roses, { shadow: false, solid: false }).forEach(m => { m.renderOrder = 5; });
    const y = libDomeY(D.eye), eye = LIBFX.oculus = new THREE.Mesh(new THREE.CircleGeometry(D.eye, 48).rotateX(Math.PI / 2).translate(0, y + 0.25, 0), libGlow([2.3, 2.3, 2.3], [0.16, 0.17, 0.24], { map: libEyeTex() })); eye.userData.keep = true; library.add(eye);
    const q = new LibParts(), L = LIB_RING; q.add(M.gold, lkTurn([[D.eye + 0.02, y + 0.28], [D.eye, y - 0.02], [D.eye + 0.14, y - 0.12], [D.eye + 0.30, y - 0.04]].reverse(), 48)); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI; q.board(M.iron, D.eye * 2, 0.05, 0.05, 0, y + 0.2, 0, { ry: a }); }
    q.add(M.brass, lkTurn([[L.r - 0.10, L.y - 0.05], [L.r + 0.10, L.y - 0.05], [L.r + 0.13, L.y], [L.r + 0.10, L.y + 0.09], [L.r - 0.10, L.y + 0.09], [L.r - 0.13, L.y], [L.r - 0.10, L.y - 0.05]], 96)); q.add(M.brass, lkTurn([[L.r - 0.62, L.y - 0.03], [L.r - 0.55, L.y - 0.03], [L.r - 0.55, L.y + 0.03], [L.r - 0.62, L.y + 0.03], [L.r - 0.62, L.y - 0.03]], 96)); for (let i = 0; i < 24; i++) q.board(M.brass, 0.5, 0.025, 0.025, Math.cos(i / 24 * 6.2832) * (L.r - 0.33), L.y, Math.sin(i / 24 * 6.2832) * (L.r - 0.33), { ry: -i / 24 * 6.2832 });
    const cup = lkTurn([[0.03, 0], [0.05, 0.02], [0.075, 0.10], [0.095, 0.13], [0.08, 0.14]], 12), globe = new THREE.SphereGeometry(0.115, LIGHT ? 10 : 18, LIGHT ? 8 : 12), G = []; for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * Math.PI * 2, X = Math.cos(a) * L.r, Z = Math.sin(a) * L.r; q.add(M.brass, cup, lkAt(X, L.y + 0.08, Z)); G.push(globe.clone().translate(X, L.y + 0.30, Z)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r1 = L.r + 0.5, y1 = libDomeY(r1) - 0.05, A = new THREE.Vector3(Math.cos(a) * L.r, L.y + 0.05, Math.sin(a) * L.r), B = new THREE.Vector3(Math.cos(a) * r1, y1, Math.sin(a) * r1), d = B.clone().sub(A), len = d.length(); q.add(M.brass, lkTurn([[0.014, 0], [0.014, len]], 6), new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); q.add(M.gold, lkTurn([[0.001, -0.02], [0.10, 0], [0.14, 0.05]], 14), lkAt(B.x, B.y - 0.03, B.z)); }
    q.build(library, { solid: false }); const gm = new THREE.Mesh(lkJoin(G), LIBFX.globeM = libGlow([1.5, 1.15, 0.72], [4.6, 3.2, 1.65])); gm.userData.keep = true; library.add(gm);
    // nothing outside the walls is built, so this keeps the sun out everywhere but the windows
    const sh = new LibParts(), hole = new THREE.Shape(), X = 7.2; hole.moveTo(-X, -1); hole.lineTo(X, -1); hole.lineTo(X, 26); hole.lineTo(-X, 26); hole.lineTo(-X, -1); hole.holes.push(lkArchPath(new THREE.Path(), LIB_WIN.w / 2 + 0.1, LIB_WIN.y0 - 0.1, LIB_WIN.spring)); const dark = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    sh.add(dark, new THREE.ShapeGeometry(hole, 20).translate(0, 0, -LIB_WIN.r - 0.35)); sh.add(dark, new THREE.PlaneGeometry(14.8, 7.9).translate(0, 2.9, -18.1)); sh.add(dark, new THREE.PlaneGeometry(14.8, 3.2).rotateX(-Math.PI / 2).translate(0, 6.8, -16.5)); sh.build(bays).forEach(m => { m.receiveShadow = false; m.userData.solid = false; m.renderOrder = 50; }); const lid = new THREE.Mesh(new THREE.CircleGeometry(18, 24).rotateX(-Math.PI / 2).translate(0, 25.5, 0), dark); lid.castShadow = lid.userData.keep = true; library.add(lid);
  }

  /* ---- the alcoves: vaulted, lined with books, a lamp over every shelf and the emblem above ---- */
  {
    const p = new LibParts(), z0 = -R - T, D = LIB.DEEP, z1 = z0 - D, r = 3.2, spring = LIB.ARCH_SPRING;
    p.add(M.cream, lkArch([[0, 0.02], [0, -D - 0.12]], r, -0.05, spring, z0, 30)); { const s = new THREE.Shape(); lkArchPath(s, r + 0.3, -0.1, spring); p.add(M.cream, lkPlate(s, 0.2, z1 + 0.04)); } p.board(M.walnutDark, r * 2 + 0.2, 0.08, D + 0.1, 0, -0.035, z0 - D / 2);
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; p.add(M.gold, lkBoard(0.05, 0.02, D, 0), lkAt(Math.cos(a) * (r - 0.012), spring + Math.sin(a) * (r - 0.012), z0 - D / 2, 0, 0, a - Math.PI / 2)); } p.add(M.white, lkArch([[0.0, 0.0], [-0.16, 0.0], [-0.16, -0.14], [0, -0.14]].reverse().map(v => [v[0], v[1] + 0.02]), r, spring, spring, z0, 30)); p.build(bays, { order: 3 });
  }
  let si = 0; LIBFX.shelfBays = {};
  bays.forEach((g, k) => {
    const z0 = -R - T, z1 = z0 - LIB.DEEP, B = [], p = new LibParts();
    // up on the gallery: a low bookcase under the window, and one either side of the arch
    libBookcase(p, B, rnd, lkAt(0, 7.08, -LIB_WIN.r + 0.02), 4.7, 2.18, { rows: 5, base: 0.2 }); [-1, 1].forEach(s => libBookcase(p, B, rnd, lkAt(s * 3.95, 7.08, -R + 0.02), 1.7, 3.6, { parts: 1, rows: 9, base: 0.2 }));
    const names = libLetters(k === LIB.ENT ? LIB_NAMES[""] : LIB_NAMES[LIB_SHELVES[si].id], 2048, 96, "600 74px Georgia, 'Times New Roman', serif", 14), plate = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.30), libLit(new THREE.MeshStandardMaterial({ color: 0xf0bb58, metalness: 1, roughness: 0.28, alphaMap: null, map: names, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))); plate.position.set(0, 6.64, -R + 1.366); plate.userData.keep = true; plate.receiveShadow = true; g.add(plate);
    if (k === LIB.ENT) { libDoors(g, p, z1); p.build(g, { order: 3 }); libBooks(g, B); return; }
    const shelf = LIB_SHELVES[si++]; LIBFX.shelfBays[shelf.id] = k;
    libBookcase(p, B, rnd, lkAt(0, 0, z1 + 0.02), 6.1, 3.95, { rows: 9 }); [-1, 1].forEach(s => libBookcase(p, B, rnd, lkAt(s * 3.16, 0, z0 - LIB.DEEP / 2 + 0.22, -s * Math.PI / 2), 2.0, 3.6, { parts: 1, rows: 8 }));
    // brass lamps along the top of the shelves, on curved arms
    [[-2.0, z1 + 0.42, 0], [0, z1 + 0.42, 0], [2.0, z1 + 0.42, 0], [-2.80, z0 - 1.08, Math.PI / 2], [2.80, z0 - 1.08, -Math.PI / 2]].forEach(([x, z, ry], i) => { const y = i < 3 ? 3.95 : 3.6, A = lkAt(x, y, z, ry); p.add(M.brass, lkTurn([[0.05, 0], [0.05, 0.012], [0.03, 0.02]], 12), A); [[0, 0.02, 0, 0.012, 0.20, 0], [0, 0.20, 0.02, 0.012, 0.22, 1.1]].forEach(([a, b, c, q, l, rx]) => p.add(M.brass, lkTurn([[q, 0], [q, l]], 8).applyMatrix4(lkAt(a, b, c, 0, rx)), A)); p.add(M.brass, lkTurn([[0.055, 0], [0.055, 0.78]], 12, 0, Math.PI * 0.86, Math.PI * 2.14).applyMatrix4(lkAt(-0.39, 0.285, 0.23, 0, 0, -Math.PI / 2)), A); });
    // a ladder on a brass rail
    const lx = -1.1 + rnd() * 2.6, tilt = -0.17, LM = lkAt(lx, 0, z1 + 0.98, 0, tilt); [-0.23, 0.23].forEach(d => p.add(M.oak, lkBoard(0.055, 3.55, 0.04).applyMatrix4(lkAt(d, 1.78, 0)), LM)); for (let i = 0; i < 11; i++) p.add(M.oak, lkBoard(0.46, 0.032, 0.09).applyMatrix4(lkAt(0, 0.28 + i * 0.31, 0, 0, -tilt)), LM); p.add(M.brass, lkTurn([[0.016, 0], [0.016, 5.9]], 8), lkAt(2.95, 3.38, z1 + 0.46, 0, 0, Math.PI / 2)); [-0.23, 0.23].forEach(d => p.add(M.iron, lkTurn([[0.05, -0.015], [0.05, 0.015]], 12), lkAt(lx + d, 0.05, z1 + 0.99, 0, 0, Math.PI / 2)));
    // the arch's emblem
    const s = new THREE.Shape(); s.moveTo(-3.05, 4.02); for (let i = 0; i <= 30; i++) { const a = Math.PI - Math.asin((4.02 - LIB.ARCH_SPRING) / 3.12) - i / 30 * (Math.PI - 2 * Math.asin((4.02 - LIB.ARCH_SPRING) / 3.12)); s.lineTo(Math.cos(a) * 3.12, LIB.ARCH_SPRING + Math.sin(a) * 3.12); } s.lineTo(-3.05, 4.02);
    let _et; const eg = new THREE.ShapeGeometry(s, 24), eu = eg.attributes.uv; for (let i = 0; i < eu.count; i++) eu.setXY(i, eg.attributes.position.getX(i) / 5.6 + 0.5, (eg.attributes.position.getY(i) - 4.02) / 2.55); const em = new THREE.Mesh(eg, libLit(new THREE.MeshStandardMaterial({ map: _et = libEmblemTex(shelf.id), roughness: 0.32, metalness: 0.15, emissive: 0xffffff, emissiveMap: _et, emissiveIntensity: 0.22 }))); em.position.z = z1 + 0.06; em.renderOrder = 3; em.receiveShadow = true; em.userData.keep = true; g.add(em);
    p.build(g, { order: 3 }); libBooks(g, B); libShelfDesk(g, k, shelf);
  });
  { const G = []; [[-2.0, 0, 0], [0, 0, 0], [2.0, 0, 0]].forEach(([x]) => G.push(new THREE.PlaneGeometry(0.72, 0.07).rotateX(Math.PI / 2 - 0.35).translate(x, 4.205, -R - T - LIB.DEEP + 0.65))); [-1, 1].forEach(s => G.push(new THREE.PlaneGeometry(0.72, 0.07).rotateX(Math.PI / 2 - 0.35).rotateY(-s * Math.PI / 2).translate(s * 2.57, 3.855, -R - T - 1.08))); const g = lkJoin(G); alcoves.forEach(b => { const m = new THREE.Mesh(g, glowShelf); m.userData.keep = true; b.add(m); }); }
  buildLibraryFurniture();
}
// blue and gold leaves in a running wave, for the band under the dome
function libFriezeTex() {
  const t = tex((g, w, h) => {
    g.fillStyle = "#17395a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e9b95a"; g.lineCap = "round"; g.lineWidth = 9; g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h / 2 + Math.sin(x / w * Math.PI * 2) * h * 0.20; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    [[0.25, 1], [0.75, -1]].forEach(([u, s]) => { const x = u * w, y = h / 2; g.lineWidth = 7; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 8.5, r = h * 0.25 * Math.exp(-a * 0.16); g.lineTo(x + Math.cos(a * s + Math.PI / 2 * s) * r, y - s * h * 0.03 + Math.sin(a * s + Math.PI / 2 * s) * r); } g.stroke(); g.fillStyle = "#e9b95a"; for (let i = 0; i < 6; i++) { g.save(); g.translate(x, y); g.rotate(i * 1.047); g.beginPath(); g.ellipse(h * 0.33, 0, h * 0.10, h * 0.035, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(x, y, h * 0.05, 0, 7); g.fill(); });
    g.fillStyle = "#e9b95a"; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
  }, 512, 256); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// the way out: bronze doors in the eighth bay
function libDoors(bay, parts, z1) {
  bay.updateMatrixWorld(true); const g = hotGroup("libExit", "Exit", bay.localToWorld(new THREE.Vector3(0, 5.0, z1 + 0.4)), bay, "library"), p = new LibParts(), M = LIBM, z = z1 + 0.02;
  p.board(M.white, 0.42, 4.3, 0.34, -1.78, 2.15, z + 0.17); p.board(M.white, 0.42, 4.3, 0.34, 1.78, 2.15, z + 0.17); p.board(M.white, 4.3, 0.5, 0.40, 0, 4.52, z + 0.2); p.board(M.white, 4.6, 0.12, 0.56, 0, 4.83, z + 0.26); [-1.78, 1.78].forEach(x => p.add(M.white, libBracket(0.5, 0.22, 0.24), lkAt(x, 4.28, z + 0.34)));
  [-1, 1].forEach(s => { p.board(M.bronze, 1.52, 4.2, 0.10, s * 0.775, 2.12, z + 0.12); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = s * 0.775 + (j - 0.5) * 0.70, y = 0.5 + i * 0.82; p.board(M.bronze, 0.62, 0.72, 0.03, x, y, z + 0.185); p.board(M.bronze, 0.50, 0.60, 0.03, x, y, z + 0.205); p.add(M.brass, libRose(), lkAt(x, y, z + 0.22, 0, 0, 0, 0.30)); } p.add(M.brass, lkTurn([[0.022, 0], [0.022, 0.72]], 10), lkAt(s * 0.13, 1.7, z + 0.27)); [1.72, 2.40].forEach(y => p.board(M.brass, 0.05, 0.05, 0.09, s * 0.13, y, z + 0.22)); });
  p.build(g); const t = tex((c, w, h) => { c.fillStyle = "#1b120b"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e9b95a"; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = "#f3d28a"; c.font = "600 36px Georgia, serif"; c.textAlign = "center"; c.fillText("EXIT TO CAMPUS", w / 2, h * 0.68); }, 448, 72), sign = plane(2.3, 0.36, libLit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.5 })), 0, 4.52, z + 0.41, 0, g); sign.userData.keep = true;
  // over the doors, in front of the window: a clock with a face of milk glass
  const face = new THREE.Mesh(new THREE.CircleGeometry(1.02, 56), libGlow([1.05, 0.98, 0.84], [1.7, 1.42, 0.95])), cz = -LIB_WIN.r + 0.42, cy = LIB_WIN.spring + 0.35; face.position.set(0, cy, cz + 0.012); face.userData.keep = true; bay.add(face); parts.add(M.gold, lkTurn([[1.02, 0], [1.02, 0.05], [1.10, 0.09], [1.20, 0.05], [1.22, 0], [1.20, -0.05]].reverse(), 56).applyMatrix4(lkAt(0, cy, cz, 0, Math.PI / 2))); parts.add(M.bronze, lkTurn([[0.001, 0], [1.2, 0.001]], 40).applyMatrix4(lkAt(0, cy, cz - 0.02, 0, Math.PI / 2))); const ck = wallClock(bay, 0, cy, cz, 1.0); LIBFX.clock = ck.h.parent; LIBFX.clock.children[0].visible = false; [ck.h, ck.m, ck.s, ...LIBFX.clock.children.slice(2, 14)].forEach(q => { q.scale.x = 2.6; });   // (bold enough to read from across the room)
}
// at the mouth of each alcove: a table with its application notes standing on it, and the shelf's name on the gallery above
function libShelfDesk(g, k, shelf) {
  const M = LIBM, R = LIB.R, notes = notesOn(shelf.id), t = tex((c, w, h) => { c.fillStyle = "#160e08"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e9b95a"; c.lineWidth = 5; c.strokeRect(8, 8, w - 16, h - 16); c.lineWidth = 2; c.strokeRect(17, 17, w - 34, h - 34); c.fillStyle = "#f6d68e"; c.font = "600 52px Georgia, serif"; if ("letterSpacing" in c) c.letterSpacing = "4px"; c.textAlign = "center"; c.fillText(shelf.plaque, w / 2, h * 0.66, w - 60); }, 1024, 128); t.anisotropy = 8;
  const pl = plane(4.0, 0.5, libLit(new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 })), 0, 7.56, -R + 1.60, 0, g); pl.userData.keep = true; { const q = new LibParts(); q.board(M.gold, 4.12, 0.62, 0.05, 0, 7.56, -R + 1.565); q.build(g, { solid: false }); }
  g.updateMatrixWorld(true); const hg = hotGroup("lib_" + shelf.id, shelf.name + (notes.length ? " · " + notes.length : ""), g.localToWorld(new THREE.Vector3(0, 4.6, -R + 1.2)), g, "library"), out = libBayDir(k), last = hotspots[hotspots.length - 1];
  last.focus = { center: g.localToWorld(new THREE.Vector3(0, 2.4, -R - 0.6)), size: new THREE.Vector3(6.6, 5.2, 3.2) }; last.front = [-out.x, 0, -out.z];
  const proxy = new THREE.Mesh(new THREE.PlaneGeometry(LIB.ARCH_W, LIB.ARCH_SPRING + LIB.ARCH_W / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })); proxy.position.set(0, (LIB.ARCH_SPRING + LIB.ARCH_W / 2) / 2, -R + 0.02); proxy.userData.keep = true; hg.add(proxy);
  const L = new THREE.Group(); L.position.set(0, 0, -R + 0.9); hg.add(L); const p = new LibParts(); p.board(M.walnut, 1.62, 0.12, 0.60, 0, 0.06, 0); p.board(M.walnut, 1.5, 0.74, 0.50, 0, 0.47, 0); [-0.5, 0, 0.5].forEach(x => { p.board(M.walnut, 0.40, 0.52, 0.03, x, 0.48, 0.25); p.board(M.walnutDark, 0.30, 0.42, 0.035, x, 0.48, 0.25); }); p.board(M.walnut, 1.82, 0.05, 0.74, 0, 0.865, 0); p.board(M.leatherRed, 1.62, 0.012, 0.56, 0, 0.892, 0); p.board(M.brass, 1.66, 0.008, 0.60, 0, 0.889, 0);
  p.add(M.brass, lkTurn([[0.09, 0], [0.09, 0.015], [0.03, 0.03], [0.012, 0.05], [0.012, 0.62]], 14), lkAt(0.72, 0.89, -0.14)); p.add(M.brass, lkTurn([[0.035, 0], [0.10, 0.10], [0.105, 0.115]].reverse().map(v => [v[0], 0.12 - v[1]]), 16), lkAt(0.72, 1.48, -0.14)); p.build(L, { solid: false });
  const shown = notes.slice(0, 4); shown.forEach((n, i) => {
    const c = new THREE.Color(n.cover), pale = c.r * 0.3 + c.g * 0.6 + c.b * 0.1 > 0.55, ink = pale ? "#3b2a1a" : "#f7e3ac", rule = pale ? "#8a6426" : "#e3b559", cover = tex((q, w, h) => {
      q.fillStyle = n.cover; q.fillRect(0, 0, w, h); const sh = q.createLinearGradient(0, 0, w, 0); sh.addColorStop(0, "rgba(0,0,0,0.45)"); sh.addColorStop(0.09, "rgba(0,0,0,0.05)"); sh.addColorStop(0.14, "rgba(255,255,255,0.10)"); sh.addColorStop(1, "rgba(0,0,0,0.12)"); q.fillStyle = sh; q.fillRect(0, 0, w, h); q.strokeStyle = rule; q.lineWidth = 8; q.strokeRect(26, 20, w - 46, h - 40); q.lineWidth = 2.5; q.strokeRect(38, 32, w - 70, h - 64);
      q.fillStyle = ink; q.font = "bold 46px Georgia, serif"; q.textAlign = "center"; let line = "", y = h * 0.30; n.title.split(" ").forEach(d => { if (q.measureText(line + d).width > w - 110) { q.fillText(line, w / 2 + 4, y); y += 54; line = ""; } line += d + " "; }); q.fillText(line, w / 2 + 4, y); q.strokeStyle = rule; q.lineWidth = 4; LIB_EMBLEM.peaks(q, [[0.2, 0.5, 0.03], [0.42, 1, 0.035], [0.64, 0.4, 0.035], [0.82, 0.7, 0.04]], 80, w - 70, h * 0.86, h * 0.20, rule);
    }, 384, 512), side = libLit(mat(c.getHex(), { roughness: 0.55 })), page = libLit(mat(0xe8dcc0, { roughness: 0.9 })), face = libLit(new THREE.MeshStandardMaterial({ map: cover, roughness: 0.45, emissive: 0xffffff, emissiveMap: cover, emissiveIntensity: 0.12 }));
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.43, 0.055), [page, side, page, page, face, side]); b.position.set((i - (shown.length - 1) / 2) * 0.38 - (shown.length > 2 ? 0.12 : 0), 1.11, 0.03); b.rotation.x = -0.2; b.castShadow = true; b.userData.keep = true; L.add(b);
  });
  if (!shown.length) { const ct = tex((c, w, h) => { c.fillStyle = "#efe4cc"; c.fillRect(0, 0, w, h); c.strokeStyle = "#a88746"; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = "#4b321f"; c.font = "italic 32px Georgia, serif"; c.textAlign = "center"; c.fillText("Coming soon", w / 2, h * 0.64); }, 256, 72); const q = plane(0.7, 0.2, libLit(new THREE.MeshStandardMaterial({ map: ct, roughness: 0.8 })), 0, 1.0, 0.1, 0, L); q.rotation.x = -0.35; q.userData.keep = true; }
}
