/* Original schematic specimens. The local viewer supplies Three.js. The intro
   moves at 24 fps at most, and only while visible. */
"use strict";
function mountSpecimen(dial) {
  const kind = "beer";
  if (!window.THREE) return;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true }) ||
    canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!context) return; // Keep the illustrated icon in non-WebGL readers.
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const world = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 40);
  camera.position.set(0, 0, 12);
  const specimen = new T.Group();
  world.add(specimen, new T.HemisphereLight(0xfff9eb, 0x583b38, 0.72));
  function light(color, strength, x, y, z) {
    const lamp = new T.DirectionalLight(color, strength);
    lamp.position.set(x, y, z);
    world.add(lamp);
  }
  light(0xffefcc, kind === "beer" ? 1.06 : 0.81, -4, 6, 4);
  light(0xffdfa4, 1.12, 3, 4, -5);
  light(0xc6efff, 0.32, 5, -1, 4);

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const part = new T.Mesh(geometry, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  function cells() {
    const edges = new T.LineBasicMaterial({ color: 0xfff6dd, opacity: 0.78, transparent: true });
    const glass = new T.MeshPhongMaterial({ color: 0xbce4ff, opacity: 0.14, transparent: true, depthWrite: false });
    const shine = new T.MeshBasicMaterial({ color: 0xfff5db, opacity: 0.6, transparent: true });
    [0xffe98a, 0xffbd31, 0xd46708, 0x8d330b].forEach((color, i) => {
      const cell = new T.Group();
      cell.position.set((i - 1.5) * 1.24, 0, 0);
      specimen.add(cell);
      const box = new T.BoxGeometry(0.94, 3.52, 0.94);
      mesh(cell, box, glass);
      cell.add(new T.LineSegments(new T.EdgesGeometry(box), edges));
      mesh(cell, new T.BoxGeometry(0.90, 0.20, 0.90), glass, 0, -1.64);
      mesh(cell, new T.BoxGeometry(0.86, 2.48, 0.86),
        new T.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.23 }), 0, -0.28);
      mesh(cell, new T.BoxGeometry(0.88, 0.028, 0.88), shine, 0, 0.97);
      for (const x of [-0.36, 0.4]) {
        mesh(cell, new T.BoxGeometry(x < 0 ? 0.042 : 0.015, 3.4, 0.01), shine, x, 0, 0.48);
      }
    });
    specimen.rotation.set(0.36, -0.46, 0.05);
  }
  cells();
  const initial = specimen.rotation.clone();
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Schematic 3D illustration. Drag or use arrow keys to rotate. Home resets the view.");
  dial.replaceChildren(canvas);
  dial.classList.add("ready");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const controls = document.createElement("div");
  controls.className = "model-tools";
  controls.innerHTML = '<span>Drag to rotate</span><button type="button"></button><button type="button">Reset view</button>';
  dial.parentElement.append(controls);
  const [toggle, reset] = controls.querySelectorAll("button");
  let visible = false, moving = !motion.matches, frame = 0, last = 0, phase = 0;
  function render() { renderer.render(world, camera); }
  function drift(time) {
    frame = requestAnimationFrame(drift);
    if (time - last < 1000 / 24) return;
    phase += Math.min(65, time - last) / 1250;
    last = time;
    specimen.rotation.y = initial.y + Math.sin(phase) * 0.32;
    specimen.rotation.x = initial.x + Math.sin(phase * 0.64) * 0.09;
    render();
  }
  function sync() {
    cancelAnimationFrame(frame);
    toggle.textContent = moving ? "Pause motion" : "Start motion";
    if (visible && moving && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(drift);
    }
  }
  function setMotion(on) {
    moving = on;
    sync();
  }
  toggle.onclick = () => setMotion(!moving);
  reset.onclick = () => {
    setMotion(false);
    phase = 0;
    specimen.rotation.copy(initial);
    render();
  };
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", () => { if (motion.matches) setMotion(false); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(dial);
  sync();

  new ResizeObserver(() => {
    if (!dial.clientWidth) return;
    const size = Math.min(1100, dial.clientWidth * Math.min(2, devicePixelRatio));
    renderer.setSize(size, size, false);
    render();
  }).observe(dial);
  function rotate(dx, dy) {
    specimen.rotation.y += dx;
    specimen.rotation.x = Math.max(-1.1, Math.min(1.1, specimen.rotation.x + dy));
    render();
  }
  canvas.onpointerdown = e => {
    setMotion(false);
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => {
    if (canvas.hasPointerCapture(e.pointerId)) rotate(e.movementX * 0.012, e.movementY * 0.012);
  };
  canvas.onkeydown = e => {
    if (e.key === "Home" || e.key.startsWith("Arrow")) setMotion(false);
    const directions = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] };
    if (directions[e.key]) {
      e.preventDefault();
      rotate(...directions[e.key]);
    } else if (e.key === "Home") {
      e.preventDefault();
      phase = 0;
      specimen.rotation.copy(initial);
      render();
    }
  };
  canvas.addEventListener("webglcontextrestored", render);
}
