import {useEffect, useRef} from 'react';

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
    <h1 className="poster"><span className="design">Design <span className="cross">×</span></span> <span className="engineering">Engineering</span></h1>
  </section>;
}
