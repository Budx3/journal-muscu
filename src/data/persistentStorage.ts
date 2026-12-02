/**
 * Stockage persistant (US06).
 *
 * Sans cette protection, Chrome peut effacer IndexedDB quand le téléphone manque de place, et les
 * données n'existent que sur le téléphone (N4). Chrome n'affiche aucune fenêtre : il accorde ou
 * refuse seul, et accorde en général à une app installée.
 *
 * La demande est faite au premier lancement, puis refaite à chaque démarrage tant qu'elle n'est pas
 * accordée (une app ouverte d'abord dans le navigateur puis installée doit pouvoir l'obtenir).
 * Une fois accordée, on se contente de vérifier.
 */

/** protege : Chrome n'effacera pas les données ; non_garanti : il peut les effacer. */
export type StorageProtection = 'protege' | 'non_garanti';

type PersistenceApi = Partial<Pick<StorageManager, 'persist' | 'persisted'>>;

function browserStorage(): PersistenceApi | undefined {
  return typeof navigator === 'undefined' ? undefined : navigator.storage;
}

/** Vérifie la protection et la demande si besoin. Ne lève jamais d'erreur. */
export async function requestPersistentStorage(
  storage: PersistenceApi | undefined = browserStorage(),
): Promise<StorageProtection> {
  if (typeof storage?.persisted !== 'function' || typeof storage.persist !== 'function') {
    return 'non_garanti';
  }
  try {
    if (await storage.persisted()) return 'protege';
    return (await storage.persist()) ? 'protege' : 'non_garanti';
  } catch {
    return 'non_garanti';
  }
}

let startupRequest: Promise<StorageProtection> | undefined;

/**
 * Demande faite une seule fois par lancement de l'app : appelée au démarrage (main.tsx), puis par
 * l'affichage des Réglages, qui reçoit le même résultat.
 */
export function initStorageProtection(): Promise<StorageProtection> {
  startupRequest ??= requestPersistentStorage();
  return startupRequest;
}
