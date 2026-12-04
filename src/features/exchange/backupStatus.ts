/** Quand rappeler de sauvegarder (US39). */
import { getSettings } from '../../data/settings';
import { countFinishedWorkouts } from '../../data/workouts';
import { daysSince, formatDaysAgo } from '../../lib/localDay';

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
