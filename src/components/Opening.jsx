import {useEffect, useRef} from 'react';
import {services} from '../lib/services.js';

// As the hero scrolls away, --scroll (0..1) pulls "Design ×" and "Engineering" apart (see style.css).
export default function Opening() {
  const hero = useRef(null);

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let scheduled = false;
    const update = () => {
      scheduled = false;
      const amount = reduce.matches ? 0 : Math.min(1, scrollY / Math.max(1, hero.current.offsetHeight));
      document.documentElement.style.setProperty('--scroll', amount.toFixed(4));
    };
    const schedule = () => { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } };
    addEventListener('scroll', schedule, {passive: true});
    addEventListener('resize', schedule);
    reduce.addEventListener('change', schedule);
    update();
    return () => {
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      reduce.removeEventListener('change', schedule);
    };
  }, []);

  return <section className="hero" aria-label="Bothfold" ref={hero}>
    <div className="photo"><img src="/images/metal.webp" alt="The two outer letters of the Bothfold wordmark in machined aluminium" fetchPriority="high"/></div>
    <i className="hero-fold" aria-hidden="true"/>
    {/* The two strands leave the ×, pass behind "Engineering" and run on into Philosophy.
        They must leave the bottom edge at the same x as STRAND_X in philosophy.js. */}
    <svg className="strands" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <g className="strands-wide">
        <path className="s-design" d="M43 20 C43 50 76 58 71 76 S65.5 90 65.5 100"/>
        <path className="s-eng" d="M43 20 C43 60 54 62 60 76 S67.5 90 67.5 100"/>
      </g>
      <g className="strands-narrow">
        <path className="s-design" d="M56 12 C56 30 96 30 86 56 S92 86 92 100"/>
        <path className="s-eng" d="M56 12 C56 34 60 42 78 58 S96 86 96 100"/>
      </g>
    </svg>
    <h1 className="poster"><span className="design">Design <span className="cross">×</span></span> <span className="engineering">Engineering</span></h1>
    <ul className="offer poster" aria-label="What we do">{services.map(s => <li key={s.slug}><a href={'/services/#' + s.slug}>{s.title}</a></li>)}</ul>
  </section>;
}
