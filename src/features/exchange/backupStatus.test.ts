import { backupReminder } from './backupStatus';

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
