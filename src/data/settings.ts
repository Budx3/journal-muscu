import { db } from './db';
import { SETTINGS_ID, type Settings } from './schemas';

/** Dépôt des réglages (US05) : une seule ligne, d'identifiant « app ». */

export const DEFAULT_SETTINGS: Readonly<Settings> = { id: SETTINGS_ID, unit: 'kg' };

export type SettingsChanges = Partial<Pick<Settings, 'lastExportAt' | 'bodyweightKg'>>;

/** Réglages enregistrés, ou valeurs par défaut si rien n'est encore enregistré. */
export async function getSettings(): Promise<Settings> {
  return (await db.settings.get(SETTINGS_ID)) ?? { ...DEFAULT_SETTINGS };
}

export function updateSettings(changes: SettingsChanges): Promise<Settings> {
  return db.transaction('rw', db.settings, async () => {
    const current = (await db.settings.get(SETTINGS_ID)) ?? DEFAULT_SETTINGS;
    const next: Settings = { ...current, ...changes, id: SETTINGS_ID, unit: 'kg' };
    // Poids effacé (US42) : la clé disparaît au lieu de rester à `undefined`.
    if (next.bodyweightKg === undefined) delete next.bodyweightKg;
    await db.settings.put(next);
    return next;
  });
}
