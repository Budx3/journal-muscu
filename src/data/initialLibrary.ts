/**
 * Bibliothèque initiale (US43) : public/bibliotheque-initiale.json, chargée quand la table
 * movements est vide. Un mouvement n'est jamais supprimé (A1) : elle n'est donc chargée qu'une fois.
 */
import { newId, nowIso } from '../lib/ids';
import { db } from './db';
import { libraryFileSchema, type ExchangeMovement } from './exchangeSchemas';
import { formatZodError, type Movement } from './schemas';

export const INITIAL_LIBRARY_FILE = 'bibliotheque-initiale.json';

/** Fichier du build, servi hors ligne par le precache : aucune requête vers l'extérieur. */
async function fetchLibrary(): Promise<unknown> {
  const response = await fetch(`${import.meta.env.BASE_URL}${INITIAL_LIBRARY_FILE}`);
  if (!response.ok) throw new Error(`Réponse ${response.status} pour ${INITIAL_LIBRARY_FILE}`);
  return response.json();
}

function toMovement(source: ExchangeMovement, now: string): Movement {
  return {
    id: newId(),
    key: source.key,
    name: source.name,
    primaryMuscle: source.primaryMuscle,
    secondaryMuscles: source.secondaryMuscles,
    type: source.type,
    setupNotes: source.setupNotes ?? '',
    notes: source.notes ?? '',
    archived: source.archived ?? false,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Charge la bibliothèque si aucun mouvement n'existe. Renvoie le nombre de mouvements ajoutés.
 * Ne lève jamais : en cas d'échec, rien n'est écrit, l'erreur est journalisée et le chargement sera
 * retenté au prochain lancement.
 */
export async function seedInitialLibrary(
  load: () => Promise<unknown> = fetchLibrary,
): Promise<number> {
  try {
    if ((await db.movements.count()) > 0) return 0;
    const result = libraryFileSchema.safeParse(await load());
    if (!result.success) throw new Error(formatZodError(result.error));
    const now = nowIso();
    const movements = result.data.movements.map((movement) => toMovement(movement, now));
    return await db.transaction('rw', db.movements, async () => {
      // Nouveau test dans la transaction : un autre onglet a pu charger entre-temps.
      if ((await db.movements.count()) > 0) return 0;
      await db.movements.bulkAdd(movements);
      return movements.length;
    });
  } catch (error) {
    console.error('Bibliothèque initiale non chargée', error);
    return 0;
  }
}
