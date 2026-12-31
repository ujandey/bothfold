// Hand kerning for Bothfold Shear, in thousandths of an em, for the pairs its own kerning leaves too tight or too open.
// A value replaces the font's kerning for that pair, because the first letter becomes its own span.
const PAIRS = {SI: 11, GI: 14, UR: 9, IC: 8, CT: 9, RV: -6, RT: -17, WO: -9, 'T ': -34};

export default function Typeset({children: text}) {
  const out = [];
  let run = '';
  for (let i = 0; i < text.length; i++) {
    const k = PAIRS[text.slice(i, i + 2).toUpperCase()];
    if (!k) { run += text[i]; continue; }
    out.push(run, <span key={i} style={{letterSpacing: k / 1000 + 'em'}}>{text[i]}</span>);
    run = '';
  }
  return <>{out}{run}</>;
}
