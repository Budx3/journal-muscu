import { backupHint, backupReminder, exportedMessage, uninstallNote } from './backupStatus';

const now = new Date(2026, 11, 20, 12);
const daysAgo = (days: number) => new Date(2026, 11, 20 - days, 12).toISOString();
const reminder = (lastExportAt: string | undefined, finishedCount = 1) =>
  backupReminder({ lastExportAt, finishedCount }, now);

describe('rappel de sauvegarde (US39)', () => {
  it('export il y a 16 jours : « il y a 16 jours »', () => {
    expect(reminder(daysAgo(16))).toBe('Dernière sauvegarde il y a 16 jours');
  });

  it('rien jusqu’à 14 jours, rappel à partir du 15e', () => {
    expect(reminder(daysAgo(0))).toBeNull();
    expect(reminder(daysAgo(14))).toBeNull();
    expect(reminder(daysAgo(15))).toBe('Dernière sauvegarde il y a 15 jours');
  });

  it('jamais exporté, avec au moins un entraînement', () => {
    expect(reminder(undefined)).toBe('Aucune sauvegarde pour le moment');
  });

  it('aucun entraînement : aucun rappel, exporté ou non', () => {
    expect(reminder(undefined, 0)).toBeNull();
    expect(reminder(daysAgo(30), 0)).toBeNull();
  });
});

describe('texte du rappel selon la plateforme (US52)', () => {
  it('app native : dit que désinstaller l’app efface les données', () => {
    expect(backupHint(true)).toBe(
      'Tes données ne vivent que dans cette app : la désinstaller les efface. Exporte-les régulièrement.',
    );
    expect(uninstallNote(true)).toBe('Désinstaller l’app efface tes données.');
  });

  it('web : texte d’US39 inchangé, rien de plus sur l’accueil', () => {
    expect(backupHint(false)).toBe(
      'Tes données ne vivent que dans ce téléphone. Exporte-les régulièrement.',
    );
    expect(uninstallNote(false)).toBeNull();
  });
});

describe('message après un export (US52)', () => {
  it('nomme le dossier quand le fichier est enregistré sur le téléphone', () => {
    expect(exportedMessage('enregistre')).toBe('Fichier enregistré dans Documents');
    expect(exportedMessage('telecharge')).toBe('Fichier exporté');
    expect(exportedMessage('partage')).toBe('Fichier exporté');
    expect(exportedMessage('annule')).toBeNull();
  });
});
