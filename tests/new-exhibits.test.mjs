import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const run = (src, names, more) => { const c = vm.createContext(Object.assign({ console, Math }, more)); vm.runInContext(src + `\nglobalThis.out = { ${names} };`, c); return c.out; };
const math = run(read("js/math/sculptures.js"), "mathZeta, ZETA_ZEROS, ECURVE, shortRoute");

test("the Riemann sculpture's zeros are zeros", () => {
  assert.ok(Math.abs(math.mathZeta(2, 0)[0] - Math.PI ** 2 / 6) < 1e-10); assert.ok(Math.abs(math.mathZeta(0.5, 0)[0] + 1.4603545088) < 1e-8);
  for (const t of math.ZETA_ZEROS) assert.ok(Math.hypot(...math.mathZeta(0.5, t)) < 1e-5, `t = ${t}`);
  // and there are no others below 35: the zeta function on the line dips to nothing five times
  let dips = 0; const f = t => Math.hypot(...math.mathZeta(0.5, t)); for (let t = 3; t < 35; t += 0.01) if (f(t) < 0.02 && f(t) <= f(t - 0.01) && f(t) < f(t + 0.01)) dips++; assert.equal(dips, 5);
});

test("the elliptic curve's points are on it, and add up", () => {
  const on = ([x, y]) => Math.abs(y * y + y - x ** 3 + x) < 1e-9; math.ECURVE.pts.forEach(p => assert.ok(on(p), String(p))); assert.ok(on([2, 2]));
  // from the group law: a line through two points meets the curve again; its mirror image there (y to -1 - y) is their sum
  const add = ([a, b], [c, d]) => { const m = a === c ? (3 * a * a - 1) / (2 * b + 1) : (d - b) / (c - a), x = m * m - a - c; return [x, -1 - (b + m * (x - a))]; };
  let q = math.ECURVE.pts[0]; for (let k = 1; k < 6; k++) { q = k === 1 ? add(q, q) : add(q, math.ECURVE.pts[0]); assert.ok(Math.hypot(q[0] - math.ECURVE.pts[k][0], q[1] - math.ECURVE.pts[k][1]) < 1e-9, `${k + 1} times`); }
});

test("the round trip goes to every city once, and no crossing is left in it", () => {
  const P = Array.from({ length: 40 }, (_, i) => { const z = 1 - 2 * (i + 0.5) / 40, a = i * 2.39996 + (i * i % 7) * 0.1, s = Math.sqrt(1 - z * z), v = [s * Math.cos(a), z, s * Math.sin(a)]; return { v, angleTo: o => Math.acos(Math.min(1, Math.max(-1, v[0] * o.v[0] + v[1] * o.v[1] + v[2] * o.v[2]))) }; });
  const R = math.shortRoute(P), D = (a, b) => P[R[a % 40]].angleTo(P[R[b % 40]]); assert.deepEqual([...R].sort((a, b) => a - b), P.map((_, i) => i));
  for (let i = 0; i < 39; i++) for (let j = i + 2; j < 40; j++) if (R[(j + 1) % 40] !== R[i]) assert.ok(D(i, j) + D(i + 1, j + 1) > D(i, i + 1) + D(j, j + 1) - 1e-6);
});

test("the NMR spectrum is caffeine's", () => {
  const src = read("js/basement/nmr.js"), peaks = vm.runInNewContext(src.match(/const NMR_PEAKS = (\[\[.*\]\]);/)[1]), H = peaks.filter(p => p[2] !== "HDO").reduce((s, p) => s + p[1], 0);
  assert.equal(H, 10); assert.ok(Math.abs(42.577 * 9.4 - 400) < 1);   // C8H10N4O2; hydrogen's MHz in a tesla
});

test("the floating molecules have the right atoms", () => {
  const src = read("js/core/background.js"), M = vm.runInNewContext(src.slice(src.indexOf("const BG_MOLS"), src.indexOf("const molTex")) + "; BG_MOLS"), count = m => { const n = {}; m.atoms.forEach(a => { n[a[0]] = (n[a[0]] || 0) + 1; }); return n; };
  const bonds = (m, i) => m.bonds.reduce((s, b) => s + (b[0] === i || b[1] === i ? b[2] : 0), 0), most = { C: 4, N: 3, O: 2, H: 1 };
  assert.deepEqual(count(M[0][0]), { C: 8, N: 4, O: 2, H: 1 }); assert.deepEqual(count(M[1][0]), { C: 9, O: 4 }); assert.deepEqual(count(M[2][0]), { C: 6, H: 6 }); assert.deepEqual(count(M[3][0]), { O: 1, H: 2 }); assert.deepEqual(count(M[5][0]), { C: 1, O: 2 }); assert.deepEqual(count(M[6][0]), { C: 2, N: 1, H: 3 }); assert.deepEqual(count(M[7][0]), { C: 1, O: 1, H: 4 });
  M.forEach(([m]) => m.atoms.forEach((a, i) => assert.ok(bonds(m, i) <= most[a[0]], `${a[0]}${i}`)));   // (hydrogens on the bigger ones are left off, so an atom can have fewer)
});

test("the carriers' lane passes the dock, the start of the line and its end, in that order", () => {
  const src = read("js/chemistry/hall.js"), a = src.indexOf("const HLANE"), b = src.indexOf("// a stripe on the floor");
  class V2 { constructor(x, y) { this.x = x; this.y = y; } clone() { return new V2(this.x, this.y); } sub(o) { this.x -= o.x; this.y -= o.y; return this; } length() { return Math.hypot(this.x, this.y); } normalize() { const l = this.length() || 1; this.x /= l; this.y /= l; return this; } addScaledVector(o, s) { this.x += o.x * s; this.y += o.y * s; return this; } distanceTo(o) { return Math.hypot(this.x - o.x, this.y - o.y); } }
  const o = run(src.slice(a, b), "HLANE, hallPath", { THREE: { Vector2: V2 }, ASM: { slotX: i => 5.2 + i * 1.6 } }), L = o.HLANE, pts = vm.runInNewContext(src.match(/HALL\.path = hallPath\((\[\[.*?\]\])\);/)[1], { L }), path = o.hallPath(pts), at = x => path.at[path.P.findIndex(p => p.x === x && p.y === L.side)];
  assert.ok(0 < at(L.inX) && at(L.inX) < at(L.outX) && at(L.outX) < path.L); path.P.forEach(p => { assert.ok(p.x < 15.6 - 0.5 && p.y < 7.4 - 0.5 && p.y > 2.4); });
});
