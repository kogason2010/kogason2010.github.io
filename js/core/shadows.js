/* js/core/shadows.js — Shadows that are kept. The sun's shadows are a picture of the scene from where the sun is, and it used
   to be drawn afresh every frame: outside, that was a million triangles for things that never move. Here the still things
   are drawn into it once, and kept; each frame only the patches where something moves are put back and that thing is drawn
   again on top. The still things are drawn again when the picture has to cover somewhere new, or when something changes.
   They're also cheaper to look up. three.js reads the sun's picture sixteen times for every pixel it lights and softens the
   edge itself; the graphics card can do four of those reads, and the softening, in one go, if the picture is a depth
   texture. So it is one here (WebGL 2), read nine times on High and four times below that for a smoother edge than before.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

// set: { root, before(): called before the still things are drawn, moving: [{ o: the thing, r: how far it reaches from its middle, up: how high its middle is }] }. Null: every frame, as three.js does it
const KEPT = { asked: null, set: null, fresh: false, rt: null, still: [], casts: [], drawn: 0 };
function keepShadows(set) {
  KEPT.asked = set; KEPT.set = renderer.capabilities.isWebGL2 ? set : null; KEPT.fresh = false; if (!KEPT.set) return;
  const under = new Set(set.moving.map(m => m.o)); KEPT.still = []; KEPT.casts = [];
  const walk = (o, moves) => { moves = moves || under.has(o); if (o.isMesh && o.castShadow) (moves ? KEPT.casts : KEPT.still).push(o); o.children.forEach(c => walk(c, moves)); }; walk(set.root, false);
}
const staleShadows = () => { KEPT.fresh = false; };

if (renderer.capabilities.isWebGL2) {
  // (the weights are from Ignacio Castaño's "Shadow mapping summary": they make the reads add up to a smooth tent)
  const five = `
      vec2 a = 4.0 - 3.0 * f, b = 1.0 + 3.0 * f, u0 = (3.0 - 2.0 * f) / a - 2.0, u1 = (3.0 + f) / 7.0, u2 = f / b + 2.0;
      float s = a.y * (a.x * AT(u0.x, u0.y) + 7.0 * AT(u1.x, u0.y) + b.x * AT(u2.x, u0.y))
              + 7.0 * (a.x * AT(u0.x, u1.y) + 7.0 * AT(u1.x, u1.y) + b.x * AT(u2.x, u1.y))
              + b.y * (a.x * AT(u0.x, u2.y) + 7.0 * AT(u1.x, u2.y) + b.x * AT(u2.x, u2.y)); s /= 144.0;`;
  const three = `
      vec2 a = 3.0 - 2.0 * f, b = 1.0 + 2.0 * f, u0 = (2.0 - f) / a - 1.0, u1 = f / b + 1.0;
      float s = (a.y * (a.x * AT(u0.x, u0.y) + b.x * AT(u1.x, u0.y)) + b.y * (a.x * AT(u0.x, u1.y) + b.x * AT(u1.x, u1.y))) / 16.0;`;
  const C = THREE.ShaderChunk, was = "uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];", at = C.shadowmap_pars_fragment.lastIndexOf("#endif");
  C.shadowmap_pars_fragment = (C.shadowmap_pars_fragment.slice(0, at) + `
    #if NUM_DIR_LIGHT_SHADOWS > 0
    #define AT(x, y) texture(map, vec3(base + vec2(x, y) * px, at.z))
    float getShadow(sampler2DShadow map, vec2 size, float bias, float radius, vec4 at) {
      at.z += bias; vec2 rim = min(at.xy, 1.0 - at.xy); float edge = min(rim.x, rim.y); if (edge <= 0.0 || at.z > 1.0) return 1.0;
      vec2 px = 1.0 / size, uv = at.xy * size, base = floor(uv + 0.5), f = uv + 0.5 - base; base = (base - 0.5) * px;${QUALITY === "high" ? five : three}
      return mix(1.0, s, min(1.0, edge * 40.0));   // they fade out at the edge of the picture
    }
    #endif
  #endif`).replace(was, "precision highp sampler2DShadow;\n\t\tuniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];");
}
{
  const draw = renderer.shadowMap.render, p = new THREE.Vector3(), v2 = renderer.capabilities.isWebGL2;
  const target = (S, look) => {
    const f = look ? THREE.LinearFilter : THREE.NearestFilter, t = new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RedFormat }); t.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedShortType, undefined, undefined, undefined, f, f);
    renderer.setRenderTarget(t);   // (makes it on the graphics card)
    if (look) { const gl = renderer.getContext(); renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t.depthTexture).__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
    return t;
  };
  // While it's drawn, the sun's picture is the target itself; for the materials it's the target's depths
  let rt = null; const shown = { get texture() { return rt.depthTexture; }, dispose() { if (rt) rt.dispose(); rt = null; } };
  // copy from the kept picture into the one in use: all of it, or the given patches
  const copy = (from, to, rects) => {
    const gl = renderer.getContext(), P = renderer.properties, S = from.width; renderer.setRenderTarget(to);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(from).__webglFramebuffer); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.get(to).__webglFramebuffer);
    (rects || [[0, 0, S, S]]).forEach(([a, b, c, d]) => gl.blitFramebuffer(a, b, c, d, a, b, c, d, gl.DEPTH_BUFFER_BIT, gl.NEAREST));
    gl.bindFramebuffer(gl.FRAMEBUFFER, P.get(to).__webglFramebuffer);
  };
  let last = [];
  // where a moving thing falls on the picture, in its pixels
  const patch = (t, S) => {
    p.setFromMatrixPosition(t.o.matrixWorld); p.y += t.up || 0; p.applyMatrix4(sun.shadow.matrix); const c = sun.shadow.camera, rx = t.r / (c.right - c.left) * S + 3, ry = t.r / (c.top - c.bottom) * S + 3, x = p.x * S, y = p.y * S;
    const q = [Math.floor(x - rx), Math.floor(y - ry), Math.ceil(x + rx), Math.ceil(y + ry)].map(v => Math.max(0, Math.min(S, v))); return q[2] > q[0] && q[3] > q[1] ? q : null;
  };
  // the picture with the still things kept, and the moving ones drawn over it
  const drawKept = (set, lights, sc, cam, S) => {
    if (!KEPT.fresh) {
      // everything still, whether or not it's in view just now
      if (set.before) set.before(); const hid = []; KEPT.still.forEach(o => { for (let q = o; q && q !== set.root; q = q.parent) if (!q.visible) { q.visible = true; hid.push(q); } }); KEPT.casts.forEach(o => { o.castShadow = false; });
      draw.call(renderer.shadowMap, lights, sc, cam); KEPT.drawn++;
      hid.forEach(o => { o.visible = false; }); KEPT.casts.forEach(o => { o.castShadow = true; });
      if (!KEPT.rt || KEPT.rt.width !== S) { if (KEPT.rt) KEPT.rt.dispose(); KEPT.rt = target(S, false); }
      copy(rt, KEPT.rt); KEPT.fresh = true; last = [];
    }
    if (!KEPT.casts.length) return;
    // put back the patches things moved out of, then draw the moving things
    const now = [], clear = renderer.clear; set.moving.forEach(t => { let on = true; for (let q = t.o; q; q = q.parent) if (!q.visible) on = false; const r = on && patch(t, S); if (r) now.push(r); });
    if (last.length || now.length) {
      KEPT.still.forEach(o => { o.castShadow = false; }); renderer.clear = () => { if (last.length) copy(KEPT.rt, rt, last); };
      draw.call(renderer.shadowMap, lights, sc, cam); renderer.clear = clear; KEPT.still.forEach(o => { o.castShadow = true; });
    }
    last = now;
  };
  renderer.shadowMap.render = function (lights, sc, cam) {
    const M = renderer.shadowMap, auto = M.autoUpdate; if (!v2 || !lights.includes(sun)) return draw.call(M, lights, sc, cam);
    const T = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), level = renderer.getActiveMipmapLevel(), S = sun.shadow.mapSize.x, set = KEPT.set, wanted = auto || M.needsUpdate;
    if (!rt || (wanted && rt.width !== S)) { if (rt) rt.dispose(); rt = target(S, true); sun.shadow.camera.updateProjectionMatrix(); KEPT.fresh = false; }
    if (!wanted) { sun.shadow.map = shown; renderer.setRenderTarget(T, face, level); return; }
    M.autoUpdate = true;
    sun.shadow.map = rt;
    if (set && set.root.visible && lights.length === 1) drawKept(set, lights, sc, cam, S); else { draw.call(M, lights, sc, cam); KEPT.fresh = false; }
    sun.shadow.map = shown; M.autoUpdate = auto; M.needsUpdate = false; renderer.setRenderTarget(T, face, level);
  };
}

/* ---- what to draw first ---- */
// three.js draws solid things grouped by material, so a wall gets painted and then covered by the tree in front of it. Here
// near things go first, in steps of doubling distance and by material within a step: what's behind them is then skipped
// before it's shaded. (That halved the shading outside.) What spans the whole scene, like the ground, goes last.
{
  const p = new THREE.Vector3(); let frame = -1;
  const near = o => {
    if (o._stepAt === frame) return o._step; o._stepAt = frame; const g = o.geometry; if (!g.boundingSphere && g.attributes.position) g.computeBoundingSphere(); const s = g.boundingSphere;
    if (!s || !(s.radius < 30)) return o._step = 50; p.copy(s.center).applyMatrix4(o.matrixWorld); return o._step = Math.round(Math.log2(Math.max(1, p.distanceTo(camera.position) - s.radius / 2)));
  };
  renderer.setOpaqueSort((a, b) => {
    if (renderer.info.render.frame !== frame) frame = renderer.info.render.frame;
    return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || near(a.object) - near(b.object) || a.program.id - b.program.id || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
  });
}
