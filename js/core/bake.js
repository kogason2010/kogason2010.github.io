/* js/core/bake.js — Works out where light gets to in a room: the room as small blocks, and rays followed through them from
   the floor, the walls and a grid of points in the air (js/core/room-light.js uses what comes back).
   It's a second or so of work, so it runs beside the page, in a worker, and the page doesn't slow down for it. Where a
   browser won't start one, js/core/room-light.js loads this as an ordinary script and runs it a few milliseconds at a time.
   Part of the kogason2010 lab. */
"use strict";

// job: { G: how big a block is, X0, Z0, XS, ZS, H: where the room starts and how big it is, LIGHT, closed: with walls all round (or open to the right and the front), step, px: how fine, cove: how high the strip along the walls is, S: the lights as points, parts: [{ P: corners, ix: triangles, m: where it stands }] }
function* roomWork({ G, X0, Z0, XS, ZS, H: TOP, LIGHT, closed, step, px, cove, S, parts }) {
  let nx = 0, ny = 0, nz = 0, D = null, went = 0;   // went: how far the last ray got
  // the room in blocks, and from each block how many blocks away the nearest solid one is
  function* blocks(parts) {
    nx = Math.ceil(XS / G); nz = Math.ceil(ZS / G); ny = Math.ceil(TOP / G); const n = nx * ny * nz, dist = new Uint8Array(n).fill(60), a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    for (const { P, ix, m } of parts) {
      const N = ix ? ix.length : P.length / 3, at = (v, k) => { k = (ix ? ix[k] : k) * 3; const x = P[k], y = P[k + 1], z = P[k + 2]; for (let r = 0; r < 3; r++) v[r] = m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12]; };
      for (let i = 0; i < N; i += 3) {
        at(a, i); at(b, i + 1); at(c, i + 2);
        const e = Math.max(far(a, b), far(b, c), far(c, a)), s = Math.max(1, Math.ceil(e / (G * 0.8)));
        for (let u = 0; u <= s; u++) for (let v = 0; v <= s - u; v++) {
          const p = u / s, q = v / s, r = 1 - p - q, x = ((a[0] * r + b[0] * p + c[0] * q - X0) / G) | 0, y = ((a[1] * r + b[1] * p + c[1] * q) / G) | 0, z = ((a[2] * r + b[2] * p + c[2] * q - Z0) / G) | 0;
          if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) dist[(z * ny + y) * nx + x] = 0;
        }
      }
      yield;
    }
    const nb = []; for (let i = 0; i < 13; i++) nb.push(i % 3 - 1, ((i / 3) | 0) % 3 - 1, ((i / 9) | 0) - 1);   // the thirteen neighbours already passed, going forwards
    for (const s of [1, -1]) for (let kz = 0; kz < nz; kz++) {
      const z = s > 0 ? kz : nz - 1 - kz;
      for (let ky = 0; ky < ny; ky++) for (let kx = 0; kx < nx; kx++) {
        const x = s > 0 ? kx : nx - 1 - kx, y = s > 0 ? ky : ny - 1 - ky, i = (z * ny + y) * nx + x; let d = dist[i]; if (!d) continue;
        for (let k = 0; k < 39; k += 3) { const X = x + nb[k] * s, Y = y + nb[k + 1] * s, Z = z + nb[k + 2] * s; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue; const v = dist[(Z * ny + Y) * nx + X] + 1; if (v < d) d = v; }
        dist[i] = d;
      }
      if (kz % 6 === 0) yield;
    }
    D = dist;
  }
  // follow a ray up to `far` metres: 1 if it gets there; -1 if it leaves the room first; 0 if something's in the way
  function ray(x, y, z, dx, dy, dz, far) {
    let t = 0;
    for (let i = 0; i < 90; i++) {
      const X = ((x + dx * t - X0) / G), Y = ((y + dy * t) / G), Z = ((z + dz * t - Z0) / G);
      if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) { went = t; return -1; }
      const d = D[((Z | 0) * ny + (Y | 0)) * nx + (X | 0)]; if (!d) { went = t; return 0; }
      t += Math.max(0.6, d - 1) * G; if (t >= far) return 1;
    }
    return 0;
  }
  // even directions over a sphere (golden-angle spiral)
  const spray = n => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)]; });
  // what a ray that isn't aimed at a light brings back: the ceiling, the open sides, or a bounce off whatever it met
  function stray(x, y, z, dx, dy, dz) {
    const h = ray(x, y, z, dx, dy, dz, 40); if (h === 0) return 0.20;
    const t = went, X = x + dx * t, Y = y + dy * t, Z = z + dz * t;
    if (Y >= TOP - 0.08) return 0.62; if (Y <= 0.08) return 0.30; if (closed || X <= X0 + 0.08 || Z <= Z0 + 0.08) return 0.46; return 0.10 + 0.34 * Math.min(1, Y / TOP);
  }
  // a flat piece of the room, W by H: at(u, v) → [x, y, z], facing n
  function* sheet(W, H, at, n, own) {
    const rays = LIGHT ? 20 : 40, out = new Float32Array(W * H * 4), ok = new Uint8Array(W * H), sets = [];
    // sixteen turns of the same spray of rays, one per texel of a 4 × 4 tile; averaging over a tile afterwards joins them up
    const up = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0], bx = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]], bl = Math.hypot(...bx), tx = bx.map(v => v / bl), ty = [n[1] * tx[2] - n[2] * tx[1], n[2] * tx[0] - n[0] * tx[2], n[0] * tx[1] - n[1] * tx[0]];
    for (let k = 0; k < 16; k++) sets.push(Array.from({ length: rays }, (_, i) => { const u = (i + (k * 7 % 16 + 0.5) / 16) / rays, r = Math.sqrt(u), a = i * 2.399963 + k * 0.3927, c = r * Math.cos(a), s = r * Math.sin(a), w = Math.sqrt(1 - u); return [0, 1, 2].map(m => tx[m] * c + ty[m] * s + n[m] * w); }));
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const p = at((i + 0.5) / W, (j + 0.5) / H), x = p[0] + n[0] * 0.09, y = p[1] + n[1] * 0.09, z = p[2] + n[2] * 0.09, k = (j * W + i) * 4; let amb = 0; if (ray(x, y, z, n[0], n[1], n[2], 0.01) === 0) continue; ok[k / 4] = 1;
        for (const d of sets[(j % 4) * 4 + i % 4]) amb += stray(x, y, z, d[0], d[1], d[2]);
        out[k] = amb / rays;
        for (const s of S) {
          const dx = s[1] - x, dy = s[2] - y, dz = s[3] - z, d2 = Math.max(0.02, dx * dx + dy * dy + dz * dz), d = Math.sqrt(d2), c = (dx * n[0] + dy * n[1] + dz * n[2]) / d, l = -(dx * s[4] + dy * s[5] + dz * s[6]) / d;
          if (c <= 0) continue; const f = s[0] === 3 ? Math.max(0.25, l) : l; if (f <= 0) continue;
          const v = c * f * s[7] / (Math.PI * d2); if (v < 0.0016 || (own && s[0] === 2 && s[2] > cove - 0.2 && Math.abs(s[1] * n[0] + s[3] * n[2] - (p[0] * n[0] + p[2] * n[2])) < 0.2)) continue;   // (too little to follow; or the strip on this very wall, added exactly below)
          if (ray(x, y, z, dx / d, dy / d, dz / d, d - 0.12) === 1) out[k + s[0]] += v;
        }
        if (own) out[k + 2] += own(p);
      }
      yield;
    }
    // join up the 4 × 4 tiles
    const px = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      let far = 2, n2 = 0; const v = [0, 0, 0, 0];   // (one with something standing on it looks further, and takes what it finds)
      while (!n2 && far < 9) { for (let b = -far; b < far; b++) for (let a = -far; a < far; a++) { const q = Math.min(H - 1, Math.max(0, j + b)) * W + Math.min(W - 1, Math.max(0, i + a)); if (ok[q]) { n2++; for (let c = 0; c < 4; c++) v[c] += out[q * 4 + c]; } } far++; }
      for (let c = 0; c < 4; c++) px[(j * W + i) * 4 + c] = Math.min(255, Math.sqrt(v[c] / Math.max(1, n2) / 2) * 255);
    }
    return px;
  }
  // the air: at each point of a grid, how much light passes through and which way it mostly comes from
  function* air() {
    step = (step || 0.20) * (LIGHT ? 1.5 : 1); const NX = Math.round(XS / step), NZ = Math.round(ZS / step), M = Math.round(TOP / step), dirs = spray(LIGHT ? 26 : 44), n = NX * M * NZ, L = new Float32Array(n * 4), D = new Float32Array(n * 3), ok = new Uint8Array(n), lum = [1, 0.75, 0.9, 0.35];
    for (let k = 0; k < NZ; k++) {
      for (let j = 0; j < M; j++) for (let i = 0; i < NX; i++) {
        const x = X0 + (i + 0.5) / NX * XS, y = (j + 0.5) / M * TOP, z = Z0 + (k + 0.5) / NZ * ZS, q = (k * M + j) * NX + i;
        if (ray(x, y, z, 0, 1, 0, 0.01) === 0) continue; ok[q] = 1; let tx = 0, ty = 0, tz = 0, tot = 0;
        for (const d of dirs) { const v = stray(x, y, z, d[0], d[1], d[2]) / dirs.length; L[q * 4] += v; tot += v; tx += d[0] * v; ty += d[1] * v; tz += d[2] * v; }
        for (const s of S) {
          const dx = s[1] - x, dy = s[2] - y, dz = s[3] - z, d2 = Math.max(0.06, dx * dx + dy * dy + dz * dz), d = Math.sqrt(d2), l = -(dx * s[4] + dy * s[5] + dz * s[6]) / d, f = s[0] === 3 ? Math.max(0.25, l) : l; if (f <= 0) continue;
          const v = f * s[7] / (4 * Math.PI * d2), w = v * lum[s[0]]; if (v < 0.0008 || ray(x, y, z, dx / d, dy / d, dz / d, d - 0.12) !== 1) continue;
          L[q * 4 + s[0]] += v; tot += w; tx += dx / d * w; ty += dy / d * w; tz += dz / d * w;
        }
        D[q * 3] = tx / tot; D[q * 3 + 1] = ty / tot; D[q * 3 + 2] = tz / tot;
      }
      yield;
    }
    // points inside solid things take their neighbours' light, so nothing next to a surface comes out dark
    for (let pass = 0; pass < 3; pass++) {
      const was = ok.slice();
      for (let k = 0; k < NZ; k++) for (let j = 0; j < M; j++) for (let i = 0; i < NX; i++) {
        const q = (k * M + j) * NX + i; if (was[q]) continue; let c = 0; const v = new Float32Array(7);
        for (let b = 0; b < 27; b++) { const X = i + b % 3 - 1, Y = j + ((b / 3) | 0) % 3 - 1, Z = k + ((b / 9) | 0) - 1; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= M || Z >= NZ) continue; const r = (Z * M + Y) * NX + X; if (!was[r]) continue; c++; for (let m = 0; m < 4; m++) v[m] += L[r * 4 + m]; for (let m = 0; m < 3; m++) v[4 + m] += D[r * 3 + m]; }
        if (c) { ok[q] = 1; for (let m = 0; m < 4; m++) L[q * 4 + m] = v[m] / c; for (let m = 0; m < 3; m++) D[q * 3 + m] = v[4 + m] / c; }
      }
      yield;
    }
    const A = new Uint8Array(n * 4), B = new Uint8Array(n * 4); for (let q = 0; q < n; q++) { for (let m = 0; m < 4; m++) A[q * 4 + m] = Math.min(255, Math.sqrt(L[q * 4 + m] / 2) * 255); for (let m = 0; m < 3; m++) B[q * 4 + m] = Math.max(0, Math.min(255, (D[q * 3 + m] * 0.5 + 0.5) * 255)); }
    return [A, B, NX, M, NZ];
  }

  yield* blocks(parts);
  px = (px || 13.33) * (LIGHT ? 0.5625 : 1); const NX = Math.round(XS * px), NZ = Math.round(ZS * px), V = Math.round(TOP * px);
  const strip = cove ? a => { const h = cove - 0.08 - a[1]; return 0.34 * 0.16 / (0.0256 + h * h) * (h > 0 ? 1 : 0.35); } : null;   // (the strip just over a wall is worked out exactly: it's too close for points)
  const floor = yield* sheet(NX, NZ, (u, v) => [X0 + u * XS, 0, Z0 + v * ZS], [0, 1, 0]);
  const back = yield* sheet(NX, V, (u, v) => [X0 + u * XS, v * TOP, Z0], [0, 0, 1], strip);
  const left = yield* sheet(NZ, V, (u, v) => [X0, v * TOP, Z0 + u * ZS], [1, 0, 0], strip);
  const right = closed && (yield* sheet(NZ, V, (u, v) => [X0 + XS, v * TOP, Z0 + u * ZS], [-1, 0, 0])), front = closed && (yield* sheet(NX, V, (u, v) => [X0 + u * XS, v * TOP, Z0 + ZS], [0, 0, -1]));
  const [vol, dir, nx3, ny3, nz3] = yield* air();
  return { floor, back, left, right, front, NX, NZ, V, vol, dir, nx: nx3, ny: ny3, nz: nz3 };
}
if (typeof document === "undefined") onmessage = e => { const t = performance.now(), it = roomWork(e.data); let r; do r = it.next(); while (!r.done); const v = r.value; v.ms = performance.now() - t; postMessage(v, [v.floor, v.back, v.left, v.right, v.front, v.vol, v.dir].filter(Boolean).map(a => a.buffer)); };
