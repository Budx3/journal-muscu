import { render, screen, within } from '@testing-library/react';
import { saveWorkout, startWorkout } from '../../data/workouts';
import { clearDatabase, workoutFixture } from '../../test/dataFixtures';
import { HistoryPage } from './HistoryPage';

const finished = (name: string, day: number) =>
  workoutFixture([], {
    name,
    startedAt: `2026-11-${day}T17:00:00.000Z`,
    endedAt: `2026-11-${day}T17:58:00.000Z`,
  });

beforeEach(async () => {
  await clearDatabase();
});

describe('HistoryPage (US33)', () => {
  it('affiche 3 entraînements du plus récent au plus ancien, sans celui en cours', async () => {
    await saveWorkout(finished('Lundi', 23));
    await saveWorkout(finished('Mercredi', 25));
    await saveWorkout(finished('Mardi', 24));
    await startWorkout({ name: 'En cours maintenant' });

    render(<HistoryPage />);
    const list = await screen.findByRole('list', { name: 'Entraînements' });
    const rows = within(list).getAllByRole('link');
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Mercredi'),
      expect.stringContaining('Mardi'),
      expect.stringContaining('Lundi'),
    ]);
    expect(rows[0]).toHaveTextContent('25 nov. · 58 min · 0 série');
    expect(screen.queryByText('En cours maintenant')).not.toBeInTheDocument();
  });

  it('chaque ligne ouvre le détail de l’entraînement', async () => {
    const workout = await saveWorkout(finished('Lundi', 23));
    render(<HistoryPage />);
    expect(await screen.findByRole('link', { name: /Lundi/ })).toHaveAttribute(
      'href',
      `#/historique/${workout.id}`,
    );
  });

  it('état vide : « Aucun entraînement enregistré »', async () => {
    await startWorkout({ name: 'En cours maintenant' });
    render(<HistoryPage />);
    expect(await screen.findByText('Aucun entraînement enregistré')).toBeInTheDocument();
  });
});
