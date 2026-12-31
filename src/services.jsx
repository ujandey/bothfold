import {createRoot} from 'react-dom/client';
import ServicesPage from './ServicesPage.jsx';
import './style.css';

// No StrictMode: the WebGL section takes over its own DOM once, and must not be started twice.
createRoot(document.getElementById('root')).render(<ServicesPage/>);
