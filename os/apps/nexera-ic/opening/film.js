import { ramp, clamp, swatches, measure, plot, url } from './flow.js';
import { enhanceSections } from './sections.js';
import { createWorld, VALVE, COLUMN, SUPP, CELL, MOMENTS, S, timeAt } from './world.js';

const asset = name => new URL(name, import.meta.url).href;
const smooth = x => ramp(0,1,x);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const staticMode = () => reduced.matches || navigator.connection?.saveData;
const copy = (label,title,body,legend='') =>
  `<div class="copy" aria-hidden="true"><div class="heading">${label}</div><h2>${title}</h2><p>${body}</p>${legend}</div>`;
const markup = () => `
  <canvas class="world" aria-hidden="true"></canvas>
  <div id="valve" class="world-tile"><img src="${asset('valve.webp')}" alt="Illustrative six-port injection valve with sample loop">
<svg id="circuit" viewBox="-50 -45 100 90" fill="none" stroke-linecap="round" stroke-linejoin="round">
<defs>
<path id="loop" d="M-13.423 -7.75 C-34 -19 -37 -12 -37 0 C-37 25 -27 34 0 34 C22 34 35 28 35 19 C35 12 26 7.75 13.423 7.75"/>
<path id="source" d="M-54 13 C-37 13 -31 18 -13.423 7.75 Q-6.6 0 -13.423 -7.75"/>
<path id="pump" d="M-20 -54 C-20 -26 0 -38 0 -15.5"/>
<path id="out" d="M13.423 -7.75 C37 -23 41 -13 57 -13"/>
<path id="bridge" d="M0 -15.5 Q3.3 -5.716 13.423 -7.75"/>
<path id="pass" d="M0 -15.5 Q-3.3 -5.716 -13.423 -7.75"/>
<path id="exit" d="M13.423 7.75 Q6.6 0 13.423 -7.75 C37 -23 41 -13 57 -13"/>
<filter id="glow" x="-60" y="-60" width="120" height="120" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation=".65"/></filter>
</defs>
<g id="rotor" stroke="#dbe7f4" stroke-width=".58"><use href="#bridge"/><use href="#bridge" transform="rotate(120)"/><use href="#bridge" transform="rotate(240)"/></g>
<g id="traces"></g>
</svg></div>
  <div class="visual">
    <div class="scene intro">
      <div id="optics">
        <picture>
          <source media="(max-width:900px)" sizes="min(94vw,44svh)"
            srcset="${url('compact')} 1100w, ${url('system')} 2000w">
          <img class="portrait" id="product" alt="SI-150 autosampler and IC-150 with two reservoirs"
            sizes="min(52vw,92svh)" srcset="${url('system')} 2000w, ${url('s000')} 3840w"
            src="${url('system')}" fetchpriority="high">
        </picture>
        <img class="travel" id="travel" alt="">
        <img class="portrait" id="tray" srcset="${url('tray-small')} 1050w, ${url('s084')} 1800w"
          sizes="(max-width:900px) 90vw, 52vw" src="${url('s084')}" alt="Open SI-150 sample tray">
      </div>
    </div>
    <div class="trace hud">
      <div class="readout"><span>Conductivity</span><span class="minute">0.00 min</span></div>
      ${plot()}
      <div class="scale">EPA 300.1 Part A · illustrative reconstruction</div>
    </div>
  </div>
  ${copy('SI-150 &nbsp; / &nbsp; Autosampler','One vial,<br><span class="wash">one sample.</span>',
    'The autosampler draws water from a selected vial and transfers it to the sample loop.')}
  ${copy('Injection &nbsp; / &nbsp; Load','Fill the<br><span class="wash">sample loop.</span>',
    'The sample fills the loop while the eluent flows directly to the column.',
    '<div class="legend"><span>Eluent</span><span>Sample</span></div>')}
  ${copy('Injection &nbsp; / &nbsp; Inject','Into the<br><span class="wash">flow path.</span>',
    'The valve switches. Eluent now sweeps the sample out of the loop and toward the column.',
    '<div class="legend"><span>Eluent</span><span>Sample</span></div>')}
  ${copy('02 &nbsp; / &nbsp; Separation','Inside the<br><span class="wash">column.</span>',
    'The guard protects the analytical column. Inside it, seven anions compete with carbonate for positively charged sites on the resin. Fluoride moves ahead as more strongly retained ions fall behind.',
    '<div class="ions">'+swatches+'</div>')}
  ${copy('03 &nbsp; / &nbsp; Suppression','A quieter<br><span class="wash">baseline.</span>',
    'Hydrogen ions cross the membrane into the eluent as sodium ions leave. Carbonate becomes weakly conducting carbonic acid, making the sample ions easier to detect.',
    '<div class="legend exchange-key"><span>H⁺ enters</span><span>Na⁺ leaves</span></div>')}
  ${copy('04 &nbsp; / &nbsp; Detection','From ion<br><span class="wash">to signal.</span>',
    'Each band passes between the electrodes of the conductivity cell. Watch the trace rise as the band arrives and fall as it clears the cell.')}
  ${copy('05 &nbsp; / &nbsp; Results','Seven ions,<br><span class="wash">one run.</span>',
    'Fluoride reaches the detector first. Sulfate arrives at about 18.4 minutes. Each peak marks a different anion in the drinking water standard.',
    '<div class="ions">'+swatches+'</div>')}
  <div class="decoration"></div>
  <div class="meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>`;

/* ---------- the injection valve: both rotor positions and the fluid fronts, on one reversible timeline ---------- */
function valveSequence(root) {
  const $ = id => root.querySelector('#' + id);
  const svg = 'http://www.w3.org/2000/svg';
  const ice = '#09c9ff', rose = '#fb349b';
  function trace(id, color) {
    const path = $(id);
    const length = path.getTotalLength();
    const g = document.createElementNS(svg, 'g');
    $('traces').append(g);
    const lines = [[color, 2.4], [color, 1.13], ['white', .25]].map(([stroke,width], i) => {
      const line = path.cloneNode();
      line.removeAttribute('id');
      line.setAttribute('stroke', stroke);
      line.setAttribute('stroke-width', width);
      if (!i) line.setAttribute('filter', 'url(#glow)');
      if (i === 2) line.setAttribute('stroke-dasharray', '1.25 4');
      g.append(line);
      return line;
    });
    return (from, to, time, opacity = 1) => {
      const a = clamp(from), b = clamp(to);
      g.style.opacity = b > a ? opacity : 0;
      if (b <= a) return;
      for (const line of lines.slice(0,2)) line.setAttribute('stroke-dasharray', [0,a*length,(b-a)*length,length+1].join(' '));
      lines[2].style.opacity = a === 0 && b === 1 && color === ice ? .9 : 0;
      lines[2].setAttribute('stroke-dashoffset', -time*15);
    };
  }
  const pump = trace('pump',ice), bypass = trace('bridge',ice), out = trace('out',ice);
  const supply = trace('source',rose), sample = trace('loop',rose), trail = trace('loop',ice);
  const enter = trace('pass',ice), leave = trace('exit',rose), flushed = trace('exit',ice);
  // t runs 0–15 across the opening; the valve works between 8 and 15. `flow` keeps the dashes moving.
  return (t, flow) => {
    const sw = smooth((t-11.22)/.58);
    $('rotor').setAttribute('transform','rotate('+(-60*sw)+')');
    $('circuit').style.opacity = smooth((t-8)/.45);
    const load = (t-8.32)/.7, fill = (t-9.02)/1.91, sweep = (t-11.8)/2.35;
    pump(0,1,flow);
    bypass(0,1,flow,1-clamp(sw*10));
    out(0,1,flow,1-clamp(sw*10));
    supply(0,load,flow,1-smooth((t-10.96)/.23));
    enter(0,1,flow,clamp(sw*10-9));
    sample(sweep,fill,flow);
    trail(0,sweep,flow);
    leave((t-14.15)/.85,(t-11.8)/.85,flow);
    flushed(0,(t-14.15)/.85,flow);
  };
}

/* ---------- the camera ---------- */
// Each station frames one part inside the .visual box: k = how many of the part's 160 units fill the
// box width (1 = edge to edge), ax/ay = where its centre sits in the box. Between stations the camera
// follows the tubing, pulling back a little as it travels, so every change of scene is a move.
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const tubeA = mid(VALVE.out, [COLUMN.x - 78, COLUMN.y]);
const tubeB = mid([COLUMN.x + 78, COLUMN.y], [SUPP.x - 78, SUPP.y]);
const tubeC = mid([SUPP.x + 78, SUPP.y], [CELL.x - 78, CELL.y]);
const at = (x, y, k, ax = .5, ay = .5) => ({ x, y, k, ax, ay });
const valveK = 160 / 100 * .96;
const overview = { x: (VALVE.x - 50 + CELL.x + 150) / 2, y: 18 };
const overK = 160 / (CELL.x + 150 - VALVE.x + 50 + 40);
const SHOTS = [
  [.080, at(VALVE.x, VALVE.y, valveK * .74)],
  [.104, at(VALVE.x, VALVE.y, valveK * .98)],
  [.160, at(VALVE.x + 2, VALVE.y, valveK * 1.03)],
  [.189, at(tubeA[0], tubeA[1], .9)],
  [.217, at(COLUMN.x, COLUMN.y, .97)],
  [.300, at(COLUMN.x + 3, COLUMN.y, .99)],
  [.386, at(COLUMN.x + 7, COLUMN.y, 1.02)],
  [.413, at(tubeB[0], tubeB[1], .82)],
  [.441, at(SUPP.x, SUPP.y, 1)],
  [.560, at(SUPP.x + 3, SUPP.y, 1.05)],
  [.585, at(tubeC[0], tubeC[1], .82)],
  [.612, at(CELL.x, CELL.y, .74, .5, .21)],
  [.855, at(CELL.x + 2, CELL.y, .77, .5, .21)],
  [.876, at(CELL.x + 4, CELL.y + 2, .7, .5, .3)],
  [.935, at(overview.x, overview.y, overK, .5, .79)],
  [1.00, at(overview.x, overview.y, overK * 1.035, .5, .79)],
];
const ease = u => u * u * u * (u * (u * 6 - 15) + 10);
function shot(p, cut) {
  let i = 0;
  while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++;
  const [p0, a] = SHOTS[i], [p1, b] = SHOTS[i + 1];
  let u = clamp((p - p0) / (p1 - p0));
  u = cut ? ramp(.42, .58, u) : ease(u);
  const lerp = (x, y) => x + (y - x) * u;
  return { x: lerp(a.x, b.x), y: lerp(a.y, b.y), k: Math.exp(lerp(Math.log(a.k), Math.log(b.k))), ax: lerp(a.ax, b.ax), ay: lerp(a.ay, b.ay) };
}

/* ---------- the sample's clock ---------- */
// Chromatographic minutes against scroll. Fluoride leads the camera through each move; the
// detection section then runs the real 0–20 min clock so each band meets its peak.
const fAt = s => timeAt(0, s);
const CLOCK = [
  [0, -1], [.169, 0], [.189, fAt((S.colIn) * .62)], [.217, MOMENTS.colIn + .22],
  [.386, MOMENTS.fOut - .02], [.413, fAt((S.colOut + S.suppIn) / 2)], [.441, fAt(S.suppIn + 18)],
  [.560, MOMENTS.fSuppOut - .03], [.585, fAt((S.suppOut + S.cellIn) / 2)], [.612, MOMENTS.fCell - .32],
  [.855, 20], [1, 21],
];
function clock(p) {
  let i = 0;
  while (i < CLOCK.length - 2 && p > CLOCK[i + 1][0]) i++;
  const [p0, a] = CLOCK[i], [p1, b] = CLOCK[i + 1];
  return a + (b - a) * clamp((p - p0) / (p1 - p0));
}

const bounds = [0,.18,.42,.58,.86,1];
const captions = [
  'SI-150 + IC-150 · Blender illustration','Sample tray · illustrative configuration',
  'Six-port injection valve · flow schematic','Six-port injection valve · flow schematic',
  'Guard + analytical column · magnified resin bed','Anion suppressor · membrane cross-section',
  'Conductivity cell · schematic',''
];
// When each block of copy takes over: tray, load, inject, separation, suppression, detection, results.
const CUES = [.065,.091,.1296,.18,.42,.58,.86,1.2];

function director(layer, frames, world) {
  const copies = [...layer.querySelectorAll('.copy')];
  const bars = [...layer.querySelectorAll('.meter i')];
  const valve = valveSequence(layer);
  const caption = layer.querySelector('.decoration');
  const visual = layer.querySelector('.visual');
  const valveTile = layer.querySelector('#valve');
  const canvas = layer.querySelector('canvas.world');
  const hud = layer.querySelector('.hud');
  const $ = id => layer.querySelector('#' + id);
  let last = -1, lastCaption = -1;

  return (p, time) => {
    const still = staticMode();
    // Copy: each block rises in as the previous one lifts away.
    const soft = still ? .0005 : .011;
    let current = -1;
    copies.forEach((el,i)=>{
      const a = CUES[i], b = CUES[i+1];
      const inW = ramp(a, a + soft, p), outW = ramp(b - soft, b, p);
      const weight = inW * (1 - outW);
      if (p >= a) current = i;
      el.style.opacity = weight;
      el.style.transform = `translateY(calc(-50% + ${(1 - inW) * 26 - outW * 18}px))`;
      el.setAttribute('aria-hidden', String(weight < .5));
    });
    const cap = captions[current + 1];
    if (cap !== lastCaption) { caption.textContent = cap; lastCaption = cap; }
    caption.style.opacity = current >= 6 ? 0 : 1 - .8 * (ramp(.078, .09, p) * (1 - ramp(.098, .11, p)));
    bars[0].parentElement.style.opacity = ramp(.07,.1,p);
    bars.forEach((el,i)=>el.style.setProperty('--n',100*clamp((p-bounds[i])/(bounds[i+1]-bounds[i]))+'%'));

    // Opening: system → tray (Blender camera move) → push through into the valve.
    const t = Math.min(15, p * 15 / .169);
    const inFlight = frames[84] && !still;
    const travel = inFlight ? ramp(2.5,3.05,t)*(1-ramp(5.8,6.4,t)) : 0;
    const tray = inFlight ? ramp(5.8,6.4,t) : ramp(4,4.8,t);
    const f = Math.round(84*ramp(2.5,6.4,t));
    if (travel && f !== last) { $('travel').src = frames[f]; last = f; }
    $('travel').style.opacity = travel;
    $('product').style.opacity = (1-tray)*(1-travel);
    $('tray').style.opacity = tray;
    const dive = ramp(.079, .099, p);
    const optics = $('optics');
    optics.style.opacity = 1 - ramp(.083, .099, p);
    optics.style.transform = `scale(${1 + .03 * ramp(.07, .083, p) + .55 * dive * dive})`;
    optics.style.filter = still || dive <= 0 ? '' : `blur(${(10 * dive * dive).toFixed(2)}px)`;
    const arrive = ramp(.084, .104, p);
    const worldOn = arrive * (1 - 0);
    canvas.style.opacity = worldOn;
    valveTile.style.opacity = worldOn;
    const haze = still ? 0 : 7 * (1 - arrive);
    canvas.style.filter = haze > .05 ? `blur(${haze.toFixed(2)}px)` : '';
    valveTile.style.filter = canvas.style.filter;
    if (worldOn <= 0) return;

    // Camera, in screen pixels.
    const box = visual.getBoundingClientRect(), root = layer.getBoundingClientRect();
    const c = shot(p, still);
    const s = c.k * box.width / 160;
    const cam = { x: c.x, y: c.y, s, sx: box.left - root.left + c.ax * box.width, sy: box.top - root.top + c.ay * box.height };
    const tau = clock(p);
    world.render(cam, tau, still ? 2 : time, { exchange: ramp(.41, .45, p) * (1 - ramp(.58, .62, p)) });

    // The valve is a DOM tile (its animated circuit is SVG), placed by the same camera.
    const U = 10;
    valveTile.style.transform = `translate(${cam.sx + (VALVE.x - VALVE.w / 2 - cam.x) * s}px, ${cam.sy + (VALVE.y - VALVE.h / 2 - cam.y) * s}px) scale(${s / U})`;
    valveTile.style.visibility = (cam.sx + (VALVE.x + 60 - cam.x) * s) < 0 ? 'hidden' : 'visible';
    valve(t, still ? 0 : time * 1.2);

    // Chromatogram: rises in under the cell, then lifts above the whole path for the result.
    const show = ramp(.575, .612, p);
    const crossing = ramp(.853, .89, p);
    hud.style.opacity = show * (1 - .75 * Math.sin(Math.PI * crossing));
    hud.style.visibility = show > 0 ? 'visible' : 'hidden';
    if (show > 0) {
      const lift = ramp(.853, .89, p);
      hud.style.transform = `translateY(${(1 - show) * 30 + (44 - 43 * lift) * box.height / 100}px) scale(${.96 + .04 * show})`;
      measure(hud, Math.max(0, Math.min(20, tau)));
    }
  };
}

// Seven complete, concatenated RIFF/WebP files per request. No video seek latency.
async function loadGroup(group, frames, signal) {
  const url = asset('motion-' + String(group + 1).padStart(2, '0') + '.bin');
  const response = await fetch(url, {signal});
  if (!response.ok) throw Error('Missing motion group ' + group);
  const raw = await response.arrayBuffer();
  const data = new DataView(raw);
  let start = 0;
  for (let j=0; j<7; j++) {
    if (data.getUint32(start) !== 0x52494646 || data.getUint32(start+8) !== 0x57454250) throw Error('Invalid WebP');
    const end = start + data.getUint32(start+4,true) + 8;
    if (end > data.byteLength || end <= start + 12) throw Error('Incomplete WebP');
    frames[1+group*7+j] = URL.createObjectURL(new Blob([raw.slice(start,end)], {type:'image/webp'}));
    start = end;
  }
}

// Keep scroll, keyboard navigation and the existing guided tour on one timeline.
// The picture follows the scroll position through a short spring, so wheel steps glide.
async function mount(sticky) {
  const controller = new AbortController();
  const {signal} = controller;
  const layer = document.createElement('div');
  layer.className='ic-story';
  layer.innerHTML=markup();
  const frames=[asset('system.webp')];
  const hero=sticky.parentElement;
  let raf=0;
  const stop = () => {
    cancelAnimationFrame(raf);
    controller.abort();
    frames.slice(1).forEach(f=>URL.revokeObjectURL(f));
    sticky.classList.remove('studio-ready');
    layer.remove();
  };
  const style=document.getElementById('studio-style');
  try {
    if (!style?.sheet) throw Error('Studio stylesheet unavailable');
    const world = createWorld(layer.querySelector('canvas.world'));
    const small = Math.min(innerWidth * .52, innerHeight * .92) * Math.min(2, devicePixelRatio || 1) < 1100;
    const images=[...layer.querySelectorAll('img[src]')];
    await Promise.all([...images.map(img=>img.decode()), world.load(small)]);
    if(!sticky.isConnected) return stop();
    sticky.append(layer);
    world.resize();
    const render = director(layer,frames,world);
    const target = () => {
      const rect=hero.getBoundingClientRect();
      return clamp(-rect.top/Math.max(1,rect.height-innerHeight));
    };
    let shown = target(), then = performance.now(), clockTime = 0;
    const visible = () => { const r = hero.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    const frame = now => {
      raf = 0;
      if(!sticky.isConnected) return stop();
      const dt = Math.min(.05, (now - then) / 1000);
      then = now;
      const goal = target();
      if (staticMode()) shown = goal;
      else shown += (goal - shown) * (1 - Math.exp(-dt / .12));
      if (Math.abs(goal - shown) < 1e-5) shown = goal;
      clockTime += dt;
      render(shown, clockTime);
      // Keep animating while the hero is on screen: the eluent never stops flowing.
      if (visible() && (!staticMode() || Math.abs(goal - shown) > 0)) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && visible()) { then = performance.now(); raf = requestAnimationFrame(frame); } };
    render(shown, 0);
    sticky.classList.add('studio-ready');
    window.addEventListener('scroll',wake,{passive:true,signal});
    window.addEventListener('resize',() => { world.resize(); wake(); },{signal});
    reduced.addEventListener('change',wake,{signal});
    wake();
    enhanceSections(signal).catch(err=>console.warn("Keeping original system view",err));
    if(staticMode())return;
    // Load the original moving camera only for the short travelling shot.
    const buffer=[];
    let cursor=0;
    async function read() { while(cursor<12 && !signal.aborted) await loadGroup(cursor++,buffer,signal); }
    try {
      await Promise.all([read(),read(),read()]);
      frames.push(...buffer.slice(1));
      wake();
    } catch {
      buffer.forEach(f=>URL.revokeObjectURL(f));
    }
  } catch(err) {
    stop();
    console.warn('Using the built-in IC scene',err);
  }
}
function start() {
  const sticky=document.querySelector('#top .hero__sticky');
  if(!sticky) return false;
  mount(sticky);
  return true;
}
if(!start()) {
  const watcher=new MutationObserver(()=>{ if(start()) watcher.disconnect() });
  watcher.observe(document.getElementById('root'),{childList:true,subtree:true});
}
