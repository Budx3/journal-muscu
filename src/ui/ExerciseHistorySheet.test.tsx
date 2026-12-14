import { render, screen, within } from '@testing-library/react';
import { db } from '../data/db';
import { saveWorkout } from '../data/workouts';
import { clearDatabase, doneSet, movementFixture, workoutFixture } from '../test/dataFixtures';
import { ExerciseHistorySheet } from './ExerciseHistorySheet';

const bench = movementFixture();

async function addWorkout(day: number, sets: ReturnType<typeof doneSet>[], name = 'Push A') {
  const dd = String(day).padStart(2, '0');
  const base = workoutFixture([bench.id], {
    name,
    startedAt: `2026-11-${dd}T17:00:00.000Z`,
    endedAt: `2026-11-${dd}T18:00:00.000Z`,
  });
  await saveWorkout({
    ...base,
    exercises: base.exercises.map((exercise) => ({ ...exercise, sets })),
  });
}

function open() {
  render(
    <ExerciseHistorySheet
      open
      onClose={() => {}}
      movementId={bench.id}
      movementName="Développé couché"
      movementType="poids_libre"
    />,
  );
}

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
});

describe('ExerciseHistorySheet (US47)', () => {
  it('état vide sans historique', async () => {
    open();
    expect(
      await screen.findByText('Pas encore d’historique pour cet exercice'),
    ).toBeInTheDocument();
  });

  it('affiche les tuiles et la séance avec ses séries', async () => {
    await addWorkout(26, [doneSet(0, 80, 8), doneSet(1, 85, 5)], 'Push A');
    open();

    const dialog = await screen.findByRole('dialog', { name: 'Historique Développé couché' });
    await within(dialog).findByText('Push A');
    expect(within(dialog).getByText('80 kg × 8')).toBeInTheDocument();
    // Dernière fois et Meilleure charge tombent sur la même série ici, plus la série dans la liste.
    expect(within(dialog).getAllByText('85 kg × 5')).toHaveLength(3);
    expect(within(dialog).getAllByText('26 nov.').length).toBeGreaterThan(0);
  });

  it('meilleure charge sur toutes les séances, mise en avant dans la bonne séance', async () => {
    await addWorkout(14, [doneSet(0, 85, 5)], 'Push A');
    await addWorkout(26, [doneSet(0, 80, 8)], 'Entraînement libre');
    open();

    const dialog = await screen.findByRole('dialog', { name: 'Historique Développé couché' });
    await within(dialog).findByText('Dernière fois');
    expect(within(dialog).getByText('Dernière fois').nextElementSibling).toHaveTextContent(
      '80 kg × 8',
    );
    expect(within(dialog).getByText('Meilleure charge').nextElementSibling).toHaveTextContent(
      '85 kg × 5',
    );
    const list = within(dialog).getByRole('list', { name: 'Séances de Développé couché' });
    const bestSession = within(list).getByText('14 nov.').closest('li');
    expect(bestSession).not.toBeNull();
    expect(within(bestSession!).getByText('85 kg × 5')).toHaveClass('bg-accent');
  });

  it('10 dernières séances, puis Voir plus affiche les suivantes', async () => {
    for (let day = 1; day <= 15; day++) {
      await addWorkout(day, [doneSet(0, 60, 8)]);
    }
    open();

    const dialog = await screen.findByRole('dialog', { name: 'Historique Développé couché' });
    const list = await within(dialog).findByRole('list', { name: 'Séances de Développé couché' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(10);

    const user = (await import('@testing-library/user-event')).default.setup();
    await user.click(within(dialog).getByRole('button', { name: 'Voir plus' }));
    expect(within(list).getAllByRole('listitem')).toHaveLength(15);
  });
});
