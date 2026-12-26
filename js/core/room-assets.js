/* Room-specific scripts use the same classic-script globals as the lab. Each stage can load
   in parallel. A dependent stage only starts once its prerequisites have succeeded. */
"use strict";

const ROOM_SCRIPTS = {
  // (from the campus, whose scripts it needs too: js/space/space.js)
  space: [
    ["js/library/kit.js", "js/space/orbit.js"],
    ["js/space/sky.js"],
    ["js/space/earth.js", "js/space/finish.js"],
    ["js/space/light.js"],
    ["js/space/station.js", "js/space/gates.js", "js/space/rocks.js"],
    ["js/space/aboard.js"],
  ],
  // (the inside of the station, the first time you go aboard: js/space/aboard.js)
  station: [
    ["js/space/cabin.js"],
    ["js/space/inside.js", "js/space/windows.js", "js/space/exhibits.js", "js/space/living.js", "js/space/play.js", "js/space/doors.js"],
  ],
  campus: [
    [
      "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/objects/Sky.js",
      "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/objects/Water.js",
      "js/campus/cull.js",
      "js/campus/sky.js",
      "js/campus/ground.js",
      "js/campus/water.js",
      "js/campus/plaza.js",
      "js/campus/stone.js",
      "js/campus/buildings.js",
      "js/campus/masonry.js",
      "js/campus/library-front.js",
      "js/campus/nca-front.js",
      "js/campus/math-front.js",
      "js/campus/lab-front.js",
      "js/campus/sculpt.js",
      "js/campus/fountain.js",
      "js/campus/helix.js",
      "js/campus/cafe.js",
      "js/campus/coachwork.js",
      "js/campus/cars.js",
      "js/campus/park.js",
      "js/campus/robot.js",
      "js/campus/bots.js",
      "js/campus/plants.js",
      "js/campus/lamps.js",
      "js/campus/grass.js",
      "js/campus/finish.js",
      "js/campus/life.js",
      "js/campus/gameplay.js",
    ],
  ],
  chem: [
    [
      "js/chemistry/instruments.js",
      "instruments/nca-uhplc/model.js",
      "instruments/nca-lc-pc/model.js",
      "instruments/nca-integrated-lc/model.js",
      "instruments/nca-lcms/model.js",
      "instruments/nca-solvent-cabinet/model.js",
      "instruments/nca-columns/model.js",
      "instruments/nca-prep-lc/model.js",
      "instruments/nca-sample-prep/model.js",
      "instruments/nca-hplc-modules/nexera-modules.js",
      "instruments/nca-robot-arm/model.js",
      "js/chemistry/content.js",
    ],
    [
      "instruments/nca-hplc-modules/model.js",
      "js/campus/robot.js",
      "js/campus/bots.js",
      "js/library/kit.js",
    ],
    [
      "js/chemistry/assembly.js",
    ],
    [
      "js/chemistry/hall.js",
      "js/chemistry/column.js",
    ],
  ],
  library: [
    [
      "js/campus/robot.js",
      "js/campus/bots.js",
      "js/library/kit.js",
      "js/library/light.js",
    ],
    [
      "js/library/rotunda.js",
      "js/library/furniture.js",
      "js/library/finish.js",
      "js/library/life.js",
    ],
  ],
  math: [
    [
      "js/math/lattice.js",
      "js/math/light.js",
      "js/math/room.js",
      "js/math/sculptures.js",
    ],
    [
      "js/math/content.js",
    ],
  ],
};

const scriptLoads = new Map();
function loadRoomScript(src) {
  if (scriptLoads.has(src)) return scriptLoads.get(src);
  const script = document.createElement("script");
  const ready = new Promise((resolve, reject) => {
    script.onload = resolve;
    script.onerror = () => {
      scriptLoads.delete(src);
      script.remove();
      reject(new Error("Could not load " + src));
    };
  });
  scriptLoads.set(src, ready);
  script.src = src;
  document.head.appendChild(script);
  return ready;
}

async function loadRoomScripts(area) {
  for (const stage of ROOM_SCRIPTS[area]) await Promise.all(stage.map(loadRoomScript));
}

// Keep the current room intact until the next one is available. Retries reuse scripts
// that arrived successfully, including the robots shared by the campus and library.
const readyRooms = new Set();
function prepareRoom(area, resume) {
  if (readyRooms.has(area)) return true;
  worldBusy = true;
  const notice = document.getElementById("roomStatus");
  const name = area === "campus" ? "Campus" : PLACES[area].title;
  clearTimeout(prepareRoom.timer);
  notice.textContent = "Loading " + name + "…";
  notice.hidden = false;
  // Stop waiting on an unresponsive network. Keep in-flight scripts memoized so
  // a late response cannot redeclare a global or trigger navigation on its own.
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Loading " + name + " timed out")), 20000);
  });
  Promise.race([loadRoomScripts(area), timeout]).then(() => {
    clearTimeout(timer);
    readyRooms.add(area);
    worldBusy = false;
    notice.hidden = true;
    resume();
  }, err => {
    clearTimeout(timer);
    console.error(err);
    worldBusy = false;
    cancelTravel();
    if (TOUR.on) tourEnd();
    notice.textContent = name + " couldn’t load. Check your connection and try again.";
    prepareRoom.timer = setTimeout(() => { notice.hidden = true; }, 6000);
  });
  return false;
}
// Fetch a room's files before they're asked for, at the lowest priority. Not where the visitor is saving data, or on a slow line
function prefetchRoom(area) {
  const net = navigator.connection; if (readyRooms.has(area) || (net && (net.saveData || /2g|3g/.test(net.effectiveType || "")))) return;
  const files = ROOM_SCRIPTS[area].flat(); if (area === "campus") files.push(...["oak_leaves.png", "ash_leaves.png", "aspen_leaves.png", "aspen_gold_leaves.png", "pine_needles.png", "oak_bark_color.jpg", "oak_bark_normal.jpg", "birch_bark_color.jpg", "birch_bark_normal.jpg", "pine_bark_color.jpg", "pine_bark_normal.jpg"].map(f => "assets/trees/" + f));
  files.forEach(f => { if (scriptLoads.has(f)) return; const l = document.createElement("link"); l.rel = "prefetch"; l.href = f; if (f.endsWith(".js")) l.as = "script"; document.head.appendChild(l); });
}
