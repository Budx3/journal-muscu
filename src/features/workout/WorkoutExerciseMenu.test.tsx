import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { getRoutine } from '../../data/routines';
import type { WorkoutExercise } from '../../data/schemas';
import { getInProgressWorkout, startWorkout } from '../../data/workouts';
import {
  clearDatabase,
  doneSet,
  emptySet,
  movementFixture,
  plannedSet,
  routineFixture,
} from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { RestTimerProvider } from './RestTimerProvider';
import { WorkoutPage } from './WorkoutPage';

const squat = movementFixture({ key: 'squat', name: 'Squat', primaryMuscle: 'quadriceps' });
const bench = movementFixture({ key: 'developpe-couche', name: 'Développé couché' });
const dips = movementFixture({
  key: 'dips',
  name: 'Dips',
  primaryMuscle: 'triceps',
  secondaryMuscles: [],
});
const incline = movementFixture({ key: 'developpe-incline', name: 'Développé incliné' });
const row = movementFixture({ key: 'rowing', name: 'Rowing barre', primaryMuscle: 'dos' });

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([squat, bench, dips, incline, row]);
  window.history.replaceState(null, '', '#/entrainement');
});

/** Squat, Développé couché (note, 2:30, 2 séries), Dips ; `benchSets` remplace ses séries. */
function exercises(benchSets = [emptySet(0, plannedSet(80, 8)), emptySet(1)]): WorkoutExercise[] {
  return [
    { movementId: squat.id, order: 0, restSec: 180, note: '', sets: [emptySet(0)] },
    { movementId: bench.id, order: 1, restSec: 150, note: 'Prise serrée', sets: benchSets },
    { movementId: dips.id, order: 2, restSec: 90, note: '', sets: [doneSet(0, 0, 12)] },
  ];
}

async function open(options: { benchSets?: WorkoutExercise['sets']; routineId?: string } = {}) {
  await startWorkout({
    name: 'Push A',
    exercises: exercises(options.benchSets),
    ...(options.routineId ? { routineId: options.routineId } : {}),
  });
  const view = render(
    <ToastProvider>
      <RestTimerProvider>
        <WorkoutPage />
      </RestTimerProvider>
    </ToastProvider>,
  );
  await screen.findByRole('button', { name: 'Actions pour Développé couché' });
  return { view, user: userEvent.setup() };
}

type User = ReturnType<typeof userEvent.setup>;

const headings = () =>
  within(screen.getByRole('list', { name: 'Exercices' }))
    .getAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent);

async function menuAction(user: User, name: string, action: string) {
  await user.click(screen.getByRole('button', { name: `Actions pour ${name}` }));
  await user.click(screen.getByRole('button', { name: action }));
}

async function replaceBenchBy(user: User, name: string) {
  await menuAction(user, 'Développé couché', 'Remplacer par un autre exercice');
  await user.click(await screen.findByRole('button', { name: `Choisir ${name}` }));
}

const saved = async () => (await getInProgressWorkout())?.exercises ?? [];

describe('Menu ⋯ d’un exercice de l’entraînement (US46)', () => {
  it('ouvre une modale titrée par l’exercice : Remplacer, Supprimer, Annuler', async () => {
    const { user } = await open();
    await user.click(screen.getByRole('button', { name: 'Actions pour Développé couché' }));
    const menu = screen.getByRole('dialog', { name: 'Exercice Développé couché' });
    expect(
      within(menu)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual([
      'Voir l’historique',
      'Remplacer par un autre exercice',
      'Supprimer de l’entraînement',
      'Annuler',
    ]);
    await user.click(within(menu).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('remplacer le 2e : même position, repos, note et nombre de séries vides ; conservé', async () => {
    const { user, view } = await open();
    await replaceBenchBy(user, 'Développé incliné');

    await waitFor(() => expect(headings()).toEqual(['Squat', 'Développé incliné', 'Dips']));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect((await saved())[1]).toEqual({
      movementId: incline.id,
      order: 1,
      restSec: 150,
      note: 'Prise serrée',
      sets: [
        { order: 0, reps: null, load: null, done: false },
        { order: 1, reps: null, load: null, done: false },
      ],
    });

    view.unmount();
    render(
      <ToastProvider>
        <RestTimerProvider>
          <WorkoutPage />
        </RestTimerProvider>
      </ToastProvider>,
    );
    const card = await screen.findByRole('region', { name: 'Développé incliné' });
    expect(within(card).getByRole('textbox', { name: /Note/ })).toHaveValue('Prise serrée');
  });

  it('le sélecteur grise l’actuel et les présents, et présélectionne le muscle', async () => {
    const { user } = await open();
    await menuAction(user, 'Développé couché', 'Remplacer par un autre exercice');
    const picker = await screen.findByRole('dialog', { name: 'Remplacer Développé couché' });
    const muscle = within(picker).getByRole('group', { name: 'Muscle' });
    expect(within(muscle).getByRole('button', { name: 'Pectoraux' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await within(picker).findByText('Actuel');
    expect(within(picker).queryByRole('button', { name: 'Choisir Développé couché' })).toBeNull();
    await user.click(within(muscle).getByRole('button', { name: 'Tous' }));
    expect(within(picker).getAllByText('Déjà dans la séance')).toHaveLength(2);
    expect(within(picker).queryByRole('button', { name: 'Choisir Squat' })).toBeNull();
    expect(within(picker).getByRole('button', { name: 'Choisir Rowing barre' })).toBeEnabled();
  });

  it('avec 2 séries validées, remplacer demande confirmation ; Annuler ne change rien', async () => {
    const { user } = await open({ benchSets: [doneSet(0, 80, 8), doneSet(1, 80, 8)] });
    const before = await saved();
    await replaceBenchBy(user, 'Développé incliné');

    const confirm = screen.getByRole('alertdialog', { name: 'Remplacer « Développé couché » ?' });
    expect(confirm).toHaveAccessibleDescription(
      'Par « Développé incliné ». Ses 2 séries validées seront retirées de l’entraînement.',
    );
    await user.click(within(confirm).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(await saved()).toEqual(before);
    expect(headings()).toEqual(['Squat', 'Développé couché', 'Dips']);

    await replaceBenchBy(user, 'Développé incliné');
    await user.click(screen.getByRole('button', { name: 'Remplacer' }));
    await waitFor(() => expect(headings()).toEqual(['Squat', 'Développé incliné', 'Dips']));
    expect((await saved())[1]?.sets.some((set) => set.done)).toBe(false);
  });

  it('supprimer sans série validée : immédiat, les suivants sont renumérotés', async () => {
    const { user } = await open();
    await menuAction(user, 'Développé couché', 'Supprimer de l’entraînement');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await waitFor(() => expect(headings()).toEqual(['Squat', 'Dips']));
    expect((await saved()).map((exercise) => [exercise.movementId, exercise.order])).toEqual([
      [squat.id, 0],
      [dips.id, 1],
    ]);
  });

  it('supprimer avec une série validée demande confirmation, au singulier', async () => {
    const { user } = await open();
    await menuAction(user, 'Dips', 'Supprimer de l’entraînement');
    const confirm = screen.getByRole('alertdialog', { name: 'Supprimer « Dips » ?' });
    expect(confirm).toHaveAccessibleDescription('Sa série validée sera retirée de l’entraînement.');
    await user.click(within(confirm).getByRole('button', { name: 'Annuler' }));
    expect(await saved()).toHaveLength(3);

    await menuAction(user, 'Dips', 'Supprimer de l’entraînement');
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(headings()).toEqual(['Squat', 'Développé couché']));
  });

  it('supprimer le dernier exercice affiche l’état vide', async () => {
    const { user } = await open();
    await menuAction(user, 'Squat', 'Supprimer de l’entraînement');
    await menuAction(user, 'Développé couché', 'Supprimer de l’entraînement');
    await menuAction(user, 'Dips', 'Supprimer de l’entraînement');
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(
      await screen.findByText('Entraînement libre : ajoute ton premier exercice.'),
    ).toBeInTheDocument();
  });

  it('lancé depuis une routine : remplacer ou supprimer ne modifie pas la routine', async () => {
    const routine = routineFixture(bench.id);
    await db.routines.add(routine);
    const { user } = await open({ routineId: routine.id, benchSets: [doneSet(0, 80, 8)] });

    await menuAction(user, 'Dips', 'Supprimer de l’entraînement');
    expect(
      screen.getByRole('alertdialog', { name: 'Supprimer « Dips » ?' }),
    ).toHaveAccessibleDescription(
      'Sa série validée sera retirée de l’entraînement. La routine d’origine ne change pas.',
    );
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    await replaceBenchBy(user, 'Développé incliné');
    await user.click(screen.getByRole('button', { name: 'Remplacer' }));
    await waitFor(() => expect(headings()).toEqual(['Squat', 'Développé incliné']));
    expect(await getRoutine(routine.id)).toEqual(routine);
  });

  it('un repos en cours continue après la suppression de son exercice', async () => {
    const { user } = await open();
    const card = screen.getByRole('region', { name: 'Squat' });
    await user.type(within(card).getByRole('textbox', { name: /^Charge en kg, série 1/ }), '100');
    await user.type(within(card).getByRole('textbox', { name: /^Répétitions, série 1/ }), '5');
    await user.click(within(card).getByRole('button', { name: 'Valider la série 1' }));
    const timer = await screen.findByRole('timer', { name: 'Temps de repos restant' });

    await menuAction(user, 'Squat', 'Supprimer de l’entraînement');
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(headings()).toEqual(['Développé couché', 'Dips']));
    expect(timer).toBeInTheDocument();

    await replaceBenchBy(user, 'Développé incliné');
    await waitFor(() => expect(headings()).toEqual(['Développé incliné', 'Dips']));
    expect(screen.getByRole('timer', { name: 'Temps de repos restant' })).toBeInTheDocument();
  });
});
