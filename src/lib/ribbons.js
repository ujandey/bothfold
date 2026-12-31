// The background of "Start a project": two paper ribbons, design (verdigris) and engineering
// (chalk here, because pollen would melt into the title blocks),
// twisting round each other from the lower left to the upper right. Plain 2D canvas, drawn only while visible.
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`;
const DARK = rgb('#071F1C'), PAPER = [rgb('#B6EBD9'), rgb('#F2F1E7')], STEPS = 130;

export function initRibbons(canvas) {
  const ctx = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  let w = 0, h = 0, raf = 0, last = 0, time = 0, visible = false;

  // Centre line, half width and lighting of one ribbon at u (0..1 along its length)
  function at(side, u, turn) {
    const s = u * u * (3 - 2 * u), k = Math.min(1, Math.max(.4, w / h / 3)) * Math.PI, // fewer turns when narrow
      a = u * k * 5 + turn, twist = u * k * 4.2 - turn * .8 + (side > 0 ? 0 : 1.9);
    return {x: (u * 1.16 - .08) * w, y: (.77 - .54 * s) * h + side * Math.sin(a) * h * .17, over: side * Math.cos(a) > 0, face: Math.cos(twist)};
  }

  function draw() {
    const box = canvas.getBoundingClientRect();
    const turn = time * .22 + (still.matches ? 0 : (1 - box.top / innerHeight) * 1.6); // scrolling winds them together
    ctx.clearRect(0, 0, w, h);
    const quads = [1, -1].map(side => {
      const pts = Array.from({length: STEPS + 1}, (_, i) => at(side, i / STEPS, turn));
      const edges = pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(STEPS, i + 1)], len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const r = h * Math.min(.15, .055 * w / h) * p.face / len;
        return [p.x - (b.y - a.y) * r, p.y + (b.x - a.x) * r, p.x + (b.y - a.y) * r, p.y - (b.x - a.x) * r];
      });
      return {pts, edges, paper: PAPER[side > 0 ? 0 : 1]};
    });
    const strip = ({pts, edges, paper}, from, to) => {
      for (let i = from; i < to; i++) {
        const a = edges[i], b = edges[i + 1], face = pts[i].face;
        // the front is bright paper, the back is in shade; both darken as they turn edge-on
        ctx.fillStyle = ctx.strokeStyle = mix(paper, DARK, face > 0 ? .34 * (1 - face) : .48 + .22 * (1 + face));
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b[2], b[3]); ctx.lineTo(a[2], a[3]); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    };
    // They change places only where they are furthest apart, so draw the lower one, then the upper, run by run.
    const [one, two] = quads;
    for (let from = 0, i = 1; i <= STEPS; i++) {
      if (i < STEPS && one.pts[i].over === one.pts[from].over) continue;
      const oneOver = one.pts[from].over;
      strip(oneOver ? two : one, from, i); strip(oneOver ? one : two, from, i);
      from = i;
    }
  }

  function frame(now) {
    raf = 0;
    time += Math.min(.05, (now - last) / 1000); last = now;
    draw();
    if (visible && !still.matches) raf = requestAnimationFrame(frame);
  }
  const play = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const resize = new ResizeObserver(() => {
    const k = Math.min(devicePixelRatio, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * k; canvas.height = h * k; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.lineWidth = .8;
    draw();
  });
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) play(); });
  resize.observe(canvas); seen.observe(canvas); still.addEventListener('change', play);
  return () => { visible = false; cancelAnimationFrame(raf); resize.disconnect(); seen.disconnect(); still.removeEventListener('change', play); };
}
