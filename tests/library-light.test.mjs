// Run with node --test tests/library-light.test.mjs. The library's light, worked out for a bare eight-sided room with a table in it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

test("the library's light falls off with distance, is blocked by a table, and comes from the lamp's side", () => {
  const context = vm.createContext({ document: {} });
  vm.runInContext(readFileSync(new URL("../js/library/bake.js", import.meta.url), "utf8"), context);
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], one = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], S = 9;
  const P = [...quad([-S, 0, -S], [S, 0, -S], [S, 0, S], [-S, 0, S]), ...quad([-S, 6, -S], [S, 6, -S], [S, 6, S], [-S, 6, S]), ...quad([6, 0, -4], [6, 0, 4], [6, 6, 4], [6, 6, -4]), ...quad([3, 1.5, -2], [5, 1.5, -2], [5, 1.5, 2], [3, 1.5, 2])];
  const N = [16, 16, 3], job = { R: 7, H: 6, N, G: 0.15, S: [[1, 0, 4, 0, 0, 0, 0, 1, 1]], parts: [{ P, ix: null, m: one }], rays: 24 };
  const it = context.libWork(job); let r; do r = it.next(); while (!r.done);
  const { air, db, top } = r.value, cell = (x, y) => ((y / 6 * 16) | 0) * 16 + ((x / 7 * 16) | 0), lit = (x, y) => (air[cell(x, y) * 4 + 1] / 255) ** 2 * top[1];
  assert.ok(lit(1, 4) > lit(3, 4) && lit(3, 4) > lit(5, 4), "nearer the lamp is brighter");
  assert.ok(lit(4, 2.2) > 2 * lit(4, 0.6), "under the table is darker than over it");
  assert.ok(db[cell(4, 4) * 4] < 110, "out in the room, it comes from the middle");
  assert.ok(db[cell(1, 1) * 4 + 1] > 150, "low down, it comes from above");
  assert.equal(air[cell(4, 4) * 4], 0, "a light that's off adds nothing");
});
