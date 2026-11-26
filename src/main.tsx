import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './theme/charte-jetons.css';
import './theme/charte-bandeau.css';
import './theme/charte-socle.css';
import './theme/charte-composants.css';
import './theme/charte-bouton-theme.css';
import './theme/charte-motif-rail.css';
import './theme/appli.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
