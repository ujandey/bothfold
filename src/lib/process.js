// How we work: a scroll-driven particle field.
// Interaction model after uixmat.dev (studied from its public JS): every formation is rasterised from
// text, sampled into points and placed at its own depth; scrolling dollies the camera through them,
// so each word sharpens at the focal plane, then grows, blurs and passes. A curl-noise wind
// gathers the field into the first formation and blows it away at the end. Colours and type are bothfold's.
import * as THREE from 'three';

const HEX = {ink: '#071F1C', chalk: '#F2F1E7', pollen: '#E6EE87', verdigris: '#B6EBD9'};
// Brand hex values go to the shaders as raw sRGB (the output is not colour-managed), so no linear conversion.
const rgb = hex => { const v = parseInt(hex.slice(1), 16); return new THREE.Vector3((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smoother = x => x * x * x * (x * (x * 6 - 15) + 10);
const DEPTH_STEP = 1150;              // z distance between formations
const X_OFFSET = [0, -.1, .1, -.06, 0]; // formation centres, in viewport widths
// Scroll choreography, in stage heights from the section top.
const IN_FROM = -.7, IN_TO = .2;      // gather the first formation while the section arrives
const TRAVEL_FROM = .25, BEAT = .65;  // then one beat of scroll per formation
const HOLD = .25, OUT = .4;           // rest on the last formation, then the wind takes it

/* ---------- shaders (ported from the reference renderer, recoloured) ---------- */
const noise = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+10.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 105.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const pointVert = `
attribute vec3 aPos; attribute float aAlpha; attribute float aDrift; attribute vec4 aSeed; attribute float aOff;
uniform float uTime, uScatter, uPixelRatio, uPointScale, uRepel, uFocus, uAperture, uDepth, uFall, uDolly;
uniform vec2 uCam, uMouse, uResolution, uWind;
varying float vAlpha, vTint, vBokeh, vFlare, vLoose;
${noise}
vec2 curl(vec2 q, float t){
  float e=.12;
  float a=snoise(vec3(q+vec2(0.,e),t)), b=snoise(vec3(q-vec2(0.,e),t));
  float c=snoise(vec3(q+vec2(e,0.),t)), d=snoise(vec3(q-vec2(e,0.),t));
  return vec2(a-b,-(c-d))/(2.*e);
}
void main(){
  vec3 p = aPos;
  float drift = aDrift; vLoose = 0.;
  // Early out: a formation particle far down the fog or well behind the camera cannot be seen, even
  // allowing for the wind's reach, so skip all the noise work for it (most of the field at any moment).
  if (drift == 0.) {
    float zc = p.z + uDolly, slack = 700. * clamp(uScatter * 1.8, 0., 1.);
    if (zc < -1000. - slack || zc > 1050. + slack) { gl_PointSize = 0.; gl_Position = vec4(2., 2., 2., 1.); vAlpha = 0.; vTint = 0.; vBokeh = 0.; vFlare = 0.; return; }
  }
  // Atmosphere: slow fall and sway.
  if (drift > 0.) {
    float span = uResolution.y * 1.3;
    float fall = uTime * uFall * (.35 + aSeed.w) * (1. + max(p.z, 0.) / 300.);
    p.y = mod(p.y + span * .5 - fall, span) - span * .5;
    p.x += sin(uTime * (.15 + aSeed.y * .2) + aSeed.x * 30.) * 22.;
  }
  // The wind, ordered left to right so words leave the way they were read.
  float sweep = clamp(p.x / uResolution.x + .5, 0., 1.);
  float order = sweep * .65 + aSeed.y * .35;
  float s = clamp(uScatter * 1.8 - order * .8, 0., 1.);
  float g = 1. - pow(1. - s, 2.8);
  vLoose = drift > 0. ? .55 : g;
  vec2 q = p.xy * .0017;
  float tt = uTime * .045 + aSeed.x * .35;
  float reach = .3 + aSeed.z * .9 + aSeed.w * .6;
  if (g > 0.) {
    vec2 flow = uWind * (.45 + aSeed.w * .9) + curl(q, tt) * 95.;
    flow += vec2(snoise(vec3(q * 4., tt + 3.)), snoise(vec3(q * 4. + 9., tt + 5.))) * 45. * g;
    p.xy += flow * g * reach;
    p.z += (snoise(vec3(q * 2. + 17., tt)) * 340. - 110.) * g * reach;
  }
  // Barely-there life, for the atmosphere only: letters hold their exact shape.
  if (drift > 0.) p.xy += vec2(snoise(vec3(p.xy * .004, uTime * .1 + aSeed.x * 4.)),
                               snoise(vec3(p.xy * .004 + 31.7, uTime * .1 + aSeed.y * 4.))) * .8;
  // Dolly: the camera travels forward; the atmosphere wraps into an endless tunnel.
  p.z += uDolly;
  if (drift > 0.) p.z = mod(p.z + 1800., 2400.) - 1800.;
  // Formations approach from the side (as in the reference) but slide to centre as they reach focus,
  // so every word and its caption rest exactly centred.
  p.x += aOff * smoothstep(40., 760., abs(p.z));
  float behind = mix(smoothstep(620., 1000., p.z), smoothstep(uDepth * .55, uDepth * .8, p.z), drift);
  // Perspective about the focal plane (z = 0 is 1:1 with the page).
  float k = uDepth / max(uDepth - p.z, 40.);
  vec2 screen = p.xy * k + uCam * (1. - k);
  vec2 dm = screen - uMouse; float d = length(dm);
  screen += (dm / max(d, .001)) * uRepel * smoothstep(140., 0., d) * clamp(k, 0., 1.5) * 38.;
  gl_Position = projectionMatrix * vec4(screen, 0., 1.);
  // Depth of field.
  float coc = min(abs(p.z - uFocus) * uAperture, 26.);
  float base = (.8 + aSeed.z * 1.5) * uPointScale * clamp(k, .4, 2.5);
  float size = base + coc;
  vBokeh = clamp(coc / 5., 0., 1.);
  float alpha = aAlpha * clamp(pow(base / size, 1.5) * 1.7, 0., 1.);
  alpha *= 1. - behind;
  alpha *= mix(smoothstep(-950., -420., p.z), 1., drift); // depth fog
  vFlare = step(.92, aSeed.w) * step(.6, aSeed.z) * (1. - vBokeh) * drift;
  alpha *= .78 + .22 * sin(uTime * (.6 + aSeed.w * 2.) + aSeed.x * 40.);
  vAlpha = alpha; vTint = aSeed.y;
  gl_PointSize = size * uPixelRatio * (1. + vFlare * 5.);
  if (alpha < .003) { gl_PointSize = 0.; gl_Position = vec4(2., 2., 2., 1.); }
}`;

const pointFrag = `
uniform vec3 uColA, uColB, uColFlare;
varying float vAlpha, vTint, vBokeh, vFlare, vLoose;
void main(){
  vec2 c = gl_PointCoord - .5; float r = length(c);
  float soft = smoothstep(.5, .05, r);
  float disc = smoothstep(.5, .43, r) * (.72 + .28 * smoothstep(.22, .46, r));
  float a = mix(soft, disc, vBokeh);
  if (vFlare > .001) {
    float core = exp(-r * r * 260.);
    float spikes = (exp(-abs(c.x) * 90.) + exp(-abs(c.y) * 90.)) * smoothstep(.5, 0., r) * .45;
    a = mix(a, core + spikes, vFlare);
  }
  a *= vAlpha;
  if (a < .002) discard;
  // Loose particles carry the two strand colours; they turn chalk as they settle into a word.
  vec3 color = mix(uColA, mix(uColB, uColFlare, step(.5, vTint)), vLoose);
  color = mix(color, uColFlare, vFlare);
  gl_FragColor = vec4(color * a, a);
}`;

const quadVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const blurFrag = `
uniform sampler2D uInput; uniform vec2 uStep; uniform float uThreshold, uHazePass, uTime, uAspect;
varying vec2 vUv;
${noise}
vec3 tap(vec2 uv){ return max(texture2D(uInput, uv).rgb - uThreshold, 0.); }
void main(){
  vec3 c = tap(vUv) * .2270;
  c += (tap(vUv + uStep * 1.3846) + tap(vUv - uStep * 1.3846)) * .3162;
  c += (tap(vUv + uStep * 3.2308) + tap(vUv - uStep * 3.2308)) * .0703;
  float h = 0.;
  if (uHazePass > .5) {
    vec2 hq = vec2(vUv.x * uAspect, vUv.y) * 1.2; float t = uTime * .012;
    h = snoise(vec3(hq, t)) * .6 + snoise(vec3(hq * 2.3 + 7., t * 1.7)) * .3 + snoise(vec3(hq * 5.1 + 3., t * 2.3)) * .1;
    h = smoothstep(-.2, 1., h);
  }
  gl_FragColor = vec4(c, h);
}`;
const postFrag = `
uniform sampler2D uScene, uBloom; uniform float uTime, uGrain, uBloomStrength, uHaze, uVignette;
uniform vec2 uResolution; uniform vec3 uBg, uHazeA, uHazeB;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 uv = vUv; float frame = floor(uTime * 24.);
  // No chromatic split: it breaks single-pixel particles into coloured dots and blurs letter outlines.
  vec3 col = texture2D(uScene, uv).rgb;
  col += texture2D(uBloom, uv).rgb * uBloomStrength;
  float h = texture2D(uBloom, vUv).a;
  col += mix(uHazeA, uHazeB, h) * h * uHaze;
  // Scanlines and vignette shape the light only, so the field's edges stay exactly the brand ink
  // and the section meets its neighbours without a seam.
  float lum = dot(col, vec3(.333));
  col *= 1. - (sin(vUv.y * uResolution.y * 1.5708) * .5 + .5) * .035;
  vec2 v = vUv - .5; col *= 1. - dot(v, v) * uVignette;
  col += uBg;
  col += (hash(vUv * uResolution + frame) - .5) * uGrain * (.6 + lum);
  gl_FragColor = vec4(max(col, 0.), 1.);
}`;

/* ---------- formations ---------- */
function canvas2d(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return c.getContext('2d', {willReadFrequently: true});
}
// Bright pixels on a canvas -> centred, y-up point samples.
function sample(ctx, w, h, step) {
  const {data} = ctx.getImageData(0, 0, w, h), xy = [], wt = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
    const l = data[(Math.round(y) * w + Math.round(x)) * 4] / 255;
    if (l < .5) continue;
    // sub-step jitter only: breaks up the grid without moving points off the glyph outline
    xy.push(x + (Math.random() - .5) * step * .5 - w / 2, h / 2 - (y + (Math.random() - .5) * step * .5)); wt.push(l);
  }
  return {xy, wt, count: wt.length};
}
function wrap(ctx, text, max) {
  const lines = []; let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
// Text in the site's poster cut (wdth 61, uppercase), drawn lighter and wider-spaced than
// .poster (800) because particles fill in the narrow gaps and counters of the full weight.
function textShape(text, w, h, size, maxWidth, family) {
  const ctx = canvas2d(w, h);
  text = text.toUpperCase();
  ctx.font = `600 ${size}px ${family}`; ctx.letterSpacing = `${.045 * size}px`;
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = wrap(ctx, text, maxWidth), lead = size * .93, top = h / 2 - (lines.length - 1) * lead / 2;
  lines.forEach((l, i) => ctx.fillText(l, w / 2, top + i * lead));
  return {...sample(ctx, w, h, 2), bottom: (lines.length - 1) * lead / 2 + size * .42};
}
function imageShape(img, w, h, size) {
  const ctx = canvas2d(w, h), r = img.naturalWidth / img.naturalHeight || 1.41;
  const iw = r >= 1 ? size : size * r, ih = r >= 1 ? size / r : size;
  ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
  return {...sample(ctx, w, h, 2), bottom: ih / 2};
}
// Ambient dust: a few motes in front of the focal plane, most far down the tunnel.
function dust(t, i, w, h) {
  const near = Math.random() < .12;
  t.z[i] = near ? 140 + 420 * Math.random() : -(1600 * Math.random() ** .7);
  const spread = near ? .9 : 1.1 + -t.z[i] / 1600 * 1.2;
  t.xy[2 * i] = (Math.random() - .5) * w * spread;
  t.xy[2 * i + 1] = (Math.random() - .5) * h * spread;
  t.alpha[i] = Math.random() < .08 ? .6 : .06 + .2 * Math.random();
  t.drift[i] = 1;
}

/* ---------- caption decode (scramble in, like the reference's signal text) ---------- */
const GLYPHS = '░▒▚▞/\\|-_=+<>01';
function decoder(el) {
  const text = el.textContent; let raf = 0, shown = false;
  const out = document.createElement('span'); out.setAttribute('aria-hidden', 'true'); out.className = 'how-decode';
  const sr = document.createElement('span'); sr.className = 'how-sr'; sr.textContent = text;
  // Characters not yet decoded keep their space (transparent), so centred lines never reflow.
  const vis = document.createElement('span'), rest = document.createElement('span'); rest.className = 'how-rest';
  out.append(vis, rest);
  el.textContent = ''; el.append(sr, out);
  const per = Math.max(9, Math.min(26, 1400 / text.length)), chars = [...text];
  return on => {
    if (on === shown) return; shown = on; cancelAnimationFrame(raf);
    if (!on) { vis.textContent = ''; rest.textContent = text; return; }
    const start = performance.now(); let tick = 0;
    const run = now => {
      const a = Math.floor((now - start) / per); tick++;
      vis.textContent = chars.slice(0, a + 7).map((ch, i) => i < a || ch === ' ' ? ch : GLYPHS[(7 * i + tick) % GLYPHS.length]).join('');
      rest.textContent = chars.slice(a + 7).join('');
      if (a < chars.length) raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
  };
}

/* ---------- main ---------- */
export function initProcess(section) {
  const stage = section.querySelector('.how-stage'), canvas = section.querySelector('canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return; // the CSS list layout is the accessible version
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas, antialias: false, alpha: false, powerPreference: 'high-performance'}); }
  catch { return; }
  section.classList.add('is-live');

  const words = [section.querySelector('h2'), ...section.querySelectorAll('article h3')].map(e => e.textContent.trim());
  const mark = section.querySelector('.how-mark');
  const captions = [null, ...section.querySelectorAll('article')]; // the heading formation has no caption
  const decoders = [...section.querySelectorAll('[data-decode]')].map(e => ({el: e, set: decoder(e)}));
  const BEATS = words.length + (mark ? 1 : 0); // heading, steps, mark
  section.style.setProperty('--how-pin', String(TRAVEL_FROM + BEAT * (BEATS - 1) + HOLD + OUT));

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const scene = new THREE.Scene(), quadScene = new THREE.Scene();
  const rtOpts = {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter};
  const sceneTarget = new THREE.WebGLRenderTarget(1, 1, rtOpts), blurA = new THREE.WebGLRenderTarget(1, 1, rtOpts), blurB = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const uniforms = {
    uTime: {value: 0}, uScatter: {value: 1}, uPixelRatio: {value: 1}, uPointScale: {value: 1}, uRepel: {value: .25},
    uFocus: {value: 240}, uAperture: {value: .022}, uDepth: {value: 1000}, uFall: {value: 9}, uDolly: {value: 0},
    uCam: {value: new THREE.Vector2()}, uMouse: {value: new THREE.Vector2(99999, 99999)}, uResolution: {value: new THREE.Vector2(1, 1)},
    uWind: {value: new THREE.Vector2(150, 8)},
    uColA: {value: rgb(HEX.chalk)}, uColB: {value: rgb(HEX.verdigris)}, uColFlare: {value: rgb(HEX.pollen)}
  };
  const material = new THREE.ShaderMaterial({vertexShader: pointVert, fragmentShader: pointFrag, uniforms, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor});
  const blur = new THREE.ShaderMaterial({vertexShader: quadVert, fragmentShader: blurFrag, depthTest: false, depthWrite: false,
    uniforms: {uInput: {value: null}, uStep: {value: new THREE.Vector2()}, uThreshold: {value: 0}, uHazePass: {value: 0}, uTime: {value: 0}, uAspect: {value: 1}}});
  const chalk = rgb(HEX.chalk);
  const post = new THREE.ShaderMaterial({vertexShader: quadVert, fragmentShader: postFrag, depthTest: false, depthWrite: false,
    uniforms: {uScene: {value: sceneTarget.texture}, uBloom: {value: blurB.texture}, uTime: {value: 0}, uGrain: {value: .045}, uBloomStrength: {value: .8},
      uHaze: {value: .6}, uVignette: {value: .9}, uResolution: {value: new THREE.Vector2(1, 1)}, uBg: {value: rgb(HEX.ink)},
      uHazeA: {value: chalk.clone().multiplyScalar(.03)}, uHazeB: {value: chalk.clone().multiplyScalar(.075)}}});
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quadScene.add(quad);

  let n = 0, geometry = null, points = null, W = 0, H = 0, quality = 0, slow = 0, layout = [];
  const QUALITY = [1, .85, .7];

  function allocate(count) {
    if (geometry && count === n) return;
    if (points) { scene.remove(points); geometry.dispose(); }
    n = count; geometry = new THREE.BufferGeometry();
    const seed = new Float32Array(4 * n);
    for (let i = 0; i < 4 * n; i++) seed[i] = Math.random();
    for (let i = 0; i < n; i++) seed[4 * i + 2] = Math.random() ** 3;
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * n), 3));
    geometry.setAttribute('aPos', new THREE.BufferAttribute(new Float32Array(3 * n), 3));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(n), 1));
    geometry.setAttribute('aDrift', new THREE.BufferAttribute(new Float32Array(n), 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    geometry.setAttribute('aOff', new THREE.BufferAttribute(new Float32Array(n), 1));
    points = new THREE.Points(geometry, material); points.frustumCulled = false; scene.add(points);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const cap = (w < 768 ? 1.25 : 1.5) * QUALITY[quality], ratio = Math.max(1, Math.min(devicePixelRatio, cap));
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    const pw = Math.round(w * ratio), ph = Math.round(h * ratio);
    sceneTarget.setSize(pw, ph);
    blurA.setSize(Math.max(1, Math.round(pw / 4)), Math.max(1, Math.round(ph / 4)));
    blurB.setSize(Math.max(1, Math.round(pw / 4)), Math.max(1, Math.round(ph / 4)));
    Object.assign(camera, {left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2}); camera.updateProjectionMatrix();
    uniforms.uPixelRatio.value = ratio; uniforms.uDepth.value = 1.1 * Math.max(w, h); uniforms.uResolution.value.set(w, h);
    uniforms.uAperture.value = w < 768 ? .016 : .022;
    uniforms.uPointScale.value = w < 768 ? 1.2 : 1.35;
    post.uniforms.uResolution.value.set(pw, ph);
    return [w, h];
  }

  let family = null;
  async function loadFont() {
    if (family) return family;
    let src = null;
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const r of rules) if (r instanceof CSSFontFaceRule && /anybody/i.test(r.style.getPropertyValue('font-family'))) src = r.style.getPropertyValue('src');
    }
    try {
      // A face pinned to wdth 61: canvas text cannot set font-variation-settings, but a variable
      // face clamps the requested stretch to its descriptor, so this draws the poster cut exactly.
      const face = new FontFace('BothfoldHeading', src || 'url(/fonts/anybody-latin-standard-normal.woff2)', {weight: '100 900', stretch: '61%'});
      await face.load(); document.fonts.add(face); family = 'BothfoldHeading';
    } catch { await document.fonts.ready; family = 'Anybody'; }
    return family;
  }

  async function build() {
    const [w, h] = resize(); W = w; H = h;
    const count = w < 768 ? 44000 : 110000;
    allocate(count);
    const fam = await loadFont();
    if (mark && !mark.complete) await new Promise(r => { mark.onload = mark.onerror = r; });
    const narrow = w < 768;
    const size = Math.min(w * (narrow ? .215 : .12), 200);
    const shapes = words.map((t, i) => textShape(t, w, h, size, narrow ? .86 * w : .9 * w, fam));
    if (mark && mark.naturalWidth) shapes.push({...imageShape(mark, w, h, Math.min(.5 * w, .42 * h)), icon: true});
    const pos = geometry.getAttribute('aPos').array, alpha = geometry.getAttribute('aAlpha').array, drift = geometry.getAttribute('aDrift').array, off = geometry.getAttribute('aOff').array;
    const t = {xy: new Float32Array(2 * n), z: new Float32Array(n), alpha, drift};
    // Particle budget per formation follows its inked area, like the reference's density.
    const budget = Math.floor(n * (narrow ? .7 : .7)), weight = shapes.map(s => s.count * (s.icon ? .45 : 1)), total = weight.reduce((a, b) => a + b, 0) || 1;
    const depth = uniforms.uDepth.value;
    let k = 0; layout = [];
    shapes.forEach((s, f) => {
      const m = Math.floor(budget * weight[f] / total), ox = (X_OFFSET[f] ?? 0) * w * (narrow ? .35 : 1), zf = -f * DEPTH_STEP;
      layout.push({bottom: s.bottom});
      const order = Uint32Array.from({length: s.count}, (_, a) => a);
      // more particles per sample point = denser, crisper letters; dim each a little so a word
      // passing close to the camera glows rather than blowing out to white
      const dim = clamp(1.1 / (m / Math.max(1, s.count)), .55, 1);
      for (let j = 0; j < m && s.count; j++, k++) {
        // every sample point is covered before any is used twice: even density, no holes
        if (j % s.count === 0) for (let a = s.count - 1; a > 0; a--) { const b = Math.floor(Math.random() * (a + 1)); [order[a], order[b]] = [order[b], order[a]]; }
        const o = order[j % s.count];
        // the mark keeps a little volume, but not so much that it ghosts through the formation in front of it
        const jit = s.icon ? (2 * Math.random() - 1) * .07 * depth : (2 * Math.random() - 1) * 6;
        const scale = s.icon ? (depth - jit) / depth : 1; // icons get volume but keep their projected shape
        t.xy[2 * k] = s.xy[2 * o] * scale; t.xy[2 * k + 1] = s.xy[2 * o + 1] * scale; off[k] = ox;
        t.z[k] = zf + jit; alpha[k] = s.wt[o] * dim; drift[k] = 0;
      }
    });
    for (; k < n; k++) { dust(t, k, w, h); off[k] = 0; }
    for (let i = 0; i < n; i++) { pos[3 * i] = t.xy[2 * i]; pos[3 * i + 1] = t.xy[2 * i + 1]; pos[3 * i + 2] = t.z[i]; }
    for (const a of ['aPos', 'aAlpha', 'aDrift', 'aOff']) geometry.getAttribute(a).needsUpdate = true;
    placeCaptions();
  }

  function placeCaptions() {
    captions.forEach((c, i) => {
      const l = layout[i]; if (!c || !l) return;
      c.style.setProperty('--x', '0px'); // formations land centred, so captions centre on the page
      c.style.setProperty('--y', `${l.bottom + Math.min(H * .045, 36)}px`);
    });
  }

  /* scroll -> targets */
  let top = 0, vh = 1;
  const measure = () => { top = section.getBoundingClientRect().top + scrollY; vh = stage.clientHeight || innerHeight; };
  // Travel eases out of and into each formation so a word sits in the focal plane when the scroll rests near it.
  const dwell = u => { const i = Math.floor(u), f = u - i; return i + smoother(clamp((f - .25) / .5)); };
  function targets() {
    const y = (scrollY - top) / vh;
    const gather = smoother(clamp((y - IN_FROM) / (IN_TO - IN_FROM)));
    const travelEnd = TRAVEL_FROM + BEAT * (BEATS - 1);
    const leave = smoother(clamp((y - travelEnd - HOLD) / OUT));
    const u = clamp((y - TRAVEL_FROM) / BEAT, 0, BEATS - 1);
    return {scatter: Math.max(1 - gather, leave), dolly: DEPTH_STEP * dwell(u)};
  }

  /* pointer */
  const mouseTarget = new THREE.Vector2(99999, 99999);
  addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) { mouseTarget.set(99999, 99999); return; }
    const x = e.clientX - r.left - r.width / 2, y = r.height / 2 - (e.clientY - r.top);
    if (uniforms.uMouse.value.x > 5e4) uniforms.uMouse.value.set(x, y);
    mouseTarget.set(x, y);
  }, {passive: true});
  document.addEventListener('pointerleave', () => mouseTarget.set(99999, 99999));

  /* frame */
  let running = false, last = performance.now(), lastDraw = 0, beat = -1, scatter = 1, ready = false;
  const start = performance.now();
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, camera); };
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (now - lastDraw < 1000 / 60 - 2) return;
    adapt(now - lastDraw); lastDraw = now;
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    const time = (now - start) / 1000, tg = targets();
    // Damped like the reference: the dolly settles about a second after the scroll stops.
    uniforms.uDolly.value += (tg.dolly - uniforms.uDolly.value) * (1 - Math.exp(-3.2 * dt));
    if (Math.abs(tg.dolly - uniforms.uDolly.value) < .05) uniforms.uDolly.value = tg.dolly;
    scatter += (tg.scatter - scatter) * (1 - Math.exp(-2.6 * dt));
    uniforms.uScatter.value = scatter;
    uniforms.uFocus.value = 240 * Math.min(1, scatter * 1.4); // scattered particles drift out of focus
    const mouse = uniforms.uMouse.value; mouse.lerp(mouseTarget, 1 - Math.exp(-10 * dt));
    const hasMouse = mouseTarget.x < 5e4, cam = uniforms.uCam.value;
    const cx = (hasMouse ? .06 * mouseTarget.x : 0) + 9 * Math.sin(.13 * time), cy = (hasMouse ? .06 * mouseTarget.y : 0) + 6 * Math.cos(.17 * time);
    cam.x += (cx - cam.x) * (1 - Math.exp(-2 * dt)); cam.y += (cy - cam.y) * (1 - Math.exp(-2 * dt));
    uniforms.uTime.value = time; post.uniforms.uTime.value = time;
    updateCaptions();
    draw(time);
  }
  function draw(time) {
    renderer.setRenderTarget(sceneTarget); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    blur.uniforms.uInput.value = sceneTarget.texture; blur.uniforms.uThreshold.value = .4; blur.uniforms.uHazePass.value = 0;
    blur.uniforms.uStep.value.set(2.5 / blurA.width, 0); pass(blur, blurA);
    blur.uniforms.uInput.value = blurA.texture; blur.uniforms.uThreshold.value = 0; blur.uniforms.uHazePass.value = 1;
    blur.uniforms.uTime.value = time; blur.uniforms.uAspect.value = blurA.width / blurA.height;
    blur.uniforms.uStep.value.set(0, 2.5 / blurA.height); pass(blur, blurB);
    pass(post, null);
  }
  function updateCaptions() {
    if (!ready) return;
    const d = uniforms.uDolly.value / DEPTH_STEP, i = Math.round(d);
    const on = Math.abs(d - i) < .24 && uniforms.uScatter.value < .25 ? i : -1;
    if (on === beat) return;
    beat = on;
    captions.forEach((c, j) => c && c.classList.toggle('on', j === on));
    decoders.forEach(({el, set}) => set(!!el.closest('.on')));
  }
  // Like the reference: if frames keep running slow, render at a lower pixel ratio.
  function adapt(ms) {
    if (ms > 120 || quality >= QUALITY.length - 1) return;
    slow = ms > 24 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 90) { slow = 0; quality++; resize(); }
  }

  let rebuild = 0;
  function onResize() {
    measure();
    const w = stage.clientWidth, h = stage.clientHeight;
    if (w === W && Math.abs(h - H) < 120) { resize(); placeCaptions(); return; } // mobile toolbars: no rebuild
    clearTimeout(rebuild); rebuild = setTimeout(() => build(), 150);
  }
  new ResizeObserver(onResize).observe(stage);
  addEventListener('load', measure);
  measure();
  // Warm-up while the visitor is still above the section: compile every program (in parallel where
  // the browser supports it), then draw one full frame so the GPU driver links them now, not on entry.
  const idle = cb => (window.requestIdleCallback ? requestIdleCallback(cb, {timeout: 1500}) : setTimeout(cb, 200));
  build().then(() => new Promise(idle)).then(async () => {
    try {
      await renderer.compileAsync(scene, camera);
      for (const m of [blur, post]) { quad.material = m; await renderer.compileAsync(quadScene, camera); }
    } catch { /* compileAsync unavailable: the draw below still warms everything */ }
    draw(0);
    ready = true; measure();
  });
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !running) { running = true; last = performance.now(); measure(); requestAnimationFrame(frame); }
    else if (!e.isIntersecting) running = false;
  }, {rootMargin: '15% 0px'}).observe(section);
}
