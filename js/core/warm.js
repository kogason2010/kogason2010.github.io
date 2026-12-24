/* js/core/warm.js — Getting a view ready before it's shown. The first time a view is drawn, the browser has to compile a
   small program for every kind of surface in it and send every shape and picture to the graphics card. Left to the first
   frame, that all happened at once: about 190 programs, one after another, with the page frozen. Here it's done first,
   behind the loading card and a little at a time, so the page keeps moving:
   1. every program is started at once, and the browser compiles them side by side in the background;
   2. everything is drawn once, a few things at a time, a few pixels across, which sends it to the graphics card;
   3. one real frame, so the shadows and the finishing passes have run too.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const WARM = { busy: false, quiet: null, layer: 30, log: null };   // busy: the view isn't to be drawn meanwhile; quiet: a promise, while something out of sight is being got ready
renderer.debug.checkShaderErrors = false;   // (asking after each program makes the browser wait for it; they're asked about below, once they're ready)

// root: get this ready instead of the view, though it's out of sight, while the view goes on being drawn
async function warmUp(report, root) {
  while (WARM.busy || WARM.quiet) await nextFrame(); let done = null; if (root) WARM.quiet = new Promise(r => { done = r; }); else WARM.busy = true; WARM.slice = root ? 6 : 13;
  const t0 = performance.now(), tell = report || (() => {}), gl = renderer.getContext(), odd = []; let tone = null;
  // (the campus jet carries a stand-in that isn't a real material, js/campus/gameplay.js: it stands aside for the moment)
  scene.traverse(o => { const m = o.material; if (m && ![].concat(m).every(x => x && x.isMaterial)) { odd.push([o, m]); o.material = null; } });
  try {
    roomLamps(); labShadows(); scene.updateMatrixWorld();
    const things = []; (root || scene).traverse(o => { if (o.material && o.geometry && (root || shownRoot(o))) things.push(o); });
    // shaders differ by where they draw: the campus goes into an off-screen image first (js/campus/finish.js), the rest straight to the page
    // and the library works out its own film curve (js/library/finish.js)
    const inLibrary = library.visible && !worldOn && LIB_ON && !root, to = spaceOn && SPACEFIN.ok ? SPACEFIN.target : worldOn && !spaceOn && LENS.ok ? LENS.target : inLibrary && LIBFIN.ok ? LIBFIN.target : warmTarget(); tone = renderer.toneMapping; if (spaceOn) { spLook(); renderer.toneMapping = SPACEFIN.ok ? THREE.NoToneMapping : THREE.CustomToneMapping; } if (inLibrary) renderer.toneMapping = LIBFIN.ok ? THREE.NoToneMapping : THREE.CustomToneMapping;
    await warmPrograms(gl, things, to, p => tell(p * 0.5)); const t1 = performance.now();
    await warmThings(gl, things, to, p => tell(0.5 + p * 0.45)); const t2 = performance.now();
    renderer.toneMapping = tone; tone = null; if (!root) { drawView(); await caughtUp(gl); }
    WARM.log = { things: things.length, programs: renderer.info.programs.length, compile: Math.round(t1 - t0), upload: Math.round(t2 - t1), first: Math.round(performance.now() - t2) };
  } catch (err) { console.warn(err); } finally { if (tone != null) renderer.toneMapping = tone; renderer.setRenderTarget(null); odd.forEach(([o, m]) => { o.material = m; }); WARM.busy = false; if (root) { WARM.quiet = null; done(); } tell(1); }
}
// only what belongs to the view that's about to be shown: not the rooms that are hidden
const shownRoot = o => { let top = o; while (top.parent && top.parent !== scene) top = top.parent; return top.visible; };
let _warmRT = null;
function warmTarget() { if (!_warmRT) { _warmRT = new THREE.WebGLRenderTarget(8, 8); _warmRT.texture.encoding = renderer.outputEncoding; } return _warmRT; }
// wait, a frame at a time, until the graphics card has done what it was given (not for ever)
async function caughtUp(gl) {
  if (!gl.fenceSync) return nextFrame(); const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); gl.flush();
  do await nextFrame(); while (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t < 4000); gl.deleteSync(s);
}

/* ---- 1: the programs ---- */
async function warmPrograms(gl, things, to, tell) {
  // one thing for each kind of program its material might need
  const jobs = new Map(); things.forEach(o => [].concat(o.material).forEach(m => { const k = m.uuid + !!o.isInstancedMesh + !!o.instanceColor + !!o.isSkinnedMesh; if (!jobs.has(k)) jobs.set(k, o); }));
  const list = [...jobs.values()], known = new Set(renderer.info.programs), ext = gl.getExtension("KHR_parallel_shader_compile"), ask = gl.getProgramParameter;
  // three.js asks each program for its inputs as soon as it's made, which means waiting for it. For now it's told there are none
  const quick = (p, what) => (what === gl.ACTIVE_UNIFORMS ? 0 : ask.call(gl, p, what));
  let t = performance.now(), fresh = [];
  for (let i = 0; i < list.length;) {
    const some = list.slice(i, i += WARM.slice > 10 ? 6 : 2); renderer.setRenderTarget(to); gl.getProgramParameter = quick; scene.traverse = f => some.forEach(f);
    try { renderer.compile(scene, camera); } finally { delete scene.traverse; delete gl.getProgramParameter; renderer.setRenderTarget(null); }
    if (performance.now() - t > WARM.slice) { tell(0.3 * i / list.length); await nextFrame(); t = performance.now(); }
  }
  fresh = renderer.info.programs.filter(p => !known.has(p)); const n = fresh.length; gl.flush();
  // as each is ready, read its real inputs
  while (fresh.length) {
    t = performance.now(); let went = false;
    fresh = fresh.filter(p => {
      if (went || (ext && !ask.call(gl, p.program, ext.COMPLETION_STATUS_KHR))) return true;
      if (!ask.call(gl, p.program, gl.LINK_STATUS)) console.error("A shader didn't compile: " + p.name + " " + gl.getProgramInfoLog(p.program) + (gl.getAttachedShaders(p.program) || []).map(s => gl.getShaderInfoLog(s)).join(" "));
      const u = p.getUniforms(), real = new u.constructor(gl, p.program); u.seq = real.seq; u.map = real.map; went = performance.now() - t > WARM.slice; return false;
    });
    tell(1 - 0.7 * fresh.length / n); if (fresh.length) await nextFrame();
  }
  things.forEach(o => [].concat(o.material).forEach(m => { const p = renderer.properties.get(m); if (p.currentProgram) { const u = p.currentProgram.getUniforms(); p.uniformsList = u.constructor.seqWithValue(u.seq, p.uniforms); } }));
}

/* ---- 2: the shapes and pictures ---- */
async function warmThings(gl, things, to, tell) {
  const L = WARM.layer, lights = [], own = THREE.Object3D.prototype.onBeforeRender, list = things.filter(o => o.onBeforeRender === own); scene.traverse(o => { if (o.isLight) lights.push(o); });
  const view = to.viewport.clone(), cut = to.scissor.clone(), on = to.scissorTest;
  let t = performance.now(), step = 8;
  for (let i = 0; i < list.length;) {
    const some = list.slice(i, i += step), mask = camera.layers.mask, auto = renderer.shadowMap.autoUpdate, back = [], t1 = performance.now();
    const set = (o, k, v) => { if (o[k] !== v) { back.push([o, k, o[k]]); o[k] = v; } };
    some.forEach(o => { o.layers.enable(L); set(o, "frustumCulled", false); for (let q = o; q && q !== scene; q = q.parent) set(q, "visible", true); }); lights.forEach(o => o.layers.enable(L)); camera.layers.set(L);
    renderer.shadowMap.autoUpdate = false; to.viewport.set(0, 0, 4, 4); to.scissor.set(0, 0, 4, 4); to.scissorTest = true; renderer.setRenderTarget(to);
    try { renderer.render(scene, camera); } finally {
      renderer.setRenderTarget(null); to.viewport.copy(view); to.scissor.copy(cut); to.scissorTest = on; renderer.shadowMap.autoUpdate = auto; camera.layers.mask = mask;
      back.reverse().forEach(([o, k, v]) => { o[k] = v; }); some.forEach(o => o.layers.disable(L)); lights.forEach(o => o.layers.disable(L));
    }
    const ms = performance.now() - t1; step = ms > WARM.slice ? Math.max(2, step >> 1) : ms < WARM.slice / 2 ? Math.min(48, step * 2) : step;
    if (performance.now() - t > WARM.slice) { tell(i / list.length); await caughtUp(gl); t = performance.now(); }
  }
}
