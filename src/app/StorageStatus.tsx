import { useEffect, useState } from 'react';
import { initStorageProtection, type StorageProtection } from '../data/persistentStorage';

const LABELS: Record<StorageProtection | 'verification', string> = {
  verification: 'Vérification du stockage…',
  protege: 'Stockage protégé',
  non_garanti: 'Stockage non garanti : exporte régulièrement',
};

interface StorageStatusProps {
  /** Source de l'état ; remplacée seulement dans les tests. */
  load?: () => Promise<StorageProtection>;
}

/**
 * État du stockage persistant (US06), pour Réglages › Sauvegarde.
 * Pas encore affiché : l'écran Réglages arrive avec US07, qui place ce composant.
 */
export function StorageStatus({ load = initStorageProtection }: StorageStatusProps) {
  const [status, setStatus] = useState<StorageProtection | 'verification'>('verification');

  useEffect(() => {
    let active = true;
    void load().then((protection) => {
      if (active) setStatus(protection);
    });
    return () => {
      active = false;
    };
  }, [load]);

  return <p role="status">{LABELS[status]}</p>;
}
