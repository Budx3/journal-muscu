import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { openDatabase } from './data/db';
import './app/index.css';

// Base locale ouverte dès le démarrage : tables créées au premier lancement, migrations ensuite (US05).
void openDatabase();

const root = document.getElementById('root');
if (!root) throw new Error('Élément #root introuvable');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
