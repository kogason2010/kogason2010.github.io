// Run with node --test tests/space-exhibits.test.mjs. The science that the station's exhibits show, worked out as they work it out.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8"), source = read("js/space/exhibits.js");
const context = vm.createContext({ console }); vm.runInContext(source + "\nglobalThis.space = { QUAD, quadPath, stiHue };", context);
const { QUAD, quadPath, stiHue } = context.space;
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;

test("only the chosen mass gets through the quadrupole, and the others hit the rods the labels say", () => {
  const R = seeded(33), start = s => [(R() - 0.5) * 2 * s, (R() - 0.5) * s, (R() - 0.5) * 2 * s, (R() - 0.5) * s], fate = (m, s) => { const [y, vy, z, vz] = start(s), path = quadPath(m, y, vy, z, vz), n = path.n - 1; return path.n >= path.all ? "through" : Math.abs(path.p[n * 2]) > Math.abs(path.p[n * 2 + 1]) ? "gold" : "steel"; };
  const [right, light, heavy] = QUAD.kinds.map(k => k[0]); assert.ok(light < right && right < heavy);
  for (let i = 0; i < 40; i++) { assert.equal(fate(right, 0.014), "through"); assert.equal(fate(light, 0.0035), "gold"); assert.equal(fate(heavy, 0.004), "steel"); }   // (gold: the pair above and below; steel: in front and behind)
  assert.match(source, /LIGHTER IONS HIT THE GOLD RODS/); assert.match(source, /HEAVIER IONS HIT THE STEEL RODS/); assert.match(source, /\[\[0, 1, M\.gold\], \[0, -1, M\.gold\], \[1, 0, ghost\], \[-1, 0, M\.steel\]\]/);
});

test("the colours are the right way round", () => {
  const most = nm => { const c = stiHue(nm); return "rgb"[c.indexOf(Math.max(...c))]; }; assert.equal(most(450), "b"); assert.equal(most(530), "g"); assert.equal(most(640), "r");
});

test("every tag has something to say, and every panel has a tag", () => {
  const says = new Set([...read("js/space/aboard.js").matchAll(/^ {2}(stn_\w+): \{ kicker/gm)].map(m => m[1])), tags = new Set([...(source + read("js/space/inside.js")).matchAll(/"(stn_\w+)"/g)].map(m => m[1]));
  assert.deepEqual([...tags].sort(), [...says].sort()); assert.equal(says.size, 11);
});
