import {createRoot} from 'react-dom/client';
import App from './App.jsx';
import './style.css';

// No StrictMode: the WebGL sections take over their own DOM once, and must not be started twice.
createRoot(document.getElementById('root')).render(<App/>);
