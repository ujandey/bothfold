// The Bothfold Philosophy: a pinned, scroll-driven journey along a route with four stages.
// The interaction model follows lainagency.com's process section: a pinned stage, damped scroll
// mapping, camera keyframes and depth-faded particles. The route itself is bothfold's: two strands,
// Design (Verdigris) and Engineering (Pollen), start as one point at the idea, braid through the
// middle stages and fold back into one line at the outcome.
import * as THREE from 'three';

const HEX = {ink: '#071F1C', chalk: '#F2F1E7', verdigris: '#B6EBD9', pollen: '#E6EE87', morello: '#550D26'};
const v3 = hex => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); }; // sRGB, written raw
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = x => x * x * (3 - 2 * x);
const smoother = x => x * x * x * (x * (x * 6 - 15) + 10);
const PIN = {wide: 5, narrow: 4.6}; // in viewport heights; the section height in style.css is this plus one
// Where the hero's two strands cross into this section, as a share of the width (see Opening.jsx).
const STRAND_X = {wide: [.655, .675], narrow: [.92, .96]};

/* ---------- scroll mapping ---------- */
// pin progress 0..1 -> journey u 0..5 (0 overview, 1..4 stages, 5 final overview).
// The last 12% of the pin holds the final overview.
const INTRO = .07, HOLD = .88;
const toU = p => { const t = clamp(p / HOLD); return t < INTRO ? t / INTRO : 1 + (t - INTRO) / (1 - INTRO) * 4; };
// The camera rests at each stage for about a fifth of the scroll between stages, then travels.
const dwell = x => { const i = Math.floor(x), f = x - i, p = clamp((f - .1) / .8); return i + smoother(p) * .7 + p * .3; };

/* ---------- shaders ---------- */
const starVert = `
attribute float aSize; attribute float aPhase; attribute float aNear; attribute float aAlong; attribute float aTint;
uniform float uTime, uScale, uDrawn, uReveal, uPx, uFar;
varying float vAlpha; varying float vPx; varying float vLit; varying float vTint;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = -mv.z;
  float px = clamp(aSize * uScale / max(d, .1), 3.0 * uPx, 18.0 * uPx);
  gl_PointSize = px; vPx = px;
  float tw = .74 + .26 * sin(uTime * (.45 + aPhase * .7) + aPhase * 6.2831);
  float fog = smoothstep(uFar, 12.0, d) * smoothstep(.8, 3.0, d);
  float lit = aNear * smoothstep(aAlong - .012, aAlong + .02, uDrawn);
  vLit = lit; vTint = aTint;
  vAlpha = ((.15 + .1 * aSize) * tw + lit * .55) * fog * uReveal;
  gl_Position = projectionMatrix * mv;
}`;
const starFrag = `
uniform float uPx; uniform vec3 uChalk, uDesign, uEng;
varying float vAlpha; varying float vPx; varying float vLit; varying float vTint;
void main(){
  vec2 c = abs(gl_PointCoord - .5) * vPx;
  float h = vPx * .5, w = .5 * uPx;
  float a = max((1. - smoothstep(w, w + uPx, c.x)) * (1. - smoothstep(h - uPx, h, c.y)),
                (1. - smoothstep(w, w + uPx, c.y)) * (1. - smoothstep(h - uPx, h, c.x))) * vAlpha;
  if (a < .004) discard;
  vec3 tint = vTint > 1.5 ? uEng : uDesign;
  gl_FragColor = vec4(mix(uChalk, tint, vLit * step(.5, vTint)), a);
}`;
// node markers: a "x" (the cross from the hero), a ring once reached, a dashed ring while active,
// a pulse on arrival. Point 4 (the outcome) draws two rings that slide into one as the folds meet.
// Tips (the heads of the two strands) are small rotating crosses in their strand colour.
const nodeVert = `
attribute float aActive; attribute float aLit; attribute float aPulse; attribute float aTip; attribute vec3 aCol; attribute float aOut;
uniform float uPx, uReveal, uK;
varying float vActive, vLit, vPulse, vTip, vPx, vFog, vOut; varying vec3 vCol;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float px = 96.0 * uPx * uK; gl_PointSize = px; vPx = px;
  vActive = aActive; vLit = aLit; vPulse = aPulse; vTip = aTip; vCol = aCol; vOut = aOut;
  vFog = smoothstep(70.0, 14.0, -mv.z) * uReveal;
  gl_Position = projectionMatrix * mv;
}`;
const nodeFrag = `
uniform float uPx, uTime, uK, uMerge;
varying float vActive, vLit, vPulse, vTip, vPx, vFog, vOut; varying vec3 vCol;
float ring(vec2 p, float R){ return 1. - smoothstep(0., uPx * 1.1, abs(length(p) - R * uPx)); }
float arms(vec2 p, float L){
  float w = .6 * uPx;
  float a = (1. - smoothstep(w, w + uPx, abs(p.x))) * (1. - smoothstep(L * uPx - uPx, L * uPx, abs(p.y)));
  float b = (1. - smoothstep(w, w + uPx, abs(p.y))) * (1. - smoothstep(L * uPx - uPx, L * uPx, abs(p.x)));
  return max(a, b);
}
mat2 rot(float t){ return mat2(cos(t), -sin(t), sin(t), cos(t)); }
void main(){
  vec2 p = (gl_PointCoord - .5) * vPx / uK;
  float a;
  if (vTip > .5) {
    vec2 q = rot(uTime * .9) * p;
    a = max(arms(q, 7.0), ring(p, 3.5)) * .95;
  } else {
    float x = arms(rot(.7854) * p, mix(4.5, 8.0, vLit));
    float r = ring(p, 3.6) * vLit;
    if (vOut > .5) { // two folds -> one
      float off = (1. - uMerge) * 4.5;
      r = max(ring(p - vec2(off * uPx, 0.), 6.0), ring(p + vec2(off * uPx, 0.), 6.0)) * vLit;
    }
    float ang = atan(p.y, p.x);
    float dash = step(.45, fract(ang * 3.8197 + uTime * .08));
    float spin = ring(p, 17.0) * dash * vActive;
    float pulse = ring(p, 6. + vPulse * 30.) * (1. - vPulse) * step(.001, vPulse);
    a = max(max(x * mix(.4, 1., vLit), r * .9), max(spin * .7, pulse * .8));
  }
  a *= vFog;
  if (a < .004) discard;
  gl_FragColor = vec4(vCol, a);
}`;

// strands: solid or dashed, fading out near the lens (so close passes never sweep the screen) and into the fog
const lineVert = `
attribute float lineDistance; uniform float uNear;
varying float vD; varying float vFade;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = -mv.z; vD = lineDistance;
  vFade = smoothstep(uNear, uNear + 3.5, d) * smoothstep(54.0, 16.0, d);
  gl_Position = projectionMatrix * mv;
}`;
const lineFrag = `
uniform vec3 uColor; uniform float uOpacity, uDash, uGap;
varying float vD; varying float vFade;
void main(){
  if (uDash > 0. && mod(vD, uDash + uGap) > uDash) discard;
  float a = uOpacity * vFade;
  if (a < .003) discard;
  gl_FragColor = vec4(uColor, a);
}`;

/* ---------- geometry of the journey ---------- */
function journey(narrow) {
  const nodes = narrow
    ? [[-1.7, -1.7, 0], [1.5, 1.4, -5.1], [-1.5, -1.3, -10.3], [1.9, 1.5, -15.5]]
    : [[-6.1, -1.1, 0], [-1.9, 1.5, -5.1], [2.8, -1.2, -10.3], [7.4, 1.1, -15.5]];
  const N = nodes.map(n => new THREE.Vector3(...n));
  const curve = new THREE.CatmullRomCurve3(N, false, 'catmullrom', .5);
  const center = new THREE.Vector3(); N.forEach(n => center.add(n)); center.multiplyScalar(.25);
  const A = narrow ? .24 : .36, TW = Math.PI * 2 * 2, S = 720;
  const up = new THREE.Vector3(0, 1, 0), T = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
  const design = [], eng = [], fold = [];
  for (let i = 0; i < S; i++) {
    const t = i / (S - 1);
    curve.getPoint(t, P); curve.getTangent(t, T);
    Nn.crossVectors(T, up).normalize(); B.crossVectors(Nn, T).normalize();
    const th = .5 + t * TW, a = A * Math.pow(Math.sin(Math.PI * t), .85);
    const o = Nn.clone().multiplyScalar(Math.cos(th) * a).addScaledVector(B, Math.sin(th) * a);
    design.push(P.clone().add(o)); eng.push(P.clone().sub(o)); fold.push(th);
  }
  // camera keyframes: intro overview, one per stage, final overview
  const keyPos = [], keyTgt = [];
  if (narrow) {
    keyPos.push(center.clone().add(new THREE.Vector3(0, 1.2, 19))); keyTgt.push(center.clone());
    const off = [[-.5, 1.1, 7.6], [.4, -1.0, 7.8], [-.6, 1.0, 7.4], [.5, -.8, 7.8]];
    N.forEach((n, i) => { keyPos.push(n.clone().add(new THREE.Vector3(...off[i]))); keyTgt.push(n.clone().add(new THREE.Vector3(.35, -1.05, 0))); });
    const dir = N[3].clone().sub(N[0]).normalize();
    keyPos.push(center.clone().add(new THREE.Vector3(0, 35, 1.2)).addScaledVector(dir, .8)); keyTgt.push(center.clone().addScaledVector(dir, .8));
  } else {
    keyPos.push(new THREE.Vector3(1.4, .7, 15.6)); keyTgt.push(center.clone().add(new THREE.Vector3(.7, .35, 0)));
    const off = [[-1.9, 1.0, 6.2], [-1.0, -.9, 6.5], [-2.1, 1.0, 6.0], [-1.2, -.7, 6.6]];
    N.forEach((n, i) => { keyPos.push(n.clone().add(new THREE.Vector3(...off[i]))); keyTgt.push(n.clone().add(new THREE.Vector3(1.05, .25, 0))); });
    keyPos.push(new THREE.Vector3(3.4, 7.4, 13.6)); keyTgt.push(center.clone().add(new THREE.Vector3(.2, -1.6, 0)));
  }
  return {N, curve, center, design, eng, fold, keyPos, keyTgt, S, routeDir: N[3].clone().sub(N[0]).normalize()};
}
// Catmull-Rom through camera keys, segment i, local t
function span(keys, i, t, out) {
  const n = keys.length, a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[Math.min(n - 1, i + 1)], d = keys[Math.min(n - 1, i + 2)];
  const t2 = t * t, t3 = t2 * t, f = (p0, p1, p2, p3) => .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  return out.set(f(a.x, b.x, c.x, d.x), f(a.y, b.y, c.y, d.y), f(a.z, b.z, c.z, d.z));
}

/* ---------- main ---------- */
export function initPhilosophy(section) {
  const stage = section.querySelector('.phi-stage'), canvas = section.querySelector('canvas');
  const nodeEls = [...section.querySelectorAll('.phi-node')];
  const words = [...section.querySelectorAll('.phi-title .w')];
  const reveals = [...section.querySelectorAll('[data-phi-reveal]')];
  const leadIn = section.querySelector('.phi-strands'), leadPaths = [...leadIn.children];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return; // the CSS list layout is the accessible version

  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance'}); }
  catch { return; }
  section.classList.add('is-live');
  renderer.setClearColor(HEX.ink, 1);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(HEX.ink, 14, 52);
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 90);

  const isNarrow = () => innerWidth < 801 || innerWidth / innerHeight < 1;
  let narrow = isNarrow(), J, objs = [];
  const uStars = {uTime: {value: 0}, uScale: {value: 60}, uDrawn: {value: 0}, uReveal: {value: 0}, uPx: {value: 1}, uFar: {value: 52},
    uChalk: {value: v3(HEX.chalk)}, uDesign: {value: v3(HEX.verdigris)}, uEng: {value: v3(HEX.pollen)}};
  const uNodes = {uPx: {value: 1}, uTime: {value: 0}, uReveal: {value: 0}, uK: {value: 1}, uMerge: {value: 0}};
  let route = {}, nodesPts;

  function build() {
    objs.forEach(o => { o.geometry.dispose(); o.material.dispose(); scene.remove(o); }); objs = [];
    J = journey(narrow);
    // strands: solid line drawn with scroll + dashed ghost of the whole route
    const nearZ = narrow ? 2.2 : 1.6;
    const mat = (color, dash) => new THREE.ShaderMaterial({vertexShader: lineVert, fragmentShader: lineFrag, transparent: true, depthWrite: false,
      uniforms: {uColor: {value: v3(color)}, uOpacity: {value: dash ? .22 : .8}, uDash: {value: dash ? .08 : 0}, uGap: {value: .15}, uNear: {value: nearZ}}});
    const mk = (pts, color) => {
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat(color, false));
      line.computeLineDistances(); line.geometry.setDrawRange(0, 0);
      const ghost = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat(color, true));
      ghost.computeLineDistances();
      scene.add(ghost, line); objs.push(ghost, line);
      return {line, ghost};
    };
    route = {design: mk(J.design, HEX.verdigris), eng: mk(J.eng, HEX.pollen)};

    // particles: a deep field plus a cloud hugging the route
    const field = narrow ? 1100 : 2400, near = narrow ? 160 : 300, n = field + near;
    const pos = new Float32Array(n * 3), size = new Float32Array(n), phase = new Float32Array(n), nearA = new Float32Array(n), along = new Float32Array(n), tint = new Float32Array(n);
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647, (seed - 1) / 2147483646);
    const samples = J.curve.getPoints(240), sd = J.design.filter((_, i) => i % 3 === 0), se = J.eng.filter((_, i) => i % 3 === 0);
    const P = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      if (i < field) P.set((rnd() - .5) * (narrow ? 34 : 64), (rnd() - .5) * (narrow ? 44 : 38), 14 - rnd() * 64);
      else {
        const c = J.curve.getPoint(rnd()), r = .35 + rnd() * 1.5, a = rnd() * 6.2831, b = (rnd() - .5) * 3.1;
        P.set(c.x + Math.cos(a) * Math.cos(b) * r, c.y + Math.sin(b) * r * .8, c.z + Math.sin(a) * Math.cos(b) * r);
      }
      P.toArray(pos, i * 3);
      size[i] = .6 + rnd() * rnd() * 1.4; phase[i] = rnd();
      let best = 1e9, k = 0;
      for (let s = 0; s < samples.length; s++) { const d = samples[s].distanceToSquared(P); if (d < best) { best = d; k = s; } }
      nearA[i] = Math.max(0, 1 - Math.sqrt(best) / 1.9) ** 2; along[i] = k / (samples.length - 1);
      let dd = 1e9, de = 1e9;
      for (let s = 0; s < sd.length; s++) { dd = Math.min(dd, sd[s].distanceToSquared(P)); de = Math.min(de, se[s].distanceToSquared(P)); }
      tint[i] = rnd() < .55 ? (dd < de ? 1 : 2) : 0; // about half the lit dust picks up the colour of the nearer fold
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    [['aSize', size], ['aPhase', phase], ['aNear', nearA], ['aAlong', along], ['aTint', tint]].forEach(([k, a]) => g.setAttribute(k, new THREE.BufferAttribute(a, 1)));
    const stars = new THREE.Points(g, new THREE.ShaderMaterial({vertexShader: starVert, fragmentShader: starFrag, uniforms: uStars, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    scene.add(stars); objs.push(stars);
    uStars.uFar.value = narrow ? 62 : 52;

    // markers: 4 stages + 2 strand tips
    const ng = new THREE.BufferGeometry(), np = new Float32Array(18);
    J.N.forEach((v, i) => v.toArray(np, i * 3));
    ng.setAttribute('position', new THREE.BufferAttribute(np, 3));
    const f = a => new THREE.BufferAttribute(new Float32Array(a), 1);
    ng.setAttribute('aActive', f([0, 0, 0, 0, 0, 0])); ng.setAttribute('aLit', f([0, 0, 0, 0, 1, 1])); ng.setAttribute('aPulse', f([0, 0, 0, 0, 0, 0]));
    ng.setAttribute('aTip', f([0, 0, 0, 0, 1, 1])); ng.setAttribute('aOut', f([0, 0, 0, 1, 0, 0]));
    const col = new Float32Array(18), ch = v3(HEX.chalk), vd = v3(HEX.verdigris), pl = v3(HEX.pollen);
    [ch, ch, ch, ch, vd, pl].forEach((c, i) => c.toArray(col, i * 3));
    ng.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    nodesPts = new THREE.Points(ng, new THREE.ShaderMaterial({vertexShader: nodeVert, fragmentShader: nodeFrag, uniforms: uNodes, transparent: true, depthWrite: false, depthTest: false}));
    nodesPts.renderOrder = 2; nodesPts.frustumCulled = false; scene.add(nodesPts); objs.push(nodesPts);
    uNodes.uK.value = narrow ? 1.5 : 1;
    section.classList.toggle('is-narrow', narrow);
  }
  build();

  /* layout + sizes */
  const view = {w: 1, h: 1, top: 0, pin: 1, bodyW: 300};
  function measure() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const nowNarrow = isNarrow(); if (nowNarrow !== narrow) { narrow = nowNarrow; build(); }
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = narrow ? 46 : 38 * Math.min(1.8, Math.max(1, 1.6 / (w / h)) ** 1.6);
    camera.updateProjectionMatrix();
    const dpr = renderer.getPixelRatio();
    uStars.uPx.value = dpr; uNodes.uPx.value = dpr;
    uStars.uScale.value = 62 * dpr * Math.min(1.25, h / 820);
    view.w = w; view.h = h; view.pin = h * (narrow ? PIN.narrow : PIN.wide);
    view.top = section.getBoundingClientRect().top + scrollY;
    view.bodyW = nodeEls[0].querySelector('.phi-body').offsetWidth || 300;
  }

  /* state */
  let X = 0, first = true, u = 0, last = performance.now(), running = false, time = 0;
  const pointer = {x: 0, y: 0, ex: 0, ey: 0};
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = -(e.clientY / innerHeight * 2 - 1); }, {passive: true});
  const lit = [0, 0, 0, 0], pulse = [0, 0, 0, 0], pulseT = [-1, -1, -1, -1];
  let stageIdx = -2, modes = ['', '', '', ''];
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), tmp = new THREE.Vector3(), upA = new THREE.Vector3(0, 1, 0), upB = new THREE.Vector3();

  // text choreography (Web Animations, so it never waits on scroll events)
  const ease = {out: 'cubic-bezier(.22,.77,.18,1)', in: 'cubic-bezier(.55,0,1,.45)'};
  const parts = nodeEls.map(el => ({lead: el.querySelector('.phi-lead'), title: el.querySelector('.phi-t > span'), rest: [...el.querySelectorAll('.phi-body .m > span')].filter(s => !s.closest('.phi-t'))}));
  function anim(el, kf, opt) { el.getAnimations().forEach(a => a.cancel()); el.animate(kf, {fill: 'both', ...opt}); }
  const leadOn = () => narrow ? [{scale: '1 0'}, {scale: '1 1'}] : [{scale: '0 1'}, {scale: '1 1'}];
  const leadOff = () => narrow ? [{scale: '1 1'}, {scale: '1 0'}] : [{scale: '1 1'}, {scale: '0 1'}];
  function setMode(i, m) {
    if (modes[i] === m) return; const was = modes[i]; modes[i] = m;
    const el = nodeEls[i], P = parts[i];
    el.classList.toggle('is-active', m === 'active'); el.classList.toggle('is-compact', m === 'compact');
    if (m === 'active') {
      anim(P.lead, leadOn(), {duration: 700, easing: ease.out});
      [P.title, ...P.rest].forEach((s, k) => anim(s, [{transform: 'translateY(115%)'}, {transform: 'translateY(0)'}], {duration: 1000, easing: ease.out, delay: 80 + k * 55}));
    } else if (m === 'compact') {
      anim(P.lead, leadOn(), {duration: 700, easing: ease.out});
      P.rest.forEach((s, k) => anim(s, [{transform: getComputedStyle(s).transform}, {transform: 'translateY(-115%)'}], {duration: 300, easing: ease.in, delay: k * 20}));
      if (was !== 'active') anim(P.title, [{transform: 'translateY(115%)'}, {transform: 'translateY(0)'}], {duration: 900, easing: ease.out, delay: 100});
    } else {
      if (was) anim(P.lead, leadOff(), {duration: 400, easing: ease.in});
      if (was) [P.title, ...P.rest].forEach((s, k) => anim(s, [{transform: getComputedStyle(s).transform}, {transform: 'translateY(-115%)'}], {duration: 320, easing: ease.in, delay: k * 15}));
    }
  }
  parts.forEach(P => { [P.title, ...P.rest].forEach(s => s.animate([{transform: 'translateY(115%)'}], {fill: 'both', duration: 0})); P.lead.animate([{scale: narrow ? '1 0' : '0 1'}], {fill: 'both', duration: 0}); });

  function frame(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
    // scroll -> target (re-measured every frame so layout changes above never desync it)
    view.top = section.getBoundingClientRect().top + scrollY;
    const y = scrollY - view.top;
    const pinP = clamp(y / view.pin), rev = clamp((view.h * .95 + y) / (view.h * .95));
    const I = toU(pinP);
    if (first) { X = I; first = false; }
    X += (I - X) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(I - X) < 1e-4) X = I;
    u = dwell(clamp(X, 0, 5));

    // camera
    const seg = Math.min(J.keyPos.length - 2, Math.floor(u)), lt = Math.min(1, u - seg);
    span(J.keyPos, seg, lt, camPos); span(J.keyTgt, seg, lt, camTgt);
    pointer.ex += (pointer.x - pointer.ex) * (1 - Math.exp(-dt * 3)); pointer.ey += (pointer.y - pointer.ey) * (1 - Math.exp(-dt * 3));
    camera.position.copy(camPos);
    if (!narrow) { const k = clamp(u); /* still at the start, so the hero's strands meet the first point */ camera.position.x += pointer.ex * .5 * k; camera.position.y += pointer.ey * .3 * k; }
    if (narrow && seg === J.keyPos.length - 2) { // final overview on phones: turn the route upright
      const k = smooth(lt);
      tmp.copy(J.routeDir); upB.lerpVectors(upA, tmp, k).normalize(); camera.up.copy(upB);
    } else camera.up.set(0, 1, 0);
    camera.lookAt(camTgt);

    // route
    const w = clamp((u - 1) / 3), n = Math.max(0, Math.round(w * (J.S - 1)) + 1);
    const dW = Math.max(0, 1 - Math.abs(u - 2)), eW = Math.max(0, 1 - Math.abs(u - 3)), fin = clamp(u - 3.5) ;
    for (const [k, r, em] of [['design', route.design, dW], ['eng', route.eng, eW]]) {
      r.line.geometry.setDrawRange(0, n); r.line.visible = w > 5e-4;
      r.line.material.uniforms.uOpacity.value = (.42 + .58 * Math.max(em, fin, u < 1.6 ? .5 : 0)) * rev;
      r.ghost.material.uniforms.uOpacity.value = .22 * rev * (1 - .6 * clamp(u - 4));
    }
    // markers
    const ga = nodesPts.geometry.attributes, A = ga.aActive.array, L = ga.aLit.array, Pu = ga.aPulse.array, Ps = ga.position.array;
    for (let i = 0; i < 4; i++) {
      const on = u >= i + .92 ? 1 : 0;
      lit[i] += (on - lit[i]) * (1 - Math.exp(-dt * 8)); L[i] = lit[i];
      A[i] = Math.max(0, 1 - Math.abs(u - (i + 1)) * 3);
      Pu[i] = pulseT[i] < 0 ? 0 : clamp((time - pulseT[i]) / 1.6); if (Pu[i] >= 1) { pulseT[i] = -1; Pu[i] = 0; }
      if (Pu[i] > 0) Pu[i] = 1 - (1 - Pu[i]) ** 2;
    }
    const tipOn = w > .002 && w < .998 && Math.abs(w * 3 - Math.round(w * 3)) > .03 ? 1 : 0;
    const hi = Math.min(J.S - 1, Math.max(0, n - 1));
    J.design[hi].toArray(Ps, 12); J.eng[hi].toArray(Ps, 15);
    ga.aTip.array[4] = ga.aTip.array[5] = 1; L[4] = L[5] = 1; A[4] = A[5] = 0;
    ga.aLit.needsUpdate = ga.aActive.needsUpdate = ga.aPulse.needsUpdate = ga.position.needsUpdate = true;
    nodesPts.material.uniforms.uReveal.value = rev;
    // the two outcome rings only meet once both folds have arrived
    uNodes.uMerge.value = smooth(clamp((u - 3.55) / .45));
    // tips fade at stages so the marker reads cleanly
    ga.aTip.array[4] = ga.aTip.array[5] = 1;
    nodesPts.geometry.attributes.aTip.needsUpdate = true;
    if (!tipOn) { Ps[12] = Ps[15] = 1e5; }
    uStars.uTime.value = time; uStars.uDrawn.value = w; uStars.uReveal.value = rev;
    uNodes.uTime.value = time;
    renderer.render(scene, camera);

    // which stage is in focus (with hysteresis)
    let s = -1;
    for (let i = 0; i < 4; i++) { const d = Math.abs(u - (i + 1)); if (d < .08 || (stageIdx === i && d < .16)) s = i; }
    const final = u > 4.88 || (stageIdx === 4 && u > 4.8);
    if (final) s = 4;
    if (s !== stageIdx) {
      if (s >= 0 && s < 4 && s > stageIdx) pulseT[s] = time;
      stageIdx = s;
    }

    // stage labels follow their points
    nodeEls.forEach((el, i) => {
      tmp.copy(J.N[i]).project(camera);
      const x = (tmp.x * .5 + .5) * view.w, yy = (-tmp.y * .5 + .5) * view.h, on = tmp.z < 1 && tmp.z > -1;
      const vis = on && x > -view.w * .2 && x < view.w * 1.2 && yy > -view.h * .2 && yy < view.h * 1.2;
      el.style.transform = `translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,0)`;
      el.style.visibility = vis ? '' : 'hidden';
      setMode(i, s === i ? 'active' : final ? 'compact' : 'dot');
      el.classList.toggle('is-ahead', u < i + .6 && !final);
      if (!narrow) el.classList.toggle('is-left', x > view.w * .64 && !final);
      else if (s !== i) { if (el.style.getPropertyValue('--fx')) el.style.removeProperty('--fx'); }
      else { // phones: the copy sits under the point, kept on screen
        const g = view.w * .05, body = el.querySelector('.phi-body');
        const off = Math.max(g - x, Math.min(-18, view.w - g - view.bodyW - x));
        el.style.setProperty('--fx', (off + 18).toFixed(1) + 'px');
      }
    });

    // heading fills word by word as the section arrives
    const fill = clamp((rev - .2) / .7) * words.length;
    words.forEach((wd, k) => { const v = clamp(fill - k).toFixed(3); if (wd.dataset.f !== v) { wd.dataset.f = v; wd.style.setProperty('--f', v); } });
    reveals.forEach((el, k) => { const o = clamp((rev - .3 - k * .08) / .4); el.style.opacity = o.toFixed(3); el.style.transform = `translate3d(0,${((1 - o) * 12).toFixed(1)}px,0)`; });

    // the strands arriving from the hero run down to the first point, then fade as the camera moves in
    const leadFade = 1 - clamp((u - .1) / .5);
    leadIn.style.opacity = leadFade.toFixed(3);
    if (leadFade > 0) {
      tmp.copy(J.N[0]).project(camera);
      const ex = (tmp.x * .5 + .5) * view.w, ey = (-tmp.y * .5 + .5) * view.h;
      leadPaths.forEach((p, k) => {
        const x = STRAND_X[narrow ? 'narrow' : 'wide'][k] * view.w, side = k ? 1 : -1, d = view.w * .012 * side;
        p.setAttribute('d', `M${x.toFixed(1)} 0C${x.toFixed(1)} ${(view.h * .4 - d).toFixed(1)} ${(ex + d * 3).toFixed(1)} ${(ey - view.h * .42 + d).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      });
      leadIn.style.clipPath = `inset(0 0 ${((1 - clamp((rev - .35) / .55)) * 100).toFixed(1)}% 0)`;
    }

    requestAnimationFrame(frame);
  }

  new ResizeObserver(measure).observe(stage);
  addEventListener('resize', measure);
  addEventListener('load', measure);
  measure();
  // compile shaders and draw once ahead of time so entering the section never hitches
  (window.requestIdleCallback || setTimeout)(() => { renderer.compile(scene, camera); renderer.render(scene, camera); });
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; first = true; last = performance.now(); measure(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting) running = false;
  }, {rootMargin: '-1px 0px'}).observe(section);
}
