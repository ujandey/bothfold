import Header from './components/Header.jsx';
import Opening from './components/Opening.jsx';
import Work from './components/Work.jsx';
import Services from './components/Services.jsx';
import Philosophy from './components/Philosophy.jsx';
import Process from './components/Process.jsx';
import Brief from './components/Brief.jsx';

export default function App() {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <Header/>
    <main id="main">
      <Opening/>
      <Work/>
      <Services/>
      <Philosophy/>
      <Process/>
      <Brief/>
    </main>
  </>;
}
