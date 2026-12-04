import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { getInProgressWorkout, listWorkouts, updateWorkout } from '../../data/workouts';
import { clearDatabase, doneSet, movementFixture } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { addExercise } from './exercises';
import { startFreeWorkout } from './startFreeWorkout';
import { RestTimerProvider } from './RestTimerProvider';
import { WorkoutPage } from './WorkoutPage';

const bench = movementFixture({ name: 'Développé couché', key: 'developpe-couche' });

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  window.history.replaceState(null, '', '#/entrainement');
});

const renderPage = () =>
  render(
    <ToastProvider>
      <RestTimerProvider>
        <WorkoutPage />
      </RestTimerProvider>
    </ToastProvider>,
  );

describe('WorkoutPage (US22)', () => {
  it('présente un entraînement libre vide', async () => {
    await startFreeWorkout();
    renderPage();
    expect(
      await screen.findByText('Entraînement libre : ajoute ton premier exercice.'),
    ).toBeInTheDocument();
  });

  it('« + Ajouter un exercice » ouvre le sélecteur ; ajout et retrait sont écrits en base', async () => {
    await startFreeWorkout();
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: '+ Ajouter un exercice' }));
    const picker = screen.getByRole('dialog', { name: 'Ajouter un exercice' });

    await user.click(await within(picker).findByRole('button', { name: `Ajouter ${bench.name}` }));
    const list = await screen.findByRole('list', { name: 'Exercices' });
    expect(await within(list).findByText(bench.name)).toBeInTheDocument();
    expect((await getInProgressWorkout())?.movementIds).toEqual([bench.id]);

    await user.click(await within(picker).findByRole('button', { name: `Enlever ${bench.name}` }));
    await waitFor(async () => expect((await getInProgressWorkout())?.movementIds).toEqual([]));
  });

  it('retrouve les exercices après une fermeture de l’app', async () => {
    await startFreeWorkout();
    const first = renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: '+ Ajouter un exercice' }));
    await user.click(await screen.findByRole('button', { name: `Ajouter ${bench.name}` }));
    await screen.findByRole('list', { name: 'Exercices' });
    first.unmount();

    renderPage();
    const list = await screen.findByRole('list', { name: 'Exercices' });
    expect(await within(list).findByRole('heading', { name: bench.name })).toBeInTheDocument();
  });

  it('sans entraînement en cours, remplace la page par l’accueil', async () => {
    await act(async () => {
      renderPage();
    });
    await waitFor(() => expect(window.location.hash).toBe('#/'));
  });
});

describe('reprise et entraînement vide (US24)', () => {
  it('fermer puis rouvrir l’app retrouve les 2 séries saisies', async () => {
    const { id } = await startFreeWorkout();
    await updateWorkout(id, (workout) => ({
      ...workout,
      exercises: [
        {
          movementId: bench.id,
          order: 0,
          restSec: 120,
          note: '',
          sets: [doneSet(0, 60, 8), { order: 1, load: 62.5, reps: null, done: false }],
        },
      ],
    }));
    const first = renderPage();
    await screen.findByRole('list', { name: 'Exercices' });
    first.unmount();

    renderPage();
    expect(await screen.findByRole('textbox', { name: 'Charge en kg, série 2' })).toHaveValue(
      '62,5',
    );
    expect(screen.getByRole('textbox', { name: 'Charge en kg, série 1' })).toHaveValue('60');
    expect(
      screen.getByRole('button', { name: 'Annuler la validation de la série 1' }),
    ).toBeInTheDocument();
  });

  it('Terminer sans série validée demande confirmation ; Continuer garde l’entraînement', async () => {
    const { id } = await startFreeWorkout();
    await updateWorkout(id, (workout) => addExercise(workout, bench.id));
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Terminer l’entraînement' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Aucune série validée' });
    expect(dialog).toHaveTextContent('Terminer supprime cet entraînement');
    await user.click(within(dialog).getByRole('button', { name: 'Continuer' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(await getInProgressWorkout()).toMatchObject({ id });
  });

  it('Terminer puis Supprimer supprime l’entraînement vide et revient à l’accueil', async () => {
    await startFreeWorkout();
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Terminer l’entraînement' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Aucune série validée' });
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }));

    await waitFor(async () => expect(await db.workouts.count()).toBe(0));
    expect(await listWorkouts()).toEqual([]);
    await waitFor(() => expect(window.location.hash).toBe('#/'));
  });
});

describe('Terminer (US31)', () => {
  it('fige l’entraînement au statut termine et remplace l’écran par le résumé', async () => {
    const { id } = await startFreeWorkout();
    await updateWorkout(id, (workout) => ({
      ...workout,
      exercises: [
        {
          movementId: bench.id,
          order: 0,
          restSec: 120,
          note: '',
          sets: [doneSet(0, 60, 8), { order: 1, load: null, reps: null, done: false }],
        },
      ],
    }));
    renderPage();
    await userEvent
      .setup()
      .click(await screen.findByRole('button', { name: 'Terminer l’entraînement' }));

    await waitFor(() => expect(window.location.hash).toBe(`#/entrainement/termine/${id}`));
    const [saved] = await listWorkouts();
    expect(saved).toMatchObject({ id, status: 'termine' });
    expect(saved?.endedAt).toBeDefined();
    expect(saved?.exercises[0]?.sets).toEqual([doneSet(0, 60, 8)]);
    expect(await getInProgressWorkout()).toBeUndefined();
  });
});
