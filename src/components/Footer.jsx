import Fold from './Fold.jsx';
import {services} from '../lib/services.js';

const email = import.meta.env.PUBLIC_STUDIO_EMAIL?.trim();

// What we make, where to go, and the wordmark. The two strands cross between the lists
// and land on the wordmark: design on the end of "both", engineering on the start of "fold".
export default function Footer() {
  return <>
    <Fold to="morello"/>
    <footer>
      <div className="foot-top">
        <svg className="closing" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <g className="strands-wide">
            <path className="s-design" d="M52.5 0 C52.5 22 56.5 22 56.5 42 S47 72 47 100"/><path className="s-eng" d="M55.5 0 C55.5 22 51.5 22 51.5 42 S61.4 72 61.4 100"/>
          </g>
          <g className="strands-narrow">
            <path className="s-design" d="M90 0 C90 22 96 22 96 44 S90 62 90 72 S47.2 88 47.2 100"/><path className="s-eng" d="M96 0 C96 22 90 22 90 44 S96 62 96 74 S60.9 90 60.9 100"/>
          </g>
        </svg>
        <div className="foot-links poster">
          <nav aria-label="Services">
            {services.map(s => <a key={s.slug} href={'/services/#' + s.slug}>{s.title}</a>)}
          </nav>
          <nav aria-label="Footer">
            <a href="/#philosophy">Philosophy</a>
            <a href="/#work">Work</a>
            <a href="#brief">Start a project</a>
            {email && <a href={'mailto:' + email}>Email us</a>}
          </nav>
        </div>
      </div>
      <a className="foot-mark" href="/" aria-label="Bothfold home"><img width="459" height="100" src="/marks/bothfold-pool.svg" alt="bothfold"/></a>
    </footer>
  </>;
}
