// Run with node --test tests/space-exhibits.test.mjs. The science that the station's exhibits show, worked out as they work it out.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8"), source = read("js/space/exhibits.js"), INSIDE = ["inside", "windows", "exhibits", "living", "play", "doors"], all = INSIDE.map(f => read(`js/space/${f}.js`));
const context = vm.createContext({ console }); vm.runInContext(source + "\nglobalThis.space = { QUAD, quadPath, quadStart, quadFate, stiHue, GCRUN, gcTimes, SPECS };", context);
const { QUAD, quadPath, quadStart, quadFate, stiHue, GCRUN, gcTimes, SPECS } = context.space;
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;

test("tuned to each of the three in turn, only that one gets through the quadrupole, and the others hit the rods the board says", () => {
  const R = seeded(33), fate = m => quadFate(quadPath(m, ...quadStart(R)));
  for (const [tuned] of QUAD.kinds) { QUAD.set = Math.round(tuned); for (const [m] of QUAD.kinds) for (let i = 0; i < 40; i++) { const f = fate(m); if (m === tuned) assert.equal(f, "through"); else if (m < tuned) assert.equal(f, "gold"); else if (m - tuned > 20) assert.equal(f, "steel"); } }   // (gold: the pair above and below; steel: in front and behind. Caffeine is so close to theobromine that a few stragglers slip by)
  let slip = 0; QUAD.set = 181; for (let i = 0; i < 200; i++) if (fate(195.088) === "through") slip++; assert.ok(slip < 30, `${slip} of 200`);
  assert.match(source, /TOO LIGHT: HITS THE GOLD RODS/); assert.match(source, /TOO HEAVY: HITS THE STEEL RODS/); assert.match(source, /\[\[0, 1, M\.gold\], \[0, -1, M\.gold\], \[1, 0, ghost\], \[-1, 0, M\.steel\]\]/);
});

test("with no steady voltage it isn't a filter: all three get through at once", () => {
  const R = seeded(9); QUAD.set = 195; QUAD.dc = 0; for (const [m] of QUAD.kinds) for (let i = 0; i < 40; i++) assert.equal(quadFate(quadPath(m, ...quadStart(R))), "through"); QUAD.dc = 1;
});

test("their masses are the formulas' own, plus a proton", () => {
  const H = 1.00782503, C = 12, N = 14.0030740, O = 15.9949146, S = 31.9720707, p = 1.00727647, want = [8 * C + 10 * H + 4 * N + 2 * O, 7 * C + 8 * H + 4 * N + 2 * O, 10 * C + 16 * H + 2 * N + 3 * O + S]; QUAD.kinds.forEach(([m], i) => assert.ok(Math.abs(m - want[i] - p) < 0.001, `${m} and ${want[i] + p}`));
});

test("on the GC, warming spaces the alkanes out evenly and holding the oven still doesn't", () => {
  const at = k => gcTimes(GCRUN.modes[k]).map(r => r.t), gaps = l => l.slice(1).map((t, i) => t - l[i]);
  for (const k of ["slow", "ramp", "steady"]) assert.ok(gaps(at(k)).every(g => g > 0), k);
  const spread = l => Math.max(...l) / Math.min(...l); assert.ok(spread(gaps(at("ramp"))) < 1.8); assert.ok(spread(gaps(at("steady"))) > 20); assert.ok(at("ramp")[8] < GCRUN.modes.ramp[3] && at("slow")[8] < GCRUN.modes.slow[3] && at("steady")[8] > GCRUN.modes.steady[3]);
});

test("what's in the spectrometer peaks where it's read", () => {
  for (const [k, s] of Object.entries(SPECS)) { if (k === "water" || k === "beer") continue; let best = 480; for (let nm = 480; nm <= 700; nm++) if (s.a(nm) > s.a(best)) best = nm; assert.ok(Math.abs(best - s.at) <= 3, `${k}: ${best}`); }
});

test("the scripts that make the inside of the station can arrive in any order", () => {
  all.forEach((code, i) => { const c = vm.createContext({ console, LIGHT: false, THREE: new Proxy({}, { get: () => class { } }) }); assert.doesNotThrow(() => vm.runInContext(code, c), INSIDE[i]); });
});

test("the colours are the right way round", () => {
  const most = nm => { const c = stiHue(nm); return "rgb"[c.indexOf(Math.max(...c))]; }; assert.equal(most(450), "b"); assert.equal(most(530), "g"); assert.equal(most(640), "r");
});

test("every tag has something to say, and every panel has a tag", () => {
  const says = new Set([...read("js/space/aboard.js").matchAll(/^ {2}(stn_\w+): \{ kicker/gm)].map(m => m[1])), tags = new Set([...all.slice(0, 4).join("").matchAll(/"(stn_\w+)"/g)].map(m => m[1]));
  assert.deepEqual([...tags].sort(), [...says].sort()); assert.equal(says.size, 15);
});

test("a door is open in time, however fast you come at it", () => {
  // the robot does 3 m a second at most, and needs each half 0.42 m out of the way (js/space/aboard.js)
  const c = vm.createContext({ console, LIGHT: false, THREE: new Proxy({}, { get: () => class { } }) }); vm.runInContext(read("js/space/doors.js") + "\nglobalThis.d = { DOOR_GO, stiEase };", c); const { DOOR_GO: G, stiEase } = c.d; assert.match(read("js/space/aboard.js"), /stiDoorStop\(p, _t, 0\.42, 0\.34\)/);
  let k = 0; while (stiEase(k) * G.travel < 0.42) k += 0.001; for (const v of [0.5, 1.5, 3]) assert.ok((G.near + G.lead * v - 0.34) / v > G.lock + k * G.open + 0.1, `${v} m/s`);
});
