import Header from './components/Header.jsx';
import Opening from './components/Opening.jsx';
import Work from './components/Work.jsx';
import Services from './components/Services.jsx';
import Philosophy from './components/Philosophy.jsx';
import Process from './components/Process.jsx';
import Brief from './components/Brief.jsx';
import Fold from './components/Fold.jsx';

export default function App() {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <Header/>
    <main id="main">
      <Opening/>
      <Philosophy/>
      <Fold to="verdigris"/>
      <Work/>
      <Fold to="ink"/>
      <Services/>
      <Process/>
      <Fold to="pollen"/>
      <Brief/>
    </main>
  </>;
}
