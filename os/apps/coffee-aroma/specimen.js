/* Original schematic specimens. The local viewer supplies Three.js. The intro
   moves at 24 fps at most, and only while visible. */
"use strict";
function mountSpecimen(dial) {
  const kind = "coffee";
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
  // A repeatable grain gives the leaves and beans texture without asset downloads.
  let seed = 42;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function surface(leaf) {
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = 512;
    const c = sheet.getContext("2d");
    const fill = c.createLinearGradient(0, 0, 512, 512);
    fill.addColorStop(0, leaf ? "#93c958" : "#995c3d");
    fill.addColorStop(0.55, leaf ? "#548638" : "#69331c");
    fill.addColorStop(1, leaf ? "#245833" : "#482517");
    c.fillStyle = fill;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 48000; i++) {
      c.fillStyle = random() < 0.5 ? "#ffecd42b" : "#10060038";
      c.fillRect(random() * 512, random() * 512, 1.5, leaf ? 2 : random() * 6);
    }
    if (leaf) {
      for (let i = 1; i <= 12; i++) {
        const base = i * 43;
        for (const sign of [-1, 1]) {
          for (let j = 0; j < 12; j++) {
            const x = 256 + sign * j * 20, y = base - j * 5;
            c.strokeStyle = j ? "#e9ffaf66" : "#e9ffafa6";
            c.lineWidth = j ? 1 : 3;
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x + sign * 115, y - 22, x + sign * 225, y - (j ? 97 : 72));
            c.stroke();
          }
        }
      }
      c.fillStyle = "#dcf7a3";
      c.fillRect(252, 0, 8, 512);
    }
    return new T.CanvasTexture(sheet);
  }

  function coffee() {
    const map = surface(false);
    function bean(x, y, z, size, roll, yaw, color) {
      const geo = new T.SphereGeometry(1, 160, 100);
      const p = geo.attributes.position;
      const shade = [];
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
        const seam = Math.abs(a - 0.09 * Math.sin(b * 4.3) * (1 - b * b));
        const groove = c > 0 ? Math.exp(-seam * 27) : 0;
        const ripple = 0.010 * Math.sin(33 * a + Math.sin(16 * b)) + 0.011 * random();
        const depth = c > 0 ? c * (0.57 - 0.39 * groove + 0.10 * Math.sin(seam * 4)) : c * 0.86;
        p.setXYZ(i, 0.84 * a, 1.18 * b, depth + ripple);
        const value = 1 - 0.92 * groove;
        shade.push(value, value, value);
      }
      geo.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
      geo.computeVertexNormals();
      const part = mesh(specimen, geo, new T.MeshPhongMaterial({
        color, map, vertexColors: true, bumpMap: map, bumpScale: 0.07,
        shininess: 32, specular: 0x472a1f
      }), x, y, z);
      part.rotation.set(-0.1, yaw, roll, "ZXY");
      part.scale.setScalar(size);
    }
    bean(-1.27, -0.28, 0.1, 1.26, -0.45, -0.36, 0xffddbc);
    bean(0.71, 1.29, -0.45, 1.05, -0.98, 0.28, 0xf9d7b8);
    bean(1, -1, 0.34, 1.20, 0.98, 0.27, 0xfeb18d);
  }

  coffee();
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
