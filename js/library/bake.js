/* js/library/bake.js — Works out how light spreads through the library: from its windows, the lamps on the bookcases, the
   great ring of lamps and the desks, and off every surface it lands on, twice over. js/library/light.js hands it the room
   and uses what comes back: at each point of a grid, how much of each light passes through, and which way it mostly comes.
   The room is the same all the way round (eight bays, each the mirror of itself down the middle), so half a bay is worked
   out and a ray that leaves it comes back in from the other side, as in a kaleidoscope.
   It runs beside the page, in a worker; where a browser won't start one it's loaded as a script and run a little at a time.
   Part of the kogason2010 lab. */
"use strict";

// job: { R, H: how far out and how high the grid goes; N: [out, up, round]; G: how big a block is; S: the lights as points,
// [[which light, x, y, z, nx, ny, nz, size, all round?], …]; parts: [{ P: corners, ix: triangles, m: where it stands (many, for a repeated thing) }]; rays }
function* libWork({ R, H, N: [NR, NY, NP], G, S, parts, rays }) {
  const T = Math.PI / 8, Y0 = -0.3, nx = Math.ceil((R + 0.4) / G), nz = Math.ceil((R + 0.4) * Math.tan(T) / G) + 2, ny = Math.ceil((H + 1) / G), D = new Uint8Array(nx * ny * nz).fill(80), h = Math.SQRT1_2;
  let fx = 0, fz = 0;   // (where the last point folded to)
  const fold = (x, z) => { x = Math.abs(x); z = Math.abs(z); if (z > x) { const t = x; x = z; z = t; } if (z > x * 0.41421356) { const t = (x + z) * h; z = (x - z) * h; x = t; } fx = x; fz = z < 0 ? -z : z; };
  // the solid blocks
  const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0]; let done = 0;
  for (const { P, ix, m } of parts) for (let k = 0; k < m.length; k += 16) {
    const M = m.subarray ? m.subarray(k, k + 16) : m.slice(k, k + 16), n = ix ? ix.length : P.length / 3;
    const at = (v, i) => { i = (ix ? ix[i] : i) * 3; const x = P[i], y = P[i + 1], z = P[i + 2]; for (let r = 0; r < 3; r++) v[r] = M[r] * x + M[r + 4] * y + M[r + 8] * z + M[r + 12]; };
    for (let i = 0; i < n; i += 3) {
      at(a, i); at(b, i + 1); at(c, i + 2);
      const e = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])), s = Math.max(1, Math.ceil(e / (G * 0.8)));
      for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) {
        const p = u / s, q = v / s, r = 1 - p - q; fold(a[0] * r + b[0] * p + c[0] * q, a[2] * r + b[2] * p + c[2] * q);
        const X = (fx / G) | 0, Y = ((a[1] * r + b[1] * p + c[1] * q - Y0) / G) | 0, Z = (fz / G) | 0; if (X < nx && Y >= 0 && Y < ny && Z < nz) D[(Z * ny + Y) * nx + X] = 0;
      }
    }
    if (++done % 12 === 0) yield;
  }
  // from each block, how many blocks away the nearest solid one is
  const nb = []; for (let i = 0; i < 13; i++) nb.push(i % 3 - 1, ((i / 3) | 0) % 3 - 1, ((i / 9) | 0) - 1);
  for (const s of [1, -1]) for (let kz = 0; kz < nz; kz++) {
    const z = s > 0 ? kz : nz - 1 - kz;
    for (let ky = 0; ky < ny; ky++) for (let kx = 0; kx < nx; kx++) {
      const x = s > 0 ? kx : nx - 1 - kx, y = s > 0 ? ky : ny - 1 - ky, i = (z * ny + y) * nx + x; let d = D[i]; if (!d) continue;
      for (let k = 0; k < 39; k += 3) { const X = x + nb[k] * s, Y = y + nb[k + 1] * s, Z = z + nb[k + 2] * s; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue; const v = D[(Z * ny + Y) * nx + X] + 1; if (v < d) d = v; }
      D[i] = d;
    }
    if (kz % 6 === 0) yield;
  }
  // follow a ray up to `far`: true if it gets there. went: how far it got
  let went = 0;
  const ray = (x, y, z, dx, dy, dz, far) => {
    let t = 0; for (let i = 0; i < 110; i++) {
      const y1 = y + dy * t, Y = ((y1 - Y0) / G) | 0; fold(x + dx * t, z + dz * t); const X = (fx / G) | 0, Z = (fz / G) | 0;
      if (X >= nx || Z >= nz || y1 < Y0 || Y >= ny) { went = -1; return false; }
      const d = D[(Z * ny + Y) * nx + X]; if (!d) { went = t; return false; }
      t += Math.max(0.7, d - 1) * G; if (t >= far) return true;
    } went = -1; return false;
  };
  const n = NR * NY * NP, C = 4, L = new Float32Array(n * C), A = new Float32Array(n * 3), B = new Float32Array(n * 3), ok = new Uint8Array(n), pos = new Float32Array(n * 3);
  const lean = (q, g, v, x, y, z) => {   // add v of light g coming from (x, y, z) to which way the light comes, in the grid's own directions: outward, up, round
    const X = pos[q * 3], Z = pos[q * 3 + 2], r = Math.hypot(X, Z), er = (x * X + z * Z) / r, et = (z * X - x * Z) / r, W = g ? B : A; W[q * 3] += er * v; W[q * 3 + 1] += y * v; W[q * 3 + 2] += et * v;
  };
  for (let k = 0; k < NP; k++) {
    for (let j = 0; j < NY; j++) for (let i = 0; i < NR; i++) {
      const q = (k * NY + j) * NR + i, r = (i + 0.5) / NR * R, f = (k + 0.5) / NP * T, x = r * Math.cos(f), y = (j + 0.5) / NY * H, z = r * Math.sin(f); pos[q * 3] = x; pos[q * 3 + 1] = y; pos[q * 3 + 2] = z;
      if (!ray(x, y, z, 0, 1, 0, 0.01)) continue; ok[q] = 1;
      for (const s of S) {
        const dx = s[1] - x, dy = s[2] - y, dz = s[3] - z, d2 = Math.max(0.12, dx * dx + dy * dy + dz * dz), d = Math.sqrt(d2), l = s[8] ? 1 : -(dx * s[4] + dy * s[5] + dz * s[6]) / d; if (l <= 0) continue;
        const v = l * s[7] / (4 * Math.PI * d2); if (v < 0.00005 || !ray(x, y, z, dx / d, dy / d, dz / d, d - 0.16)) continue; L[q * C + s[0]] += v; lean(q, s[0], v, dx / d, dy / d, dz / d);
      }
    }
    yield;
  }
  // points inside solid things take their neighbours' light, so nothing next to a surface comes out dark
  const fill = (V, c2) => { const was = ok.slice(); for (let k = 0; k < NP; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NR; i++) { const q = (k * NY + j) * NR + i; if (was[q]) continue; let m = 0; const v = V.map((_, w) => new Float32Array(c2[w])); for (let e = 0; e < 27; e++) { const X = i + e % 3 - 1, Y = j + ((e / 3) | 0) % 3 - 1, Z = k + ((e / 9) | 0) - 1; if (X < 0 || Y < 0 || Z < 0 || X >= NR || Y >= NY || Z >= NP) continue; const o = (Z * NY + Y) * NR + X; if (!was[o]) continue; m++; V.forEach((A2, w) => { for (let g = 0; g < c2[w]; g++) v[w][g] += A2[o * c2[w] + g]; }); } if (m) { ok[q] = 1; V.forEach((A2, w) => { for (let g = 0; g < c2[w]; g++) A2[q * c2[w] + g] = v[w][g] / m; }); } } };
  const solid = ok.slice(); let last = L.slice(); fill([last], [C]); fill([last], [C]); ok.set(solid);
  // light off the walls, the floor and everything else: from each point, rays all round bring back what falls where they land
  const dirs = Array.from({ length: rays }, (_, i) => { const y = 1 - 2 * (i + 0.5) / rays, r = Math.sqrt(1 - y * y), t = i * 2.399963; return [r * Math.cos(t), y, r * Math.sin(t)]; });
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float32Array(n * C);
    for (let k = 0; k < NP; k++) {
      for (let j = 0; j < NY; j++) for (let i = 0; i < NR; i++) {
        const q = (k * NY + j) * NR + i; if (!solid[q]) continue; const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2], t = (q * 0.754877) % 1 * 6.2832, ct = Math.cos(t), st = Math.sin(t);
        for (const d of dirs) {
          const dx = d[0] * ct - d[2] * st, dy = d[1], dz = d[0] * st + d[2] * ct; if (ray(x, y, z, dx, dy, dz, 60) || went < 0) continue;
          const w = Math.max(0, went - 0.22), hx = x + dx * w, hy = y + dy * w, hz = z + dz * w; fold(hx, hz); const r = Math.min(NR - 1, (Math.hypot(fx, fz) / R * NR) | 0), v = Math.min(NY - 1, Math.max(0, (hy / H * NY) | 0)), p = Math.min(NP - 1, (Math.atan2(fz, fx) / T * NP) | 0), o = ((p * NY + v) * NR + r) * C;
          const back = (hy < 0.4 ? 0.62 : Math.hypot(hx, hz) > 15.4 ? 0.42 : 0.66) / rays; for (let g = 0; g < C; g++) { const e = last[o + g] * back; if (e > 0) { next[q * C + g] += e; lean(q, g, e, dx, dy, dz); } }
        }
      }
      yield;
    }
    for (let i = 0; i < n * C; i++) L[i] += next[i]; ok.set(solid); fill([next], [C]); fill([next], [C]); last = next;
  }
  ok.set(solid); for (let i = 0; i < 3; i++) { fill([L, A, B], [C, 3, 3]); yield; }
  // a little smoothing: the lights are a few dozen points standing in for whole windows
  for (const [V, c2] of [[L, C], [A, 3], [B, 3]]) for (const [step, len, at] of [[1, NR, q => q % NR], [NR, NY, q => ((q / NR) | 0) % NY], [NR * NY, NP, q => (q / (NR * NY)) | 0]]) { const was = V.slice(); for (let q = 0; q < n; q++) { const i = at(q), a = i ? q - step : q, b = i < len - 1 ? q + step : q; for (let g = 0; g < c2; g++) V[q * c2 + g] = was[q * c2 + g] * 0.5 + (was[a * c2 + g] + was[b * c2 + g]) * 0.25; } yield; }
  const top = [0, 1, 2, 3].map(g => { const v = []; for (let q = 0; q < n; q += 3) v.push(L[q * C + g]); v.sort((a, b) => a - b); return Math.max(1e-4, v[(v.length * 0.992) | 0] * 1.5); });   // each light's own scale, so none is stored too coarsely
  const out = new Uint8Array(n * 4), da = new Uint8Array(n * 4), db = new Uint8Array(n * 4);
  for (let q = 0; q < n; q++) {
    for (let g = 0; g < 4; g++) out[q * 4 + g] = Math.min(255, Math.sqrt(L[q * C + g] / top[g]) * 255 + 0.5);
    [[A, da, L[q * C]], [B, db, L[q * C + 1] + L[q * C + 2] + L[q * C + 3]]].forEach(([V, o, t]) => { for (let m = 0; m < 3; m++) o[q * 4 + m] = Math.max(0, Math.min(255, (V[q * 3 + m] / Math.max(1e-5, t) * 0.5 + 0.5) * 255)); });
  }
  return { air: out, da, db, top };
}
if (typeof document === "undefined") onmessage = e => { const t = performance.now(), it = libWork(e.data); let r; do r = it.next(); while (!r.done); const v = r.value; v.ms = performance.now() - t; postMessage(v, [v.air.buffer, v.da.buffer, v.db.buffer]); };
