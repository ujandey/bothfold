import {initProcess} from '../lib/process.js';
import {useInit} from '../lib/useInit.js';

// How we work: a scroll-driven particle field. The heading and each step title are drawn in particles
// that gather, fly past and scatter as you scroll. Type and colours are bothfold's.
// Without WebGL, or with reduced motion, the same content reads as a plain three-step list.
const points = [
  ['Define the problem', 'We start with one task. What should a person be able to do, and what has to happen behind the interface?'],
  ['Build it together', 'We make the first working version in the browser. A change in the layout can change the code, and a technical constraint can sharpen the design.'],
  ['Test and hand over', 'We check the result on real screens with the people who will use it. Your team gets the source files and a guide to making changes.']
];

export default function Process() {
  const ref = useInit(initProcess);
  return <section id="process" aria-labelledby="how-title" ref={ref}>
    <div className="how-stage">
      <canvas aria-hidden="true"/>
      <img className="how-mark" src="/marks/bookends-chalk.svg" alt="" aria-hidden="true"/>
      <div className="how-captions">
        <h2 className="poster" id="how-title">How we work</h2>
        {points.map(([title, copy], i) => <article className="how-cap" id={'step' + i} key={title}>
          <h3>{title}</h3>
          <p className="how-copy" data-decode="">{copy}</p>
        </article>)}
      </div>
    </div>
  </section>;
}
