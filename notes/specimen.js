/* Original schematic specimens. The local viewer supplies Three.js. Draw only
   when the camera changes so a second scene doesn't compete with the lab. */
"use strict";
function mountSpecimen(dial, kind) {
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

  function tea() {
    const map = surface(true);
    function leaf(length, width, angle, tilt, twist, height, color) {
      const grid = new T.PlaneGeometry(1, 1, 40, 96);
      const p = grid.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) + 0.5, u = p.getX(i) * 2;
        const envelope = Math.sin(Math.PI * Math.pow(t, 0.88));
        const tooth = 1 + 0.027 * Math.sin(t * 142) * u * u;
        p.setXYZ(i, u * width * envelope * tooth + 0.13 * t * t, length * t,
          0.48 * Math.sin(t * 4) + envelope * (0.26 * Math.abs(u) +
          0.012 * Math.sin(75 * t - Math.abs(u) * 6) + u * (t - 0.4) * 0.84));
      }
      grid.computeVertexNormals();
      const blade = mesh(specimen, grid, new T.MeshPhongMaterial({
        color, map, bumpMap: map, bumpScale: 0.025, shininess: 18,
        specular: 0x354c2d, side: T.DoubleSide
      }), 0.08, height, 0);
      blade.rotation.set(tilt, twist, angle, "ZXY");
    }
    const stem = new T.CatmullRomCurve3([
      new T.Vector3(-0.25, -2.4, 0), new T.Vector3(0.08, -1.4, 0),
      new T.Vector3(0.03, -0.32, 0), new T.Vector3(0.12, 0.58, 0)
    ]);
    mesh(specimen, new T.TubeGeometry(stem, 24, 0.045, 8), new T.MeshPhongMaterial({ color: 0x9eb85f }));
    leaf(3.26, 0.78, 0.89, -0.04, 0.24, -1.46, 0xb7eee0);
    leaf(3.02, 0.69, -0.99, 0.12, -0.22, -0.91, 0xfaffbc);
    leaf(2.86, 0.63, 0.31, -0.32, -0.06, -0.34, 0xe4ffce);
    leaf(1.96, 0.31, -0.36, 0.11, 0.22, 0.39, 0xffee8c);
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
  ({ tea, coffee, beer: cells })[kind]();
  const initial = specimen.rotation.clone();
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Schematic 3D illustration. Drag or use arrow keys to rotate. Home resets the view.");
  dial.replaceChildren(canvas);
  dial.classList.add("ready");
  function render() { renderer.render(world, camera); }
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
  canvas.onpointerdown = e => canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = e => {
    if (canvas.hasPointerCapture(e.pointerId)) rotate(e.movementX * 0.012, e.movementY * 0.012);
  };
  canvas.onkeydown = e => {
    const directions = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] };
    if (directions[e.key]) {
      e.preventDefault();
      rotate(...directions[e.key]);
    } else if (e.key === "Home") {
      e.preventDefault();
      specimen.rotation.copy(initial);
      render();
    }
  };
  canvas.addEventListener("webglcontextrestored", render);
}
