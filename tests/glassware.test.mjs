import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url), read = f => readFileSync(new URL(f, root), "utf8"), src = read("js/core/glassware.js");
const R = vm.runInNewContext(src.slice(src.indexOf("const REAGENTS"), src.indexOf("// a hazard pictogram")) + "; REAGENTS");

test("every CAS number on a label checks out", () => {
  // the last digit is the sum of the others, each times its place counted from the right, modulo 10
  for (const [k, r] of Object.entries(R)) { const d = r.cas.replace(/-/g, ""), sum = [...d.slice(0, -1)].reverse().reduce((s, c, i) => s + c * (i + 1), 0); assert.match(r.cas, /^\d{2,7}-\d\d-\d$/, k); assert.equal(sum % 10, +d.at(-1), `${r.n} ${r.cas}`); }
  assert.equal(new Set(Object.values(R).map(r => r.cas)).size, Object.keys(R).length);
});

test("the molar masses follow from the formulas", () => {
  const M = { H: 1.008, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Na: 22.990, P: 30.974, Cl: 35.45, K: 39.098 };
  const mass = f => { let s = f.split(",")[0].replace(/[₀-₉]/g, c => "₀₁₂₃₄₅₆₇₈₉".indexOf(c)); for (let m; (m = s.match(/\(([^()]+)\)(\d*)/));) s = s.replace(m[0], m[1].repeat(+(m[2] || 1))); return [...s.matchAll(/([A-Z][a-z]?)(\d*)/g)].reduce((t, [, e, n]) => { assert.ok(M[e], e); return t + M[e] * (n || 1); }, 0); };
  for (const r of Object.values(R)) assert.ok(Math.abs(mass(r.f) - r.mw) < 0.02, `${r.n}: ${mass(r.f).toFixed(3)}, not ${r.mw}`);
});

test("a hazard has a signal word, and nothing else does", () => {
  for (const r of Object.values(R)) { assert.equal(r.g.length > 0, r.s !== "", r.n); assert.ok(["", "Danger", "Warning"].includes(r.s)); r.g.forEach(k => assert.ok(src.includes(`k === ${k}`), `GHS0${k}`)); }
});

test("everything that asks for a reagent gets one", () => {
  const files = [...["js/lab", "js/basement", "js/chemistry", "js/core"].flatMap(d => readdirSync(new URL(d, root)).map(f => `${d}/${f}`)), ...readdirSync(new URL("instruments", root)).map(d => `instruments/${d}/model.js`).filter(f => existsSync(new URL(f, root)))];
  let n = 0; for (const f of files) for (const m of read(f).matchAll(/\bof: "(\w+)"/g)) { n++; assert.ok(R[m[1]], `${m[1]} in ${f}`); } assert.ok(n > 3);
});

test("the offline viewer loads the glassware for every instrument", () => {
  for (const d of readdirSync(new URL("instruments", root))) { const f = `instruments/${d}/index.html`; if (d === "viewer" || !existsSync(new URL(f, root))) continue; const h = read(f), at = s => h.indexOf(s); assert.ok(at("core/helpers.js") > 0 && at("core/glassware.js") > at("core/helpers.js") && at("core/benchware.js") > at("core/glassware.js") && at('src="model.js"') > at("core/benchware.js"), f); }
});
