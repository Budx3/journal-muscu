import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { saveWorkout, startWorkout } from '../../data/workouts';
import { newId } from '../../lib/ids';
import { clearDatabase, doneSet, movementFixture, workoutFixture } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { MovementPage } from './MovementPage';

const bench = movementFixture({ setupNotes: 'Barre au 4e trou.', notes: '' });

async function addWorkout(day: number, load: number, reps: number) {
  const base = workoutFixture([bench.id], {
    startedAt: `2026-11-${day}T17:00:00.000Z`,
    endedAt: `2026-11-${day}T18:00:00.000Z`,
  });
  await saveWorkout({
    ...base,
    exercises: base.exercises.map((exercise) => ({
      ...exercise,
      sets: [0, 1, 2].map((order) => doneSet(order, load, reps)),
    })),
  });
}

async function openPage(id: string = bench.id) {
  render(
    <ToastProvider>
      <MovementPage id={id} />
    </ToastProvider>,
  );
  await screen.findByText(/Historique|Mouvement introuvable/);
}

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
});

describe('MovementPage (US10)', () => {
  it('affiche nom, muscles, type et boutons', async () => {
    await openPage();
    expect(screen.getByRole('heading', { name: 'Développé couché' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Principal : Pectoraux · Secondaires : Triceps, Épaules · Poids libre · Matériel : Barre',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Image d’illustration')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modifier le mouvement' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Désactiver le mouvement' })).toBeEnabled();
  });

  it('affiche 3 réalisations, la plus récente en premier, et la meilleure série', async () => {
    await addWorkout(14, 62.5, 5);
    await addWorkout(26, 60, 8);
    await addWorkout(19, 60, 10);
    await openPage();

    const items = within(screen.getByRole('list', { name: 'Dernières réalisations' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(items).toEqual([
      '26 nov.3 × 8 à 60 kg',
      '19 nov.3 × 10 à 60 kg',
      '14 nov.3 × 5 à 62,5 kg',
    ]);
    expect(screen.getByText('Meilleure série : 5 × 62,5 kg')).toBeInTheDocument();
  });

  it('se limite aux 5 dernières réalisations', async () => {
    for (const day of [10, 11, 12, 13, 14, 15]) await addWorkout(day, 60, 8);
    await openPage();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.queryByText('10 nov.')).not.toBeInTheDocument();
  });

  it('jamais réalisé (entraînement en cours ignoré) : « Pas encore réalisé »', async () => {
    await startWorkout({
      name: 'En cours',
      exercises: [
        { movementId: bench.id, order: 0, restSec: 90, note: '', sets: [doneSet(0, 60, 8)] },
      ],
    });
    await openPage();
    expect(screen.getByText('Pas encore réalisé')).toBeInTheDocument();
  });

  it('les notes vides ne laissent pas de bloc vide', async () => {
    await openPage();
    expect(screen.getByRole('region', { name: 'Notes réglage' })).toHaveTextContent(
      'Barre au 4e trou.',
    );
    expect(screen.queryByRole('region', { name: 'Notes' })).not.toBeInTheDocument();
  });

  it('id inconnu : « Mouvement introuvable »', async () => {
    await openPage(newId());
    expect(screen.getByText('Mouvement introuvable')).toBeInTheDocument();
  });
});

describe('Désactiver et réactiver (US13)', () => {
  const MESSAGE = /^Désactivé : masqué du sélecteur d’exercice/;

  it('bascule dans les deux sens, avec message et toast, sans rien supprimer', async () => {
    await addWorkout(14, 60, 8);
    await openPage();
    const user = userEvent.setup();
    expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Désactiver le mouvement' }));
    expect(await screen.findByText(MESSAGE)).toBeInTheDocument();
    expect(screen.getByText('Mouvement désactivé')).toBeInTheDocument();
    expect(await db.movements.get(bench.id)).toMatchObject({ archived: true, key: bench.key });
    // L'historique de la fiche reste affiché.
    expect(screen.getByText('Meilleure série : 8 × 60 kg')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Réactiver le mouvement' }));
    expect(await screen.findByText('Mouvement réactivé')).toBeInTheDocument();
    expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();
    expect(await db.movements.get(bench.id)).toMatchObject({ archived: false });
    expect(await db.movements.count()).toBe(1);
    expect(await db.workouts.count()).toBe(1);
  });
});
