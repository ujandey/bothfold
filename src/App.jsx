import {useEffect, useState} from 'react';
import Header from './components/Header.jsx';
import Opening from './components/Opening.jsx';
import Work from './components/Work.jsx';
import Services from './components/Services.jsx';
import Philosophy from './components/Philosophy.jsx';
import Brief from './components/Brief.jsx';
import Footer from './components/Footer.jsx';
import Fold from './components/Fold.jsx';

export default function App() {
  const [ask, setAsk] = useState('');

  // Arriving from another page with a #section: the sections only exist now, so scroll there ourselves.
  useEffect(() => {
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView({behavior: 'instant'});
  }, []);

  return <>
    <a className="skip" href="#main">Skip to content</a>
    <Header/>
    <main id="main">
      <Opening/>
      <Philosophy/>
      <Fold to="verdigris"/>
      <Work/>
      <Fold to="ink"/>
      <Services onPick={setAsk}/>
      <Fold to="pollen"/>
      <Brief ask={ask}/>
    </main>
    <Footer/>
  </>;
}
