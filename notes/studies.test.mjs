import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
function study(id, expression) {
  // Read the same data and functions as the page without running DOM setup.
  const context = { document: { addEventListener() {} } };
  return runInNewContext(read(id + "/study.js") + "\n" + expression, context);
}

test("L583A keeps censored results out of the comparison and separates leaf and standard units", () => {
  const { targets, difference } = study("tea-catechins", "({ targets, difference })");
  assert.equal(targets.length, 11);
  assert.equal(new Set(targets.map(t => t.id)).size, 11);
  for (const t of targets) {
    const [lo, hi] = t.range.split("–").map(Number);
    assert.ok(lo > 0 && hi > lo);
    assert.equal(t.leaf.length, 2);
    t.leaf.forEach((v, i) => assert.equal(v === null, t.rsd[i] === null));
  }
  const egcg = targets.find(t => t.id === "EGCG");
  assert.deepEqual([...egcg.leaf], [7.70, 8.83]);
  assert.match(difference(egcg.leaf), /Benifuuki.*1\.13/);
  assert.match(difference([3.69, 3.21]), /Yabukita.*0\.48/);
  assert.match(difference([null, 1.39]), /unavailable/);
  assert.match(difference([null, null]), /below/);
});

test("01-01123-EN keeps Fig. 7 transitions and Table 4 scores paired with their labels", () => {
  const { aromas, holdouts } = study("coffee-aroma", "({ aromas, holdouts })");
  assert.deepEqual(Object.fromEntries(aromas.map(a => [a.name, a.ions.join(">")])), {
    "5-Methylfurfural": "110.00>53.00", Acetoin: "45.00>43.00",
    "Furaneol acetate": "128.10>85.00", "p-Vinylguaiacol": "150.10>135.10"
  });
  assert.deepEqual(Object.fromEntries(holdouts), {
    Kilimanjaro: 100, "Brazil Bourbon": 100, "Mandheling G1": 100, "Brazil No.2 #18": 85
  });
});

test("A622 keeps reported values separate from calculations and flags the filtered sample", () => {
  const { samples, screenColor } = study("beer-uv-vis", "({ samples, screenColor })");
  const results = Array.from(samples, s => screenColor(s.a430, s.a700));
  assert.deepEqual(results.map(r => r.passes), [true, true, true, false]);
  assert.equal(results[3].limit.toFixed(6), "0.042042");
  assert.equal(results[3].ratio.toFixed(2), "4.73");
  assert.equal(results[3].srm.toFixed(2), "13.69");
  assert.equal(results[3].ebc.toFixed(2), "26.97");
  assert.equal(samples[3].ebc, 27);
  assert.equal(samples[2].bu, 57.5);
  assert.equal((samples[2].a275 * 50).toFixed(2), "57.30");
  assert.equal(screenColor(1, 0.039).passes, true);
  assert.equal(screenColor(1, 0.039001).passes, false);
  for (const pair of [[0, 0], [-1, 0], [1, -1], [NaN, 0], [1, Infinity]]) {
    assert.equal(screenColor(...pair), null);
  }
});

test("Library, desktop, project index and sitemap point to the same three local notes", () => {
  const shelf = runInNewContext(read("../js/library/catalog.js") + "\nAPP_NOTES");
  const config = runInNewContext(read("../os/js/config.js") + "\nwindow.PORTFOLIO", { window: {} });
  for (const [id, category] of [["tea-catechins", "lc"], ["coffee-aroma", "gc"], ["beer-uv-vis", "spec"]]) {
    const matches = shelf.filter(n => n.id === id);
    assert.equal(matches.length, 1);
    const [n] = matches;
    const app = config.apps.find(a => a.id === id);
    assert.equal(n.shelf, category);
    assert.equal(n.url, "notes/" + id + "/index.html");
    assert.equal(app.group, "appnotes");
    assert.equal(app.run, "../" + n.url);
    assert.equal(app.title, n.title);
    const html = read("../" + n.url);
    assert.ok(html.includes(n.sources[0]));
    assert.equal((html.match(/<section data-label=/g) || []).length, 4);
    assert.ok(html.includes('rel="canonical" href="' + app.url + '"'));
    assert.ok(read("../projects/index.html").includes(app.url));
    assert.ok(read("../sitemap.xml").includes(app.url));
    for (const asset of [app.icon, ...app.shots.map(([src]) => src)]) {
      assert.ok(existsSync(new URL("../os/" + asset, import.meta.url)), asset);
    }
  }
});
