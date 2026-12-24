// Run with node --test tests/entrance.test.mjs. No browser or packages required.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const run = (path, context) => vm.runInContext(read(path), context, { filename: path });
const emptyControl = { addEventListener() {} };
const scripts = Array.from(read("index.html").matchAll(/<script\b([^>]*?)src="([^"]+)"/g));

test("entry and rooms use existing, distinct scripts with compatible globals", () => {
  const context = vm.createContext({});
  run("js/core/room-assets.js", context);
  const rooms = vm.runInContext("ROOM_SCRIPTS", context);
  const eager = scripts.map(([, flags, path]) => {
    assert.match(flags, /\bdefer\b/, path);
    return path;
  });
  const lazy = new Set(Object.values(rooms).flat(2));
  assert.equal(new Set(eager).size, eager.length);
  for (const path of eager) assert.ok(!lazy.has(path), path);
  assert.ok(eager.includes("js/library/catalog.js"));
  assert.ok(lazy.has("js/campus/plants.js"));
  assert.ok(lazy.has("instruments/nca-uhplc/model.js"));
  const paths = [...eager, ...lazy].filter(p => !p.startsWith("https://"));
  new vm.Script(paths.map(read).join("\n"));
});

test("a shared asset loads once and a failed prerequisite can be retried", async () => {
  const counts = new Map();
  const fail = "instruments/nca-hplc-modules/nexera-modules.js";
  const next = "instruments/nca-hplc-modules/model.js";
  const document = {
    createElement: () => ({ remove() {} }),
    head: { appendChild(s) {
      counts.set(s.src, (counts.get(s.src) || 0) + 1);
      queueMicrotask(s.src === fail && counts.get(s.src) === 1 ? s.onerror : s.onload);
    } },
  };
  const ctx = vm.createContext({ document });
  run("js/core/room-assets.js", ctx);
  await ctx.loadRoomScripts("library");
  assert.ok(!counts.has("js/campus/plants.js"));
  await ctx.loadRoomScripts("campus");
  assert.equal(counts.get("js/campus/bots.js"), 1);
  await assert.rejects(ctx.loadRoomScripts("chem"), /Could not load/);
  assert.ok(!counts.has(next));
  await ctx.loadRoomScripts("chem");
  assert.equal(counts.get(fail), 2);
  assert.equal(counts.get(next), 1);
  assert.equal(counts.get("js/chemistry/assembly.js"), 1);
  assert.equal(counts.get("instruments/nca-uhplc/model.js"), 1);
});

test("a stalled room releases navigation and a late response cannot move the visitor", async () => {
  const pending = [], status = {};
  let timer, moved = 0, canceled = 0;
  const ctx = vm.createContext({
    document: {
      getElementById: () => status, createElement: () => ({}),
      head: { appendChild(s) { pending.push(s.onload); } },
    },
    PLACES: { library: { title: "Library" } }, TOUR: { on: false },
    setTimeout(fn, ms) { if (ms === 20000) timer = fn; },
    clearTimeout() {}, cancelTravel() { canceled++; }, worldBusy: false,
    console: { error() {} },
  });
  run("js/core/room-assets.js", ctx);
  const visit = () => ctx.prepareRoom("library", () => { moved++; });
  assert.equal(visit(), false);
  assert.ok(ctx.worldBusy);
  timer();
  await new Promise(setImmediate);
  assert.ok(!ctx.worldBusy);
  assert.equal(canceled, 1);
  assert.match(status.textContent, /try again/);
  const arrive = async () => { pending.splice(0).forEach(finish => finish()); await new Promise(setImmediate); };
  await arrive();
  assert.equal(moved, 0);
  visit();
  await new Promise(setImmediate);
  await arrive();   // (the library's scripts come in two lots, the second once the first is in)
  assert.equal(moved, 1);
  assert.ok(status.hidden);
});

test("preview follows the workstation model without changing its state", () => {
  const ctx = vm.createContext({});
  vm.runInContext(read("js/chemistry/lc.js").split("/* ---------- drawing:")[0], ctx);
  vm.runInContext(read("js/ui/quick-run.js").split("(function () {")[0], ctx);
  const before = vm.runInContext("JSON.stringify(lc)", ctx);
  for (const [T, score] of [[35, "1.67"], [40, "0.14"], [45, "1.85"]]) {
    const { asp, ben, rs } = ctx.trialPrediction(T);
    assert.equal(rs.toFixed(2), score);
    assert.equal(asp.tR < ben.tR, T >= 40);
  }
  for (let t = 30; t <= 50; t++) {
    const { run, asp, ben, rs } = ctx.trialPrediction(t);
    const order = run.peaks.slice().sort((a, b) => a.tR - b.tR);
    const gaps = order.slice(1).map((p, i) => ctx.lcResolution(order[i], p));
    assert.equal(rs, Math.min(...gaps));
    for (const p of [asp, ben]) {
      assert.ok(p.tR - 5 * p.sig >= 5.2 && p.tR + 5 * p.sig <= 6);
      assert.ok(ctx.lcSignal(run, p.tR) < 1.3);
    }
    assert.ok(order[2].tR + 6 * order[2].sig < 5.2);
    assert.doesNotMatch(ctx.trialTrace(x => ctx.lcSignal(run, x)), /Infinity|NaN/);
  }
  assert.equal(vm.runInContext("JSON.stringify(lc)", ctx), before);
});

test("the full 40 °C run preserves both components and the combined apex", () => {
  const ctx = vm.createContext({});
  vm.runInContext(read("js/chemistry/lc.js").split("/* ---------- drawing:")[0], ctx);
  const run = vm.runInContext('lcPredict({ sample: "drink", ...LC_SAMPLES.drink.ref })', ctx);
  const { points, ymax } = ctx.lcTrace(run);
  const max = Math.max(...points.map(point => point.y));
  const oldCeiling = 1.15 * Math.max(...run.peaks.map(p => p.height));
  assert.ok(max > oldCeiling && max < ymax);
  assert.ok(run.peaks.every(p => points.some(point => point.t === p.tR)));
  assert.equal(points[0].t, 0);
  assert.equal(points.at(-1).t, run.W);
  assert.ok(points.every(({ t }, i) => i === 0 || t > points[i - 1].t));
  const markup = {};
  ctx.lcAppOpen = true;
  ctx.$l = () => markup;
  ctx.completed = run;
  const source = read("js/chemistry/lc.js");
  vm.runInContext(source.slice(source.indexOf("function lcResults()"), source.indexOf("function lcSetSample(")), ctx);
  vm.runInContext("lc.last = completed; lcResults()", ctx);
  assert.match(markup.innerHTML, /5\.565 min/);
  assert.match(markup.innerHTML, /5\.570 min/);
  assert.equal(markup.innerHTML.match(/Rs 0\.14/g).length, 2);
});

test("catalogue search handles names, notation, note numbers and short shelf codes", () => {
  const ctx = vm.createContext({
    SECTIONS: {}, sheetBody: emptyControl,
    document: { ...emptyControl, getElementById: () => emptyControl, querySelectorAll: () => [] },
  });
  run("js/library/catalog.js", ctx);
  run("js/library/reader.js", ctx);
  const html = ctx.SECTIONS.libCatalog.html;
  const cards = Array.from(html.matchAll(/data-search="([^"]+)"[\s\S]*?data-note="([^"]+)"/g));
  const find = q => cards.filter(([, text]) => ctx.matchesNote(text, q)).map(([, , id]) => id);
  assert.equal(cards.length, vm.runInContext("APP_NOTES.length", ctx));
  assert.deepEqual(find("tea L583A"), ["tea-catechins"]);
  assert.deepEqual(find("GCMS coffee"), ["coffee-aroma"]);
  assert.deepEqual(find("beer UV–Vis"), ["beer-uv-vis"]);
  assert.deepEqual(find("IC lithium"), ["lithium-carbonate-ic"]);
  assert.deepEqual(find("imaginary compound"), []);
});

test("a link to a place waits for every deferred script before it sets off", () => {
  // main.js is the last deferred script; on a slow line a frame can be drawn before it arrives
  const later = {}, frames = [], trips = [];
  const ctx = vm.createContext({
    URL, URLSearchParams, location: { search: "?go=campus", hash: "", href: "https://example.test/?go=campus" },
    document: { title: "Lab", documentElement: { classList: { contains: () => false } }, addEventListener: (type, fn) => { later[type] = fn; } },
    PLACE_LIST: [{ id: "campus", name: "Campus" }], spaceUnlocked: false, TOUR: { on: false }, travel: null,
    requestAnimationFrame: fn => frames.push(fn), setInterval() {}, travelTo: place => trips.push(place),
  });
  run("js/ui/links.js", ctx);
  frames.splice(0).forEach(fn => fn());
  assert.deepEqual(trips, []);
  later.DOMContentLoaded();
  frames.splice(0).forEach(fn => fn());
  assert.deepEqual(trips, ["campus"]);
});

test("a picked resolution is measured across the shorter side and never exceeds the screen", () => {
  const src = read("js/core/scene.js"), part = src.slice(src.indexOf("let RESOLUTION = "), src.indexOf("// The campus has a finish of its own"));
  const ratio = (saved, w, h, dpr, max = 1.5) => {
    const ctx = vm.createContext({ stored: () => saved, stage: { clientWidth: w, clientHeight: h }, window: { devicePixelRatio: dpr } });
    vm.runInContext(part, ctx);
    return ctx.pixelRatioFor(max);
  };
  assert.equal(ratio(null, 1920, 1080, 2), 1.5);
  assert.equal(ratio("full", 1920, 1080, 2), 2);
  assert.equal(ratio("720", 1920, 1080, 1) * 1080, 720);
  assert.equal(Math.round(ratio("720", 390, 844, 3) * 390), 720);
  assert.equal(ratio("2160", 1280, 720, 1), 1);
  assert.equal(ratio("nonsense", 1920, 1080, 1), 1);
});
