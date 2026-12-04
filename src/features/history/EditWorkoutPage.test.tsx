import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import { db } from '../../data/db';
import type { Workout } from '../../data/schemas';
import { getWorkout, saveWorkout } from '../../data/workouts';
import { clearDatabase, doneSet, movementFixture } from '../../test/dataFixtures';
import { isoFromLocal } from './workoutDraft';

vi.mock('../../app/UpdatePrompt', () => ({ UpdatePrompt: () => null }));

const bench = movementFixture({ key: 'developpe-couche', name: 'Développé couché' });

function local(date: string, time: string): string {
  const iso = isoFromLocal(date, time);
  if (iso === null) throw new Error('horaire invalide');
  return iso;
}

const workout: Workout = {
  id: '6a7b8c9d-0e1f-4a2b-8c3d-4e5f6a7b8c9d',
  name: 'Push A',
  status: 'termine',
  startedAt: local('2026-11-28', '18:00'),
  endedAt: local('2026-11-28', '19:00'),
  exercises: [
    {
      movementId: bench.id,
      order: 0,
      restSec: 150,
      note: '',
      sets: [doneSet(0, 60, 8), doneSet(1, 60, 7)],
    },
  ],
};

const detailHash = `#/historique/${workout.id}`;

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  await saveWorkout(workout);
});

/** Ouvre le détail puis l'édition, comme depuis l'historique. */
async function openEditor() {
  window.history.replaceState(null, '', detailHash);
  render(<App />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Éditer l’entraînement' }));
  await screen.findByRole('textbox', { name: 'Nom' });
  return user;
}

const saveButton = () => screen.getByRole('button', { name: 'Enregistrer les modifications' });
const setTime = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const loadField = async (n: number) =>
  within(await screen.findByRole('region', { name: 'Développé couché' })).getByRole('textbox', {
    name: `Charge en kg, série ${n}`,
  });

describe('éditer un entraînement passé (US35)', () => {
  it('reprend nom, horaires et séries de l’entraînement', async () => {
    await openEditor();
    expect(screen.getByRole('textbox', { name: 'Nom' })).toHaveValue('Push A');
    expect(screen.getByLabelText('Date de début')).toHaveValue('2026-11-28');
    expect(screen.getByLabelText('Heure de début')).toHaveValue('18:00');
    expect(screen.getByLabelText('Heure de fin')).toHaveValue('19:00');
    expect(await loadField(2)).toHaveValue('60');
    expect(screen.getByText('1 h 00')).toBeVisible();
  });

  it('début 18:00 et fin 19:05 : la durée affichée est 1 h 05', async () => {
    await openEditor();
    setTime('Heure de fin', '19:05');
    expect(await screen.findByText('1 h 05')).toBeVisible();
    expect(saveButton()).toBeEnabled();
  });

  it('fin avant le début : message et Enregistrer désactivé', async () => {
    await openEditor();
    setTime('Heure de fin', '17:30');
    expect(await screen.findByRole('alert')).toHaveTextContent('La fin doit être après le début');
    expect(saveButton()).toBeDisabled();
    setTime('Heure de fin', '19:30');
    await waitFor(() => expect(saveButton()).toBeEnabled());
  });

  it('nom vide ou saisie de série refusée : Enregistrer désactivé', async () => {
    const user = await openEditor();
    await user.clear(screen.getByRole('textbox', { name: 'Nom' }));
    expect(saveButton()).toBeDisabled();
    await user.type(screen.getByRole('textbox', { name: 'Nom' }), 'Push B');
    expect(saveButton()).toBeEnabled();
    await user.clear(await loadField(1));
    await user.type(await loadField(1), 'abc');
    expect(saveButton()).toBeDisabled();
    await user.clear(await loadField(1));
    await user.type(await loadField(1), '65');
    expect(saveButton()).toBeEnabled();
  });

  it('modifier une charge puis enregistrer : le détail affiche la nouvelle valeur', async () => {
    const user = await openEditor();
    await user.clear(await loadField(2));
    await user.type(await loadField(2), '62,5');
    await user.click(saveButton());

    await waitFor(() => expect(window.location.hash).toBe(detailHash));
    const card = await screen.findByRole('region', { name: 'Développé couché' });
    await waitFor(() =>
      expect(
        within(card)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual(['Série 1 · 60 kg × 8', 'Série 2 · 62,5 kg × 7']),
    );
    expect((await getWorkout(workout.id))?.exercises[0]?.sets[1]).toEqual(doneSet(1, 62.5, 7));
  });

  it('quitter sans enregistrer : rien ne change', async () => {
    const user = await openEditor();
    await user.clear(await loadField(2));
    await user.type(await loadField(2), '80');
    await user.clear(screen.getByRole('textbox', { name: 'Nom' }));
    await user.type(screen.getByRole('textbox', { name: 'Nom' }), 'Autre nom');
    await user.click(screen.getByRole('button', { name: 'Retour' }));

    await waitFor(() => expect(window.location.hash).toBe(detailHash));
    expect(await screen.findByRole('heading', { name: 'Push A' })).toBeVisible();
    expect(await getWorkout(workout.id)).toEqual({ ...workout, movementIds: [bench.id] });
  });

  it('retirer un exercice et supprimer une série dans le brouillon, puis enregistrer', async () => {
    const user = await openEditor();
    const card = await screen.findByRole('region', { name: 'Développé couché' });
    await user.click(within(card).getByRole('button', { name: 'Supprimer la série 1' }));
    expect(await loadField(1)).toHaveValue('60');
    await user.click(within(card).getByRole('button', { name: 'Retirer Développé couché' }));
    expect(screen.getByText('Aucun exercice.')).toBeVisible();
    expect(await db.workouts.get(workout.id)).toMatchObject({ exercises: workout.exercises });
    await user.click(saveButton());
    await waitFor(() => expect(window.location.hash).toBe(detailHash));
    expect((await getWorkout(workout.id))?.exercises).toEqual([]);
  });
});
