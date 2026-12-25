/* js/space/rocks.js — A small asteroid, brought here for the laboratory to study, and a robot out for a walk.
   The asteroid is made in the likeness of Bennu, which NASA's OSIRIS-REx visited: a heap of rubble shaped like a spinning
   top, wide at its waist, covered in boulders and nearly as dark as coal (this one's a little paler, to be seen). The real
   Bennu is about 490 m across; this is a 31 m chip. What the panel says about its samples is from Glavin and others, Nature
   Astronomy 9, 199 (2025).
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const ROCK = { at: new THREE.Vector3(76, -3, -118), r: 15.5, g: null, loose: [] };
// a square of rubble that joins up with itself: which way it slopes (red, green), how high it is (blue) and how pale (alpha)
function rockTile() {
  const n = LIGHT ? 256 : 512, R = seeded(77), H = new Float32Array(n * n), T = new Float32Array(n * n).fill(0.5);
  for (let o = 0, L = 4, amp = 9; o < 6; o++, L *= 2, amp *= 0.52) {   // rolling ground
    const G = Float32Array.from({ length: L * L }, R), step = L / n; for (let y = 0; y < n; y++) { const v = y * step, j = v | 0, f = v - j, fy = f * f * (3 - 2 * f), a = j * L, b = (j + 1) % L * L; for (let x = 0; x < n; x++) { const u = x * step, i = u | 0, g = u - i, fx = g * g * (3 - 2 * g), k = (i + 1) % L, p = G[a + i] + (G[a + k] - G[a + i]) * fx, q = G[b + i] + (G[b + k] - G[b + i]) * fx; H[y * n + x] += (p + (q - p) * fy) * amp; } } }
  const stones = LIGHT ? 520 : 2600, U = n / 512; for (let s = 0; s < stones; s++) {   // stones on it, big ones first
    const r = (1.8 + 32 * Math.pow(1 - s / stones, 9)) * (0.8 + R() * 0.5) * U, cx = R() * n | 0, cy = R() * n | 0, base = H[cy * n + cx] + r * (R() * 0.3 - 0.15), tone = R(), sides = Array.from({ length: 6 }, (_, i) => [Math.cos(i * 1.047 + R()), Math.sin(i * 1.047 + R()), 0.62 + R() * 0.38]), lx = R() - 0.5, ly = R() - 0.5, m = Math.ceil(r * 1.3);
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { let d = 0; sides.forEach(([a, b, k]) => { d = Math.max(d, (x * a + y * b) / (r * k)); }); d = d * 0.55 + Math.hypot(x, y) / (r * 0.86) * 0.45; if (d >= 1) continue; const h = base + r * 0.60 * Math.pow(1 - d * d, 0.62) * (0.88 + 0.42 * (lx * x + ly * y) / r), i = (cy + y + n) % n * n + (cx + x + n) % n; if (h > H[i]) { H[i] = h; T[i] = tone; } } }
  let lo = 1e9, hi = -1e9; H.forEach(h => { lo = Math.min(lo, h); hi = Math.max(hi, h); }); const D = new Uint8Array(n * n * 4), S = 512 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[(y + 1) % n * n + x] - H[(y + n - 1) % n * n + x]; D.set([THREE.MathUtils.clamp(128 + dx * 32, 0, 255), THREE.MathUtils.clamp(128 + dy * 32, 0, 255), (H[i] - lo) / (hi - lo) * 255, T[i] * 255], i * 4); }
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LIGHT ? 2 : 8; t.needsUpdate = true; return t;
}
function rockMaterial(many) {   // (many: drawn again and again with a place and size each. Its pattern goes by size, so it holds still as the stone turns)
  ROCK.tile = ROCK.tile || rockTile(); const turn = many ? "mat3 rT = mat3(instanceMatrix); float rS = length(rT[0]); rT /= rS; vO = position * rS + rS * 37.0;" : "mat3 rT = mat3(1.0); vO = position;";
  return spLit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), { key: "rock" + (many ? "s" : ""), uniforms: { uNoise: SPU.uNoise, uTile: { value: ROCK.tile } }, vertex: ["varying vec3 vO, vOn, vTx, vTy, vTz;", `${turn} vOn = normal; vTx = normalMatrix * rT[0]; vTy = normalMatrix * rT[1]; vTz = normalMatrix * rT[2];`], head: `varying vec3 vO, vOn, vTx, vTy, vTz; uniform sampler2D uNoise, uTile;
    void rockAt(vec3 p, vec3 w, out vec3 grad, out vec2 high) { vec4 a = texture2D(uTile, p.yz), b = texture2D(uTile, p.zx), c = texture2D(uTile, p.xy); vec2 A = (a.xy - 0.502) * w.x, B = (b.xy - 0.502) * w.y, C = (c.xy - 0.502) * w.z; grad = vec3(B.y + C.x, A.x + C.y, A.y + B.x); high = a.zw * w.x + b.zw * w.y + c.zw * w.z; }`,
    main: `{ vec3 n0 = normalize(vOn), w = pow(abs(n0), vec3(5.0)); w /= w.x + w.y + w.z; vec3 g1, g2; vec2 h1, h2; rockAt(vO / 13.0, w, g1, h1); rockAt(vO / 2.3 + 0.37, w, g2, h2);
      float near = smoothstep(0.045, 0.006, length(fwidth(vO))); vec3 A = texture2D(uNoise, vO.xz * 0.021 + vO.y * 0.013).rgb; vec3 col = mix(vec3(0.104, 0.104, 0.108), vec3(0.172, 0.157, 0.140), A.g); col *= (0.55 + 0.75 * h1.y) * (0.62 + 0.75 * h1.x); col *= mix(1.0, (0.60 + 0.55 * h2.y) * (0.60 + 0.80 * h2.x), near); col = mix(col, vec3(0.36, 0.34, 0.31), smoothstep(0.955, 0.985, h1.y) * 0.75);   // (a few pale stones: Bennu has them, thought to have come from another asteroid, Vesta)
      diffuseColor.rgb = col; roughnessFactor = 0.94; vec3 g = g1 * 2.3 + g2 * 1.7 * near, no = normalize(n0 - (g - n0 * dot(g, n0))); normal = normalize(vTx * no.x + vTy * no.y + vTz * no.z); }` });
}
// a lump: a ball pushed about by noise, then chipped by a few flat faces
function rockLump(detail, seed, flat_) {
  const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, R = seeded(seed), v = new THREE.Vector3(), cuts = Array.from({ length: 9 }, () => { const z = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - z * z); return [new THREE.Vector3(Math.cos(a) * q, z, Math.sin(a) * q), 0.62 + R() * 0.28]; });
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let k = 0.86 + (fbm(v.x * 1.9 + seed, v.y * 1.9, v.z * 1.9, 3) - 0.5) * 0.55; cuts.forEach(([n, d]) => { const c = v.dot(n); if (c * k > d) k = d / c; }); v.multiplyScalar(k * (1 + (fbm(v.x * 6, v.y * 6 + seed, v.z * 6, 2) - 0.5) * 0.10)); P.setXYZ(i, v.x, v.y * flat_, v.z); }
  return rockSmooth(g);
}
// shared corners, so that it's shaded as one surface
function rockSmooth(g) {
  const P = g.attributes.position, key = new Map(), at = [], X = []; for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 4e4)},${Math.round(P.getY(i) * 4e4)},${Math.round(P.getZ(i) * 4e4)}`; let j = key.get(k); if (j === undefined) { j = at.length / 3; key.set(k, j); at.push(P.getX(i), P.getY(i), P.getZ(i)); } X.push(j); }
  const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2)); q.setIndex(X); q.computeVertexNormals(); return q;
}
function buildRocks(parent) {
  const g = ROCK.g = new THREE.Group(), tilt = new THREE.Group(), R = seeded(101955), r = ROCK.r, D = QUALITY === "high" ? 48 : LIGHT ? 14 : 30, ball = new THREE.IcosahedronGeometry(1, D), P = ball.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3(); tilt.position.copy(ROCK.at); tilt.rotation.set(0.18, 0, -0.26); tilt.add(g); parent.add(tilt);   // (101955: Bennu's number)
  const pits = Array.from({ length: 26 }, () => { const z = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - z * z); return [new THREE.Vector3(Math.cos(a) * q, z, Math.sin(a) * q), 0.06 + Math.pow(R(), 2.5) * 0.24]; });
  const height = d => {   // how far out the ground is, in a direction from the middle
    let k = Math.pow(Math.pow(1 - d.y * d.y, 0.76) + Math.pow(Math.abs(d.y) / 0.90, 1.52), -1 / 1.52); k *= 1 + 0.025 * Math.exp(-Math.pow(d.y / 0.12, 2));   // between a ball and a spinning top
    k *= 1 + (fbm(d.x * 1.6 + 4, d.y * 1.6, d.z * 1.6 + 9, 4) - 0.5) * 0.24 + (fbm(d.x * 7 + 1, d.y * 7, d.z * 7, 3) - 0.5) * 0.045;
    pits.forEach(([c, w]) => { const a = Math.acos(Math.max(-1, Math.min(1, d.dot(c)))) / w; if (a < 1.5) k += w * (a < 1 ? -0.20 * (1 - a * a) : 0) + w * 0.055 * Math.exp(-Math.pow((a - 1.02) / 0.18, 2)); }); return k * r; };
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); v.multiplyScalar(height(v)); P.setXYZ(i, v.x, v.y, v.z); }
  const body = new THREE.Mesh(rockSmooth(ball), rockMaterial()); body.castShadow = body.receiveShadow = true; g.add(body);
  // boulders lying on it, most of them small, a few as big as a house
  const rocks = rockMaterial(true), kinds = LIGHT ? 2 : 4, each = QUALITY === "high" ? 230 : LIGHT ? 70 : 140, few = LIGHT ? 4 : 9, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const lay = (geo, count, put, c, wide) => { geo.boundingSphere = new THREE.Sphere(c, wide); const im = new THREE.InstancedMesh(geo, rocks, count); for (let i = 0; i < count; i++) im.setMatrixAt(i, put(i)); im.castShadow = im.receiveShadow = true; return im; };
  const put = (lo, hi, pow) => () => { const z = R() * 2 - 1, a = R() * 6.283, w = Math.sqrt(1 - z * z); n.set(Math.cos(a) * w, z, Math.sin(a) * w); const s = lo + Math.pow(R(), pow) * (hi - lo); v.copy(n).multiplyScalar(height(n) + s * 0.10); return m.compose(v, q.setFromEuler(e.set(R() * 6, R() * 6, R() * 6)), n.set(s, s, s)); }, O = new THREE.Vector3();
  for (let k = 0; k < kinds; k++) { g.add(lay(rockLump(LIGHT ? 3 : 7, 11 + k * 7, 0.72 + k * 0.08), few, put(0.7, 2.3, 1.6), O, r + 4)); g.add(lay(rockLump(LIGHT ? 1 : 2, 12 + k * 7, 0.70 + k * 0.08), each, put(0.12, 0.72, 2.6), O, r + 4)); }
  // and some adrift round it, turning over
  const loose = LIGHT ? 26 : 64, geo = rockLump(LIGHT ? 2 : 5, 91, 0.8), im = ROCK.im = lay(geo, loose, i => { const a = R() * 6.283, d = r + 6 + Math.pow(R(), 1.4) * 34, p = new THREE.Vector3(Math.cos(a) * d, (R() - 0.5) * 15, Math.sin(a) * d * 0.8), s = 0.12 + Math.pow(R(), 3) * 2.1, spin = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); ROCK.loose.push({ p, s, spin, w: (0.05 + R() * 0.25) / Math.max(0.4, s), a: R() * 6, go: 0.010 * Math.pow(r / d, 1.5) }); return m.identity(); }, ROCK.at, r + 45); parent.add(im);
  SPX.solid.push({ a: ROCK.at, b: ROCK.at, r: r * 0.95 }); ROCK.loose.forEach(o => { if (o.s > 0.7) { o.hit = { a: new THREE.Vector3(), b: new THREE.Vector3(), r: o.s * 0.85 }; SPX.solid.push(o.hit); } });
  SPX.near.push({ c: ROCK.at, r: r + 17, say: "A chip off an asteroid like Bennu, whose samples held 14 of the 20 amino acids life uses" });
  SPX.tick.push((dt, time) => { g.rotation.y += dt * 0.012; ROCK.loose.forEach((o, i) => { o.a += o.w * dt; const c = Math.cos(o.go * dt), s = Math.sin(o.go * dt), x = o.p.x; o.p.x = x * c + o.p.z * s; o.p.z = o.p.z * c - x * s; v.copy(o.p).add(ROCK.at); im.setMatrixAt(i, m.compose(v, q.setFromAxisAngle(o.spin, o.a), n.set(o.s, o.s, o.s))); if (o.hit) { o.hit.a.copy(v); o.hit.b.copy(v); } }); im.instanceMatrix.needsUpdate = true; });
  // its shadows, when that's where you are
  const was = SPX.shadeAt; SPX.shadeAt = at => { const d = _roV.copy(at).sub(ROCK.at).length(); if (d < 45) at.lerp(ROCK.at, 1 - Math.max(0, (d - 22) / 23)); else was(at); };
  buildWalker(parent);
}
const _roV = new THREE.Vector3();

/* ---------- a robot on a spacewalk ---------- */
function buildWalker(parent) {
  if (typeof cbotBuild !== "function") return; const p = cbotBuild({ role: "Astronaut", kind: "biped", h: 1.05, w: 1, accent: "#e0762c", eye: "#7fe3ff", pack: true, tag: "K-1", aerial: true }); parent.add(p.root); spLit(p.sk.material); p.root.position.set(0, 0, 0); p.sk.frustumCulled = false; const base = STN.at.clone().add(new THREE.Vector3(3.7, 1.35, -7.4));
  const N = 26, line = new THREE.Vector3(2.2, 0.5, -4.6).add(STN.at), pts = Array.from({ length: N }, () => new THREE.Vector3()), curve = new THREE.CatmullRomCurve3(pts), rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(line, base), N, 0.014, 5), STM.steel); rope.frustumCulled = false; parent.add(rope); let wait = 0; const hip = new THREE.Vector3();
  p.face.draw("happy"); SPX.walker = p; SPX.near.push({ c: base, r: 7, say: "One of the crew, out checking the windows" });
  SPX.tick.push((dt, time) => {
    const t = time * 0.22, near = SP.p.distanceTo(base) < 11, k = Math.min(1, dt * 2); p.root.position.set(base.x + 0.35 * Math.sin(t), base.y + 0.30 * Math.sin(t * 1.4 + 1), base.z + 0.45 * Math.sin(t * 0.8 + 2)); const face = near ? Math.atan2(SP.p.x - p.root.position.x, SP.p.z - p.root.position.z) : -Math.PI / 2 + 0.4 * Math.sin(t * 0.6); let turn = (face - p.heading + Math.PI * 3) % (Math.PI * 2) - Math.PI; p.heading += turn * k * 0.6; p.root.rotation.set(0.12 * Math.sin(t * 1.1) + 0.12, p.heading, 0.14 * Math.sin(t * 0.9 + 1), "YXZ");
    const [a, b] = p.arms; if (a && b) { a.sh.rotation.x += (-0.55 + 0.15 * Math.sin(t * 2) - a.sh.rotation.x) * k; a.sh.rotation.z += (0.35 - a.sh.rotation.z) * k; b.sh.rotation.z += ((near ? -2.5 : -0.5) - b.sh.rotation.z) * k; b.sh.rotation.x += ((near ? 0 : -0.7) - b.sh.rotation.x) * k; b.el.rotation.x += (-0.5 - b.el.rotation.x) * k; b.el.rotation.z = near ? 0.35 * Math.sin(time * 6) : b.el.rotation.z * 0.95; a.el.rotation.x += (-0.8 - a.el.rotation.x) * k; }
    p.legs.forEach((l, i) => { l.thigh.rotation.x = -0.35 + 0.12 * Math.sin(t * 1.6 + i * 2); l.knee.rotation.x = 0.7 + 0.15 * Math.sin(t * 1.3 + i); });
    if ((wait -= dt) <= 0) { wait = 0.1; hip.set(0, 1.0, -0.18).applyQuaternion(p.root.quaternion).add(p.root.position); pts.forEach((q, i) => { const u = i / (N - 1); q.lerpVectors(line, hip, u); q.y += Math.sin(u * Math.PI) * (0.25 + 0.20 * Math.sin(t * 1.7 + u * 5)); q.x += Math.sin(u * Math.PI) * (0.45 + 0.15 * Math.sin(t + u * 6)); }); const old = rope.geometry; rope.geometry = new THREE.TubeGeometry(curve, N * 2, 0.014, 5); old.dispose(); }
  });
}
