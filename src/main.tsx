
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import AuthGate from './components/AuthGate';

import './styles.css';
import './netra-dark-theme.css';
import './kokonut-utilities.css';
import './theme-overrides.css';
import './components/auth-screen.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthGate />
  </StrictMode>,
);
