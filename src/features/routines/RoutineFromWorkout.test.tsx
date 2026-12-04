import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import { db } from '../../data/db';
import { listRoutines } from '../../data/routines';
import type { Workout } from '../../data/schemas';
import { saveWorkout } from '../../data/workouts';
import {
  clearDatabase,
  doneSet,
  movementFixture,
  plannedSet,
  T0,
  T1,
} from '../../test/dataFixtures';

vi.mock('../../app/UpdatePrompt', () => ({ UpdatePrompt: () => null }));

const bench = movementFixture({ key: 'developpe-couche', name: 'Développé couché' });
const press = movementFixture({ key: 'developpe-militaire', name: 'Développé militaire' });
const dips = movementFixture({ key: 'dips', name: 'Dips', type: 'leste' });

/** Entraînement de 3 exercices : séries validées, saisies ou seulement grisées. */
function threeExercises(overrides: Partial<Workout> = {}): Workout {
  return {
    id: '0b9c8d7e-6f5a-4b3c-8d2e-1f0a9b8c7d6e',
    name: 'Push A',
    status: 'en_cours',
    startedAt: T0,
    exercises: [
      {
        movementId: bench.id,
        order: 0,
        restSec: 150,
        note: '',
        sets: [doneSet(0, 60, 8), doneSet(1, 62.5, 6)],
      },
      { movementId: press.id, order: 1, restSec: 120, note: '', sets: [doneSet(0, 40, 10)] },
      {
        movementId: dips.id,
        order: 2,
        restSec: 90,
        note: '',
        sets: [{ ...doneSet(0, 10, 12), planned: plannedSet(5, 12) }],
      },
    ],
    ...overrides,
  };
}

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, press, dips]);
});

type User = ReturnType<typeof userEvent.setup>;

function openAt(hash: string) {
  window.history.replaceState(null, '', hash);
  render(<App />);
  return userEvent.setup();
}

const saveAsRoutine = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Enregistrer comme routine' }));
const editorPath = (id: string) => `#/routines/depuis-entrainement/${id}`;

/** Vérifie que l'éditeur montre les 3 exercices avec les charges et reps réalisées. */
async function expectPrefilledEditor() {
  const list = await screen.findByRole('list', { name: 'Exercices de la routine' });
  // La liste vient du brouillon, les noms d'une seconde lecture de la base : on les attend.
  const benchCard = await within(list).findByRole('region', { name: 'Développé couché' });
  expect(
    within(list)
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent),
  ).toEqual(['1. Développé couché', '2. Développé militaire', '3. Dips']);
  const field = (label: string) => within(benchCard).getByRole('textbox', { name: label });
  expect(field('Charge prévue en kg, série 1')).toHaveValue('60');
  expect(field('Répétitions prévues, série 1')).toHaveValue('8');
  expect(field('Charge prévue en kg, série 2')).toHaveValue('62,5');
  expect(field('Répétitions prévues, série 2')).toHaveValue('6');
  const dipsCard = within(list).getByRole('region', { name: 'Dips' });
  expect(
    within(dipsCard).getByRole('textbox', { name: 'Charge prévue en kg, série 1' }),
  ).toHaveValue('10');
  expect(within(dipsCard).getByRole('button', { name: /temps de repos \(1:30\)/ })).toBeVisible();
}

describe('Enregistrer un entraînement comme routine (US21)', () => {
  it('depuis l’entraînement en cours : éditeur pré-rempli, rien écrit avant, retour à l’entraînement', async () => {
    const workout = threeExercises();
    await saveWorkout(workout);
    const user = openAt('#/entrainement');
    await screen.findByRole('list', { name: 'Exercices' });
    await saveAsRoutine(user);

    await waitFor(() => expect(window.location.hash).toBe(editorPath(workout.id)));
    expect(await screen.findByRole('textbox', { name: 'Nom de la routine' })).toHaveValue('Push A');
    await expectPrefilledEditor();
    expect(await listRoutines()).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Enregistrer cette routine' }));
    await waitFor(() => expect(window.location.hash).toBe('#/entrainement'));
    const [routine] = await listRoutines();
    expect(routine).toMatchObject({ name: 'Push A' });
    expect(routine?.exercises.map((exercise) => exercise.plannedSets)).toEqual([
      [plannedSet(60, 8), plannedSet(62.5, 6)],
      [plannedSet(40, 10)],
      [plannedSet(10, 12)],
    ]);
  });

  it('depuis le résumé : le même éditeur, nom vide pour un entraînement libre, retour au résumé', async () => {
    const workout = threeExercises({
      name: 'Entraînement libre',
      status: 'termine',
      endedAt: T1,
    });
    await saveWorkout(workout);
    const summary = `#/entrainement/termine/${workout.id}`;
    const user = openAt(summary);
    await screen.findByRole('heading', { name: 'Entraînement enregistré' });
    await saveAsRoutine(user);

    await waitFor(() => expect(window.location.hash).toBe(editorPath(workout.id)));
    const name = await screen.findByRole('textbox', { name: 'Nom de la routine' });
    expect(name).toHaveValue('');
    await expectPrefilledEditor();

    await user.type(name, 'Push B');
    await user.click(screen.getByRole('button', { name: 'Enregistrer cette routine' }));
    await waitFor(() => expect(window.location.hash).toBe(summary));
    expect((await listRoutines()).map((routine) => routine.name)).toEqual(['Push B']);
  });

  it('sans exercice, l’entraînement en cours ne propose pas le bouton', async () => {
    await saveWorkout(threeExercises({ exercises: [] }));
    openAt('#/entrainement');
    expect(await screen.findByRole('button', { name: 'Terminer l’entraînement' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Enregistrer comme routine' })).toBeNull();
  });
});
