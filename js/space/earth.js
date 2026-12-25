/* js/space/earth.js — The Earth, as it looks from 542 km up. It isn't a ball made of triangles: for every pixel the line of
   sight is followed down through the air to the ground, so the horizon is smooth and the air glows as real air does.
   Real: the land's colours (NASA's Blue Marble), the coastlines (Natural Earth, kept as distances to the shore so that they
   stay sharp close up), the city lights, the shapes of the clouds, the thickness of the air and what it does to light, the
   ring of green airglow at 95 km, and where the northern and southern lights are. Worked out here: the finer detail, and
   the lightning. Sources: assets/CREDITS.md.
   Part of the kogason2010 lab. Scripts load in order from index.html and share one scope. */
"use strict";

const EAR = { day: { value: null }, data: { value: null }, thin: { value: null }, aurora: { value: 0 }, sharp: { value: 1 } };
const SP_SIZE = LIGHT ? "-2k" : "";
const spPicture = name => new Promise((yes, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => yes(i), () => yes(i)); i.onerror = () => no(new Error("Could not load " + name)); i.src = "assets/space/" + name; });
const spTexture = (img, o) => { const t = new THREE.Texture(img); Object.assign(t, { wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: Math.min(QUALITY === "high" ? 16 : LIGHT ? 2 : 8, renderer.capabilities.getMaxAnisotropy()), needsUpdate: true }, o); return t; };

/* ---------- how much sunlight is left after a way through the air ---------- */
// for a height and a slope: worked out once (Rayleigh scattering by air, Mie by haze, and what ozone takes out)
const AIR = { top: 16, ray: [0.0370, 0.0860, 0.2110], mie: 0.0255, ozone: [0.00414, 0.01200, 0.00054], hr: 1.334, hm: 0.188 };
function airTable() {
  const W = 128, H = 48, px = new Uint16Array(W * H * 4), R = ORB.R, T = R + AIR.top, full = Math.sqrt(T * T - R * R), half = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const rho = y / (H - 1) * full, r = Math.sqrt(rho * rho + R * R), near = T - r, far = rho + full, d = Math.max(1e-4, near + x / (W - 1) * (far - near)), mu = Math.max(-1, Math.min(1, (T * T - r * r - d * d) / (2 * r * d))); let a = 0, b = 0, c = 0; const N = 48;
    for (let i = 0; i < N; i++) { const s = (i + 0.5) / N * d, h = Math.sqrt(r * r + s * s + 2 * r * mu * s) - R; a += Math.exp(-h / AIR.hr); b += Math.exp(-h / AIR.hm); c += Math.max(0, 1 - Math.abs(h - 3.92) / 2.35); }
    for (let k = 0; k < 3; k++) px[(y * W + x) * 4 + k] = half(Math.exp(-(AIR.ray[k] * a + AIR.mie * 1.1 * b + AIR.ozone[k] * c) * d / N)); px[(y * W + x) * 4 + 3] = half(1);
  }
  const t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const v3 = a => `vec3(${a.map(x => x.toFixed(5)).join(", ")})`;
const AIR_GLSL = `
  uniform sampler2D uThin; const float R = ${ORB.R.toFixed(1)}, TOP = ${(ORB.R + AIR.top).toFixed(1)}, FULL = ${Math.sqrt(Math.pow(ORB.R + AIR.top, 2) - ORB.R * ORB.R).toFixed(4)};
  vec3 sunThrough(float r, float mu) {   // what reaches a point r from the Earth's middle, from a Sun whose height there is mu (its sine)
    float rho = sqrt(max(0.0, (r - R) * (r + R))), d = max(0.0, -r * mu + sqrt(max(0.0, r * r * (mu * mu - 1.0) + TOP * TOP))), x = (d - (TOP - r)) / (rho + FULL - TOP + r), low = -rho / r;
    return texture2D(uThin, vec2(0.5 / 128.0 + clamp(x, 0.0, 1.0) * 127.0 / 128.0, 0.5 / 48.0 + rho / FULL * 47.0 / 48.0)).rgb * smoothstep(low - 0.006, low + 0.006, mu); }
  vec3 airAt(float h) { return vec3(exp(-h / ${AIR.hr}), exp(-h / ${AIR.hm}), max(0.0, 1.0 - abs(h - 3.92) / 2.35)); }`;

function earthShader() {
  const G2 = renderer.capabilities.isWebGL2, steps = QUALITY === "high" ? 14 : LIGHT ? 7 : 10, curtains = QUALITY === "high" ? 44 : LIGHT ? 0 : 24, pole = [80.7, -72.7].map(x => x * _RAD);
  return `
  varying vec3 vDir; uniform vec3 uSun, uMoon, uCentre; uniform mat3 uGround; uniform float uTime, uDay, uAurora; uniform sampler2D uLand, uData, uNoise; ${SP_OUT} ${AIR_GLSL}
  #define PI 3.14159265
  ${G2 ? "#define PIC(t, u) textureGrad(t, u, gx, gy)" : "#define PIC(t, u) texture2D(t, u)"}
  float sq(float x) { return x * x; }
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 w3; vec4 rough3(vec3 p, float s) { p *= s; return texture2D(uNoise, p.yz) * w3.x + texture2D(uNoise, p.zx + 0.37) * w3.y + texture2D(uNoise, p.xy + 0.71) * w3.z; }
  vec2 mapAt(vec3 g) { return vec2(atan(g.y, g.x) / (2.0 * PI) + 0.5, asin(clamp(g.z, -1.0, 1.0)) / PI + 0.5); }
  vec2 gx, gy;
  // the clouds: how thick, at a place on the ground. The picture gives the weather; the noise gives it edges
  float cloudAt(vec3 g, vec4 a, vec4 b, float near) {
    vec2 u = mapAt(g + (a.rgb - 0.5) * 0.0030); float c = PIC(uData, u).b, e = a.g * 0.30 + b.r * 0.30 + b.g * 0.25 + b.b * 0.15; e = mix(0.5, e, near);
    c = clamp(c * 1.22 - (1.0 - smoothstep(0.25, 0.75, e)) * (0.44 - 0.34 * c), 0.0, 1.0); return c * (1.35 - 0.35 * c);
  }
  float beamR(float c) { return 0.0596831 * (1.0 + c * c); }
  float beamM(float c) { float g = 0.76; return 0.1193662 * (1.0 - g * g) * (1.0 + c * c) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * c, 1.5)); }
  ${curtains ? `
  // the northern and southern lights: thin curtains, green low down and red high up, in a ring round each magnetic pole
  vec3 lightsAt(vec3 p) {
    float h = length(p) - R; vec3 g = uGround * (p / (h + R)); const vec3 MP = ${v3([Math.cos(pole[0]) * Math.cos(pole[1]), Math.cos(pole[0]) * Math.sin(pole[1]), Math.sin(pole[0])])};
    float s = dot(g, MP), l = asin(clamp(abs(s), 0.0, 1.0)) * 57.29578; if (l < 58.0 || l > 78.0) return vec3(0.0); vec3 e = normalize(cross(vec3(0.0, 0.0, 1.0), MP)), f = cross(MP, e); vec2 q = vec2(dot(g, e), dot(g, f));
    vec2 w = texture2D(uNoise, q * 1.1 + uTime * 0.0011).rg - 0.5; float ring = exp(-sq((l - 66.5 - w.x * 7.0) / 2.6)); vec4 n = texture2D(uNoise, q * 2.3 + w * 0.35 + vec2(uTime * 0.0016, 0.0));
    float fold = exp(-sq((n.r - 0.5) * 26.0)) + 0.6 * exp(-sq((n.g - 0.46) * 30.0)), pleat = 0.45 + 1.1 * texture2D(uNoise, q * 23.0 + w).b; float base = 15.2 + n.g * 2.0;
    float low = smoothstep(base - 0.4, base + 0.7, h) * exp(-max(0.0, h - base) / 4.6), high = smoothstep(base + 2.0, base + 9.0, h) * exp(-max(0.0, h - base - 6.0) / 9.0);
    return (vec3(0.12, 1.0, 0.36) * low * pleat + vec3(0.95, 0.10, 0.22) * high * 0.30 + vec3(0.45, 0.20, 0.95) * smoothstep(1.2, 0.0, abs(h - base)) * 0.18) * (fold + 0.10) * ring * smoothstep(0.02, -0.16, dot(p, uSun) / (h + R));
  }` : ""}
  void main() {
    float dim = sqrt(2.3 / clamp(uExpo, 0.6, 2.3));   // what's faint is helped along while the Sun is still on the station, and the picture's darker for it
    vec3 rd = normalize(vDir), ro = cameraPosition - uCentre; float r0 = length(ro), b = dot(ro, rd); vec3 foot = ro - rd * b; float miss = length(foot), mu0 = dot(rd, uSun);
    if (miss > R + 44.0 || (b > 0.0 && r0 > R + 44.0)) discard;   // clear of the air, and the lights in it
    float dith = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), px = max(length(fwidth(rd)) * 0.72 * abs(b), 0.004), solid = clamp(0.5 - (miss - R) / px, 0.0, 1.0);
    if (b > 0.0) solid = 0.0; float tG = -b - sqrt(max(0.0, (R - miss) * (R + miss))); vec3 col = vec3(0.0), through = vec3(1.0);

    /* ---- the ground, the sea and the clouds ---- */
    if (solid > 0.0) {
      vec3 P = ro + rd * tG, N = normalize(P), g = uGround * N; vec2 uv = mapAt(g); gx = dFdx(uv); gy = dFdy(uv); gx.x -= floor(gx.x + 0.5); gy.x -= floor(gy.x + 0.5); gx = clamp(gx, -0.02, 0.02); gy = clamp(gy, -0.02, 0.02);
      w3 = pow(abs(g), vec3(6.0)); w3 /= w3.x + w3.y + w3.z; float foot_ = max(length(fwidth(rd)) * 0.72 * tG, 0.002) / max(0.06, -dot(rd, N)), nearA = smoothstep(6.0, 0.6, foot_), nearB = smoothstep(2.4, 0.25, foot_);   // how many units a pixel covers: no finer detail than that
      vec4 A = mix(vec4(0.5), rough3(g, 11.0), nearA), B = mix(vec4(0.5), rough3(g, 83.0), nearB), C = mix(vec4(0.5), rough3(g, 233.0), smoothstep(1.2, 0.10, foot_)), F = mix(vec4(0.5), rough3(g, 610.0), smoothstep(0.45, 0.04, foot_));
      vec4 data = PIC(uData, uv + (B.rg - 0.5) * 0.00025); vec3 pic = PIC(uLand, uv + ((B.gr - 0.5) * 0.0011 + (C.rg - 0.5) * 0.0007) * nearB).rgb, land = pic; ${G2 ? "{ const vec3 Y = vec3(0.3, 0.6, 0.1); float soft = dot(textureGrad(uLand, uv, max(abs(gx), vec2(0.0007)) * 3.0, max(abs(gy), vec2(0.0007)) * 3.0).rgb, Y); land *= clamp(1.0 + 1.1 * (dot(land, Y) / max(0.02, soft) - 1.0), 0.55, 1.5); }" : ""} land *= land * (0.6 + 0.4 * land);   // (roughly undoing the screen's gamma)
      float shore = (data.r - 0.502) * 32.0 + (B.r - 0.5) * 1.2 + (F.g - 0.5) * 0.7, wide = max(0.35, foot_ * 1.8), isLand = smoothstep(-wide, wide, shore);
      float mu = dot(N, uSun), dusk = smoothstep(0.10, -0.12, mu); vec3 sunT = sunThrough(R + 0.01, mu), view = -rd; float vN = max(0.02, dot(view, N));
      // the land, with its colours drawn out a little and roughened close up
      float grey = dot(land, vec3(0.3, 0.6, 0.1)); float rug = 1.0 - abs(2.0 * B.r - 1.0) * 1.0, fine = (B.g - 0.5) * 0.9 + (C.r - 0.5) * 0.9 + (F.r - 0.5) * 0.8 + (B.b - 0.5) * 0.5, patch_ = smoothstep(0.42, 0.58, B.b * 0.35 + C.b * 0.40 + F.g * 0.25); land *= mix(vec3(0.74, 0.84, 0.76), vec3(1.26, 1.15, 1.18), mix(0.5, patch_, nearB)); land = (max(vec3(0.0), mix(vec3(grey), land, 1.08)) * 3.0 + vec3(0.016, 0.019, 0.008)) * clamp(1.0 + fine * 0.95 + (rug - 0.7) * 0.35 * nearB, 0.3, 1.9); 
      // the sea: deep blue, green-blue where it's shallow, with the Sun spread over its waves
      vec3 deep = mix(vec3(0.0035, 0.0145, 0.042), pic * pic * vec3(0.55, 0.9, 0.9), 0.55), sea = deep * (0.85 + 0.3 * A.g) + vec3(0.004, 0.042, 0.048) * smoothstep(-26.0, 0.0, shore) * smoothstep(0.1, 0.6, data.r);
      vec3 hv = normalize(view + uSun); float wind = 0.030 + 0.050 * A.r + 0.02 * (B.r - 0.5), nh = max(0.001, dot(N, hv)), t2 = (1.0 - nh * nh) / (nh * nh), glint = exp(-t2 / wind) / (4.0 * PI * wind * nh * nh * nh * nh * max(0.08, vN)), fres = 0.02 + 0.98 * pow(clamp(1.0 - dot(view, hv), 0.0, 1.0), 5.0), skyF = 0.02 + 0.65 * pow(clamp(1.0 - vN, 0.0, 1.0), 5.0);
      // clouds, and the shade they throw, a little way off from the Sun
      vec3 along = uSun - N * mu; along /= max(0.05, length(along)); float off = clamp(1.5 * sqrt(max(0.0, 1.0 - mu * mu)) / max(mu, 0.16), 0.4, 8.0); vec3 gs = uGround * normalize(P + along * off);
      float c = cloudAt(g, A, B, nearA), cs = cloudAt(gs, A, B, nearA * 0.8), up = cloudAt(uGround * normalize(P + along * 0.9), rough3(g + uGround * along * 0.0009, 11.0), B, nearA); c *= 0.90 + 0.16 * F.g;
      float shade = 1.0 - 0.72 * cs * smoothstep(0.0, 0.08, mu); vec3 sunE = ${SP_E0.toFixed(1)} * sunT, sky = vec3(0.30, 0.55, 1.0) * ${(SP_E0 * 0.055).toFixed(2)} * smoothstep(-0.12, 0.35, mu);
      vec3 ground = mix(sea * (sunE * max(mu, 0.0) * shade + sky * 1.5) / PI + (sunE * glint * fres * max(mu, 0.0) * shade * 0.8 + sky * skyF * 0.45), land * (sunE * max(mu, 0.0) * shade + sky) / PI, isLand);
      float relief = clamp(1.0 + (c - up) * 2.6, 0.30, 1.6), puff = 0.80 + 0.22 * A.r + 0.50 * (B.g - 0.5) + 0.30 * (B.b - 0.5) + 0.25 * (F.r - 0.5); vec3 sunC = sunThrough(R + 1.7, mu) * vec3(1.0, 1.02, 1.06); vec3 white = vec3(1.00, 1.05, 1.13) * puff * (0.72 + 0.40 * c) * (${SP_E0.toFixed(1)} * sunC * (max(mu, 0.0) * 0.92 + 0.02 * smoothstep(-0.05, 0.05, mu)) * mix(1.0, relief, 0.75) + sky * 1.3) / PI;
      // night: the cities, the Moon on the clouds, and storms
      vec3 lamps = vec3(0.0); if (dusk > 0.0) {
        // cities: white-hot in the middle, thinning out into orange streets, with main roads between them
        float l = PIC(uData, uv + ((B.rg - 0.5) * 0.0010 + (C.gr - 0.5) * 0.0008) * nearB).g, halo = ${G2 ? "textureLod(uData, uv, 3.2).g" : "l"}, dens = smoothstep(0.06, 0.95, l), tw = clamp((mix(0.5, B.b, nearB) * 0.25 + C.b * 0.35 + F.r * 0.40 - 0.5) * 3.6 + 0.5, 0.0, 1.0);
        float spots = smoothstep(1.02 - dens * 0.95, 1.30 - dens * 0.80, tw), roads = smoothstep(0.045, 0.0, abs(C.r - 0.5)) * 0.55 * step(0.001, abs(C.r - 0.5)) + smoothstep(0.022, 0.0, abs(B.r - 0.5)) * 0.8 * step(0.0005, abs(B.r - 0.5));
        float lit = mix(dens * (0.35 + dens), dens * (0.10 + 0.25 * dens) + (0.3 + 0.7 * dens) * sqrt(dens) * (spots * 1.7 + roads * nearB), nearA); lamps = mix(vec3(1.0, 0.47, 0.14), vec3(1.0, 0.83, 0.58), clamp(dens * 0.75 + spots * 0.45 - 0.15, 0.0, 1.0)) * lit * 0.62 * (1.0 - 0.90 * c);
        lamps = (lamps + vec3(1.0, 0.52, 0.20) * halo * halo * (0.10 + 0.35 * c)) * dusk * dim;
        float full = 0.5 - 0.5 * dot(uSun, uMoon), moon = max(0.0, dot(N, uMoon)) * full * full * 0.075 * dusk * dim; ground += mix(sea * 1.4 + 0.004, land * 0.8, isLand) * vec3(0.55, 0.72, 1.0) * moon; white += vec3(0.50, 0.66, 1.0) * moon * puff * (0.45 + 0.5 * c) * (0.55 + 0.6 * relief * 0.5);
        vec2 q = uv * vec2(96.0, 48.0), id = floor(q); float when = uTime * 0.9 + h21(id) * 40.0, k = floor(when), hit = step(0.93, h21(id + k * 1.7)), t = fract(when), zap = hit * (exp(-t * 14.0) + 0.7 * exp(-abs(t - 0.22) * 30.0)); vec2 o = q - id - 0.25 - 0.5 * vec2(h21(id + 3.1), h21(id + 8.7)); o.x *= max(0.3, sqrt(1.0 - g.z * g.z)) ;
        white += vec3(0.62, 0.72, 1.0) * zap * exp(-dot(o, o) * 60.0) * smoothstep(0.35, 0.8, c) * smoothstep(0.72, 0.3, abs(g.z)) * dusk * 2.2 * (0.4 + 1.2 * B.r); }
      col = mix(ground + lamps * (1.0 - c * 0.2), white, clamp(c * 0.97, 0.0, 1.0)) + lamps * c * 0.12;
    }

    /* ---- the air, in steps along the line of sight ---- */
    float gate = (TOP - miss) * (TOP + miss); vec3 glow = vec3(0.0), tau = vec3(0.0);
    if (gate > 0.0) {
      float h2 = sqrt(gate), t0 = max(0.0, -b - h2), t1 = -b + h2; bool down = miss < R && b < 0.0; if (down) t1 = tG;
      float hazy = mix(1.0, 0.62, solid); vec3 sr = vec3(0.0), sm = vec3(0.0), sa = vec3(0.0); float was = 0.0;
      for (int i = 0; i < ${steps}; i ++) {
        // more of them where the air is thickest: at the ground, or at the lowest point of a line that misses it
        float x = (float(i) + 1.0) / float(${steps}), xm = (float(i) + 0.25 + 0.5 * dith) / float(${steps}), k, km;
        if (down) { k = 1.0 - (1.0 - x) * (1.0 - x); km = 1.0 - (1.0 - xm) * (1.0 - xm); } else { float y = x * 2.0 - 1.0, ym = xm * 2.0 - 1.0; k = 0.5 + 0.5 * y * (0.35 + 0.65 * abs(y)); km = 0.5 + 0.5 * ym * (0.35 + 0.65 * abs(ym)); }
        float dt = (k - was) * (t1 - t0); was = k; vec3 p = ro + rd * (t0 + km * (t1 - t0)); float r = length(p); vec3 a = airAt(max(0.0, r - R)); vec3 od = (${v3(AIR.ray)} * a.x + ${(AIR.mie * 1.1).toFixed(5)} * a.y + ${v3(AIR.ozone)} * a.z) * dt;
        float m = dot(p, uSun) / r; vec3 T = exp(-(tau + od * 0.5)), s = sunThrough(r, m) * T * dt * hazy; sr += s * a.x; sm += s * a.y; sa += T * a.x * dt * smoothstep(-0.18, 0.25, m); tau += od;
      }
      glow = ${SP_E0.toFixed(1)} * (sr * ${v3(AIR.ray)} * beamR(mu0) + sm * ${AIR.mie.toFixed(5)} * beamM(mu0) + sa * ${v3(AIR.ray)} * vec3(0.8, 1.0, 1.15) * 0.0105);   // (the last: light that has bounced about in the air more than once)
      through = exp(-tau * hazy);
    }
    // the airglow: a thin green shell of oxygen 95 km up, with a fainter amber one of sodium just under it
    vec3 low3 = normalize(foot); float dark = smoothstep(0.02, -0.22, dot(b < 0.0 ? low3 : normalize(ro), uSun)), hh = miss - R; if (b < 0.0) { float edge = exp(-sq((hh - 14.4) / 0.85)), fill = hh < 14.4 ? 0.30 / sqrt(1.0 + (14.4 - hh) * 0.55) : 0.0; glow += (vec3(0.16, 0.62, 0.26) * (edge + fill * 0.55) + vec3(0.45, 0.24, 0.08) * (exp(-sq((hh - 12.9) / 0.9)) * 0.6 + fill * 0.2)) * dark * dim * 0.020 * (hh < 0.0 ? 0.30 : 1.0); }
    ${curtains ? `if (uAurora > 0.0 && b < 0.0) {
      float hi = sqrt(max(0.0, (R + 44.0 - miss) * (R + 44.0 + miss))), lo = miss < R + 14.5 ? sqrt((R + 14.5 - miss) * (R + 14.5 + miss)) : 0.0; vec3 s = vec3(0.0); float d = (hi - lo) / float(${curtains / 2}), j = 0.25 + 0.5 * dith;
      for (int i = 0; i < ${curtains / 2}; i ++) { float t = lo + (float(i) + j) * d; s += lightsAt(ro + rd * max(0.0, -b - t)); if (miss > R) s += lightsAt(ro + rd * (-b + t)); }
      glow += s * d * 0.011 * uAurora * dim; }` : ""}
    col = mix(vec3(0.0), col * through, solid) + glow; float seen = (1.0 - solid) * dot(through, vec3(0.3, 0.5, 0.2));
    if (uDirect > 0.5) seen *= 1.0 - smoothstep(0.0, 0.6, dot(glow, vec3(0.3))); gl_FragColor = spOut(col, seen);
  }`;
}
async function buildEarth(parent) {
  const [land, coast, lights, clouds] = await Promise.all(["earth-day", "earth-coast", "earth-lights", "earth-clouds"].map(n => spPicture(n + SP_SIZE + ".webp")));
  EAR.day.value = spTexture(land); EAR.thin.value = airTable();
  // the other three are each a single shade: put together, they're one picture to look things up in instead of three
  const w = coast.width, h = coast.height, rt = new THREE.WebGLRenderTarget(w, h, { wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: EAR.day.value.anisotropy }), t = [coast, lights, clouds].map(i => spTexture(i, { generateMipmaps: false, minFilter: THREE.LinearFilter, anisotropy: 1 }));
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { a: { value: t[0] }, b: { value: t[1] }, c: { value: t[2] } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "varying vec2 vUv; uniform sampler2D a, b, c; void main() { gl_FragColor = vec4(texture2D(a, vUv).r, texture2D(b, vUv).r, texture2D(c, vUv).r, 1.0); }" }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q);
  const T = renderer.getRenderTarget(), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(T); renderer.toneMapping = tm; t.forEach(x => x.dispose()); m.dispose(); EAR.data.value = rt.texture;
  // drawn over the sky, which it dims by as much as the air in front of it does
  const mat_ = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, extensions: { derivatives: true }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { ...SPU, uView: spView, uLand: EAR.day, uData: EAR.data, uThin: EAR.thin, uAurora: EAR.aurora, uCentre: { value: EARTH.c } }, vertexShader: SP_FAR, fragmentShader: earthShader() });
  SPX.earth = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat_); SPX.earth.frustumCulled = false; SPX.earth.renderOrder = -28; parent.add(SPX.earth);
}
