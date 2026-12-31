import {useEffect, useRef, useState} from 'react';
import Typeset from './Typeset.jsx';
import {services} from '../lib/services.js';

// "Our services": what we sell. It shares Work's ground and title, so the two read as one piece.
// One row at a time is lit as a solid block, like Work's cards: the one under the mouse or keyboard focus,
// or on touch screens the one in the middle of the screen. Each row leads to the brief, with that service filled in.
export default function Services({onPick}) {
  const [open, setOpen] = useState(0);
  const list = useRef(null);

  useEffect(() => {
    if (!matchMedia('(hover: none)').matches) return;
    const rows = [...list.current.children];
    const middle = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setOpen(rows.indexOf(e.target)); }), {rootMargin: '-50% 0px -50% 0px'});
    rows.forEach(r => middle.observe(r));
    return () => middle.disconnect();
  }, []);

  return <section id="services" aria-labelledby="services-title">
    <h2 className="shear" id="services-title"><Typeset>Our services</Typeset></h2>
    <ul className="svc-list" ref={list}>
      {services.map((v, i) => <li key={v.slug} className={i === open ? 'svc open' : 'svc'}
        onPointerEnter={e => { if (e.pointerType === 'mouse') setOpen(i); }}>
        <h3><a className="support" href="#brief" onFocus={() => setOpen(i)} onClick={() => onPick(v.ask)}>{v.title}</a></h3>
        <p className="svc-text">{v.text}</p>
      </li>)}
    </ul>
  </section>;
}
