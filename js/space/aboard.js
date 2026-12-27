/* js/space/aboard.js — Going aboard KOGASON-1: the way in and out, floating about inside, the tags, and what they say.
   Fly into the lit hatch at the near end of the station, or press Go aboard (in the panel, or on the hatch itself), or pick the station in the Places menu. Inside, the robot is kept to a set of boxes
   that fill the hub, the hatches, the labs and the cupola, and the camera to slightly bigger ones. What there is to see is
   in js/space/inside.js and js/space/exhibits.js, fetched and built the first time.
   The facts, and where they were checked, are in the project's notes; each panel links to its source.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

/* ---------- what the tags say ---------- */
const stnNotes = (...shelves) => `<div class="lib-notes">${shelves.flatMap(s => notesOn(s)).map(noteCard).join("").replace(/<(\/?)h4/g, "<$1h3")}</div>`;   // (straight under the panel's own title here, so one level up)
const stnFact = (k, v, url, who) => `<div class="row"><span class="k">${k}</span><span class="v">${v} <a href="${url}" target="_blank" rel="noopener">${who}</a></span></div>`;
Object.assign(SECTIONS, {
  stn_about: { kicker: "KOGASON-1 · about", title: "A lab in orbit", get html() { return `
      <p>KOGASON-1 is made up, but it borrows from the real thing: racks on every wall, a cupola facing the Earth, and instruments that check the air and the water.</p>
      ${SECTIONS.about.html.replace(/ data-launch="[^"]*"/g, "").replace(/<p class="also">[^]*?<\/p>/, "")}`; } },
  stn_tools: { kicker: "KOGASON-1 · on the laptop", title: "HPLC Tools", get html() { return `<p>The sums an LC chemist does all day, in the browser. They work in any gravity.</p>${stnNotes("tools")}`; } },
  stn_toc: { kicker: "KOGASON-1 · water", title: "TOC analyzer", html: `
      <p>Water is heavy, so a station's crew drinks the same water again and again. One number says a lot about how clean it is: total organic carbon, the carbon in everything that isn't meant to be there.</p>
      ${stnFact("On the real station", "The space station has had a total organic carbon analyzer at work since November 2008, checking its recycled water.", "https://ntrs.nasa.gov/citations/20100015492", "NASA, 2010")}
      ${stnFact("How that one works", "It breaks the organics down to CO₂ with an electric current through the water, not a hot catalyst, and measures the CO₂ by infrared.", "https://spinoff.nasa.gov/node/10680", "NASA Spinoff")}` },
  stn_salad: { kicker: "KOGASON-1 · galley", title: "Lettuce", html: `
      <p>Something green to look after, and to eat. Plants use red and blue light most, so lamps for growing them often look pink.</p><p>Roots have no down to grow toward here. They follow water and air instead, so each plant sits in a small cloth pillow that holds both.</p>` },
  stn_hplc: { kicker: "KOGASON-1 · LC·MS lab", title: "HPLC", get html() { return `
      <p>High-performance liquid chromatography, on the same instrument as in the lab on the ground. Pressure does the work, so the column doesn't mind which way is up. Bubbles do matter: with no up, they don't rise out of the solvent.</p>${stnNotes("lc", "sfc")}`; } },
  stn_lcms: { kicker: "KOGASON-1 · LC·MS lab", title: "LC-MS", get html() { return `
      <p>Liquid chromatography takes a mixture apart, and mass spectrometry weighs each piece as it comes out. On the screen, one strand of DNA shows up many times over, once for each number of charges it carries. Working back from the spacing gives its mass.</p>
      ${stnFact("On a real asteroid", "NASA's team used liquid chromatography with mass spectrometry on samples from Bennu. They held 14 of the 20 amino acids life on Earth uses.", "https://doi.org/10.1038/s41550-024-02472-9", "Glavin and others, 2025")}${stnNotes("lcms")}`; } },
  stn_quad: { kicker: "KOGASON-1 · LC·MS lab", title: "Inside a quadrupole", html: `
      <p>Caffeine from coffee, theobromine from chocolate and biotin, a vitamin, are flying between four rods. Only one of them reaches the detector. Which one is up to you.</p><div data-work></div>
      <p>Each pair of rods has its own supply. Both carry a steady voltage and a much larger one that flips back and forth at radio frequency.</p>
      <div class="row"><span class="k">Gets through</span><span class="v">For any setting, ions near one mass-to-charge ratio wobble along a steady path to the detector.</span></div>
      <div class="row"><span class="k">Too light</span><span class="v">The radio-frequency field throws these about, wider each time, until they hit the gold rods.</span></div>
      <div class="row"><span class="k">Too heavy</span><span class="v">These are too slow to be pulled back, so the steady voltage drags them onto the steel rods.</span></div>
      <p>The paths are worked out from the real equation of motion (Mathieu's). The rods are drawn thin so you can see between them, and the ions are slowed down enormously.</p>
      <a class="cta" href="https://kogason2010.github.io/hplc-detectors/" target="_blank" rel="noopener">See more: Inside the HPLC Detector</a>` },
  stn_ic: { kicker: "KOGASON-1 · ion chromatography", title: "Nexera IC", get html() { return `
      <p>Ion chromatography separates charged things, such as the chloride, nitrate and sulfate in drinking water. Here the eluent comes in bags, because a half-empty bottle wouldn't keep its liquid at the bottom.</p>
      ${stnFact("On the real station", "Drinking water is recovered from the crew's urine and the damp in the cabin air. Samples have been flown home to NASA's Johnson Space Center, where ion chromatography was the method for fluoride and for inorganic anions and cations.", "https://ntrs.nasa.gov/citations/20110012745", "NASA, 2011")}${stnNotes("ic")}`; } },
  stn_gc: { kicker: "KOGASON-1 · GC and spectroscopy", title: "GC oven", get html() { return `
      <p>The column is a glass tube 30 m long and a quarter of a millimeter wide inside, wound into a coil you could hold in your hands. The oven warms it step by step, so each compound lets go in its turn.</p><div data-work></div><p>When each one comes out is worked out from how strongly a common column holds it as the oven warms, with rounded numbers. A minute of the run takes under a second.</p>
      ${stnFact("On the real station", "A GC-MS called S.A.M., from NASA's Jet Propulsion Laboratory, watched the space station's air from August 2019 to July 2021.", "https://ttu-ir.tdl.org/items/3f552151-e393-414b-acf9-e6877a33d6c8", "ICES")}${stnNotes("gc")}`; } },
  stn_spec: { kicker: "KOGASON-1 · GC and spectroscopy", title: "Spectrometer", get html() { return `
      <p>White light goes through a cell of something, then meets a grating, which sends each color off at its own angle. Whatever the liquid soaks up is missing from the rainbow. Try another liquid, or a stronger one.</p><div data-work></div>
      <p>Make it twice as strong and the absorbance doubles. That's the Beer–Lambert law, and it's how a color becomes a concentration. (Beer, the drink, is graded this way too, at 430 nm.)</p>
      ${stnFact("Where the peaks are", "Brilliant Blue FCF, the blue in sports drinks, soaks up orange and yellow light, and a red dye soaks up blue and green.", "https://www.shimadzu.com/an/uv/support/uv/ap/apl.html", "Shimadzu")}
      <p>The curves are drawn from where the peaks are known to be, not measured here. The angles are the real ones for 1200 lines a millimeter. This one spreads every color onto a row of sensors at once. The UV-1900i in the project below picks out one at a time.</p>${stnNotes("spec")}`; } },
  stn_suits: { kicker: "KOGASON-1 · by the hatch", title: "Spacesuits", html: `
      <p>Each one is a small spacecraft with legs. The pack on its back makes the air, the box on its chest works the controls, and the gold on the visor keeps out the Sun.</p>
      ${stnFact("The real one", "Inside NASA's suit it's pure oxygen at 29.6 kilopascals, under a third of the pressure at sea level. Any higher and it would be too stiff to bend. Crews breathe pure oxygen for a while first, to clear the nitrogen from their blood.", "https://www.nasa.gov/wp-content/uploads/2009/07/188963main_extravehicular_mobility_unit.pdf", "NASA")}` },
  stn_berth: { kicker: "KOGASON-1 · crew module", title: "Crew berth", html: `
      <p>K-1 is off shift. With no down there's no lying down, so a bed is a bag tied to the wall, to stop you drifting off in both senses.</p>
      ${stnFact("On the real station", "Sleep stations are about the size of a phone booth. Crews often wear earplugs and a sleep mask.", "https://www.asc-csa.gc.ca/eng/astronauts/living-in-space/sleeping-in-space.asp", "Canadian Space Agency")}
      ${stnFact("Early mornings", "The space station goes round 16 times a day, through 16 sunrises and 16 sunsets.", "https://www.nasa.gov/international-space-station/space-station-facts-and-figures/", "NASA")}` },
  stn_water: { kicker: "KOGASON-1 · loose", title: "A ball of water", get html() { return `
      <p>Water pulls itself into the smallest skin it can. On the ground, weight flattens it into puddles. Here nothing does, so it's a ball. Float into it and watch it wobble.</p>${SPACEFIN.ok ? "\n      <p>Look through it, too. It bends light like a lens, so the room behind it is upside down.</p>" : ""}
      ${stnFact("On the real station", "Astronaut Jessica Meir watched one float in the Kibo laboratory in February 2020.", "https://www.nasa.gov/image-article/flight-engineer-jessica-meir-observes-floating-sphere-of-water", "NASA")}`; } },
  stn_shelf: { kicker: "KOGASON-1 · GC and spectroscopy", title: "Experiments outside", html: `
      <p>Some things have to be tried in the open: in vacuum, in raw sunlight, in the cold on the night side. They go out by the small round door, and sit on the shelf beyond these windows.</p>
      ${stnFact("The real one", "Japan's Kibo laboratory has two windows in its end wall too.", "https://iss.jaxa.jp/en/about/kibo/jpm", "JAXA")}
      ${stnFact("And its shelf", "Its Exposed Facility holds up to 10 experiments at a time, passed out through an airlock.", "https://www.nasa.gov/international-space-station/kibo-laboratory-module/", "NASA")}` },
  stn_cupola: { kicker: "KOGASON-1 · hub", title: "The cupola", html: `
      <p>Seven windows, facing straight down. Sink into it (hold Shift, or Down) and wait: the Earth goes by underneath, day and night.</p>
      ${stnFact("The real one", "The space station's cupola has six side windows round a circular one 80 cm across. It was built in Italy for the European Space Agency and reached the station in 2010.", "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Node-3_Cupola/Cupola", "ESA")}` },
});

/* ---------- where you can go ---------- */
const ABD = { on: false, cool: 0, room: "home", seen: new Set(), swap: null, stage: 0, near: null, c: 0, boxes: null, cam: null, vis: "" };
const ABD_ROOMS = { hub: "The hub", home: "Crew module", lcms: "LC·MS lab", ic: "Ion chromatography", gc: "GC and spectroscopy", dock: "The hatch", cupola: "The cupola" };
// boxes, [least, most], for something kept `w` from the middle of a lab, `h` from a hatch's and `r` from the hub's
function abdBoxes(w, h, r, y, back, cup, end) {
  const out = [], box = (a, b) => out.push([new THREE.Vector3(...a), new THREE.Vector3(...b)]), lab = (d, s0, s1, k, ky) => { const [x, , z] = d; box([x ? Math.min(x * s0, x * s1) : -k, -ky, z ? Math.min(z * s0, z * s1) : -k], [x ? Math.max(x * s0, x * s1) : k, ky, z ? Math.max(z * s0, z * s1) : k]); };
  box([-r, -y, -r], [r, y, r]); STI.mods.forEach(m => { lab(m.dir, 2.40 + back, m.s1 - back, w, w); lab(m.dir, 1, 3.4, h, h); }); lab([0, 0, 1], 12, end || 16.2, h, h); box([-cup, -2.35, -cup], [cup, -0.5, cup]); box([-cup * 0.74, -3.05, -cup * 0.74], [cup * 0.74, -2, cup * 0.74]); return out;
}
const _aq = new THREE.Vector3(), _ab = new THREE.Vector3();
// the nearest place to p that's inside one of them
function abdKeep(p, boxes) { let best = 1e9; for (const [a, b] of boxes) { _aq.copy(p).clamp(a, b); const d = _aq.distanceToSquared(p); if (d < best) { best = d; _ab.copy(_aq); if (d === 0) return false; } } p.copy(_ab); return true; }
const abdIn = (p, boxes) => boxes.some(([a, b]) => p.x >= a.x - 1e-4 && p.x <= b.x + 1e-4 && p.y >= a.y - 1e-4 && p.y <= b.y + 1e-4 && p.z >= a.z - 1e-4 && p.z <= b.z + 1e-4);

/* ---------- in and out ---------- */
const abdStep = (n, f) => async at => { if (ABD.stage !== n) return; await f(at); ABD.stage = n + 1; };
const abdSteps = () => [
  ["Matching speeds", abdStep(0, () => loadRoomScripts("station")), 1],
  ["Pressurizing", abdStep(1, () => { buildInside(spaceWorld); ABD.boxes = abdBoxes(0.86, 0.40, 1.60, 0.84, 0.36, 0.60); ABD.cam = abdBoxes(1.06, 0.60, 1.95, 1.06, 0.16, 0.86, 14.74); abdRobot(); STI.tags.forEach(abdTag); }), 3],
  ["Opening the hatch", at => { if (ABD.stage < 2) return; enterCabin(); return warmUp(at); }, 3],
];
function goAboard() {
  if (!spaceOn || worldBusy || ABD.on) return; worldBusy = true;
  fade(true, 380, async () => {
    if (ABD.stage < 2) await runWithLoader("KOGASON-1", "Docking", abdSteps()); else enterCabin();
    if (!ABD.on) { cancelTravel(); worldBusy = false; ABD.cool = 6; fade(false, 500); toast("The hatch won't open. Check your connection and try again"); return; }
    chaseCabin(0, true); fade(false, 700, () => { worldBusy = false; toast("Welcome aboard. Float up to anything with a tag, and mind the ball of water"); }, "#000000");
  }, "#000000");
}
// the robot's own paint, lit by the cabin: swapped with the one that's lit by the Sun
function abdRobot() { const own = new Map(); ABD.swap = []; SPX.bot.traverse(o => { if (!o.isMesh || !o.material || !o.material.isMeshStandardMaterial) return; const m = o.material; if (!own.has(m)) { const q = new THREE.MeshStandardMaterial({ color: m.color, roughness: m.roughness, metalness: m.metalness, map: m.map, emissive: m.emissive, transparent: m.transparent, opacity: m.opacity, side: m.side }); own.set(m, cabLit(q, { key: "copy" })); } ABD.swap.push([o, m, own.get(m)]); }); }
const ABD_OUT = () => [SPX.trail, SPGATE.beads, SPX.walker && SPX.walker.root].filter(Boolean);
const abdFov = () => innerWidth < innerHeight ? 84 : 68;   // (a tall screen sees more of the walls beside you with a wider lens)
function enterCabin() {
  ABD.on = true; ABD.under = 0; ABD.vis = null; STI.g.visible = true; STN.body.visible = STN.nose.visible = false; STI.mods.forEach(m => { m.g.visible = true; }); STM.tunnel.visible = false; ABD.swap.forEach(([o, , q]) => { o.material = q; }); ABD_OUT().forEach(o => { o.visible = false; });
  Object.assign(ABD, { back: { dist: CAM.dist, pitch: CAM.pitch }, c: 0, glide: 1.5 }); SP.p.set(0, 0.02, 13.62).add(STN.at); SP.v.set(0, 0, 0); SP.h = Math.PI / 2; SP.w = SP.roll = SP.pitch = 0; CAM.yaw = 0; CAM.pitch = 0.16; CAM.dist = 2.2; CAM.idle = 9;
  camera.near = 0.03; camera.fov = abdFov(); camera.updateProjectionMatrix(); sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; hudEl.classList.add("aboard"); abdTags.hidden = false; hatchTag.hidden = true; for (const k in keys) keys[k] = false; ABD.clock = 0;
  document.getElementById("hudTitle").textContent = "KOGASON\u20111"; document.getElementById("hudEyebrow").textContent = "Aboard"; setHint(COARSE ? "Stick to float · hold Up or Down · tap a tag to open it" : "W A S D to float · Space up · Shift down · drag to look · E opens the nearest tag · bump into what's loose"); spaceBtnSync(); spaceHudSync(); CAB.dim = null; cabinLight(0); spaceLight(0, true); updateAboard(0, spaceTime); windowsLight(0, true); moveDoors(0, true); Object.assign(STI.dock, { k: 0, lock: 0, want: false }); stiDoorPut(STI.dock);   // (it opens once you can see it)
}
// out again. quick: something else is taking over (the campus, the lab), so just put things back
function leaveCabin(quick) {
  if (!ABD.on) return; ABD.on = false; ABD.shown = null; ABD.sk = 0; camera.clearViewOffset(); SPX.bot.visible = true; closeSheet(true); STI.g.visible = false; STN.body.visible = STN.nose.visible = true; STM.tunnel.visible = true; ABD.swap.forEach(([o, m]) => { o.material = m; }); ABD_OUT().forEach(o => { o.visible = true; }); SPX.bot.scale.setScalar(1); hatchPut(1);
  sun.shadow.autoUpdate = true; hudEl.classList.remove("aboard"); abdTags.hidden = true; CAM.dist = ABD.back.dist; CAM.pitch = ABD.back.pitch; CAM.yaw = 0; ABD.cool = 4; if (quick) return;
  camera.near = 0.1; camera.fov = 58; camera.updateProjectionMatrix(); SP.p.set(0, -6.5, 24).add(STN.at); SP.v.set(0, -0.4, 5); SP.h = Math.PI / 2; SP.w = SP.roll = SP.pitch = 0; SPX.trailPts.length = 0; setSpaceHud(true); spaceHudSync(); setHint(spaceHint()); spaceLight(0, true); chaseSpace(0, true);
}
function goOutside() { if (!ABD.on || worldBusy) return; worldBusy = true; fade(true, 340, () => { leaveCabin(); fade(false, 600, () => { worldBusy = false; }); }, "#000000"); }
function hatchPut(k) { const H = STN.hatch, x = k * k * (3 - 2 * k) * 0.80; H.L.position.x = -x; H.R.position.x = x; H.k = k; }
// flying into the hatch (js/space/space.js asks, each frame)
function dockCheck(dt) {
  ABD.cool -= dt; const D = STN.dock, x = SP.p.x - STN.at.x, y = SP.p.z - STN.at.z - D.z, z = D.y - (SP.p.y - STN.at.y), H = STN.hatch, up = SP.v.y;   // (the port's own metres: it opens along z, which is down)
  // its two halves part as you come up to it, and close behind you when you go
  { const far = Math.hypot(x, y, z - 15), open = z > 13.5 && far < 7.5 + Math.max(0, up) * 1.1, k = H.k; H.k = Math.max(0, Math.min(1, k + (open ? dt / 1.0 : -dt / 1.5))); if (H.k !== k) { if (k === 0) doorSound(true); if (k === 1) doorSound(false); hatchPut(H.k); } }
  // coming up from anywhere under it, you're drawn in to the middle, and the camera drops below to see the hatch (js/space/space.js)
  { const r = Math.hypot(x, y), S = THREE.MathUtils.smoothstep, near = ABD.cool <= 0 && z > 14 ? (1 - S(z, 20, 26)) * (z > 19.6 ? 1 - S(r, 3.6, 6.5) : 1 - S(r, 2.0, 3.2)) : 0; ABD.under = (ABD.under || 0) + (near - (ABD.under || 0)) * (1 - Math.exp(-dt * 2.6)); if (near > 0 && up > 0.3) { const k = 1 - Math.exp(-dt * 1.9 * near); SP.p.x -= x * k; SP.p.z -= y * k; SP.v.x *= 1 - k; SP.v.z *= 1 - k; } }
  if (ABD.cool <= 0 && !worldBusy && z > 14 && z < 17.2 && x * x + y * y < 1.3 && up > -0.6) goAboard(); }

// outside, a tag on the hatch says where it is and how far, and takes you in. Off the screen, it waits at the edge nearest to it
const hatchTag = document.createElement("button"), hatchAt = new THREE.Vector3(0, STN.dock.y - 15.6, STN.dock.z); let hatchT = 0;
hatchTag.type = "button"; hatchTag.id = "hatchTag"; hatchTag.className = "hot"; hatchTag.hidden = true; hatchTag.innerHTML = '<span class="lbl">Go aboard</span><small></small>'; document.getElementById("outTags").appendChild(hatchTag);
hatchTag.addEventListener("click", goAboard);
function hatchSee(dt) {
  const see = !worldBusy && !TOUR.on; if (hatchTag.hidden === see) hatchTag.hidden = !see; if (!see) return;
  const w = innerWidth, h = innerHeight; _q.copy(hatchAt).add(STN.at); const far = _q.distanceTo(SP.p); _q.project(camera); if (_q.z >= 1) { _q.x *= -1; _q.y *= -1; const k = 1.2 / Math.max(0.01, Math.abs(_q.x), Math.abs(_q.y)); _q.x *= k; _q.y *= k; }
  if ((hatchT -= dt) <= 0) { hatchT = 0.25; hatchTag.lastChild.textContent = ` · ${Math.round(far)} m`; ABD.hatch = { hw: hatchTag.offsetWidth / 2, hh: hatchTag.offsetHeight / 2, over: [hudEl, toolsEl, joyEl, boostEl, flyEl].map(e => e.getBoundingClientRect()).filter(r => r.width) }; }
  const T = ABD.hatch; if (!T) return; let x = Math.max(T.hw + 12, Math.min(w - T.hw - 12, (_q.x * 0.5 + 0.5) * w)), y = Math.max(72, Math.min(h - 80, (-_q.y * 0.5 + 0.5) * h - 26));
  T.over.forEach(r => { if (x + T.hw > r.left && x - T.hw < r.right && y + T.hh > r.top && y - T.hh < r.bottom) y = r.top < h / 2 ? r.bottom + T.hh + 8 : r.top - T.hh - 8; });
  const s = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`; if (s !== T.s) hatchTag.style.transform = T.s = s;
}

/* ---------- floating about ---------- */
let spaceTime = 0;
function updateAboard(dt, time) {
  spaceTime = time; const busy = !sheet.classList.contains("closed") || worldBusy; let thr = 0, str = 0, up = 0;
  if (!busy) { if (keys.KeyW || keys.ArrowUp) thr += 1; if (keys.KeyS || keys.ArrowDown) thr -= 1; if (keys.KeyA || keys.ArrowLeft) str += 1; if (keys.KeyD || keys.ArrowRight) str -= 1; if (joy.active) { thr = -joy.y; str = -joy.x; } up = (keys.Space || flyHeld ? 1 : 0) - (keys.ShiftLeft || keys.ShiftRight || keys.KeyC || boostHeld ? 1 : 0); }
  // just arrived: once the hatch is open the robot drifts in by itself, unless you take over
  if (ABD.glide > 0 && !busy) { if (thr || str || up) ABD.glide = 0; else if (stiDoorGap(STI.dock) > 0.42) { thr = 0.52; ABD.glide -= dt; } }
  SP.w += (str * 1.8 - SP.w) * Math.min(1, dt * 6); SP.h += SP.w * dt; _f.set(Math.cos(SP.h), 0, -Math.sin(SP.h)); _t.copy(_f).multiplyScalar(thr >= 0 ? thr * 3.0 : thr * 1.8); _t.y = up * 1.7; SP.v.lerp(_t, Math.min(1, dt * (thr || up ? 2.6 : 1.1))); SP.p.addScaledVector(SP.v, dt);
  const p = _q.copy(SP.p).sub(STN.at), r = Math.max(Math.abs(p.x), Math.abs(p.z)), alongX = Math.abs(p.x) > Math.abs(p.z), side = alongX ? "z" : "x", way = alongX ? SP.v.x : SP.v.z, hatch = Math.min(Math.abs(r - 2.4), Math.abs(p.z - 12.9));
  // a little help lining up with a hatch you're heading for, and with the cupola as you sink
  if (hatch < 1.3 && Math.abs(way) > 0.35) { const k = Math.exp(-dt * 3.4 * Math.min(1, Math.abs(way)) * (1.3 - hatch) / 1.3 * 1.6); p[side] *= k; p.y *= k; } if (r < 1.5 && (up < 0 || p.y < -1)) { const k = Math.exp(-dt * 3); p.x *= k; p.z *= k; }
  const was = _spu.copy(p); if (abdKeep(p, ABD.boxes)) { ["x", "y", "z"].forEach(a => { if (Math.abs(p[a] - was[a]) > 1e-5 && (p[a] - was[a]) * SP.v[a] < 0) { if (Math.abs(SP.v[a]) > 1.6) camShake = Math.max(camShake, 0.05); SP.v[a] *= -0.15; } }); }
  { _t.copy(SPX.bot.position).sub(STN.at); const d = dt > 0 && stiDoorStop(p, _t, 0.42, 0.34); if (d) { const v = SP.v.x * d.mod.dir[0] + SP.v.z * d.mod.dir[2]; SP.v.x -= v * 0.9 * d.mod.dir[0]; SP.v.z -= v * 0.9 * d.mod.dir[2]; } } SP.p.copy(p).add(STN.at);
  if (p.z > 14.3 && !worldBusy && dt > 0) { goOutside(); }
  // which room this is, and so which others can be seen from it
  const room = p.y < -1.15 ? "cupola" : p.z > 13.1 ? "dock" : r < 2.4 ? "hub" : (STI.mods.find(m => p.x * m.dir[0] + p.z * m.dir[2] > 2.3) || { id: "hub" }).id; ABD.room = room;

  SP.roll += (-SP.w * 0.22 - SP.roll) * Math.min(1, dt * 4); SP.pitch += (SP.v.y * 0.10 - SP.pitch) * Math.min(1, dt * 4); SPX.bot.position.copy(SP.p); SPX.bot.position.y += Math.sin(time * 1.3) * 0.018; SPX.bot.rotation.set(SP.roll + Math.sin(time * 0.7) * 0.03, SP.h, SP.pitch + Math.sin(time * 0.9) * 0.02, "YXZ"); SPX.bot.scale.setScalar(0.72); SPX.brush.rotation.y += dt * 6; SPX.turret.rotation.y += dt * 2;
  SPX.jet.visible = up > 0; SPX.jet.scale.set(0.5, 0.25 + 0.2 * Math.random(), 0.5); SPX.jet.material.opacity = 0.22; SPX.back.visible = thr > 0; SPX.back.scale.set(0.5, 0.3 + 0.2 * Math.random(), 0.5); SPX.back.material.opacity = 0.25 * Math.max(0, thr);

  // outside goes on as ever
  if (night !== SP.night) { SP.night = night; orbSwitch(night); toast(night ? "Lights down. Round to the night side" : "Lights up. Round to the morning side"); }
  orbMove(dt); SPU.uTime.value = time; spaceLight(dt); hemi.intensity = fill.intensity = 0; cabinLight(dt); SPX.tick.forEach(f => f(dt, time)); SPX.trail.visible = SPGATE.beads.visible = false; SPX.clear = 0; STI.tick.forEach(f => f(dt, time, room));
  sun.target.position.copy(STN.at); sun.position.copy(STN.at).addScaledVector(ORB.sun, 130); if ((ABD.shade = (ABD.shade || 0) - dt) <= 0) { ABD.shade = 0.5; sun.shadow.needsUpdate = true; }
  if (camera.fov !== abdFov()) { camera.fov = abdFov(); camera.updateProjectionMatrix(); }
  moveDoors(dt); chaseCabin(dt, false); abdSee(); windowsLight(dt); abdPlaceTags();
  spaceClock -= dt; if (spaceClock <= 0) { spaceClock = 0.5; const over = overName(ORB.lat, ORB.lon); hudAltEl.textContent = `${ORB.speed.toFixed(1)} km/s · ${Math.round(ORB.H * ORB.KM)} km up`; SP.over = over ? over[0].toUpperCase() + over.slice(1) : ""; spaceHudSync(); }
  adaptResolution();
}
// rooms you can't see into aren't drawn: from the hub, the labs whose doors aren't quite shut; from a lab, that one, and through its open door the hub and the one across it. The hull round them, and what hangs under the hub, aren't drawn at all from in here: you'd see nothing else from the cupola
function abdSee() {
  const c = _q.copy(camera.position).sub(STN.at), down = SP.p.y - STN.at.y < -1.6 && c.y < -1.3 && Math.max(Math.abs(c.x), Math.abs(c.z)) < 2.5, own = STI.mods.find(m => c.x * m.dir[0] + c.z * m.dir[2] > 2.36), out = own && own.door.k > 0, key = (own ? own.id : "") + (down ? "down" : "") + STI.mods.map(m => (m.door.k > 0 ? 1 : 0)).join(""); if (key === ABD.vis) return; ABD.vis = key;
  STI.mods.forEach(m => { const across = own && m.dir[0] === -own.dir[0] && m.dir[2] === -own.dir[2]; m.g.visible = !down && (own ? m === own || (out && across && m.door.k > 0) : m.door.k > 0); m.door.g.visible = !own || m === own || out; });
}
// the camera: close behind, never through a wall; over your shoulder, looking down, in the cupola
function chaseCabin(dt, snap) {
  const p = _spu.copy(SP.p).sub(STN.at), yaw = SP.h + CAM.yaw, cp = Math.cos(CAM.pitch), dist = Math.min(3.2, CAM.dist * 0.82), r = Math.max(Math.abs(p.x), Math.abs(p.z)), goal = THREE.MathUtils.smoothstep(-p.y, 0.75, 1.9) * (r < 1 ? 1 : 0); ABD.c += (goal - ABD.c) * (snap ? 1 : 1 - Math.exp(-dt * 3)); const c = ABD.c;
  const want = _q.set(-Math.cos(yaw) * cp * dist, Math.sin(CAM.pitch) * dist + 0.16, Math.sin(yaw) * cp * dist); want.lerp(_t.set(-Math.cos(yaw) * 0.42, 1.35, Math.sin(yaw) * 0.42), c).add(p); abdKeep(want, ABD.cam);
  let t = 1; for (; t > 0.12; t -= 0.07) if (abdIn(_aq.copy(p).lerp(want, t), ABD.cam)) { let ok = true; for (let s = 0.25; s < t && ok; s += 0.25) ok = abdIn(_ab.copy(p).lerp(want, s), ABD.cam); if (ok) break; } want.sub(p).multiplyScalar(t).add(p).add(STN.at);
  const look = _t.set(Math.cos(SP.h) * 1.3, 0.10, -Math.sin(SP.h) * 1.3).lerp(_aq.set(Math.cos(yaw) * 0.25, -1.4, -Math.sin(yaw) * 0.25), c).add(SP.p);
  camera.position.lerp(want, snap ? 1 : 1 - Math.exp(-dt * 6)); const at = _aq.copy(camera.position).sub(STN.at); if (abdKeep(at, ABD.cam)) camera.position.copy(at).add(STN.at); if (!snap && ABD.eye) { at.copy(camera.position).sub(STN.at); if (stiDoorStop(at, ABD.eye, 0.50, 0.13)) camera.position.copy(at).add(STN.at); } (ABD.eye = ABD.eye || new THREE.Vector3()).copy(camera.position).sub(STN.at); CAM.look.lerp(look, snap ? 1 : 1 - Math.exp(-dt * 7)); if (camShake > 0) { camShake -= dt; camera.position.y += (Math.random() - 0.5) * camShake * 0.1; } camera.lookAt(CAM.look);
  if (!CAM.drag) { CAM.idle += dt; if (CAM.idle > 1.4) CAM.yaw *= Math.exp(-dt * 1.6); }
  abdShow(dt, snap);
}
// with an exhibit's panel open the camera goes and stands in front of it, and the picture shifts so that the panel doesn't cover it. Dragging still looks round it a little
const _ap = new THREE.Vector3(), _al = new THREE.Vector3();
function abdShow(dt, snap) {
  const open = ABD.shown && !sheet.classList.contains("closed") && !worldBusy; ABD.sk = snap ? 0 : (ABD.sk || 0) + ((open ? 1 : 0) - (ABD.sk || 0)) * (1 - Math.exp(-dt * 3.2)); if (!open && ABD.sk < 0.004) { if (ABD.sk) { ABD.sk = 0; camera.clearViewOffset(); SPX.bot.visible = true; } ABD.shown = null; return; }
  if (ABD.shown.moves) ABD.shown.view.B.makeTranslation(ABD.shown.at.x, ABD.shown.at.y, ABD.shown.at.z);
  const v = ABD.shown.view, k = ABD.sk * ABD.sk * (3 - 2 * ABD.sk), w = innerWidth, h = innerHeight, low = HUD_SMALL.matches && w < h, side = low ? 0 : Math.min(ABD.sheet[0] + 24, w * 0.6), top = low ? 58 : 0, up = low ? Math.min(h * 0.62, ABD.sheet[1] + 14) : 0, wide = Math.tan(camera.fov * Math.PI / 360) * 2, far = Math.min(v.most || 2.15, Math.max(v.w / (wide * (w - side) / h), v.h / (wide * (h - up - top) / h)) * 1.26), a = CAM.yaw * 0.55;
  _ap.set(v.x + Math.sin(a) * far * 0.8, v.y + (CAM.pitch - 0.16) * 0.7, v.z + far * (0.55 + 0.45 * Math.cos(a))).applyMatrix4(v.B); abdKeep(_ap, ABD.cam); _ap.add(STN.at); _al.set(v.x, v.y, v.z).applyMatrix4(v.B).add(STN.at); camera.position.lerp(_ap, k); _al.lerp(CAM.look, 1 - k); camera.lookAt(_al); camera.setViewOffset(w, h, side / 2 * k, (up - top) / 2 * k, w, h);
  // the robot waits out of the picture
  SPX.bot.visible = k < 0.5;
}

/* ---------- the tags, and the panel ---------- */
const abdTags = document.getElementById("stnTags");
function abdTag(tag) { const b = document.createElement("button"); b.type = "button"; b.className = "hot"; b.hidden = true; const t = document.createElement("span"); t.className = "lbl"; t.textContent = tag.label; b.appendChild(t); b.addEventListener("click", () => abdOpen(tag)); abdTags.appendChild(b); tag.el = b; tag.w = tag.at.clone().add(STN.at); }
function abdOpen(tag) { if (worldBusy) return; ABD.seen.add(tag.key); tag.el.classList.add("seen"); for (const k in keys) keys[k] = false; openSection(tag.key, false); stiWork(tag.key); if (tag.view) { ABD.shown = tag; const r = sheet.getBoundingClientRect(); ABD.sheet = [r.width, r.height]; } spaceHudSync(); }
function abdPlaceTags() {
  const w = innerWidth, h = innerHeight, kept = []; let over = ABD.over; if (!over || (ABD.overT = (ABD.overT || 0) + 1) > 30) { ABD.overT = 0; over = ABD.over = [hudEl, toolsEl].map(e => e.getBoundingClientRect()).filter(r => r.width); } const open = !sheet.classList.contains("closed"); let best = null, bd = 1e9; const room = ABD.room === "cupola" || ABD.room === "dock" ? "" : ABD.room;
  STI.tags.forEach(tag => { if (tag.moves) tag.w.copy(tag.at).add(STN.at); tag.d = tag.w.distanceTo(SP.p); }); STI.tags.sort((a, b) => a.d - b.d).forEach(tag => { const d = tag.d, see = !open && !worldBusy && d < tag.near && (tag.room === room || (room === "hub" && d < 6.5 && !stiShut(tag.room))); if (see) _q.copy(tag.w).project(camera); const beside = d < 2.7, on = see && (beside || (_q.z < 1 && Math.abs(_q.x) < 0.97 && Math.abs(_q.y) < 0.95)); if (tag.el.hidden === on) tag.el.hidden = !on; if (!on) return; if (_q.z >= 1) { _q.x = _q.x > 0 ? -1 : 1; _q.y = 0.1; }   // (right beside you, or just behind: its tag waits at the edge of the screen)
    const m = (tag.hw || 50) + 10, x = Math.round(Math.max(m, Math.min(w - m, (_q.x * 0.5 + 0.5) * w))), y0 = Math.round(Math.max(90, Math.min(h - 110, (-_q.y * 0.5 + 0.5) * h))); tag.el.style.opacity = Math.min(1, (tag.near - d) * 0.8).toFixed(2); if (!tag.hw) { tag.hw = tag.el.offsetWidth / 2; tag.hh = tag.el.offsetHeight / 2; }
    // one that would land under the panel or the toolbar slides down clear of it; the nearest keep their names, and one that would land on another waits
    let y = y0; over.forEach(r => { if (x + tag.hw > r.left && x - tag.hw < r.right && y + tag.hh > r.top && y - tag.hh < r.bottom) y = Math.round(r.bottom + tag.hh + 8); }); const s = `translate(${x}px, ${y}px) translate(-50%, -50%)`; if (s !== tag.s) tag.el.style.transform = tag.s = s;
    const hit = kept.some(k => Math.abs(k.x - x) < k.hw + tag.hw + 4 && Math.abs(k.y - y) < k.hh + tag.hh + 3); if (hit !== tag.tucked) { tag.tucked = hit; tag.el.classList.toggle("tucked", hit); } if (hit) { tag.el.style.opacity = ""; return; } kept.push({ x, y, hw: tag.hw, hh: tag.hh });
    if (d < 3.4 && d < bd) { bd = d; best = tag; } });
  if (best !== ABD.near) { if (ABD.near) ABD.near.el.classList.remove("on"); if (best) best.el.classList.add("on"); ABD.near = best; }
}
window.addEventListener("keydown", e => { if (!ABD.on || worldBusy || e.repeat || (e.code !== "KeyE" && e.code !== "Enter") || !sheet.classList.contains("closed") || readerOpen || /^(BUTTON|A|INPUT)$/.test((e.target && e.target.tagName) || "")) return; if (ABD.near) { e.preventDefault(); abdOpen(ABD.near); } });
// Escape: the reader, then the panel, then out of the hatch, before it means leaving orbit (js/ui/labels.js asks)
function aboardEscape() { if (!ABD.on) return false; if (readerOpen) closeReader(); else if (!sheet.classList.contains("closed")) { closeSheet(); returnFocus(); } else goOutside(); return true; }
document.getElementById("goAboard").addEventListener("click", () => { if (ABD.on) goOutside(); else goAboard(); });
