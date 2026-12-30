// The one transition between sections: the next section's colour arrives as a folded corner
// that flattens as you scroll (see .fold in style.css). Purely decorative.
export default function Fold({to}) {
  return <i className={'fold fold-' + to} aria-hidden="true"/>;
}
