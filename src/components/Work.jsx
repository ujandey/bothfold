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
      <h2 className="poster" id="work-title">Featured work</h2>
      {cards.map(c => <figure key={c.slot} className={['card', 'card-' + c.slot, c.tone && 'tone-' + c.tone].filter(Boolean).join(' ')}>
        {c.img
          ? <img loading="lazy" src={'/images/' + c.img + '.webp'} alt="" style={{objectPosition: c.pos}}/>
          : <img className="mark" loading="lazy" src={'/marks/' + c.mark + '.svg'} alt=""/>}
      </figure>)}
    </div>
    <a className="more" href="#services">
      <svg className="arc" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true"><path d="M600 2 H270 C180 2 130 60 80 200"/><path className="arc-ink" d="M600 14 H300 C190 14 150 40 50 200"/></svg>
      <span className="poster">Want more?</span>
      <img className="peek" src="/marks/bookends-velvet.svg" alt="" width="141" height="100"/>
    </a>
  </section>;
}
