import {useEffect, useRef, useState} from 'react';
import {initRibbons} from '../lib/ribbons.js';

const email = import.meta.env.PUBLIC_STUDIO_EMAIL?.trim();

// Two strands under a field: braided while it is empty, folded into one line once it is filled.
const wave = side => 'M' + Array.from({length: 121}, (_, i) => (i / 1.2).toFixed(2) + ' ' + (5 + side * 4 * Math.sin(i / 120 * Math.PI * 7)).toFixed(2)).join('L');
const WAVES = [wave(1), wave(-1)];
const Braid = () => <svg className="braid" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">{WAVES.map(d => <path key={d} d={d}/>)}</svg>;

// The counterpart to the opening: there the two words pull apart, here they fold together (see .closer in
// style.css). The brief is prepared on the visitor's device; nothing is sent or stored.
// ask: the service picked in the list above, if any; it fills the first answer unless the visitor wrote their own.
export default function Brief({ask = ''}) {
  const [goal, setGoal] = useState('');
  const [date, setDate] = useState('');
  const [saved, setSaved] = useState(false);
  const goalEl = useRef(null), ribbons = useRef(null), typed = useRef(false);
  const text = goal.trim();
  const summary = text + '\n\nTiming: ' + (date.trim() || 'Open to discussion');

  useEffect(() => initRibbons(ribbons.current), []);
  useEffect(() => { if (ask && !typed.current) { goalEl.current.setCustomValidity(''); setGoal(ask); } }, [ask]);

  // The answer grows with its text.
  useEffect(() => {
    const el = goalEl.current;
    const fit = () => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; };
    fit(); document.fonts?.ready.then(fit);
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [goal]);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(t);
  }, [saved]);

  function save(e) {
    e.preventDefault();
    if (!text) { goalEl.current.setCustomValidity('Describe what you want to make.'); goalEl.current.reportValidity(); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['Bothfold — Project brief\n\n', summary], {type: 'text/plain;charset=utf-8'}));
    a.download = 'Bothfold-brief.txt';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    setSaved(true);
  }

  const size = goal.length > 120 ? ' is-long' : goal.length > 36 ? ' is-mid' : '';
  return <section id="brief" aria-labelledby="brief-title">
    <div className="closer">
      <canvas ref={ribbons} aria-hidden="true"/>
      <h2 className="poster" id="brief-title"><span className="start">Start a</span> <span className="project">Project</span></h2>
    </div>
    <form onSubmit={save} noValidate>
      <div className={(text ? 'line filled' : 'line') + size}>
        <label className="poster" htmlFor="goal">We want to make</label>
        <div className="answer">
          <textarea className="poster" rows="1" maxLength="1800" id="goal" name="goal" required ref={goalEl} value={goal} placeholder="Something new"
            onChange={e => { e.target.setCustomValidity(''); typed.current = e.target.value.trim() !== ''; setGoal(e.target.value); }}/>
          <Braid/>
        </div>
      </div>
      <div className={date.trim() ? 'line filled' : 'line'}>
        <label className="poster" htmlFor="date">We need it by</label>
        <div className="answer">
          <input className="poster" id="date" name="date" maxLength="150" autoComplete="off" placeholder="Open to discussion" value={date} onChange={e => setDate(e.target.value)}/>
          <Braid/>
        </div>
      </div>
      <button type="submit" className="send poster"><span aria-live="polite">{saved ? 'Brief saved' : 'Save brief'}</span></button>
      {email && <a className="send poster" href={'mailto:' + email + '?subject=Project%20brief&body=' + encodeURIComponent(text ? summary : '')}>Email bothfold</a>}
    </form>
  </section>;
}
