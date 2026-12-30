import {useEffect, useRef} from 'react';

// "Our services": five brand charms on a chain. Each menu item drives its charm.
// Without WebGL the descriptions show as a plain list.
const services = [
  ['Websites', 'We shape the layouts and build the publishing tools together, so the next page your team adds feels as considered as the first.'],
  ['Digital products', 'We design the interactions and write the software behind them, including what people see when a connection fails.'],
  ['Interactive media', 'We develop motion, controls and playback together, and test them on the screens people will use.'],
  ['Business software', 'We build dashboards and connect CRM and ERP systems so staff can act on a record without copying it between tools.'],
  ['AI and privacy reviews', 'We trace what data a feature uses and test how a person can question or correct its recommendations.']
];

export default function Services() {
  const ref = useRef(null);

  // Prepare the charms shortly after the page loads, while the visitor is still on the opening, so
  // their setup never lands mid-scroll. If the section comes near before that, start at once.
  useEffect(() => {
    const section = ref.current;
    const init = () => {
      io.disconnect(); clearTimeout(timer);
      if (section.dataset.init) return;
      section.dataset.init = '1'; import('../lib/charms.js').then(m => m.initCharms(section));
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) init(); }, {rootMargin: '100% 0px'});
    const timer = setTimeout(init, 900);
    io.observe(section);
    return () => { io.disconnect(); clearTimeout(timer); };
  }, []);

  return <section id="services" aria-labelledby="services-title" ref={ref}>
    <div className="svc-top">
      <h2 className="poster" id="services-title">Our services</h2>
      <ul className="svc-list" aria-label="Services">
        {services.map(([title], i) => <li key={title}><button type="button" aria-expanded="false" aria-controls={'svc-' + i}>{title}</button></li>)}
      </ul>
    </div>
    <canvas aria-hidden="true"/>
    <ol className="svc-tags">
      {services.map(([title, text], i) => <li id={'svc-' + i} key={title}><div><h3>{title}</h3><p>{text}</p></div></li>)}
    </ol>
  </section>;
}
