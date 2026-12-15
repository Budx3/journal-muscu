/** Quand rappeler de sauvegarder (US39). */
import { getSettings } from '../../data/settings';
import { countFinishedWorkouts } from '../../data/workouts';
import { daysSince, formatDaysAgo } from '../../lib/localDay';
import type { Delivery } from '../../platform';

/** Au-delà de ce nombre de jours sans export, on rappelle. */
export const REMINDER_AFTER_DAYS = 14;

export interface BackupState {
  lastExportAt: string | undefined;
  finishedCount: number;
}

export async function getBackupState(): Promise<BackupState> {
  const [settings, finishedCount] = await Promise.all([getSettings(), countFinishedWorkouts()]);
  return { lastExportAt: settings.lastExportAt, finishedCount };
}

/**
 * Titre du rappel, ou `null` s'il n'y a rien à rappeler. Sans entraînement terminé, jamais de
 * rappel ; sans aucun export, le titre n'invente pas un nombre de jours.
 */
export function backupReminder(
  { lastExportAt, finishedCount }: BackupState,
  now: Date,
): string | null {
  if (finishedCount === 0) return null;
  if (lastExportAt === undefined) return 'Aucune sauvegarde pour le moment';
  const days = daysSince(lastExportAt, now);
  return days > REMINDER_AFTER_DAYS ? `Dernière sauvegarde ${formatDaysAgo(days)}` : null;
}

/**
 * Explication sous le rappel. Dans l'app native (US52), désinstaller l'app efface ses données :
 * on le dit simplement, sans alarmer. Sur le web, le texte d'US39 ne change pas.
 */
export function backupHint(native: boolean): string {
  return native
    ? 'Tes données ne vivent que dans cette app : la désinstaller les efface. Exporte-les régulièrement.'
    : 'Tes données ne vivent que dans ce téléphone. Exporte-les régulièrement.';
}

/** Ligne ajoutée au rappel de l'accueil dans l'app native (US52), `null` sur le web. */
export function uninstallNote(native: boolean): string | null {
  return native ? 'Désinstaller l’app efface tes données.' : null;
}

/** Message affiché après un export réussi, selon ce qu'est devenu le fichier. */
export function exportedMessage(delivery: Delivery): string | null {
  if (delivery === 'annule') return null;
  return delivery === 'enregistre' ? 'Fichier enregistré dans Documents' : 'Fichier exporté';
}
