import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import {
  clearDatabase,
  movementFixture,
  routineFixture,
  workoutFixture,
} from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { HomeRoutines } from './HomeRoutines';

const bench = movementFixture();
const pushA = routineFixture(bench.id, { name: 'Push A', createdAt: '2026-11-01T10:00:00.000Z' });
const pull = routineFixture(bench.id, { name: 'Pull A', createdAt: '2026-11-02T10:00:00.000Z' });
const legs = routineFixture(bench.id, {
  name: 'Legs',
  exercises: [],
  createdAt: '2026-11-03T10:00:00.000Z',
});

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  window.history.replaceState({ rang: 0 }, '', '#/');
});

function renderRoutines() {
  render(
    <ToastProvider>
      <HomeRoutines />
    </ToastProvider>,
  );
  return userEvent.setup();
}

const cards = () => screen.findAllByRole('article');

async function openMenu(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole('button', { name: `Options de ${name}` }));
  return screen.getByRole('dialog', { name });
}

describe('HomeRoutines (US15)', () => {
  it('affiche une carte par routine, dans l’ordre de création, avec Lancer et ⋯', async () => {
    await db.routines.bulkAdd([legs, pushA, pull]);
    renderRoutines();
    const list = await cards();
    expect(list.map((card) => within(card).getByRole('heading').textContent)).toEqual([
      'Push A',
      'Pull A',
      'Legs',
    ]);
    for (const card of list) {
      expect(within(card).getByRole('button', { name: 'Lancer' })).toBeInTheDocument();
      expect(within(card).getByRole('button', { name: /^Options de / })).toBeInTheDocument();
    }
    expect(list[0]).toHaveTextContent('1 exercice');
    expect(list[2]).toHaveTextContent('0 exercice');
    expect(screen.getByRole('button', { name: '+ Créer une routine' })).toBeInTheDocument();
  });

  it('sans routine, affiche l’état vide et mène à la création', async () => {
    const user = renderRoutines();
    expect(await screen.findByText('Aucune routine enregistrée')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Créer une routine' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Créer ma première routine' }));
    expect(window.location.hash).toBe('#/routines/nouvelle');
  });

  it('Éditer ouvre l’éditeur de la routine', async () => {
    await db.routines.add(pushA);
    const user = renderRoutines();
    const menu = await openMenu(user, 'Push A');
    await user.click(within(menu).getByRole('button', { name: 'Éditer' }));
    await waitFor(() => expect(window.location.hash).toBe(`#/routines/${pushA.id}`));
  });

  it('Lancer démarre un entraînement depuis la routine et l’ouvre (US23)', async () => {
    await db.routines.add(pushA);
    const user = renderRoutines();
    await user.click(await screen.findByRole('button', { name: 'Lancer' }));
    await waitFor(() => expect(window.location.hash).toBe('#/entrainement'));
    const workouts = await db.workouts.toArray();
    expect(workouts).toHaveLength(1);
    expect(workouts[0]).toMatchObject({ name: 'Push A', routineId: pushA.id, status: 'en_cours' });
  });

  it('Supprimer puis confirmer retire la carte sans toucher à l’historique', async () => {
    await db.routines.bulkAdd([pushA, pull]);
    const done = workoutFixture([bench.id], { routineId: pushA.id });
    await db.workouts.add(done as never);
    const before = await db.workouts.toArray();

    const user = renderRoutines();
    const menu = await openMenu(user, 'Push A');
    await user.click(within(menu).getByRole('button', { name: 'Supprimer' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Supprimer « Push A » ?' });
    await user.click(within(confirm).getByRole('button', { name: 'Supprimer' }));

    expect(await screen.findByText('Routine « Push A » supprimée')).toBeInTheDocument();
    await waitFor(async () => expect(await cards()).toHaveLength(1));
    expect(await db.routines.count()).toBe(1);
    expect(await db.workouts.toArray()).toEqual(before);
  });

  it('Annuler garde la routine', async () => {
    await db.routines.add(pushA);
    const user = renderRoutines();
    const menu = await openMenu(user, 'Push A');
    await user.click(within(menu).getByRole('button', { name: 'Supprimer' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(await db.routines.count()).toBe(1);
  });
});
