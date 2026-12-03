import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { getRoutine, listRoutines } from '../../data/routines';
import {
  clearDatabase,
  movementFixture,
  plannedSet,
  routineFixture,
} from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { EditRoutinePage } from './EditRoutinePage';
import { NewRoutinePage } from './NewRoutinePage';

const dips = movementFixture({ key: 'dips', name: 'Dips' });
const squat = movementFixture({ key: 'squat', name: 'Squat' });

type User = ReturnType<typeof userEvent.setup>;

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([dips, squat]);
  window.history.replaceState({ rang: 0 }, '', '#/routines/nouvelle');
});

function renderNew() {
  render(
    <ToastProvider>
      <NewRoutinePage />
    </ToastProvider>,
  );
  return userEvent.setup();
}

async function pick(user: User, ...names: string[]) {
  await user.click(screen.getByRole('button', { name: '+ Ajouter un exercice' }));
  for (const name of names) {
    await user.click(await screen.findByRole('button', { name: `Ajouter ${name}` }));
  }
  await user.click(screen.getByRole('button', { name: /^Terminé/ }));
}

const card = (name: string) => screen.getByRole('region', { name });
const field = (name: string, label: string, set: number) =>
  within(card(name)).getByRole('textbox', { name: `${label}, série ${set}` });

/** Saisit Kg et Reps (et le RPE s'il est donné) d'une série prévue. */
async function fillSet(
  user: User,
  name: string,
  set: number,
  load: string,
  reps: string,
  rpe?: string,
) {
  await user.type(field(name, 'Charge prévue en kg', set), load);
  await user.type(field(name, 'Répétitions prévues', set), reps);
  if (rpe !== undefined) await user.type(field(name, 'RPE prévu', set), rpe);
}

async function saveAndRead(user: User) {
  await user.click(screen.getByRole('button', { name: 'Enregistrer cette routine' }));
  await waitFor(async () => expect(await db.routines.count()).toBe(1));
  const [routine] = await listRoutines();
  return routine;
}

describe('Séries prévues et repos dans l’éditeur de routine (US18)', () => {
  it('un exercice ajouté a 3 séries vides, 0 en gris, RPE « — », repos 2:00', async () => {
    const user = renderNew();
    await pick(user, 'Dips');
    const rows = within(card('Dips')).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    const load = field('Dips', 'Charge prévue en kg', 1);
    expect(load).toHaveValue('');
    expect(load).toHaveAttribute('placeholder', '0');
    expect(field('Dips', 'Répétitions prévues', 1)).toHaveAttribute('placeholder', '0');
    expect(field('Dips', 'RPE prévu', 1)).toHaveAttribute('placeholder', '—');
    expect(
      within(card('Dips')).getByRole('button', { name: /temps de repos \(2:00\)/ }),
    ).toBeVisible();
    // Mêmes lignes que l'entraînement, sans « Dernière fois » ni validation.
    expect(within(card('Dips')).queryByRole('button', { name: /Valider/ })).not.toBeInTheDocument();
    expect(within(card('Dips')).queryByText('Dernière fois')).not.toBeInTheDocument();
  });

  it('3 séries de 8 × 60 kg sont enregistrées comme plannedSets, sans RPE', async () => {
    const user = renderNew();
    await pick(user, 'Dips');
    for (const set of [1, 2, 3]) await fillSet(user, 'Dips', set, '60', '8');

    const routine = await saveAndRead(user);
    expect(routine?.exercises[0]?.plannedSets).toEqual([
      plannedSet(60, 8),
      plannedSet(60, 8),
      plannedSet(60, 8),
    ]);
    expect(routine?.exercises[0]?.plannedSets[0]).not.toHaveProperty('rpe');
  });

  it('une série sans RPE est valide à côté d’une série avec RPE', async () => {
    const user = renderNew();
    await pick(user, 'Dips');
    await fillSet(user, 'Dips', 1, '20,5', '6', '8,5');
    await fillSet(user, 'Dips', 2, '20,5', '6');
    await user.click(within(card('Dips')).getByRole('button', { name: 'Supprimer la série 3' }));

    const routine = await saveAndRead(user);
    expect(routine?.exercises[0]?.plannedSets).toEqual([
      plannedSet(20.5, 6, 8.5),
      plannedSet(20.5, 6),
    ]);
  });

  it('le repos réglé à 2:30 est enregistré en 150 s', async () => {
    const user = renderNew();
    await pick(user, 'Dips');
    const dipsCard = card('Dips');
    await user.click(within(dipsCard).getByRole('button', { name: /temps de repos \(2:00\)/ }));
    const setting = within(dipsCard).getByRole('group', { name: 'Temps de repos' });
    await user.click(within(setting).getByRole('button', { name: 'Augmenter le repos' }));
    await user.click(within(setting).getByRole('button', { name: 'Augmenter le repos' }));
    expect(within(setting).getByText('2:30')).toBeInTheDocument();
    await user.click(within(setting).getByRole('button', { name: 'OK' }));

    const routine = await saveAndRead(user);
    expect(routine?.exercises[0]?.restSec).toBe(150);
  });

  it('ajouter une série recopie les valeurs de la précédente', async () => {
    const user = renderNew();
    await pick(user, 'Dips');
    await fillSet(user, 'Dips', 3, '62,5', '10', '8');
    await user.click(within(card('Dips')).getByRole('button', { name: '+ Ajouter une série' }));

    expect(field('Dips', 'Charge prévue en kg', 4)).toHaveValue('62,5');
    expect(field('Dips', 'Répétitions prévues', 4)).toHaveValue('10');
    expect(field('Dips', 'RPE prévu', 4)).toHaveValue('8');
    const routine = await saveAndRead(user);
    expect(routine?.exercises[0]?.plannedSets[3]).toEqual(plannedSet(62.5, 10, 8));
  });

  it('chaque exercice garde ses propres séries et son repos', async () => {
    const user = renderNew();
    await pick(user, 'Dips', 'Squat');
    await fillSet(user, 'Squat', 1, '100', '5');
    await user.click(within(card('Squat')).getByRole('button', { name: /temps de repos/ }));
    await user.click(within(card('Squat')).getByRole('button', { name: 'Augmenter le repos' }));

    const routine = await saveAndRead(user);
    const [first, second] = routine?.exercises ?? [];
    expect(first?.plannedSets[0]).toEqual(plannedSet(0, 0));
    expect(first?.restSec).toBe(120);
    expect(second?.plannedSets[0]).toEqual(plannedSet(100, 5));
    expect(second?.restSec).toBe(135);
  });

  it('un champ vidé est enregistré à 0', async () => {
    const routine = routineFixture(dips.id);
    await db.routines.add(routine);
    render(
      <ToastProvider>
        <EditRoutinePage id={routine.id} />
      </ToastProvider>,
    );
    const user = userEvent.setup();
    await screen.findByRole('region', { name: 'Dips' });
    expect(field('Dips', 'Charge prévue en kg', 1)).toHaveValue('60');
    await user.clear(field('Dips', 'Charge prévue en kg', 1));
    await user.click(screen.getByRole('button', { name: 'Enregistrer cette routine' }));

    await waitFor(async () =>
      expect((await getRoutine(routine.id))?.exercises[0]?.plannedSets[0]).toEqual(
        plannedSet(0, 8),
      ),
    );
  });

  it('une valeur refusée bloque l’enregistrement', async () => {
    const user = renderNew();
    await pick(user, 'Dips');
    await user.type(field('Dips', 'Répétitions prévues', 1), '8,5');
    expect(screen.getByRole('alert')).toHaveTextContent('Reps : un nombre entier');
    await user.click(screen.getByRole('button', { name: 'Enregistrer cette routine' }));

    expect(await screen.findByText('Corrige les valeurs en rouge')).toBeInTheDocument();
    expect(field('Dips', 'Répétitions prévues', 1)).toHaveFocus();
    expect(await db.routines.count()).toBe(0);
  });
});
