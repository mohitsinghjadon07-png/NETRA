import { StrictMode } from 'react';
import './netra-dark-theme.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
