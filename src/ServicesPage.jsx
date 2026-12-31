import Header from './components/Header.jsx';
import Charms from './components/Charms.jsx';
import Brief from './components/Brief.jsx';
import Footer from './components/Footer.jsx';
import Fold from './components/Fold.jsx';

export default function ServicesPage() {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <Header page="services"/>
    <main id="main">
      <Charms/>
      <Fold to="pollen"/>
      <Brief/>
    </main>
    <Footer/>
  </>;
}
