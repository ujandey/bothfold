import {Fragment} from 'react';
import Typeset from './Typeset.jsx';
import {initPhilosophy} from '../lib/philosophy.js';
import {useInit} from '../lib/useInit.js';

// The Bothfold Philosophy: a pinned, scroll-driven route through four stages.
// Without WebGL, or with reduced motion, the same content reads as a plain four-part list.
const stages = [
  {t: 'The Idea', tag: 'Everything begins with a possibility.'},
  {t: 'Design', tag: 'Give the idea meaning and form.'},
  {t: 'Engineering', tag: 'Give the idea structure and intelligence.'},
  {t: 'One Outcome', tag: 'Where design and engineering become inseparable.'}
];
const title = [['Design', 'phi-wd'], ['and'], ['Engineering', 'phi-we'], ['are'], ['two'], ['folds'], ['of'], ['the'], ['same'], ['thing.']];

export default function Philosophy() {
  const ref = useInit(initPhilosophy);
  return <section id="philosophy" aria-labelledby="phi-title" ref={ref}>
    <div className="phi-stage">
      <canvas aria-hidden="true"/>
      <div className="phi-grid" aria-hidden="true"/>
      <svg className="phi-strands" aria-hidden="true"><path className="s-design"/><path className="s-eng"/></svg>
      <div className="phi-head">
        <h2 className="phi-title shear" id="phi-title">{title.map(([w, c], i) => <Fragment key={i}><span className={c ? 'w ' + c : 'w'}><Typeset>{w}</Typeset></span>{i === 2 ? <br/> : ' '}</Fragment>)}</h2>
      </div>
      <ol className="phi-nodes">
        {stages.map((s, i) => <li className="phi-node" key={s.t}>
          <i className="phi-lead" aria-hidden="true"/>
          <p className="phi-i phi-meta">0{i + 1}</p>
          <div className="phi-body">
            <h3 className="phi-t m"><span>{s.t}</span></h3>
            <p className="phi-tag m"><span>{s.tag}</span></p>
          </div>
        </li>)}
      </ol>
    </div>
  </section>;
}
