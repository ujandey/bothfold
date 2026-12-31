import Typeset from './Typeset.jsx';

// Featured work collage: the heading over a left-hand pair and a tall centre card, two stepped cards on the right.
// Titles are placeholders until real case studies exist.
const cards = [
  {slot: 'a', img: 'metal', pos: '50% 62%', title: 'Wordmark in metal', kind: 'Identity'},
  {slot: 'b', img: 'work', pos: '50% 40%', title: 'Proof review', kind: 'Studio'},
  {slot: 'c', img: 'print', pos: '50% 50%', title: 'Print studies', kind: 'Identity'},
  {slot: 'd', mark: 'bothfold-pollen', tone: 'ink', title: 'Wordmark', kind: 'Brand system'},
  {slot: 'e', mark: 'bookends-chalk', tone: 'morello', title: 'Compact mark', kind: 'Brand system'}
];

export default function Work() {
  return <section id="work" aria-labelledby="work-title">
    <div className="collage">
      <h2 className="shear" id="work-title"><Typeset>Featured work</Typeset></h2>
      {cards.map(c => <figure key={c.slot} className={['card', 'card-' + c.slot, c.tone && 'tone-' + c.tone].filter(Boolean).join(' ')}>
        {c.img
          ? <img loading="lazy" src={'/images/' + c.img + '.webp'} alt="" style={{objectPosition: c.pos}}/>
          : <img className="mark" loading="lazy" src={'/marks/' + c.mark + '.svg'} alt=""/>}
      </figure>)}
    </div>
  </section>;
}
