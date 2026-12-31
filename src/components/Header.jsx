import {useEffect, useRef, useState} from 'react';

// Links work from both pages: the home page (/) and the Services page (/services/).
export default function Header({page}) {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);

  useEffect(() => {
    const click = e => { if (!menu.current.contains(e.target)) setOpen(false); };
    const key = e => { if (e.key === 'Escape') setOpen(o => { if (o) menu.current.focus(); return false; }); };
    const focus = e => { if (!e.target.closest('header')) setOpen(false); };
    document.addEventListener('click', click);
    document.addEventListener('keydown', key);
    document.addEventListener('focusin', focus);
    return () => {
      document.removeEventListener('click', click);
      document.removeEventListener('keydown', key);
      document.removeEventListener('focusin', focus);
    };
  }, []);

  return <header className={page === 'services' ? 'on-ink' : undefined}>
    <a href={page ? '/' : '#home'} aria-label="Bothfold home"><img width="459" height="100" src={page === 'services' ? '/marks/bothfold-pollen.svg' : '/marks/bothfold-velvet.svg'} alt="bothfold"/></a>
    <nav id="links" aria-label="Main" className={open ? 'open' : undefined}>
      <a href="/#work">Work</a>
      <a href="/services/" aria-current={page === 'services' ? 'page' : undefined}>Services</a>
    </nav>
    <a href="#brief" className="action">Start a project</a>
    <button type="button" id="menu" ref={menu} aria-controls="links" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? 'Close' : 'Menu'}</button>
  </header>;
}
