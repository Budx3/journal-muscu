/**
 * Bibliothèque initiale (US43) : public/bibliotheque-initiale.json. À chaque lancement, ses
 * mouvements dont la clé est absente de la base sont ajoutés. Un mouvement n'est jamais supprimé
 * (A1) : chacun n'est donc ajouté qu'une fois, et un mouvement de même clé déjà en base (créé,
 * importé depuis Claude, US40) est gardé tel quel. Un premier chargement raté est ainsi rattrapé,
 * même si un import a rempli la table entre-temps.
 */
import { equipmentOf } from '../lib/equipment';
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
    equipment: source.equipment ?? equipmentOf(source.name, source.type),
    setupNotes: source.setupNotes ?? '',
    notes: source.notes ?? '',
    archived: source.archived ?? false,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Ajoute les mouvements de la bibliothèque absents de la base. Renvoie le nombre de mouvements
 * ajoutés. Ne lève jamais : en cas d'échec, rien n'est écrit, l'erreur est journalisée et le
 * chargement sera retenté au prochain lancement.
 */
export async function seedInitialLibrary(
  load: () => Promise<unknown> = fetchLibrary,
): Promise<number> {
  try {
    const result = libraryFileSchema.safeParse(await load());
    if (!result.success) throw new Error(formatZodError(result.error));
    const now = nowIso();
    return await db.transaction('rw', db.movements, async () => {
      // Clés lues dans la transaction : un autre onglet a pu charger entre-temps.
      const taken = new Set((await db.movements.orderBy('key').keys()).map(String));
      const missing = result.data.movements
        .filter((movement) => !taken.has(movement.key))
        .map((movement) => toMovement(movement, now));
      if (missing.length > 0) await db.movements.bulkAdd(missing);
      return missing.length;
    });
  } catch (error) {
    console.error('Bibliothèque initiale non chargée', error);
    return 0;
  }
}
