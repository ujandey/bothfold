import {useEffect, useRef, useState} from 'react';
import {services} from '../lib/services.js';

// "Our services": what we sell, in poster-size rows that always show their description. One row at a time is
// lit: it unfolds into a solid block, like the hero's, and the two strands cross behind it. The mouse or
// keyboard lights a row; on touch screens it is the row in the middle of the screen.
// Each row leads to the brief, with that service filled in.

// One strand as a path in a 100 x 100 box: it enters beside its twin (where Work's "Want more?" curve
// ends), moves into the gap between the names and the descriptions, then braids around it as in Philosophy, always crossing at height `at` (0..1): the open row.
function strand(side, at, narrow) {
  const swing = narrow ? 3 : 2.4, turns = narrow ? 2.6 : 2.2, pts = [];
  for (let i = 0; i <= 80; i++) {
    const y = i / 80, t = Math.min(1, y / .2), grow = t * t * (3 - 2 * t), mid = narrow ? 93 : 77.7 - 15.2 * grow;
    const x = side * (.6 * (1 - grow) + swing * grow * Math.sin((y - at) * turns * Math.PI));
    pts.push((mid + x).toFixed(2) + ' ' + (y * 100).toFixed(2));
  }
  return 'M' + pts.join('L');
}

export default function Services({onPick}) {
  const [open, setOpen] = useState(0);
  const section = useRef(null), svg = useRef(null), at = useRef(null);

  useEffect(() => {
    if (!matchMedia('(hover: none)').matches) return;
    const rows = [...section.current.querySelectorAll('.svc')];
    const middle = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setOpen(rows.indexOf(e.target)); }), {rootMargin: '-50% 0px -50% 0px'});
    rows.forEach(r => middle.observe(r));
    return () => middle.disconnect();
  }, []);

  // Slide the crossing to the open row.
  useEffect(() => {
    const el = section.current, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const target = () => {
      const row = el.querySelector('.svc.open').getBoundingClientRect(), box = el.getBoundingClientRect();
      return (row.top + row.height / 2 - box.top) / box.height;
    };
    const draw = () => [...svg.current.children].forEach((p, i) => p.setAttribute('d', strand(i ? 1 : -1, at.current, innerWidth < 801)));
    const from = at.current ?? target(), start = performance.now();
    const step = now => {
      const t = still ? 1 : Math.min(1, Math.max(0, now - start) / 700), k = 1 - (1 - t) ** 4;
      at.current = from + (target() - from) * k; draw();
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const settle = new ResizeObserver(() => { if (performance.now() - start > 750) { at.current = target(); draw(); } });
    settle.observe(el);
    return () => { cancelAnimationFrame(raf); settle.disconnect(); };
  }, [open]);

  return <section id="services" aria-labelledby="services-title" ref={section}>
    <svg className="svc-strands" ref={svg} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path className="s-design"/><path className="s-eng"/></svg>
    <h2 className="poster" id="services-title">Our services</h2>
    <ul className="svc-list">
      {services.map((v, i) => <li key={v.slug} className={i === open ? 'svc open' : 'svc'}
        onPointerEnter={e => { if (e.pointerType === 'mouse') setOpen(i); }}>
        <h3><a className="poster" href="#brief" onFocus={() => setOpen(i)} onClick={() => onPick(v.ask)}>{v.title}</a></h3>
        <p className="svc-text">{v.text}</p>
      </li>)}
    </ul>
  </section>;
}
