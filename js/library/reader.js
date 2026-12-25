/* js/library/reader.js — Reading the app notes: each alcove's panel lists its notes, the central desk holds a searchable
   catalogue, and the reader shows a note's details beside the live site.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const libEsc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const libSearchText = s => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const shelfLabels = { lc: "LC", lcms: "LC-MS", ic: "IC", sfc: "SFC", gc: "GC", spec: "Spectroscopy", tools: "Tools" };
function noteCard(n) {
  const shelf = LIB_SHELVES.find(s => s.id === n.shelf);
  const terms = [n.title, n.subtitle, n.summary, shelf?.name, shelfLabels[n.shelf], ...n.sources].join(" ");
  return `<article class="lib-note" style="--cover:${n.cover}" data-shelf="${libEsc(n.shelf)}" data-search="${libEsc(libSearchText(terms))}">
    <i aria-hidden="true"></i><div><h4>${libEsc(n.title)}</h4><p class="lib-sub">${libEsc(n.subtitle)}</p><p>${libEsc(n.summary)}</p>
    ${n.sources.length ? `<p class="lib-src">${n.sources.map(libEsc).join(" · ")}</p>` : ""}
    <button class="btn primary" type="button" data-note="${libEsc(n.id)}" aria-label="Read ${libEsc(n.title)}">Read</button></div></article>`;
}
LIB_SHELVES.forEach(s => {
  const notes = notesOn(s.id);
  SECTIONS["lib_" + s.id] = {
    kicker: "Library · " + s.name.toLowerCase(), title: s.name,
    html: notes.length ? `<p>${notes.length === 1 ? "One project" : notes.length + " projects"} on this shelf.</p><div class="lib-notes">${notes.map(noteCard).join("")}</div>`
      : `<p>Nothing on this shelf yet. New projects will appear on the table in front of the alcove.</p>`,
  };
});
const libraryFilters = [{ id: "", name: "All" }, ...LIB_SHELVES.filter(s => notesOn(s.id).length)];
SECTIONS.libCatalog = {
  kicker: "Library · app notes and tools", title: "Browse the library",
  html: `<div class="lib-filters">
    <label class="lib-search"><span>Search the library</span><input id="libSearch" type="search" placeholder="Title, technique or note number" autocomplete="off"></label>
    <div class="lib-chips" role="group" aria-label="Filter by shelf">${libraryFilters.map(s =>
      `<button type="button" data-filter="${libEsc(s.id)}" aria-pressed="${!s.id}">${libEsc(shelfLabels[s.id] || s.name)}</button>`).join("")}</div>
    <div class="lib-count"><span id="libCount" role="status">${APP_NOTES.length} projects</span>
      <button type="button" id="libClear" hidden>Clear filters</button></div>
    </div>
    ${LIB_SHELVES.map(s => { const n = notesOn(s.id); return n.length ? `<h3 class="lib-shelf">${libEsc(s.name)}</h3><div class="lib-notes">${n.map(noteCard).join("")}</div>` : ""; }).join("")}
    <p class="lib-empty" id="libEmpty" hidden>Try another term or clear the filters to see every project.</p>`,
};

function matchesNote(text, query) {
  const q = libSearchText(query);
  if (!q) return true;
  // Match GC–MS, GC/MS and GCMS alike. Short shelf names such as IC must stand alone.
  return q.split(" ").every(t => t.length <= 2 ? text.split(" ").includes(t) :
    text.includes(t) || text.replaceAll(" ", "").includes(t));
}
function filterLibrary() {
  const input = document.getElementById("libSearch");
  const filter = sheetBody.querySelector('[data-filter][aria-pressed="true"]').dataset.filter;
  let count = 0;
  sheetBody.querySelectorAll(".lib-note").forEach(card => {
    card.hidden = !!(filter && card.dataset.shelf !== filter) || !matchesNote(card.dataset.search, input.value);
    if (!card.hidden) count++;
  });
  sheetBody.querySelectorAll(".lib-shelf").forEach(h => {
    const list = h.nextElementSibling;
    h.hidden = list.hidden = !list.querySelector(".lib-note:not([hidden])");
  });
  document.getElementById("libCount").textContent = count + (count === 1 ? " project" : " projects");
  document.getElementById("libEmpty").hidden = count > 0;
  document.getElementById("libClear").hidden = !filter && !input.value;
}
sheetBody.addEventListener("input", e => { if (e.target.id === "libSearch") filterLibrary(); });
sheetBody.addEventListener("click", e => {
  const filter = e.target.closest("[data-filter], #libClear");
  if (!filter) return;
  if (filter.id === "libClear") {
    const input = document.getElementById("libSearch");
    input.value = "";
    input.focus({ preventScroll: true });
  }
  sheetBody.querySelectorAll("[data-filter]").forEach(b => {
    b.setAttribute("aria-pressed", b.dataset.filter === (filter.dataset.filter || ""));
  });
  filterLibrary();
});

const catalogBtn = document.getElementById("catalogBtn");
function openCatalog() {
  if (worldOn || worldBusy || travel || lvl || deskOpen || readerOpen || pMode || TOUR.on ||
      document.querySelector("dialog[open]")) return false;
  setPlacesOpen(false);
  catalogBtn.focus({ preventScroll: true });
  openSection("libCatalog", false);
  return true;
}
catalogBtn.addEventListener("click", openCatalog);
document.addEventListener("keydown", e => {
  if (e.key !== "/" || e.ctrlKey || e.altKey || e.metaKey || e.target.isContentEditable ||
      e.target.closest("input, textarea, select") || !sheet.classList.contains("closed")) return;
  if (openCatalog()) e.preventDefault();
});
sheetBody.addEventListener("click", e => { const b = e.target.closest("[data-note]"); if (b) openReader(b.dataset.note); });

// the reader: details on the left, the site itself on the right
let readerOpen = false;
let readerOpener;
const readerEl = document.getElementById("libReader");
const readerBackground = document.querySelectorAll(".lab-top, .lab-main, #sheet");
function openReader(id) {
  const n = APP_NOTES.find(x => x.id === id); if (!n) return;
  const shelf = LIB_SHELVES.find(s => s.id === n.shelf);
  document.getElementById("libReaderTitle").textContent = n.title;
  document.getElementById("libReaderMeta").innerHTML = [shelf ? shelf.name : "", ...n.sources.slice(0, 2)].filter(Boolean).map(x => `<span>${libEsc(x)}</span>`).join("");
  document.getElementById("libReaderOpen").href = n.url;
  document.getElementById("libReaderCard").innerHTML = `<i class="lib-cover" style="--cover:${n.cover}"><b>${libEsc(n.title)}</b></i>
    <h3>${libEsc(n.subtitle)}</h3><p>${libEsc(n.summary)}</p>
    ${n.sources.length ? `<h4>Based on</h4><ul>${n.sources.map(s => `<li>${libEsc(s)}</li>`).join("")}</ul>` : ""}
    ${n.repo ? `<a class="btn" href="https://github.com/${libEsc(n.repo)}" target="_blank" rel="noopener">View source on GitHub ↗</a>` : ""}
    <a class="btn primary" href="${libEsc(n.url)}" target="_blank" rel="noopener">Open the site</a>`;
  document.getElementById("libReaderClose").textContent = spaceOn ? "← Back to the station" : "← Back to the library";
  readerOpener = document.activeElement;
  const fr = document.getElementById("libReaderFrame"); if (fr.dataset.src !== n.url) { fr.src = n.url; fr.dataset.src = n.url; }
  readerEl.hidden = false; readerOpen = true; document.body.classList.add("os-mode");
  readerBackground.forEach(el => { el.inert = true; });
  requestAnimationFrame(() => readerEl.classList.add("show"));
  document.getElementById("libReaderClose").focus({ preventScroll: true });
}
function closeReader() {
  if (!readerOpen) return;
  readerOpen = false; readerEl.classList.remove("show"); document.body.classList.remove("os-mode");
  readerBackground.forEach(el => { el.inert = el === sheet && sheet.classList.contains("closed"); });
  if (readerOpener?.isConnected) readerOpener.focus({ preventScroll: true });
  readerOpener = null;
  setTimeout(() => { if (!readerOpen) readerEl.hidden = true; }, reduce ? 0 : 250);
}
document.getElementById("libReaderClose").addEventListener("click", closeReader);
