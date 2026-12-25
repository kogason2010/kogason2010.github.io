// Run with node --test tests/space-orbit.test.mjs. Where the Sun and Moon are, how the orbit goes, and what's underneath it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
class Vector3 {   // (as much of three.js as the orbit needs)
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  crossVectors(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
  normalize() { const l = Math.sqrt(this.dot(this)); return this.set(this.x / l, this.y / l, this.z / l); }
}
class Matrix3 { constructor() { this.elements = [1, 0, 0, 0, 1, 0, 0, 0, 1]; } set(a, b, c, d, e, f, g, h, i) { this.elements = [a, d, g, b, e, h, c, f, i]; return this; } }
class Color { constructor() { this.r = this.g = this.b = 0; } setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; } }
const smoothstep = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const context = vm.createContext({ THREE: { Vector3, Matrix3, Color, MathUtils: { smoothstep } }, fetch: async p => ({ ok: true, json: async () => JSON.parse(read(p)) }), atob, Uint8Array, console });
vm.runInContext(read("js/space/orbit.js") + "\nglobalThis.space = { ORB, orbAlmanac, orbStart, orbMove, overLoad, overName };", context);
const { ORB, orbAlmanac, orbStart, orbMove, overLoad, overName } = context.space, degrees = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 180 / Math.PI;

test("the Sun and Moon line up when there's an eclipse", () => {
  for (const when of ["2024-04-08T18:18Z", "2026-08-12T17:46Z"]) { orbAlmanac(new Date(when)); assert.ok(degrees(ORB.sunI, ORB.moonI) < 1.5, `new Moon in front of the Sun, ${when}: ${degrees(ORB.sunI, ORB.moonI).toFixed(2)} degrees`); }
  for (const when of ["2025-03-14T06:59Z", "2026-03-03T11:34Z"]) { orbAlmanac(new Date(when)); assert.ok(degrees(ORB.sunI, ORB.moonI) > 178.5, `full Moon in the Earth's shadow, ${when}`); }
});

test("the orbit is the right length, never strays past its tilt, and has a day and a night", () => {
  assert.ok(Math.abs(ORB.period / 60 - 95.3) < 0.2); assert.ok(Math.abs(ORB.speed - 7.59) < 0.02);
  orbStart(new Date("2026-12-24T22:00Z")); assert.ok(Math.abs(ORB.lat - 27) < 0.5 && Math.abs(ORB.lon + 82.5) < 0.5, "it starts over Florida"); assert.ok(ORB.sun.y > 0.2, "by day");
  let top = 0, dark = 0; const steps = 600; for (let i = 0; i < steps; i++) { orbMove(ORB.period / ORB.fast / steps); top = Math.max(top, Math.abs(ORB.lat)); dark += ORB.lit < 0.01 ? 1 : 0; }
  assert.ok(top > 51 && top < 51.7, `reaches ${top.toFixed(1)} degrees`); assert.ok(dark / steps > 0.28 && dark / steps < 0.42, `in the Earth's shadow for ${(dark / steps * 100).toFixed(0)}% of it`);
});

test("it knows what it's over", async () => {
  await overLoad(); const over = (lat, lon) => overName(lat, lon).toLowerCase();
  assert.match(over(28, -81.5), /florida/); assert.match(over(24, 45), /saudi arabia/); assert.match(over(-25, 134), /australia/); assert.match(over(46.5, 2.5), /france/); assert.match(over(0, -150), /pacific/); assert.match(over(35, -45), /atlantic/);
});
