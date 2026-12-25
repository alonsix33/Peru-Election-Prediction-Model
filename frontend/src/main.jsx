import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilo.css';
import App from './App';
import { iniciar } from './aplicacion';

iniciar();
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
