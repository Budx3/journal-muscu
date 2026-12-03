import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import type { WorkoutSet } from '../../data/schemas';
import { getInProgressWorkout, saveWorkout, startWorkout } from '../../data/workouts';
import {
  clearDatabase,
  doneSet,
  emptySet,
  movementFixture,
  plannedSet,
  workoutFixture,
} from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { RestTimerProvider } from './RestTimerProvider';
import { WorkoutPage } from './WorkoutPage';

const bench = movementFixture({ name: 'Développé couché', key: 'developpe-couche' });

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  window.history.replaceState(null, '', '#/entrainement');
});

async function startWith(sets: WorkoutSet[]) {
  await startWorkout({
    name: 'Push A',
    exercises: [{ movementId: bench.id, order: 0, restSec: 120, note: '', sets }],
  });
  render(
    <ToastProvider>
      <RestTimerProvider>
        <WorkoutPage />
      </RestTimerProvider>
    </ToastProvider>,
  );
  const card = await screen.findByRole('region', { name: bench.name });
  return { card, user: userEvent.setup() };
}

async function storedSets(): Promise<WorkoutSet[]> {
  return (await getInProgressWorkout())?.exercises[0]?.sets ?? [];
}

describe('Lignes de série (US25)', () => {
  it('affiche les valeurs prévues en grisé, champs vides, RPE « — »', async () => {
    const { card } = await startWith([emptySet(0, plannedSet(60, 8))]);
    const load = within(card).getByRole('textbox', { name: 'Charge en kg, série 1' });
    expect(load).toHaveValue('');
    expect(load).toHaveAttribute('placeholder', '60');
    expect(load).toHaveAttribute('inputmode', 'decimal');
    const reps = within(card).getByRole('textbox', { name: 'Répétitions, série 1' });
    expect(reps).toHaveAttribute('placeholder', '8');
    expect(reps).toHaveAttribute('inputmode', 'numeric');
    expect(within(card).getByRole('textbox', { name: 'RPE, série 1' })).toHaveAttribute(
      'placeholder',
      '—',
    );
  });

  it('valider sans rien saisir enregistre 60 kg × 8 et RPE vide, puis le ✓ annule', async () => {
    const { card, user } = await startWith([emptySet(0, plannedSet(60, 8))]);
    await user.click(within(card).getByRole('button', { name: 'Valider la série 1' }));
    await waitFor(async () =>
      expect(await storedSets()).toEqual([
        { order: 0, load: 60, reps: 8, done: true, planned: plannedSet(60, 8) },
      ]),
    );
    // L'écran suit la base après relecture : on attend qu'il soit à jour.
    await waitFor(() =>
      expect(within(card).getByRole('textbox', { name: 'Charge en kg, série 1' })).toHaveValue(
        '60',
      ),
    );

    await user.click(
      await within(card).findByRole('button', { name: 'Annuler la validation de la série 1' }),
    );
    await waitFor(async () =>
      expect(await storedSets()).toEqual([
        { order: 0, load: 60, reps: 8, done: false, planned: plannedSet(60, 8) },
      ]),
    );
  });

  it('62,5 saisi en Kg est enregistré dès la frappe, puis à la validation', async () => {
    const { card, user } = await startWith([emptySet(0, plannedSet(60, 8))]);
    const load = within(card).getByRole('textbox', { name: 'Charge en kg, série 1' });
    await user.type(load, '62,5');
    await waitFor(async () => expect((await storedSets())[0]?.load).toBe(62.5));
    expect(load).toHaveValue('62,5');

    await user.click(within(card).getByRole('button', { name: 'Valider la série 1' }));
    await waitFor(async () =>
      expect((await storedSets())[0]).toMatchObject({ load: 62.5, reps: 8, done: true }),
    );
  });

  it('RPE 11 est refusé avec un message, et la série ne se valide pas', async () => {
    const { card, user } = await startWith([emptySet(0, plannedSet(60, 8))]);
    const rpe = within(card).getByRole('textbox', { name: 'RPE, série 1' });
    await user.type(rpe, '11');
    expect(within(card).getByRole('alert')).toHaveTextContent('RPE de 1 à 10, par pas de 0,5');
    expect(rpe).toHaveAttribute('aria-invalid', 'true');

    await user.click(within(card).getByRole('button', { name: 'Valider la série 1' }));
    const [set] = await storedSets();
    expect(set?.done).toBe(false);
    // Seule la dernière saisie valide (« 1 », tapé avant le second chiffre) est en base.
    expect(set?.rpe).not.toBe(11);
  });

  it('« + Ajouter une série » après 60 × 8 validée : 60 et 8 en grisé', async () => {
    const { card, user } = await startWith([doneSet(0, 60, 8)]);
    await user.click(within(card).getByRole('button', { name: '+ Ajouter une série' }));
    const load = await within(card).findByRole('textbox', { name: 'Charge en kg, série 2' });
    expect(load).toHaveValue('');
    expect(load).toHaveAttribute('placeholder', '60');
    expect(within(card).getByRole('textbox', { name: 'Répétitions, série 2' })).toHaveAttribute(
      'placeholder',
      '8',
    );
    expect((await storedSets())[1]).toEqual({
      order: 1,
      load: null,
      reps: null,
      done: false,
      planned: { load: 60, reps: 8 },
    });
  });

  it('supprime une série non validée sans confirmation', async () => {
    const { card, user } = await startWith([emptySet(0), emptySet(1)]);
    await user.click(within(card).getByRole('button', { name: 'Supprimer la série 2' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await waitFor(async () => expect(await storedSets()).toHaveLength(1));
  });

  it('supprimer une série validée demande confirmation', async () => {
    const { card, user } = await startWith([doneSet(0, 60, 8), doneSet(1, 62.5, 8)]);
    await user.click(within(card).getByRole('button', { name: 'Supprimer la série 1' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Supprimer la série 1 ?' });

    await user.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    expect(await storedSets()).toHaveLength(2);

    await user.click(within(card).getByRole('button', { name: 'Supprimer la série 1' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }),
    );
    await waitFor(async () => expect(await storedSets()).toEqual([doneSet(0, 62.5, 8)]));
    // La ligne restante affiche la série qui a remonté.
    await waitFor(() =>
      expect(within(card).getByRole('textbox', { name: 'Charge en kg, série 1' })).toHaveValue(
        '62,5',
      ),
    );
  });

  it('vider la charge d’une série validée est refusé', async () => {
    const { card, user } = await startWith([doneSet(0, 60, 8)]);
    await user.clear(within(card).getByRole('textbox', { name: 'Charge en kg, série 1' }));
    expect(within(card).getByRole('alert')).toHaveTextContent(
      'Série validée : la charge est obligatoire',
    );
    expect((await storedSets())[0]?.load).toBe(60);
  });

  it('colonne « Dernière fois » : séries du dernier entraînement terminé, « — » au-delà (US26)', async () => {
    await saveWorkout(
      workoutFixture([], {
        exercises: [
          {
            movementId: bench.id,
            order: 0,
            restSec: 120,
            note: '',
            sets: [doneSet(0, 60, 8), doneSet(1, 62.5, 8), doneSet(2, 65, 6)],
          },
        ],
      }),
    );
    const { card } = await startWith([emptySet(0), emptySet(1), emptySet(2), emptySet(3)]);
    const rows = within(card).getAllByRole('listitem');
    await waitFor(() => expect(rows[0]).toHaveTextContent('60 kg × 8'));
    expect(rows[1]).toHaveTextContent('62,5 kg × 8');
    expect(rows[2]).toHaveTextContent('65 kg × 6');
    expect(rows[3]).toHaveTextContent('—');
  });
});
