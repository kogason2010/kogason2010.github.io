import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const shelf = runInNewContext(read("js/library/catalog.js") + "\nAPP_NOTES");
const config = runInNewContext(read("os/js/config.js") + "\nwindow.PORTFOLIO", { window: {} });
const manifest = JSON.parse(read("os/apps/manifest.json"));

for (const [id, category] of [["tea-catechins", "lc"], ["coffee-aroma", "gc"], ["beer-uv-vis", "spec"]]) {
  test(id + " has one shelf entry, source repo, desktop app and bundled site", () => {
    const matches = shelf.filter(n => n.id === id);
    const apps = config.apps.filter(a => a.id === id || a.repo === "kogason2010/" + id);
    assert.equal(matches.length, 1);
    assert.equal(apps.length, 1);
    const [n] = matches, [app] = apps;
    const folder = "os/apps/" + id + "/";
    assert.equal(n.shelf, category);
    assert.equal(n.url, folder + "index.html");
    assert.equal(n.repo, "kogason2010/" + id);
    assert.equal(app.type, "github");
    assert.equal(app.repo, n.repo);
    assert.equal(app.group, "appnotes");
    assert.equal(app.bundle, true);
    assert.equal(app.title, n.title);
    assert.equal(app.url, "https://kogason2010.github.io/" + folder);
    const html = read(n.url);
    assert.ok(html.includes(n.sources[0]));
    assert.ok(html.includes('rel="canonical" href="' + app.url + '"'));
    assert.ok(read("projects/index.html").includes(app.url));
    assert.ok(read("projects/index.html").includes("https://github.com/" + n.repo));
    assert.ok(read("sitemap.xml").includes(app.url));
    assert.ok(read("os/index.html").includes('href="apps/' + id + '/"'));
    for (const asset of [app.icon, ...app.shots.map(([src]) => src)]) assert.ok(read("os/" + asset).length);
    for (const [, src] of html.matchAll(/<(?:script|img|link (?!rel="canonical"))[^>]*?(?:src|href)="([^"]+)"/g)) {
      assert.doesNotMatch(src, /^(?:https?:|\/|\.\.)/);
      assert.ok(read(folder + src).length);
    }
    const files = readdirSync(new URL("../" + folder, import.meta.url), { recursive: true, withFileTypes: true });
    assert.equal(files.filter(f => f.isFile()).length, manifest[id].files);
  });

  test(id + " retains old bookmarks with a direct fallback link", () => {
    const old = read("notes/" + id + "/index.html");
    const target = "../../os/apps/" + id + "/index.html";
    assert.ok(old.includes('content="0; url=' + target + '"'));
    assert.ok(old.includes('<a href="' + target + '"'));
  });
}
