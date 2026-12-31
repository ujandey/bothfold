import {useEffect, useRef} from 'react';
import Typeset from './Typeset.jsx';
import {services} from '../lib/services.js';

// The Services page: four brand charms on a two-colour chain. Each menu item drives its charm.
// charms.js takes over this DOM, so the component renders once. Without WebGL it shows a plain list (.flat).
export default function Charms() {
  const ref = useRef(null);

  useEffect(() => {
    const section = ref.current;
    if (section.dataset.init) return;
    section.dataset.init = '1';
    import('../lib/charms.js').then(m => m.initCharms(section)).catch(() => {})
      .finally(() => { if (!section.classList.contains('live')) section.classList.add('flat'); });
  }, []);

  return <section id="charms" aria-labelledby="charms-title" ref={ref}>
    <div className="chm-top">
      <h1 className="shear" id="charms-title"><Typeset>Our services</Typeset></h1>
      <ul className="chm-list" aria-label="Services">
        {services.map(s => <li key={s.slug}><button type="button" aria-expanded="false" aria-controls={s.slug}>{s.title}</button></li>)}
      </ul>
    </div>
    <canvas aria-hidden="true"/>
    <ol className="chm-tags">
      {services.map(s => <li id={s.slug} key={s.slug}><div><h2>{s.title}</h2><p>{s.text}</p></div></li>)}
    </ol>
  </section>;
}
