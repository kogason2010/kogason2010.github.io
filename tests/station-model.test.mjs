// Run with node --test tests/station-model.test.mjs. The station's model files, as tools/station/build.py leaves them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const file = p => readFileSync(new URL("../" + p, import.meta.url)), about = JSON.parse(file("assets/space/station.json")), source = file("js/space/station.js").toString();
const glb = level => { const b = gunzipSync(file(`assets/space/station-${level}.glb.gz`)); assert.equal(b.toString("latin1", 0, 4), "glTF"); assert.equal(b.readUInt32LE(8), b.length); return JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12))); };
const levels = ["high", "medium", "light"], models = levels.map(glb), PARTS = ["arm", "forearm", "frame", "hull", "nose", "wheel", "wing"];
const triangles = g => g.meshes.reduce((n, m) => n + m.primitives.reduce((k, p) => k + g.accessors[p.indices].count / 3, 0), 0);

test("every level of the station has each part the site looks for, once", () => {
  models.forEach(g => assert.deepEqual(g.nodes.map(n => n.name).filter(Boolean).sort(), PARTS));
  PARTS.forEach(p => assert.ok(source.includes(`"${p}"`) || source.includes("parts." + p), p));
});
test("each corner has a place, a direction and what it's made of", () => models.forEach(g => g.meshes.forEach(m => { assert.equal(m.primitives.length, 1); const a = m.primitives[0].attributes; assert.ok("POSITION" in a && "NORMAL" in a && "COLOR_0" in a); assert.equal(g.accessors[a.COLOR_0].type, "VEC4"); })));
test("lighter graphics get a lighter station", () => {
  const n = models.map(triangles); assert.ok(n[0] > n[1] * 1.5 && n[1] > n[2] * 1.3, n.join()); assert.ok(n[2] < 125000, String(n[2]));
  const size = levels.map(l => file(`assets/space/station-${l}.glb.gz`).length); assert.ok(size[0] < 1.4e6 && size[2] < 6.5e5, size.join());
});
test("it only needs what the decoder that comes with three.js r128 can do", () => models.forEach(g => assert.deepEqual([...g.extensionsRequired].sort(), ["EXT_meshopt_compression", "KHR_mesh_quantization"])));
test("the lamps sit on parts there are, and every material has a look", () => {
  about.lamps.forEach(l => { assert.ok(typeof l.on === "number" ? about.wings[l.on] : PARTS.includes(l.on), String(l.on)); assert.ok(["navigation", "floods"].includes(l.kind)); });
  about.palette.forEach(p => { assert.equal((p.glow || p.color).length, 3); assert.ok(p.glow ? p.power > 0 : p.rough.length === 2 && p.metal >= 0); }); assert.ok(about.palette.length < 64);
});
test("the wheel turns fast enough for the Moon's gravity at its floor", () => { const w = Number(source.match(/spin: ([\d.]+)/)[1]), r = 17.44 * about.scale; assert.ok(Math.abs(w * w * r - 1.62) < 0.02); assert.ok(Math.abs(w * 60 / (2 * Math.PI) - 2.3) < 0.03); });
