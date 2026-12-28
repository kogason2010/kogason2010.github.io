// Matching orthographic camera field for all three Blender sections, in model units.
// The animations are magnified explanations, not simulated instrument telemetry.
export const bands = [
  // Formula, tR (min), relative height and colour from EPA_A / ANION_COLORS.
  ['F⁻',4.46,2.7,'#63d3ff'], ['Cl⁻',7.72,12,'#7cb8ff'],
  ['NO₂⁻',9.84,2.55,'#999dff'], ['Br⁻',13.10,1.6,'#b78dff'],
  ['NO₃⁻',15.80,1.85,'#dc8fe0'], ['PO₄³⁻',16.70,3.1,'#ff9c8c'],
  ['SO₄²⁻',18.40,5,'#ffbf6a']
];
export const clamp = x => Math.max(0,Math.min(1,x));
export function ramp(a,b,x) {
  const p = clamp((x-a)/(b-a));
  return p*p*(3-2*p);
}
const steps = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
export const url = name => new URL('./art/'+name+'.webp',import.meta.url).href;
export const swatches = bands.map(([name,,,c])=>`<span style="--ion:${c}">${name}</span>`).join('');
const cutaway = (type, content) => `<div class="cut cut-${type}">
  <img src="${url(type)}" srcset="${url(type+'-small')} 960w, ${url(type)} 1728w" sizes="(max-width:900px) 96vw, 56vw" alt="" decoding="async">
  <svg viewBox="-80 -45 160 90" aria-hidden="true">${content}</svg>
</div>`;

export function column() {
  return cutaway('column',bands.map((b,i)=>`<g class="band" fill="${b[3]}">
    <ellipse rx="2.5" ry="6.9" opacity=".34" style="filter:blur(.8px)"/>
    ${steps(24,j=>`<circle cx="${1.76*Math.sin(23*j+i)*Math.cos(9*j)}" cy="${((j*7+i*5)%24-11.5)*.53}" r="${.23+.17*(j%4)/3}"/>`)}
  </g>`).join('')+`<path stroke="#8ceaff" d="M-77 0H-66m-3-1.4 3 1.4-3 1.4 M66 0H77m-3-1.4 3 1.4-3 1.4" stroke-width=".38" fill="none"/>`);
}
export function moveBands(el,p) {
  el.querySelectorAll('.band').forEach((g,i)=>{
    // Keep the resin stationary. All seven bands begin together.
    const s=clamp((p-.06)/.92);
    const x=-31+76*s*(bands[0][1]/bands[i][1]);
    const target=p<.06?-59+p*28/.06:x;
    g.setAttribute('transform',`translate(${target} 0) scale(${.64+.46*s} ${p<.06?.62:1})`);
  });
}
export function membrane() {
  return cutaway('supp',`
    <g class="exchange" font-size="3.35" font-weight="600" text-anchor="middle">
      ${steps(6,i=>`<g transform="translate(${-33+i*13} 0)">
        <path d="M0 -12v7m-1-1.5L0-5l1-1.5 M0 4v7m-1-1.5L0 11l1-1.5" fill="none" stroke="#d1eafa" stroke-width=".29" opacity=".6"/>
        <text class="incoming" fill="#95f4ff">H⁺</text>
        <text class="outgoing" fill="#ffb97c">Na⁺</text>
      </g>`)}
    </g>
    <g class="stream" fill="#f5acfb">${steps(20,i=>`<circle cx="${-99+5*i}" cy="${Math.cos(i*3.1)*1.6}" r=".42"/>`)}</g>`);
}
export function exchange(el,t,cation=false) {
  const a=el.querySelector('.exchange');
  if (a.dataset.cation!==String(cation)) {
    a.dataset.cation=String(cation);
    a.querySelectorAll('path').forEach(g=>g.setAttribute('transform',cation?'scale(1 -1)':'scale(1 1)'));
    a.querySelectorAll('.incoming').forEach(g=>g.textContent=cation?'OH⁻':'H⁺');
    a.querySelectorAll('.outgoing').forEach(g=>g.textContent=cation?'MSA⁻':'Na⁺');
  }
  const dy=cation?-1:1;
  a.querySelectorAll('text').forEach((g,j)=>{
    const x=(t+Math.floor(j/2)*.31)%1;
    g.setAttribute('y',1+dy*(x*11+(j%2?0:-11)));
    g.style.opacity=.25+.75*Math.sin(Math.PI*x);
  });
  el.querySelectorAll('.stream circle').forEach((dot,i)=>dot.setAttribute('cx',-42+84*((i/20+t*.35)%1)));
}
export function cell() {
  return cutaway('cell',`
    <path stroke="#94e3ff" stroke-width=".32" d="M-51 0H51" stroke-dasharray="1.1 1.8" opacity=".7"/>
    <g class="pulse">${bands.map(b=>`<g fill="${b[3]}"><ellipse rx="5" ry="2" opacity=".6" style="filter:blur(.8px)"/>
      ${steps(15,j=>`<circle r=".31" cx="${4*Math.cos(j*18.3)}" cy="${1.05*Math.sin(j*32)}"/>`)}</g>`).join('')}</g>`);
}
export function signal(t) {
  return bands.reduce((sum,[,rt,height])=> sum+height*Math.exp(-.5*((t-rt)*Math.sqrt(4200)/rt)**2),
    .06-.35*Math.exp(-.5*((t-2.7)/.06)**2));
}
const X=t=>50+t*29.2, Y=v=>217-14.5*v;
export function plot() {
  const path=steps(1601,i=>`${i?'L':'M'}${X(i/80).toFixed(2)} ${Y(signal(i/80)).toFixed(2)}`);
  return `<svg viewBox="0 0 660 265" class="plot" role="img" aria-label="Illustrative suppressed conductivity trace redrawn from EPA 300.1 Part A data">
    <g fill="#adbed6" font-size="13" text-anchor="middle">
      <text x="50" y="20" text-anchor="start">µS/cm</text>
      ${[0,4,8,12].map(v=>`<path d="M50 ${Y(v)}H634" stroke="#97bad1" opacity=".18"/><text x="31" y="${Y(v)+4}">${v}</text>`).join('')}
      ${[0,5,10,15,20].map(v=>`<text x="${X(v)}" y="240">${v}</text>`).join('')}
      <text x="342" y="258">Retention time (min)</text>
    </g>
    <path d="${path}" stroke="#899fbf" stroke-width="1.2" fill="none" opacity=".22"/>
    <clipPath id="measured"><rect class="reveal" x="48" width="0" height="233"/></clipPath>
    <path clip-path="url(#measured)" d="${path}" stroke="#88e8ff" stroke-width="2.2" fill="none" stroke-linejoin="round"/>
    ${bands.map(([formula,rt,h,c],i)=>`<text class="apex" x="${X(rt)+(i===4?-9:i===5?6:0)}" y="${Y(h)-12-(i===5?10:0)}" text-anchor="middle" fill="${c}" font-size="14" font-weight="500">${formula}</text>`).join('')}
    <circle class="pen" r="3.5" fill="#efffff"/>
  </svg>`;
}
export function measure(el,t) {
  el.querySelector('.reveal').setAttribute('width',X(t)-47);
  const pen=el.querySelector('.pen');
  pen.setAttribute('cx',X(t));pen.setAttribute('cy',Y(signal(t)));
  el.querySelectorAll('.apex').forEach((g,i)=>g.style.opacity=ramp(bands[i][1]-.01,bands[i][1]+.1,t));
  el.querySelectorAll('.pulse g').forEach((g,i)=>{
    const d=(t-bands[i][1])*85;
    g.setAttribute('transform',`translate(${d} 0)`);
    g.style.opacity=1-ramp(30,37,Math.abs(d));
  });
  el.querySelector('.minute').textContent=t.toFixed(2)+' min';
}

