// Run with node --test tests/bake.test.mjs. The lab's light, worked out for a bare room with one block in it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

test("a block stops the light that comes from above it", () => {
  const context = vm.createContext({ document: {}, performance });
  vm.runInContext(readFileSync(new URL("../js/lab/bake.js", import.meta.url), "utf8"), context);
  // a flat plate 2 m across, 1 m up, in the middle of a room 6 m across, with one light over it
  const P = new Float32Array([-1, 1, -1, 1, 1, -1, 1, 1, 1, -1, 1, 1]), ix = [0, 1, 2, 0, 2, 3], m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const job = { G: 0.08, ROOM0: -3, ROOMSZ: 6, LAB_H: 4, LIGHT: true, S: [[3, 0, 3.9, 0, 0, -1, 0, 4]], parts: [{ P, ix, m }] };
  const it = context.labWork(job); let r; do r = it.next(); while (!r.done);
  const { floor, N } = r.value, at = (x, z, c) => floor[(Math.floor((z + 3) / 6 * N) * N + Math.floor((x + 3) / 6 * N)) * 4 + c];
  assert.equal(floor.length, N * N * 4);
  assert.ok(at(0, 0, 3) < 5, "under the plate, none of the lamp");
  assert.ok(at(2, 0, 3) > 40, "beside it, the lamp");
});
