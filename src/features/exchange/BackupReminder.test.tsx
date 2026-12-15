import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { updateSettings } from '../../data/settings';
import { clearDatabase, movementFixture, workoutFixture } from '../../test/dataFixtures';
import { BackupReminder } from './BackupReminder';
import { HIDDEN_DAY_KEY } from './reminderStore';

const bench = movementFixture();
const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
};
const addWorkout = async () => {
  await db.movements.add(bench);
  await db.workouts.add(workoutFixture([bench.id]) as never);
};
const reminder = () => screen.queryByRole('complementary', { name: 'Rappel de sauvegarde' });
/** Laisse arriver la première lecture de la base. */
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)));

beforeEach(async () => {
  localStorage.clear();
  await clearDatabase();
});

describe('rappel sur l’accueil (US39)', () => {
  it('rappelle avec un lien vers l’export', async () => {
    await addWorkout();
    await updateSettings({ lastExportAt: daysAgo(16) });
    render(<BackupReminder />);
    expect(await screen.findByText('Dernière sauvegarde il y a 16 jours')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sauvegarder' })).toHaveAttribute('href', '#/reglages');
  });

  it('aucun entraînement : aucun rappel', async () => {
    render(<BackupReminder />);
    await settle();
    expect(reminder()).not.toBeInTheDocument();
  });

  it('disparaît après un export', async () => {
    await addWorkout();
    render(<BackupReminder />);
    expect(await screen.findByText('Aucune sauvegarde pour le moment')).toBeInTheDocument();
    await act(() => updateSettings({ lastExportAt: new Date().toISOString() }));
    await waitFor(() => expect(reminder()).not.toBeInTheDocument());
  });

  it('« Masquer » le cache pour la journée', async () => {
    await addWorkout();
    const first = render(<BackupReminder />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Masquer' }));
    expect(reminder()).not.toBeInTheDocument();
    first.unmount();
    render(<BackupReminder />);
    await settle();
    expect(reminder()).not.toBeInTheDocument();
  });

  it('revient le lendemain', async () => {
    await addWorkout();
    localStorage.setItem(HIDDEN_DAY_KEY, '2000-01-01');
    render(<BackupReminder />);
    expect(await screen.findByText('Aucune sauvegarde pour le moment')).toBeInTheDocument();
  });
});

describe('rappel sur l’accueil dans l’app native (US52)', () => {
  it('ajoute que désinstaller l’app efface les données', async () => {
    await addWorkout();
    render(<BackupReminder native />);
    expect(await screen.findByText('Désinstaller l’app efface tes données.')).toBeInTheDocument();
  });

  it('sur le web, n’ajoute rien', async () => {
    await addWorkout();
    render(<BackupReminder native={false} />);
    expect(await screen.findByText('Aucune sauvegarde pour le moment')).toBeInTheDocument();
    expect(screen.queryByText('Désinstaller l’app efface tes données.')).not.toBeInTheDocument();
  });
});
