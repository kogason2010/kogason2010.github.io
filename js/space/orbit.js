/* js/space/orbit.js — Where everything is. The robot and the station go round the Earth together, so in this scene they stay
   put, with the Earth always below, and it's the ground, the Sun, the Moon and the stars that turn. One unit is one metre
   near the station. For the Earth it's 6.371 km: the planet is a ball 1,000 units in radius, 85 units down, which looks
   exactly as the real one does from 542 km up.
   The Sun and the Moon are where they really are today, so the Moon shows today's phase. The orbit is tilted 51.6°, as the
   International Space Station's is, and takes the 95 minutes it really would, played ten times as fast.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const ORB = {
  R: 1000, H: 85, KM: 6.371, tilt: 51.6 * Math.PI / 180, fast: 10,
  u: 0, node: 0, spin: 0,           // how far round the orbit; which way the orbit's plane is turned; how far the Earth has turned
  sunI: new THREE.Vector3(), moonI: new THREE.Vector3(),   // among the stars
  sun: new THREE.Vector3(0.6, 0.6, 0.5), moon: new THREE.Vector3(),   // as seen from here
  toSky: new THREE.Matrix3(), toGround: new THREE.Matrix3(),          // from this scene's directions to the stars', and to the ground's
  lat: 0, lon: 0, day: 1, lit: 1, skip: 0,
};
ORB.period = 2 * Math.PI * Math.sqrt(Math.pow((ORB.R + ORB.H) * ORB.KM, 3) / 398600.4);   // seconds (Kepler's third law)
ORB.speed = Math.sqrt(398600.4 / ((ORB.R + ORB.H) * ORB.KM));                            // km/s
const _ob = { r: new THREE.Vector3(), v: new THREE.Vector3(), h: new THREE.Vector3() }, _RAD = Math.PI / 180;
const orbAim = (ra, dec, out) => out.set(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec));   // x to the March equinox, z to the north pole
// the Sun's and the Moon's places among the stars on a date (good to a small fraction of a degree, and about a degree)
function orbAlmanac(date) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545, tip = 23.439 * _RAD, onSky = (lon, lat, out) => out.set(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon) * Math.cos(tip) - Math.sin(lat) * Math.sin(tip), Math.cos(lat) * Math.sin(lon) * Math.sin(tip) + Math.sin(lat) * Math.cos(tip));
  const g = (357.529 + 0.98560028 * d) * _RAD; onSky((280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * _RAD, 0, ORB.sunI);
  const M = (134.963 + 13.064993 * d) * _RAD, F = (93.272 + 13.229350 * d) * _RAD, D = (297.850 + 12.190749 * d) * _RAD;
  onSky((218.316 + 13.176396 * d + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D) - 0.186 * Math.sin(g)) * _RAD, 5.128 * Math.sin(F) * _RAD, ORB.moonI);
}
// set out over Florida, heading up the coast, with the Sun behind you to the right. Evening comes over the Atlantic, and the lights of Europe
function orbStart(date) {
  orbAlmanac(date || new Date()); ORB.u = Math.asin(Math.sin(27 * _RAD) / Math.sin(ORB.tilt)); let best = -9; const want = new THREE.Vector3(0.62, 0.60, 0.50).normalize();
  for (let k = 0; k < 360; k++) { ORB.node = k * _RAD; orbTurn(); const f = ORB.sun.dot(want); if (f > best) { best = f; ORB.first = ORB.node; } }
  ORB.node = ORB.first; ORB.spin = 0; orbTurn(); ORB.spin = (ORB.lon + 82.5) * _RAD; ORB.skip = 0; orbTurn();
}
function orbTurn() {
  const { r, v, h } = _ob, cu = Math.cos(ORB.u), su = Math.sin(ORB.u), ci = Math.cos(ORB.tilt), si = Math.sin(ORB.tilt), cn = Math.cos(ORB.node), sn = Math.sin(ORB.node);
  r.set(cn * cu - sn * su * ci, sn * cu + cn * su * ci, su * si); v.set(-cn * su - sn * cu * ci, -sn * su + cn * cu * ci, cu * si); h.crossVectors(r, v);
  ORB.toSky.set(-h.x, r.x, -v.x, -h.y, r.y, -v.y, -h.z, r.z, -v.z);   // up is away from the Earth, and you travel along -z
  const ce = Math.cos(ORB.spin), se = Math.sin(ORB.spin), m = ORB.toSky.elements; ORB.toGround.set(ce * m[0] + se * m[1], ce * m[3] + se * m[4], ce * m[6] + se * m[7], -se * m[0] + ce * m[1], -se * m[3] + ce * m[4], -se * m[6] + ce * m[7], m[2], m[5], m[8]);
  const here = (a, out) => out.set(-h.dot(a), r.dot(a), -v.dot(a)); here(ORB.sunI, ORB.sun); here(ORB.moonI, ORB.moon);
  ORB.lat = Math.asin(r.z) / _RAD; ORB.lon = ((Math.atan2(r.y, r.x) - ORB.spin) / _RAD + 540 + 360) % 360 - 180;
}
// how much of the Sun's light gets here, by colour: all of it by day, red as it sinks into the air, none in the Earth's shadow
function orbSunlight(out) {
  const s = ORB.sun, r = ORB.R + ORB.H; if (s.y >= 0) return out.setRGB(1, 1, 1);
  const low = r * Math.sqrt(1 - s.y * s.y) - ORB.R, col = h => { const n = Math.exp(-h / 1.334), m = Math.exp(-h / 0.188), o = Math.exp(-Math.pow((h - 3.9) / 1.9, 2)); return [Math.exp(-(0.037 * n * 91 + 0.028 * m * 34 + 0.0041 * o * 160)), Math.exp(-(0.086 * n * 91 + 0.028 * m * 34 + 0.012 * o * 160)), Math.exp(-(0.211 * n * 91 + 0.028 * m * 34 + 0.0005 * o * 160))]; };
  let R = 0, G = 0, B = 0; for (let i = 0; i < 7; i++) { const h = low + (i - 3) / 3 * 1.9; if (h <= 0) continue; const c = col(h); R += c[0] / 7; G += c[1] / 7; B += c[2] / 7; }   // (from the bottom of the Sun's disc to the top)
  return out.setRGB(R, G, B);
}
const _oc = new THREE.Color();
function orbMove(dt) {
  const w = 2 * Math.PI / ORB.period * ORB.fast; let go = dt * w;
  if (ORB.skip > 0) { const f = Math.min(ORB.skip, dt * Math.min(1.1, 0.25 + ORB.skip * 1.4)); ORB.skip -= f; if (ORB.skip < 1e-4) ORB.skip = 0; go += f; }   // (the light switch: hurry round to the other side)
  ORB.u = (ORB.u + go) % (Math.PI * 2); ORB.spin += go / w / 86164 * Math.PI * 2 * ORB.fast; orbTurn(); orbSunlight(_oc); ORB.lit = Math.max(_oc.r, _oc.g, _oc.b); ORB.day = THREE.MathUtils.smoothstep(ORB.sun.y, -0.42, 0.12);
}
// the light switch: on the next stretch of day, or of night
function orbSwitch(toNight) { const a = Math.atan2(ORB.sun.z, ORB.sun.y), want = toNight ? Math.PI * 0.93 : -Math.PI * 0.30; ORB.skip = ((want - a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); }

/* ---------- what's below ---------- */
const OVER = { names: null, grid: null };
async function overLoad() { try { const j = await (await fetch("assets/space/places.json")).json(), b = atob(j.runs), g = new Uint8Array(720 * 360); let o = 0; for (let i = 0; i < b.length; i += 2) { const n = b.charCodeAt(i); g.fill(b.charCodeAt(i + 1), o, o + n); o += n; } OVER.names = j.names; OVER.grid = g; } catch (e) { /* the panel leaves the line out */ } }
// a sea by its corners [west, south, east, north], the smaller ones first; otherwise the ocean
const SEAS = [["the Mediterranean Sea", -5, 30, 36, 46], ["the Black Sea", 27, 40.5, 42, 47], ["the Red Sea", 32, 12, 43.5, 30], ["the Persian Gulf", 47.5, 24, 57, 30.5], ["the Caribbean Sea", -88, 9, -61, 20], ["the Gulf of Mexico", -98, 19, -81.5, 31], ["the Baltic Sea", 13, 53, 30, 66], ["the North Sea", -3, 51, 9, 61], ["Hudson Bay", -95, 51, -77, 65], ["the Bay of Bengal", 80, 6, 95, 23], ["the Arabian Sea", 51, 5, 77, 26], ["the South China Sea", 105, 1, 120, 23], ["the Sea of Japan", 128, 34.5, 141, 48], ["the Tasman Sea", 150, -46, 172, -30], ["the Coral Sea", 145, -25, 163, -10], ["the Gulf of Alaska", -158, 54, -133, 61], ["the Bering Sea", -180, 52.5, -158, 66], ["the Caspian Sea", 46.5, 36.5, 54, 47]];
function overName(lat, lon) {
  if (!OVER.grid) return ""; const y = Math.min(359, (90 - lat) * 2 | 0), x = ((lon + 180) * 2 | 0) % 720, k = OVER.grid[y * 720 + x]; if (k) return OVER.names[k - 1];
  const s = SEAS.find(q => lon >= q[1] && lon <= q[3] && lat >= q[2] && lat <= q[4]); if (s) return s[0]; if (lat < -60) return "the Southern Ocean"; if (lat > 66) return "the Arctic Ocean";
  const ns = lat > 0 ? "North" : "South", atl = lat > 0 ? lon > (lat < 9 ? -77 : lat < 18 ? -90 : -98) && lon < 20 : lon > -68 && lon < 20; return atl ? `the ${ns} Atlantic` : lon >= 20 && lon < (lat > -8 ? 100 : lat > -30 ? 116 : 147) ? "the Indian Ocean" : `the ${ns} Pacific`;
}
