import {Fragment} from 'react';
import {initPhilosophy} from '../lib/philosophy.js';
import {useInit} from '../lib/useInit.js';

// The Bothfold Philosophy: a pinned, scroll-driven route through four stages.
// Without WebGL, or with reduced motion, the same content reads as a plain four-part list.
const stages = [
  {t: 'The Idea', tag: 'Everything begins with a possibility.', copy: 'Every project starts with a question, an opportunity or an idea worth exploring. We look beyond the immediate brief to understand what needs to exist, why it matters and what it should ultimately achieve.'},
  {t: 'Design', tag: 'Give the idea meaning and form.', copy: 'Design shapes how something looks, feels, communicates and is experienced. It brings clarity to complexity and turns abstract possibilities into experiences people can understand and connect with.'},
  {t: 'Engineering', tag: 'Give the idea structure and intelligence.', copy: 'Engineering makes the designed idea function in the real world. It provides the technology, systems, infrastructure and logic that make an experience reliable, scalable and useful.'},
  {t: 'One Outcome', tag: 'Where design and engineering become inseparable.', copy: 'The best outcomes happen when both disciplines work together, rather than one following the other. A beautiful experience should work beautifully. A powerful system should be intuitive to use.'}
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
        <h2 className="phi-title poster" id="phi-title">{title.map(([w, c], i) => <Fragment key={i}><span className={c ? 'w ' + c : 'w'}>{w}</span>{i === 2 ? <br/> : ' '}</Fragment>)}</h2>
      </div>
      <ol className="phi-nodes">
        {stages.map((s, i) => <li className="phi-node" key={s.t}>
          <i className="phi-lead" aria-hidden="true"/>
          <p className="phi-i phi-meta">0{i + 1}</p>
          <div className="phi-body">
            <h3 className="phi-t m"><span>{s.t}</span></h3>
            <p className="phi-tag m"><span>{s.tag}</span></p>
            <p className="phi-copy m"><span>{s.copy}</span></p>
          </div>
        </li>)}
      </ol>
    </div>
  </section>;
}
