import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { openDatabase } from './data/db';
import { seedInitialLibrary } from './data/initialLibrary';
import { initStorageProtection } from './data/persistentStorage';
import './app/index.css';

// Base locale ouverte dès le démarrage : tables créées au premier lancement, migrations ensuite (US05).
// Puis chargement de la bibliothèque de mouvements si la table est vide (US43).
void openDatabase().then((opened) => (opened ? seedInitialLibrary() : undefined));
// Demande à Chrome de ne pas effacer les données, vérifiée à chaque démarrage (US06).
void initStorageProtection();

const root = document.getElementById('root');
if (!root) throw new Error('Élément #root introuvable');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
