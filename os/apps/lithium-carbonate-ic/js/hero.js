/* Trace anions in lithium carbonate: opening scene. A stylized lithium carbonate lattice (Li⁺ and trigonal CO₃²⁻ units)
   with a few trace anions drifting through it. three.js from a CDN; the page works without it. */
import * as THREE from "three";

const canvas = document.getElementById("hero");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" }); }
catch (e) { renderer = null; }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07090d, 26, 58);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 2, 30);

  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x101820, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(6, 10, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x63d3ff, 1.2); rim.position.set(-8, -4, -6); scene.add(rim);

  const lattice = new THREE.Group(); scene.add(lattice);
  const N = { x: 5, y: 4, z: 4 }, sp = 3.4;
  const carb = [], li = [];
  for (let i = 0; i < N.x; i++) for (let j = 0; j < N.y; j++) for (let k = 0; k < N.z; k++) {
    const p = new THREE.Vector3((i - (N.x - 1) / 2) * sp, (j - (N.y - 1) / 2) * sp, (k - (N.z - 1) / 2) * sp);
    carb.push({ p, rot: ((i + j + k) % 2) * Math.PI / 3, tilt: (j % 2 ? .35 : -.35) });
    li.push(p.clone().add(new THREE.Vector3(sp / 2, sp / 2 * .6, sp / 2)));
    li.push(p.clone().add(new THREE.Vector3(-sp / 2 * .2, sp / 2, -sp / 2 * .7)));
  }
  const mat = (c, r = .35, m = .1, e = 0x000000) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, emissive: e });
  const sphere = (r) => new THREE.SphereGeometry(r, 18, 14);
  const C = new THREE.InstancedMesh(sphere(.28), mat(0x3a4552, .5), carb.length);
  const O = new THREE.InstancedMesh(sphere(.36), mat(0xff7f6e, .4, .05, 0x2a0a06), carb.length * 3);
  const L = new THREE.InstancedMesh(sphere(.3), mat(0xcfd8ff, .25, .2, 0x101830), li.length);
  const B = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07, .07, .62, 8), mat(0x8090a0, .6), carb.length * 3);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), s1 = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  carb.forEach((c, n) => {
    m4.compose(c.p, q.identity(), s1); C.setMatrixAt(n, m4);
    const frame = new THREE.Quaternion().setFromEuler(e3.set(c.tilt, c.rot, 0));
    for (let t = 0; t < 3; t++) {
      const a = t * 2 * Math.PI / 3, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(frame);
      m4.compose(c.p.clone().addScaledVector(dir, .78), q.identity(), s1); O.setMatrixAt(n * 3 + t, m4);
      m4.compose(c.p.clone().addScaledVector(dir, .39), new THREE.Quaternion().setFromUnitVectors(up, dir), s1); B.setMatrixAt(n * 3 + t, m4);
    }
  });
  li.forEach((p, n) => { m4.compose(p, q.identity(), s1); L.setMatrixAt(n, m4); });
  lattice.add(C, O, L, B);

  // trace anions: glowing spheres that wander slowly through the lattice
  const TRACE = [0x63d3ff, 0x7ee0a8, 0xffd36e, 0xff9d6e, 0x8ea2ff, 0xc39bff, 0xff7fb6];
  const ions = TRACE.map((col, i) => {
    const m = new THREE.Mesh(sphere(.42), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4, roughness: .3 }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 }));
    halo.scale.setScalar(3.2); m.add(halo); lattice.add(m);
    return { m, ph: i * 1.7, r: 3 + (i % 3) * 2.2, sp: .05 + (i % 4) * .018, y: (i - 3) * 1.4 };
  });
  function glow() {
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32); grd.addColorStop(0, "rgba(255,255,255,.9)"); grd.addColorStop(.35, "rgba(255,255,255,.25)"); grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; }, { passive: true });
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const narrow = w < 760; camera.position.z = narrow ? 50 : 36;
    lattice.position.set(narrow ? 0 : 7.5, narrow ? 5 : 1, 0);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
    lattice.rotation.y = t * .05 + mouse.x * .5; lattice.rotation.x = .25 + mouse.y * .25;
    ions.forEach((o) => { const a = o.ph + t * o.sp; o.m.position.set(Math.cos(a) * o.r, o.y * .8 + Math.sin(a * 1.3) * 1.2, Math.sin(a) * o.r * .8); });
    renderer.render(scene, camera);
  }
  if (reduce) { frame(); addEventListener("resize", () => requestAnimationFrame(frame)); }
  else renderer.setAnimationLoop(() => { if (visible) frame(); });
}
