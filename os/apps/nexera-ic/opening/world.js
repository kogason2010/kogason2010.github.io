// One continuous flow path, drawn on a canvas: valve → column → suppressor → conductivity cell.
// The Blender cutaways share a 160 × 90 model-unit field with their tube stubs on y = 0, so they
// sit end to end and are joined by tubing. A single camera travels along the path, and the
// sample travels with it: one pink plug that resolves into seven anion bands in the column.
// Positions are illustrative. Timing follows the EPA 300.1 Part A retention times.
import { bands, clamp, ramp, url, signal } from './flow.js';

/* ---------- layout, in model units ---------- */
export const VALVE = { x: 0, y: 0, w: 100, h: 90, out: [41, -14.2] };
export const COLUMN = { x: 176, y: 10, w: 160, h: 90 };
export const SUPP = { x: 382, y: 30, w: 160, h: 90 };
export const CELL = { x: 592, y: 14, w: 160, h: 90 };
const VOID = 2.7;                     // min: unretained peak (EPA 300.1 Part A)
const STUB = 78;                      // each cutaway's tube stub reaches x = ±78

/* ---------- path geometry ---------- */
const cubic = (a, b, c, d, t) => {
  const u = 1 - t;
  return [u*u*u*a[0] + 3*u*u*t*b[0] + 3*u*t*t*c[0] + t*t*t*d[0], u*u*u*a[1] + 3*u*u*t*b[1] + 3*u*t*t*c[1] + t*t*t*d[1]];
};
function sTube(from, to) {
  const dx = (to[0] - from[0]) * .55;
  return t => cubic(from, [from[0] + dx, from[1]], [to[0] - dx, to[1]], to, t);
}
const line = (from, to) => t => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
const port = (tile, side) => [tile.x + side * STUB, tile.y];

// Tubing between parts (drawn), and the full flow path (bands and eluent ride it).
const tubes = [
  sTube(VALVE.out, port(COLUMN, -1)),
  sTube(port(COLUMN, 1), port(SUPP, -1)),
  sTube(port(SUPP, 1), port(CELL, -1)),
  t => t < .4 ? line(port(CELL, 1), [CELL.x + 112, CELL.y])(t / .4)
    : sTube([CELL.x + 112, CELL.y], [CELL.x + 150, CELL.y + 70])((t - .4) / .6),
];
const legs = [tubes[0], line(port(COLUMN, -1), port(COLUMN, 1)), tubes[1], line(port(SUPP, -1), port(SUPP, 1)),
  tubes[2], line(port(CELL, -1), port(CELL, 1)), tubes[3]];

function sample(fns, step = .5) {
  const pts = [];
  for (const fn of fns) {
    let prev = fn(0);
    const n = Math.max(8, Math.ceil(Math.hypot(...fn(1).map((v, i) => v - prev[i])) / step) * 2);
    for (let i = pts.length ? 1 : 0; i <= n; i++) pts.push(fn(i / n));
  }
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, s, length: s[s.length - 1] };
}
const path = sample(legs);
export const pathLength = path.length;

/* World point and unit tangent at arclength s. */
export function at(s) {
  const { pts, s: S } = path;
  s = Math.max(0, Math.min(path.length, s));
  let lo = 0, hi = S.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
  const f = (s - S[lo]) / Math.max(1e-6, S[hi] - S[lo]);
  const a = pts[lo], b = pts[hi];
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  return [a[0] + dx * f, a[1] + dy * f, dx / d, dy / d];
}
function arcAtX(x, y) {
  let best = 0, bd = Infinity;
  path.pts.forEach((p, i) => { const d = Math.abs(p[0] - x) + Math.abs(p[1] - y) * .2; if (d < bd) { bd = d; best = i; } });
  return path.s[best];
}

/* ---------- chromatography on the path ---------- */
export const S = {
  colIn: arcAtX(COLUMN.x - STUB, COLUMN.y), colOut: arcAtX(COLUMN.x + STUB, COLUMN.y),
  suppIn: arcAtX(SUPP.x - STUB, SUPP.y), suppMid: arcAtX(SUPP.x, SUPP.y), suppOut: arcAtX(SUPP.x + STUB, SUPP.y),
  cellIn: arcAtX(CELL.x - STUB, CELL.y), cellMid: arcAtX(CELL.x, CELL.y), cellOut: arcAtX(CELL.x + STUB, CELL.y),
};
const speed = S.cellMid / VOID;                       // units per minute, unretained
const colLength = S.colOut - S.colIn;
const kColumn = bands.map(b => (b[1] - VOID) * speed / colLength);   // so each band reaches the cell at its tR
const tIn = S.colIn / speed;

/* Arclength of band i at chromatographic time τ (min), measured from the valve outlet. */
export function bandAt(i, tau) {
  if (tau < tIn) return speed * tau;
  const tOut = tIn + colLength * (1 + kColumn[i]) / speed;
  if (tau < tOut) return S.colIn + (tau - tIn) * speed / (1 + kColumn[i]);
  return S.colOut + (tau - tOut) * speed;
}
/* When does band i reach arclength s? (inverse of bandAt) */
export function timeAt(i, s) {
  if (s <= S.colIn) return s / speed;
  if (s <= S.colOut) return tIn + (s - S.colIn) * (1 + kColumn[i]) / speed;
  return tIn + colLength * (1 + kColumn[i]) / speed + (s - S.colOut) / speed;
}

/* How wide the stream is where it runs: tubing, resin bed, suppressor channel or cell channel. */
function bore(x, y) {
  const local = (tile, ax) => Math.abs(y - tile.y) < 20 && Math.abs(x - tile.x) <= 80 ? x - tile.x : null;
  let lx = local(COLUMN);
  if (lx !== null) {
    if (lx > -58 && lx < -42) return 4.6;             // guard bed
    if (lx > -29 && lx < 47) return 7.4;              // analytical bed
    return 1.2;
  }
  lx = local(SUPP);
  if (lx !== null) return lx > -52 && lx < 52 ? 4.4 : 1.2;
  lx = local(CELL);
  if (lx !== null) return lx > -40 && lx < 40 ? 1.9 : 1.2;
  return 1.1;
}

/* ---------- drawing ---------- */
const rnd = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
const BAND_DOTS = 26;
const bandDots = bands.map(() => Array.from({ length: BAND_DOTS }, () => ({ u: gauss() * .5, w: (rnd() - .5) * .96, r: .2 + rnd() * .2 })));
const ELUENT = 230;
const eluentDots = Array.from({ length: ELUENT }, (_, j) => ({ s: j / ELUENT, w: (rnd() - .5) * .9, r: .14 + rnd() * .12, phase: rnd() }));
const SAMPLE = [251, 52, 155];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const bandRGB = bands.map(b => rgb(b[3]));
const mixRGB = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

export function createWorld(canvas) {
  const ctx = canvas.getContext('2d');
  const images = {};
  let dpr = 1, W = 0, H = 0;

  async function load(small) {
    await Promise.all(['column', 'supp', 'cell'].map(async n => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url(small ? n + '-small' : n);
      await img.decode();
      images[n] = img;
    }));
  }
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  function tubesPath(fn) {
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const p = fn(i / 60); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
  }
  function drawTubes() {
    ctx.lineCap = 'round';
    for (const fn of tubes) {
      tubesPath(fn);
      ctx.strokeStyle = 'rgba(3,8,14,.55)'; ctx.lineWidth = 3.4; ctx.stroke();      // contact shadow
      ctx.strokeStyle = '#7c93a1'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = '#b6c6cf'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.save(); ctx.translate(0, -.45);
      tubesPath(fn); ctx.strokeStyle = 'rgba(232,242,247,.7)'; ctx.lineWidth = .45; ctx.stroke();
      ctx.restore();
    }
  }
  function drawTile(tile, img, alpha = 1) {
    if (!img) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, tile.x - tile.w / 2, tile.y - tile.h / 2, tile.w, tile.h);
    ctx.globalAlpha = 1;
  }
  function glow(x, y, ang, len, h, color, a) {
    if (a <= .003) return;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang); ctx.scale(len, h);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${color},${a})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* Eluent: always flowing. Bright carbonate before the suppressor, quiet carbonic acid after. */
  function drawEluent(time) {
    const flow = time * 16;
    for (const d of eluentDots) {
      const s = ((d.s * pathLength + flow) % pathLength);
      const [x, y, tx, ty] = at(s);
      const b = bore(x, y);
      const quiet = ramp(S.suppMid - 30, S.suppMid + 40, s);
      const inBed = b > 7 ? .55 : 1;
      const a = (.5 - .38 * quiet) * inBed * (s > S.cellOut + 60 ? 1 - ramp(S.cellOut + 60, S.cellOut + 90, s) : 1);
      const ox = -ty * d.w * b, oy = tx * d.w * b;
      ctx.fillStyle = quiet > .5 ? `rgba(150,176,200,${a})` : `rgba(110,222,255,${a})`;
      ctx.beginPath(); ctx.arc(x + ox, y + oy, d.r * (b > 3 ? 1 : .8), 0, Math.PI * 2); ctx.fill();
    }
  }

  /* The sample: one pink plug, then seven bands. */
  function drawBands(tau) {
    if (tau < -.02) return;
    for (let i = bands.length - 1; i >= 0; i--) {
      const s = bandAt(i, Math.max(0, tau));
      const fade = (tau < .02 ? ramp(-.02, .02, tau) : 1) * (1 - ramp(S.cellOut + 40, S.cellOut + 85, s));
      if (fade <= 0) continue;
      const [x, y, tx, ty] = at(s);
      const b = bore(x, y);
      const resolve = ramp(S.colIn + 18, S.colIn + 70, s);           // mixed sample → individual anions
      const color = mixRGB(SAMPLE, bandRGB[i], resolve).join(',');
      const progress = clamp((s - S.colIn) / colLength);
      const spread = s < S.colIn ? 0 : Math.sqrt(progress) * (1 + kColumn[i] * .12);
      const len = Math.min(16, (2.4 + 3.2 * spread) * Math.sqrt(7.4 / Math.max(1.1, b)));
      const ang = Math.atan2(ty, tx);
      const weight = (resolve < 1 ? 1 / (1 + 6 * (1 - resolve)) : 1) * fade;
      glow(x, y, ang, len * 1.15, Math.max(.9, b * .62), color, .42 * weight + .1 * fade * (b < 2 ? 1 : 0));
      for (const d of bandDots[i]) {
        const ss = s + d.u * len;
        const [px, py, ptx, pty] = at(ss);
        const bb = bore(px, py);
        const r = d.r * (bb > 3 ? 1.15 : .75);
        ctx.fillStyle = `rgba(${color},${.95 * fade})`;
        ctx.beginPath(); ctx.arc(px - pty * d.w * bb * .92, py + ptx * d.w * bb * .92, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /* Membrane exchange in the suppressor, always running: H⁺ in from the anode side, Na⁺ out. */
  function drawExchange(time, alpha) {
    if (alpha <= .01) return;
    ctx.font = '600 3.1px Inter, Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) {
      const x = SUPP.x - 33 + i * 13.2;
      const f = (time * .55 + i * .31) % 1;
      const a = Math.sin(Math.PI * f) * alpha;
      ctx.fillStyle = `rgba(149,244,255,${a})`;
      ctx.fillText('H⁺', x - 3, SUPP.y - 14 + f * 12);
      ctx.fillStyle = `rgba(255,185,124,${a})`;
      ctx.fillText('Na⁺', x + 3, SUPP.y + 2.5 + f * 12);
    }
  }

  /* The cell lights up as each band passes between the electrodes. */
  function drawCellResponse(tau) {
    let total = 0, col = [0, 0, 0];
    bands.forEach((b, i) => {
      const d = bandAt(i, tau) - S.cellMid;
      const w = Math.exp(-.5 * (d / 9) ** 2);
      total += w;
      col = col.map((v, j) => v + bandRGB[i][j] * w);
    });
    if (total < .02) return;
    const c = col.map(v => Math.round(v / total)).join(',');
    const a = Math.min(1, total);
    glow(CELL.x, CELL.y, 0, 34, 7.5, c, .22 * a);
    glow(CELL.x, CELL.y - 8.2, 0, 22, 2.6, c, .5 * a);
    glow(CELL.x, CELL.y + 8.2, 0, 22, 2.6, c, .5 * a);
  }

  /* cam: { x, y, s (px per unit), sx, sy (screen point for x, y) } */
  function render(cam, tau, time, opts = {}) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * cam.s, 0, 0, dpr * cam.s, dpr * (cam.sx - cam.x * cam.s), dpr * (cam.sy - cam.y * cam.s));
    drawTubes();
    drawTile(COLUMN, images.column);
    drawTile(SUPP, images.supp);
    drawTile(CELL, images.cell);
    ctx.globalCompositeOperation = 'lighter';
    drawEluent(time);
    drawCellResponse(tau);
    drawBands(tau);
    ctx.globalCompositeOperation = 'source-over';
    drawExchange(time, opts.exchange ?? 1);
  }

  return { load, resize, render, get size() { return [W, H]; } };
}

/* ---------- story timing ---------- */
// The moments the camera is built around, in chromatographic minutes.
export const MOMENTS = {
  colIn: timeAt(0, S.colIn),
  fOut: timeAt(0, S.colOut),
  fSuppIn: timeAt(0, S.suppIn - 4),
  fSuppOut: timeAt(0, S.suppOut),
  fCell: timeAt(0, S.cellMid),
};
export { signal };
