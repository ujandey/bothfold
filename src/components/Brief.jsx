import {useRef, useState} from 'react';
import Fold from './Fold.jsx';

const email = import.meta.env.PUBLIC_STUDIO_EMAIL?.trim();
const EMPTY = 'Write a few lines about the project to prepare a brief.';

// The brief is prepared on the visitor's device; nothing is sent or stored.
export default function Brief() {
  const [goal, setGoal] = useState('');
  const [date, setDate] = useState('');
  const goalEl = useRef(null);
  const text = goal.trim();
  const summary = text ? text + '\n\nTiming: ' + (date.trim() || 'Open to discussion') : EMPTY;

  function save(e) {
    e.preventDefault();
    if (!text) { goalEl.current.setCustomValidity('Describe what you want to make.'); goalEl.current.reportValidity(); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['Bothfold — Project brief\n\n', summary], {type: 'text/plain;charset=utf-8'}));
    a.download = 'Bothfold-brief.txt';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  return <>
    <section id="brief">
      <h2 className="poster">Start a project</h2>
      <form onSubmit={save}>
        <div>
          <label htmlFor="goal">What do you want to make?</label>
          <textarea rows="3" maxLength="1800" id="goal" name="goal" required ref={goalEl} value={goal}
            onChange={e => { e.target.setCustomValidity(''); setGoal(e.target.value); }}/>
          <label htmlFor="date">When do you need it?</label>
          <input id="date" name="date" maxLength="150" placeholder="Open to discussion" value={date} onChange={e => setDate(e.target.value)}/>
        </div>
        <aside>
          <h3>Project brief</h3>
          <p id="summary" aria-live="polite">{summary}</p>
          <div className="actions">
            <button type="submit">Save brief</button>
            {email && <a className="mail" href={'mailto:' + email + '?subject=Project%20brief&body=' + encodeURIComponent(text ? summary : '')}>Email bothfold</a>}
          </div>
          <output aria-live="polite"/>
        </aside>
      </form>
    </section>
    <Fold to="morello"/>
    <footer>
      <svg className="closing" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="s-design" d="M12 0 C12 60 50 30 50 100"/><path className="s-eng" d="M88 0 C88 60 50 30 50 100"/>
      </svg>
      <img width="459" height="100" src="/marks/bothfold-pool.svg" alt="bothfold"/>
    </footer>
  </>;
}
