// Our services: five brand charms hanging from a two-colour chain.
// Real-time three.js: chrome + enamel materials lit by a studio environment,
// verlet physics for the chain, pointer push / drag / tap to swing.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';

const V = THREE.Vector3;
const C = {ink:'#071F1C', morello:'#550D26', verdigris:'#B6EBD9', chalk:'#F2F1E7', pollen:'#E6EE87'};
const BD_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 141 100"><path transform="translate(0 0) scale(1 1)" d="M0 10 L28 0 L28 41 C32 33 38 29 46 29 C61 29 69 42 69 63 C69 87 56 100 34 100 C12 100 0 91 0 70 Z M28 74 C28 88 29 93 33 93 C39 93 41 74 41 55 C41 45 40 41 36 41 C31 41 28 51 28 63 Z"/><path transform="translate(141 0) scale(-1 1)" d="M0 10 L28 0 L28 41 C32 33 38 29 46 29 C61 29 69 42 69 63 C69 87 56 100 34 100 C12 100 0 91 0 70 Z M28 74 C28 88 29 93 33 93 C39 93 41 74 41 55 C41 45 40 41 36 41 C31 41 28 51 28 63 Z"/></svg>';

/* ---------- materials ---------- */
const M = {
  chrome: new THREE.MeshPhysicalMaterial({color:0xeceae6, metalness:1, roughness:.13}),
  steel: new THREE.MeshPhysicalMaterial({color:0xc4c8c6, metalness:1, roughness:.24}),
  link: new THREE.MeshPhysicalMaterial({color:0xffffff, metalness:.85, roughness:.24}), // tinted per link
  glass: new THREE.MeshPhysicalMaterial({color:'#03100d', metalness:.2, roughness:.05, clearcoat:1, clearcoatRoughness:.02}),
};
const cache = {};
const enamel = c => cache['e'+c] ||= new THREE.MeshPhysicalMaterial({color:c, metalness:0, roughness:.34, clearcoat:1, clearcoatRoughness:.05});
const lacquer = c => cache['l'+c] ||= new THREE.MeshPhysicalMaterial({color:c, metalness:.45, roughness:.3, clearcoat:1, clearcoatRoughness:.04});

/* ---------- geometry helpers ---------- */
function rr(w, h, r, x = 0, y = 0, P = THREE.Shape) {
  const s = new P(), l = x - w / 2, b = y - h / 2, H = Math.PI / 2;
  s.moveTo(l + r, b); s.lineTo(l + w - r, b); s.absarc(l + w - r, b + r, r, -H, 0);
  s.lineTo(l + w, b + h - r); s.absarc(l + w - r, b + h - r, r, 0, H);
  s.lineTo(l + r, b + h); s.absarc(l + r, b + h - r, r, H, 2 * H);
  s.lineTo(l, b + r); s.absarc(l + r, b + r, r, 2 * H, 3 * H);
  return s;
}
function extrude(shape, depth, bevel, curve = 18) {
  const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * .9,
    bevelOffset: -bevel * .9, bevelSegments: 4, curveSegments: curve});
  g.translate(0, 0, -depth / 2);
  return g;
}
const mesh = (g, m) => new THREE.Mesh(g, m);
// a raised detail standing on a surface at z0
function deco(parent, shape, d, b, mat, x, y, z0) {
  const m = mesh(extrude(shape, d, b), mat); m.position.set(x, y, z0 + d / 2 + b - .006); parent.add(m); return m;
}
function dome(parent, r, mat, x, y, z0) {
  const m = mesh(new THREE.SphereGeometry(r, 24, 16), mat); m.scale.set(1, 1, .55); m.position.set(x, y, z0); parent.add(m); return m;
}
// put a copy of a face on the back so the charm reads from both sides
function twoSided(body, face) { body.add(face); const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -face.position.z; body.add(back); }
function jumpRing() { const m = mesh(new THREE.TorusGeometry(.17, .05, 18, 44), M.chrome); m.rotation.y = Math.PI / 2; return m; }
let bdShapes;
function bdMark(width, depth, mat) {
  bdShapes ||= new SVGLoader().parse(BD_SVG).paths.flatMap(p => p.toShapes(true));
  const s = width / 141, g = new THREE.Group();
  for (const sh of bdShapes) {
    const geo = new THREE.ExtrudeGeometry(sh, {depth: depth / s, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.6, bevelOffset: -1.6, bevelSegments: 3, curveSegments: 12});
    geo.translate(-70.5, -50, 0); geo.scale(s, -s, s);
    g.add(mesh(geo, mat));
  }
  return g;
}

class Stadium extends THREE.Curve {
  constructor(s, r) { super(); this.s = s; this.r = r; }
  getPoint(u, t = new V()) {
    const {s, r} = this, P = 2 * s + 2 * Math.PI * r; let d = u * P;
    if (d < s) return t.set(-s / 2 + d, r, 0); d -= s;
    if (d < Math.PI * r) { const a = Math.PI / 2 - d / r; return t.set(s / 2 + r * Math.cos(a), r * Math.sin(a), 0); } d -= Math.PI * r;
    if (d < s) return t.set(s / 2 - d, -r, 0); d -= s;
    const a = -Math.PI / 2 - d / r; return t.set(-s / 2 + r * Math.cos(a), r * Math.sin(a), 0);
  }
}
class Shackle extends THREE.Curve { // U shape, legs down, apex at y = 0
  constructor(r, leg) { super(); this.r = r; this.leg = leg; }
  getPoint(u, t = new V()) {
    const {r, leg} = this, P = 2 * leg + Math.PI * r; let d = u * P;
    if (d < leg) return t.set(-r, -r - leg + d, 0); d -= leg;
    if (d < Math.PI * r) { const a = Math.PI - d / r; return t.set(r * Math.cos(a), -r + r * Math.sin(a), 0); } d -= Math.PI * r;
    return t.set(r, -r - d, 0);
  }
}
function linkGeo(s, r, t) { return new THREE.TubeGeometry(new Stadium(s, r), 72, t, 14, true); }
const pitchOf = (s, r, t) => s + 2 * r - 2 * t;

/* ---------- the five charms (origin = hook point, body hangs along -Y) ---------- */
function websites() {
  const g = new THREE.Group(); g.add(jumpRing());
  const W = 2.5, H = 1.95, body = mesh(extrude(rr(W, H, .28), .2, .07), M.chrome);
  body.position.y = -.2 - H / 2; g.add(body);
  const f = new THREE.Group(); f.position.z = .17;
  deco(f, rr(2.22, .38, .13), .03, .02, enamel(C.morello), 0, .66, 0);
  [[C.pollen, -.9], [C.verdigris, -.68], [C.chalk, -.46]].forEach(([c, x]) => dome(f, .075, enamel(c), x, .66, .055));
  deco(f, rr(2.22, 1.18, .15), .03, .02, enamel(C.verdigris), 0, -.2, 0);
  deco(f, rr(.72, .8, .1), .03, .02, lacquer(C.morello), .6, -.2, .045);
  deco(f, rr(1.05, .11, .055), .02, .015, M.chrome, -.43, .12, .045);
  deco(f, rr(.8, .11, .055), .02, .015, M.chrome, -.55, -.08, .045);
  deco(f, rr(.62, .24, .12), .03, .02, enamel(C.pollen), -.64, -.42, .045);
  twoSided(body, f);
  return {g, com: .2 + H / 2, h: .2 + H, w: W};
}
function products() {
  const g = new THREE.Group(); g.add(jumpRing());
  const W = 1.3, H = 2.45, body = mesh(extrude(rr(W, H, .3), .18, .07), lacquer(C.morello));
  body.position.y = -.2 - H / 2; g.add(body);
  const f = new THREE.Group(); f.position.z = .16;
  deco(f, rr(1.1, 2.18, .22), .015, .012, M.glass, 0, 0, 0);
  deco(f, rr(.32, .08, .04), .01, .01, M.steel, 0, .96, .02);
  const cols = [C.pollen, C.verdigris, C.chalk, C.verdigris, C.pollen, C.chalk, C.chalk, C.pollen, C.verdigris, C.verdigris, C.chalk, C.pollen];
  let n = 0;
  for (const y of [.6, .26, -.08, -.42]) for (const x of [-.34, 0, .34]) deco(f, rr(.24, .24, .07), .025, .015, enamel(cols[n++]), x, y, .025);
  deco(f, rr(.86, .22, .11), .02, .015, enamel(C.chalk), 0, -.85, .025);
  body.add(f);
  const back = new THREE.Group(); back.position.z = -.16; back.rotation.y = Math.PI;
  const mark = bdMark(.8, .05, M.chrome); mark.position.set(0, -.1, .04); back.add(mark);
  const cam = mesh(extrude(rr(.42, .42, .14), .04, .02), M.glass); cam.position.set(.33, .85, .03); back.add(cam);
  dome(back, .08, M.chrome, .33, .85, .08);
  body.add(back);
  return {g, com: .2 + H / 2, h: .2 + H, w: W};
}
function media() {
  const g = new THREE.Group(); g.add(jumpRing());
  const R = 1.1, T = .13, pts = [new THREE.Vector2(0, -T)];
  for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; pts.push(new THREE.Vector2(R - T + T * Math.sin(a), -T * Math.cos(a))); }
  pts.push(new THREE.Vector2(0, T));
  const coin = mesh(new THREE.LatheGeometry(pts, 96), M.chrome); coin.rotation.x = Math.PI / 2;
  const body = new THREE.Group(); body.position.y = -.2 - R; body.add(coin); g.add(body);
  const f = new THREE.Group(); f.position.z = T;
  const disc = mesh(new THREE.CylinderGeometry(R - .2, R - .2, .02, 72), M.glass); disc.rotation.x = Math.PI / 2; disc.position.z = .004; f.add(disc);
  const rim = mesh(new THREE.TorusGeometry(R - .18, .05, 16, 96), M.chrome); f.add(rim);
  const track = mesh(new THREE.TorusGeometry(.72, .018, 10, 96), enamel(C.chalk)); track.position.z = .02; f.add(track);
  const prog = mesh(new THREE.TorusGeometry(.72, .045, 16, 96, Math.PI * 1.35), enamel(C.verdigris));
  prog.rotation.set(Math.PI, 0, -Math.PI / 2); prog.position.z = .025; f.add(prog);
  const knob = dome(f, .09, M.chrome, 0, 0, .04); knob.position.set(Math.cos(Math.PI / 2 - Math.PI * 1.35) * .72, Math.sin(Math.PI / 2 - Math.PI * 1.35) * .72, .05);
  const tri = new THREE.Shape(); tri.moveTo(-.2, .3); tri.lineTo(.32, 0); tri.lineTo(-.2, -.3); tri.closePath();
  deco(f, tri, .06, .05, enamel(C.pollen), 0, 0, .006);
  twoSided(body, f);
  return {g, com: .2 + R, h: .2 + 2 * R, w: 2 * R};
}
function software() {
  const g = new THREE.Group(); g.add(jumpRing());
  const W = 2.3, H = 2.2, frame = rr(W, H, .32); frame.holes.push(rr(1.86, 1.76, .17, 0, 0, THREE.Path));
  const body = mesh(extrude(frame, .28, .05), M.chrome); body.position.y = -.2 - H / 2; g.add(body);
  const plate = mesh(extrude(rr(1.9, 1.8, .18), .08, 0), lacquer(C.morello)); body.add(plate);
  [[.55, C.pollen], [1.0, C.verdigris], [.75, C.chalk], [1.35, C.pollen]].forEach(([h, c], i) => {
    const bar = mesh(extrude(rr(.3, h, .08), .3, .04), enamel(c)); bar.position.set(-.6 + i * .4, -.78 + h / 2, 0); body.add(bar);
  });
  const line = new THREE.CatmullRomCurve3([new V(-.72, -.02, 0), new V(-.2, .38, 0), new V(.2, .2, 0), new V(.72, .7, 0)]);
  for (const z of [.21, -.21]) { const l = mesh(new THREE.TubeGeometry(line, 40, .035, 10), M.chrome); l.position.z = z; body.add(l); }
  return {g, com: .2 + H / 2, h: .2 + H, w: W};
}
function privacy() {
  const g = new THREE.Group();
  const sr = .52, leg = .42, shackle = mesh(new THREE.TubeGeometry(new Shackle(sr, leg), 80, .12, 18), M.chrome);
  shackle.position.y = -.12; g.add(shackle);
  const W = 1.75, H = 1.45, top = -.12 - sr - leg + .14;
  const body = mesh(extrude(rr(W, H, .3), .46, .08), lacquer(C.pollen)); body.position.y = top - H / 2; g.add(body);
  const f = new THREE.Group(); f.position.z = .31;
  const esc = mesh(new THREE.CylinderGeometry(.27, .27, .04, 56), M.chrome); esc.rotation.x = Math.PI / 2; esc.position.set(0, -.08, .02); f.add(esc);
  const hole = mesh(new THREE.CylinderGeometry(.085, .085, .02, 32), M.glass); hole.rotation.x = Math.PI / 2; hole.position.set(0, -.02, .045); f.add(hole);
  deco(f, rr(.09, .2, .03), .005, .006, M.glass, 0, -.16, .035);
  const star = new THREE.Shape();
  for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + i * Math.PI / 4, r = i % 2 ? .045 : .16; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  star.closePath();
  deco(f, star, .03, .015, M.chrome, .52, .4, 0);
  body.add(f);
  const back = new THREE.Group(); back.position.z = -.31; back.rotation.y = Math.PI;
  const mark = bdMark(.95, .05, lacquer(C.morello)); mark.position.set(0, 0, .03); back.add(mark); body.add(back);
  return {g, com: -top + H / 2 - .2, h: -top + H, w: W};
}
const BUILDERS = [websites, products, media, software, privacy];

/* ---------- scene ---------- */
const idle = () => new Promise(r => (window.requestIdleCallback || setTimeout)(() => r(), {timeout: 120}));

export async function initCharms(section) {
  const canvas = section.querySelector('canvas');
  const tags = [...section.querySelectorAll('.svc-tags li')];
  const navs = [...section.querySelectorAll('.svc-list button')];
  const cards = tags.map(t => t.firstElementChild), list = section.querySelector('.svc-list');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'}); }
  catch { return; }
  await idle();
  section.classList.add('live');
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .9;
  await idle();
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-5, 8, 10); scene.add(key);
  const rim = new THREE.DirectionalLight(C.verdigris, 1.1); rim.position.set(7, -3, -6); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 200);

  const MAIN = [.82, .36, .11], SMALL = [.2, .12, .042];
  const PITCH = pitchOf(...MAIN), SP = pitchOf(...SMALL);
  const mainMat = M.link, maxMain = 80, maxSmall = 80;
  const mainLinks = new THREE.InstancedMesh(linkGeo(...MAIN), mainMat, maxMain);
  const smallLinks = new THREE.InstancedMesh(linkGeo(...SMALL), M.chrome, maxSmall);
  for (const m of [mainLinks, smallLinks]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; scene.add(m); }

  // the two strands, linked: verdigris (design) and pollen (engineering) alternate along the chain
  const strand = [new THREE.Color(C.verdigris), new THREE.Color(C.pollen)];
  for (let i = 0; i < maxMain; i++) mainLinks.setColorAt(i, strand[i % 2]);

  const charms = [];
  for (const [i, b] of BUILDERS.entries()) {
    const c = b(); c.g.traverse(o => { o.userData.charm = i; }); scene.add(c.g);
    charms.push(Object.assign(c, {yaw: 0, yv: 0, ids: [], hook: 0, comId: 0, s: 1}));
    await idle();
  }

 
  /* physics */
  let P = [], cons = [], rope = [];
  const part = (x, y, w) => (P.push({p: new V(x, y, 0), o: new V(x, y, 0), w}), P.length - 1);
  const view = {w: 1, h: 1, Wv: 1, Hv: 1, mobile: false};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function layout() {
    const w = section.clientWidth, h = section.clientHeight, aspect = w / h;
    const mobile = w < 801, t = Math.tan(THREE.MathUtils.degToRad(15));
    const Wv = mobile ? 9.8 : 22.5, minH = mobile ? 0 : 14.2;
    const dist = Math.max(Wv / (2 * t * aspect), minH / (2 * t));
    camera.aspect = aspect; camera.position.set(0, 0, dist); camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const rebuild = view.w !== w || view.mobile !== mobile;
    Object.assign(view, {w, h, mobile, Hv: 2 * dist * t, Wv: 2 * dist * t * aspect});
    if (rebuild) build();
  }

  function build() {
    P = []; cons = []; rope = [];
    const {Wv, Hv, mobile} = view;
    const xL = -Wv / 2 - 1.4, xR = Wv / 2 + 1.4, span = xR - xL;
    const yTop = Hv / 2 - Hv * (mobile ? .19 : .24), sag = Hv * (mobile ? .08 : .13);
    const N = Math.min(maxMain, Math.ceil((span + 8 * sag * sag / (3 * span)) / PITCH));
    for (let i = 0; i <= N; i++) {
      const u = i / N; rope.push(part(xL + span * u, yTop - 4 * sag * u * (1 - u), i === 0 || i === N ? 0 : 1));
      if (i) cons.push([rope[i - 1], rope[i], PITCH, 0]);
    }
    const at = mobile ? [.265, .382, .5, .618, .735] : [.2, .35, .5, .65, .8];
    const lens = mobile ? [1, 8, 1, 8, 1] : [3, 6, 2, 7, 3];
    const s = mobile ? .94 : 1.22;
    charms.forEach((c, j) => {
      const k = Math.round(N * at[j]), a = P[rope[k]].p; let prev = rope[k];
      c.ids = [prev]; c.s = s; c.g.scale.setScalar(s);
      for (let m = 1; m <= lens[j]; m++) { const id = part(a.x, a.y - m * SP, 1); cons.push([prev, id, SP, 0]); c.ids.push(id); prev = id; }
      c.hook = prev; c.comId = part(a.x, P[prev].p.y - c.com * s, .22); cons.push([prev, c.comId, c.com * s, 1]);
      c.yaw = 0; c.yv = 0;
    });
    for (let i = 0; i < 420; i++) step(1 / 120, i / 120, true);
  }

  const G = 20, DAMP = .992, ITER = 14;
  const pointer = {p: new V(1e3, 1e3, 0), v: new V(), on: false, t: 0};
  let drag = null, hover = -1, open = -1;

  function step(dt, t, quiet) {
    const wind = quiet || reduce.matches ? 0 : 1;
    for (let i = 0; i < P.length; i++) {
      const q = P[i]; if (!q.w) continue;
      const vx = (q.p.x - q.o.x) * DAMP, vy = (q.p.y - q.o.y) * DAMP, vz = (q.p.z - q.o.z) * DAMP;
      q.o.copy(q.p);
      const fx = wind * .9 * Math.sin(t * .7 + q.p.x * .3), fz = wind * 1.2 * Math.sin(t * .53 + q.p.x * .21 + 1.3) - q.p.z * 4;
      q.p.x += vx + fx * dt * dt; q.p.y += vy - G * dt * dt; q.p.z += vz + fz * dt * dt;
      if (pointer.on && !drag) { // brush: moving the pointer through the chain pushes it
        const dx = q.p.x - pointer.p.x, dy = q.p.y - pointer.p.y, r2 = dx * dx + dy * dy, R = q.w < 1 ? 1.2 : .7;
        if (r2 < R * R) { const f = (1 - Math.sqrt(r2) / R) * .045 * dt * q.w; /* heavier parts barely react */ q.o.x -= pointer.v.x * f; q.o.y -= pointer.v.y * f * .4; q.o.z -= Math.abs(pointer.v.x) * f * .2; }
      }
    }
    if (drag) { const q = P[charms[drag.i].comId]; q.p.lerp(drag.target, .3); }
    for (let k = 0; k < ITER; k++) for (const [a, b, r, rigid] of cons) {
      const A = P[a], B = P[b], ws = A.w + B.w; if (!ws) continue;
      const dx = B.p.x - A.p.x, dy = B.p.y - A.p.y, dz = B.p.z - A.p.z, len = Math.hypot(dx, dy, dz) || 1e-6;
      if (!rigid && len < r) continue; // chains go slack, they don't push
      const d = (len - r) / len / ws;
      A.p.x += dx * d * A.w; A.p.y += dy * d * A.w; A.p.z += dz * d * A.w;
      B.p.x -= dx * d * B.w; B.p.y -= dy * d * B.w; B.p.z -= dz * d * B.w;
    }
    charms.forEach((c, j) => {
      const drive = wind * .35 * Math.sin(t * .45 + j * 1.9);
      c.yv += (-3.2 * c.yaw + drive) * dt; c.yv *= .984; c.yaw += c.yv * dt;
    });
  }

  /* draw */
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _d = new V(), _mid = new V(), ONE = new V(1, 1, 1), X = new V(1, 0, 0), Y = new V(0, 1, 0);
  function placeLink(inst, i, a, b, roll) {
    _mid.addVectors(a, b).multiplyScalar(.5); _d.subVectors(b, a).normalize();
    _q.setFromUnitVectors(X, _d); _r.setFromAxisAngle(X, roll); _q.multiply(_r);
    inst.setMatrixAt(i, _m.compose(_mid, _q, ONE));
  }
  const _v = new V();
  function draw() {
    for (let i = 0; i < rope.length - 1; i++) placeLink(mainLinks, i, P[rope[i]].p, P[rope[i + 1]].p, i % 2 ? Math.PI / 2 : .12);
    mainLinks.count = rope.length - 1; mainLinks.instanceMatrix.needsUpdate = true;
    let n = 0;
    // room for the description cards: the part of the section that is on screen, above the menu
    const box = section.getBoundingClientRect(), pad = view.mobile ? 12 : 20;
    const top = Math.max(0, -box.top) + pad;
    const bottom = Math.min(view.h, innerHeight - box.top, list.getBoundingClientRect().top - box.top) - pad;
    const sizes = cards.map(el => [el.offsetWidth, el.offsetHeight]);
    charms.forEach((c, j) => {
      for (let i = 0; i < c.ids.length - 1; i++) placeLink(smallLinks, n++, P[c.ids[i]].p, P[c.ids[i + 1]].p, (i + j) % 2 ? 0 : Math.PI / 2);
      const hook = P[c.hook].p, com = P[c.comId].p;
      _d.subVectors(hook, com).normalize(); _q.setFromUnitVectors(Y, _d); _r.setFromAxisAngle(Y, c.yaw); _q.multiply(_r);
      c.g.position.copy(hook); c.g.quaternion.copy(_q);
      // description card under the charm, kept on screen
      _v.copy(hook).addScaledVector(_d, -(c.h * c.s + .3)).project(camera);
      const [cw, ch] = sizes[j], edge = cw / 2 + pad, px = (_v.x + 1) / 2 * view.w;
      const x = Math.max(edge, Math.min(view.w - edge, px)), y = Math.max(top, Math.min(bottom - ch, (1 - _v.y) / 2 * view.h));
      const tip = cw / 2 - 26; // the pointer follows the charm when the card is pushed sideways
      cards[j].style.setProperty('--tip', Math.max(-tip, Math.min(tip, px - x)).toFixed(1) + 'px');
      tags[j].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    });
    smallLinks.count = n; smallLinks.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  /* interaction */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new V(0, 0, 1), 0), hit = new V();
  const groups = charms.map(c => c.g);
  function aim(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera); ray.ray.intersectPlane(plane, hit);
  }
  const pick = () => { const h = ray.intersectObjects(groups, true)[0]; return h ? h.object.userData.charm : -1; };
  function setHover(i) {
    if (i === hover) return; hover = i;
    tags.forEach((t, j) => t.classList.toggle('hot', j === i)); navs.forEach((t, j) => t.classList.toggle('hot', j === i));
    canvas.style.cursor = i < 0 ? '' : 'grab';
  }
  function kick(i, power = 1) { const c = charms[i], q = P[c.comId]; q.o.x -= .04 * power * c.s; q.o.z += .02 * power; c.yv += 1.4 * power; }
  function setOpen(i) {
    open = open === i ? -1 : i;
    tags.forEach((t, j) => t.classList.toggle('open', j === open)); navs.forEach((b, j) => b.setAttribute('aria-expanded', String(j === open)));
  }
  canvas.addEventListener('pointermove', e => {
    aim(e); const now = performance.now(), dt = Math.max(8, now - pointer.t) / 1000;
    if (pointer.on) pointer.v.set((hit.x - pointer.p.x) / dt, (hit.y - pointer.p.y) / dt, 0).clampLength(0, 8);
    pointer.p.copy(hit); pointer.on = true; pointer.t = now;
    if (drag) { drag.target.copy(hit).add(drag.off); if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true; return; }
    const i = pick(); if (i >= 0 && i !== hover) charms[i].yv += THREE.MathUtils.clamp(pointer.v.x * .02, -.25, .25); setHover(i);
  });
  canvas.addEventListener('pointerleave', () => { pointer.on = false; if (!drag) setHover(-1); });
  canvas.addEventListener('pointerdown', e => {
    aim(e); const i = pick(); if (i < 0) { if (open >= 0) setOpen(open); return; }
    const com = P[charms[i].comId].p;
    drag = {i, x: e.clientX, y: e.clientY, moved: false, target: com.clone(), off: com.clone().sub(hit).setZ(0)};
    canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
  });
  const release = () => {
    if (!drag) return; const {i, moved} = drag; drag = null; canvas.style.cursor = hover < 0 ? '' : 'grab';
    if (!moved) { kick(i); setOpen(i); }
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  navs.forEach((b, j) => {
    b.addEventListener('click', () => { kick(j); setOpen(j); });
    const on = () => { kick(j, .3); setHover(j); }, off = () => setHover(-1);
    b.addEventListener('pointerenter', on); b.addEventListener('focus', on);
    b.addEventListener('pointerleave', off); b.addEventListener('blur', off);
  });
  section.addEventListener('keydown', e => { if (e.key === 'Escape' && open >= 0) setOpen(open); });

  /* loop */
  let running = false, last = 0, acc = 0, time = 0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; acc += dt;
    let n = 0; while (acc >= 1 / 120 && n++ < 6) { time += 1 / 120; step(1 / 120, time); acc -= 1 / 120; }
    pointer.v.multiplyScalar(.85);
    draw(); requestAnimationFrame(frame);
  }
  const start = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  // compile in parallel where the browser can, then draw once, before the loop or observers start
  layout();
  try { await renderer.compileAsync(scene, camera); } catch { /* the draw below compiles instead */ }
  await idle(); draw();
  new IntersectionObserver(([e]) => { e.isIntersecting ? start() : (running = false); }, {rootMargin: '120px'}).observe(section);
  new ResizeObserver(() => { layout(); draw(); }).observe(section);
}
