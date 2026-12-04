import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import { db } from '../../data/db';
import { deleteWorkout, listWorkoutsByMovement, saveWorkout } from '../../data/workouts';
import { clearDatabase, doneSet, movementFixture, workoutFixture } from '../../test/dataFixtures';
import { listRealizations } from '../movements/history';
import { getLastSets } from '../workout/lastTime';

vi.mock('../../app/UpdatePrompt', () => ({ UpdatePrompt: () => null }));

const bench = movementFixture({ key: 'developpe-couche', name: 'Développé couché' });

const older = workoutFixture([bench.id], {
  name: 'Lundi',
  startedAt: '2026-11-23T17:00:00.000Z',
  endedAt: '2026-11-23T18:00:00.000Z',
});
const latest = workoutFixture([bench.id], {
  name: 'Mercredi',
  startedAt: '2026-11-25T17:00:00.000Z',
  endedAt: '2026-11-25T18:00:00.000Z',
});
latest.exercises[0]?.sets.splice(0, 1, doneSet(0, 70, 5), doneSet(1, 70, 4));

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  await saveWorkout(older);
  await saveWorkout(latest);
});

describe('suppression et recalcul (US36)', () => {
  it('la « Dernière fois » et la fiche mouvement ne comptent plus l’entraînement supprimé', async () => {
    expect(await getLastSets(bench.id)).toEqual([
      { load: 70, reps: 5 },
      { load: 70, reps: 4 },
    ]);
    await deleteWorkout(latest.id);
    expect(await getLastSets(bench.id)).toEqual([{ load: 60, reps: 8 }]);
    const realizations = listRealizations(await listWorkoutsByMovement(bench.id), bench.id);
    expect(realizations.map((realization) => realization.workoutId)).toEqual([older.id]);
  });
});

/** Accueil › Historique › Mercredi › Éditer, comme sur le téléphone. */
async function openLatestEditor() {
  window.history.replaceState(null, '', '#/');
  render(<App />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('link', { name: 'Historique' }));
  const list = await screen.findByRole('list', { name: 'Entraînements' });
  await user.click(within(list).getByRole('link', { name: /Mercredi/ }));
  await user.click(await screen.findByRole('button', { name: 'Éditer l’entraînement' }));
  await user.click(await screen.findByRole('button', { name: 'Supprimer l’entraînement' }));
  const dialog = await screen.findByRole('alertdialog', {
    name: 'Supprimer définitivement cet entraînement ?',
  });
  return { user, dialog };
}

describe('supprimer un entraînement (US36)', () => {
  it('confirmer : retour à la liste, toast, l’entraînement disparaît de l’historique', async () => {
    const { user, dialog } = await openLatestEditor();
    expect(within(dialog).getByRole('button', { name: 'Annuler' })).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => expect(window.location.hash).toBe('#/historique'));
    expect(await screen.findByText('Entraînement supprimé')).toBeVisible();
    const list = await screen.findByRole('list', { name: 'Entraînements' });
    await waitFor(() => expect(within(list).queryByText('Mercredi')).toBeNull());
    expect(within(list).getByText('Lundi')).toBeVisible();
    expect(await db.workouts.get(latest.id)).toBeUndefined();

    // Le retour Android ne ramène ni à l'édition ni au détail supprimé, mais à l'accueil.
    await act(async () => {
      window.history.back();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(window.location.hash).toBe('#/');
  });

  it('annuler : rien ne change', async () => {
    const { user, dialog } = await openLatestEditor();
    await user.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(window.location.hash).toBe(`#/historique/${latest.id}/editer`);
    expect(await db.workouts.get(latest.id)).toMatchObject({ name: 'Mercredi' });
    expect(await db.workouts.count()).toBe(2);
  });
});
