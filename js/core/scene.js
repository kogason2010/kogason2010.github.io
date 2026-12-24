/* js/core/scene.js — Renderer, scene, camera and the room size constants. The modelling helpers (mat, box, cyl, plane, tex,
   led, module) are in js/core/helpers.js.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// Run the original WebGL fallback in deferred order, after the renderer and controls.
(function checkGraphics() {
  const loaded = window.THREE && typeof THREE.OrbitControls === "function";
  let ok = false;
  if (loaded) {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      ok = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch (err) { ok = false; }
  }
  if (ok) return;
  document.documentElement.classList.add("no-3d");
  const card = document.createElement("div");
  card.className = "no-3d-card";
  card.setAttribute("role", "alert");
  card.innerHTML = "<div><h1>kogason2010</h1><p>" + (loaded
    ? "The 3D lab needs WebGL, which is turned off or unavailable in this browser."
    : "The 3D lab couldn’t load its graphics library. Check your connection, then reload the page.") +
    '</p><p>You can still <a href="https://kogason2010.github.io/projects/">browse every project</a> or open <a href="https://kogason2010.github.io/os/">KogasonOS</a>.</p></div>';
  document.body.appendChild(card);
})();

/* ---------- Graphics: "high", "medium", or "light" for phones, tablets and modest computers ---------- */
// High has the thickest grass and blurs the distance outside; Medium has less grass and no blur; Light also draws fewer
// trees and leaves, softer shadows and fewer pixels. The level is chosen automatically, and so is the resolution, unless
// the visitor picks them under Graphics (js/ui/graphics.js), which this browser then remembers.
// The graphics chip's name, where the browser shares it: built-in chips (Intel, basic Radeon, phone and tablet GPUs) and
// software rendering get Light even on a computer with plenty of cores and memory.
const GPU_NAME = (() => {
  try { const gl = document.createElement("canvas").getContext("webgl"), ext = gl && gl.getExtension("WEBGL_debug_renderer_info"), name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ""; const lose = gl && gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext(); return name; } catch (e) { return ""; }
})();
const WEAK_GPU = /Intel|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render|Radeon\(TM\) Graphics|Radeon Vega|Vega \d/i.test(GPU_NAME);
const STRONG_GPU = /RTX|GTX 1[06]\d\d|Radeon (RX|Pro)|Apple M\d+ (Pro|Max|Ultra)|Arc\(TM\) [AB]\d/i.test(GPU_NAME);
const stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };   // (no storage: choose)
const store = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* this visit only */ } };
let QUALITY_CHOSEN = false;   // the visitor picked it (perf.js then leaves it alone)
let QUALITY = (() => {
  const q = stored("labQuality"); if (["high", "medium", "light", "full"].includes(q)) { QUALITY_CHOSEN = true; return q === "full" ? "high" : q; }   // ("full" is what High used to be called)
  const touch = window.matchMedia("(pointer: coarse)").matches, cores = navigator.hardwareConcurrency || 8, mem = navigator.deviceMemory || 8;
  return touch || (WEAK_GPU && !STRONG_GPU) || cores <= 4 || mem <= 4 ? "light" : STRONG_GPU ? "high" : "medium";
})();
let LIGHT = QUALITY === "light", PIXELS_MAX = LIGHT ? 1.25 : 2;   // perf.js can drop to Light while the page runs
// The resolution: "auto" (adjusted as you go to keep things smooth), "full" (every pixel of the screen), or a number of
// lines, as in 720p, measured across the view's shorter side.
let RESOLUTION = (() => { const v = stored("labResolution"); return v === "full" ? v : Number(v) > 0 ? Number(v) : "auto"; })();
function pixelRatioFor(autoMax) {
  const dpr = window.devicePixelRatio || 1;
  if (RESOLUTION === "auto") return Math.min(dpr, autoMax);
  return RESOLUTION === "full" ? dpr : Math.min(dpr, RESOLUTION / Math.max(1, Math.min(stage.clientWidth, stage.clientHeight)));
}

// The campus has a finish of its own: a second film curve, then cool shadows, warm highlights and a little contrast
// (LOOK_GLSL). With the finishing passes on (js/campus/finish.js) it's applied to the finished picture. Without them it's
// done as each surface is drawn, here, inside three.js's own tone mapping. An exposure below zero asks for it (indoors
// it's always above): -0.56 is 0.56 by day, -1.56 is 0.56 by night.
const LOOK_GLSL = `
  vec3 lookFinish(vec3 c, float exposure) {   // light in, screen colours out
    c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * (c * exposure / 0.6);
    c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
    c = clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);
    c = pow(c, vec3(1.0 / 2.2)); float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(vec3(l), c, 1.12) + mix(vec3(-0.030, -0.004, 0.040), vec3(0.035, 0.008, -0.040), smoothstep(0.1, 0.75, l));
    return clamp(mix(c, c * c * (3.0 - 2.0 * c), 0.32), 0.0, 1.0);
  }`;
const LOOK_DAY = 0.80, LOOK_NIGHT = 1.05;
{
  const from = THREE.ShaderChunk.tonemapping_pars_fragment;
  THREE.ShaderChunk.tonemapping_pars_fragment = from.replace("vec3 ACESFilmicToneMapping( vec3 color ) {", LOOK_GLSL + "\nvec3 ACESFilmicToneMapping( vec3 color ) {")
    .replace("vec3 CustomToneMapping( vec3 color ) { return color; }", "vec3 CustomToneMapping( vec3 color ) { return pow( lookFinish( color, toneMappingExposure ), vec3( 2.2 ) ); }")   // (the library's, where it has no finishing passes: js/library/finish.js)
    .replace(/color \*= toneMappingExposure \/ 0\.6;/, `float askedFor = abs( toneMappingExposure ), atNight = step( 1.0, askedFor );
	color *= ( askedFor - atNight ) / 0.6;`)
    .replace(/(return saturate\( color \);\s*\}\s*vec3 CustomToneMapping)/, `color = saturate( color );
	if ( toneMappingExposure < 0.0 ) color = pow( lookFinish( color, mix( ${LOOK_DAY.toFixed(2)}, ${LOOK_NIGHT.toFixed(2)}, atNight ) ), vec3( 2.2 ) );
	$1`);
}

/* ---------- Scene ---------- */
// a new level of detail rebuilds everything, so it reloads the page (the address brings you back to the room you're in)
function setQuality(q) { store("labQuality", q === "auto" ? null : q); location.reload(); }
const stage = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(pixelRatioFor(PIXELS_MAX));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = LIGHT ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;   // soft shadows cost a lot on weak chips
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
stage.appendChild(renderer.domElement);
// a phone that wants its graphics memory back (or a graphics driver that resets) can take the 3D view away. Say so and
// offer a reload, rather than leave a blank page; if the browser hands the view back by itself, carry on.
const glLost = document.createElement("div");
glLost.className = "gl-lost"; glLost.hidden = true; glLost.setAttribute("role", "alert");
glLost.innerHTML = '<b>The 3D view stopped</b><p>Your device needed its graphics memory for something else. Reload the page to bring the lab back.</p><button class="btn primary" type="button">Reload</button>';
glLost.querySelector("button").addEventListener("click", () => location.reload());
document.body.appendChild(glLost);
renderer.domElement.addEventListener("webglcontextlost", e => { e.preventDefault(); glLost.hidden = false; document.body.classList.add("gl-off"); });
renderer.domElement.addEventListener("webglcontextrestored", () => { glLost.hidden = true; document.body.classList.remove("gl-off"); });

const scene = new THREE.Scene();
const lab = new THREE.Group(); scene.add(lab);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
// room footprint: walls along x = -4.2 and z = -4.2, open (cut-away) sides at +5.4
const ROOM0 = -4.2, ROOM1 = 5.4, ROOMSZ = ROOM1 - ROOM0, ROOMMID = (ROOM0 + ROOM1) / 2;
const DOOR = { x: 4.6, w: 1.0, h: 2.2 };                 // exit door in the back wall, past the robot dock
const HOME = new THREE.Vector3(13.1, 10.5, 13.1);
const TARGET = new THREE.Vector3(0.3, 1.6, 0.3);
camera.position.copy(HOME);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.target.copy(TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = false;
controls.minAzimuthAngle = 0.12;
controls.maxAzimuthAngle = Math.PI / 2 - 0.12;
controls.minPolarAngle = 0.45;
controls.maxPolarAngle = 1.3;
controls.minDistance = 8;
controls.maxDistance = 36;
