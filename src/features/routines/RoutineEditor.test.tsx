import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { updateMovement } from '../../data/movements';
import { getRoutine } from '../../data/routines';
import { newId } from '../../lib/ids';
import {
  clearDatabase,
  movementFixture,
  plannedSet,
  routineFixture,
  workoutFixture,
} from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { EditRoutinePage } from './EditRoutinePage';
import { NewRoutinePage } from './NewRoutinePage';

const bench = movementFixture({ key: 'developpe-couche', name: 'Développé couché' });
const squat = movementFixture({ key: 'squat', name: 'Squat' });
const dips = movementFixture({ key: 'dips', name: 'Dips' });

const pushA = routineFixture(bench.id, {
  exercises: [
    { movementId: bench.id, order: 0, restSec: 150, plannedSets: [] },
    { movementId: dips.id, order: 1, restSec: 120, plannedSets: [] },
  ],
});

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, squat, dips]);
  window.history.replaceState({ rang: 0 }, '', '#/routines/nouvelle');
});

const renderNew = () => {
  render(
    <ToastProvider>
      <NewRoutinePage />
    </ToastProvider>,
  );
  return userEvent.setup();
};

async function renderEdit(id: string = pushA.id) {
  const view = render(
    <ToastProvider>
      <EditRoutinePage id={id} />
    </ToastProvider>,
  );
  await screen.findByText(/Nom de la routine|Routine introuvable/);
  return { user: userEvent.setup(), ...view };
}

/** Titres des exercices (« 1. Squat »), dans l'ordre. */
const rows = () =>
  within(screen.getByRole('list', { name: 'Exercices de la routine' }))
    .getAllByRole('heading', { level: 3 })
    .map((item) => item.textContent);

async function pick(user: ReturnType<typeof userEvent.setup>, ...names: string[]) {
  await user.click(screen.getByRole('button', { name: '+ Ajouter un exercice' }));
  for (const name of names) {
    await user.click(await screen.findByRole('button', { name: `Ajouter ${name}` }));
  }
  await user.click(screen.getByRole('button', { name: /^Terminé/ }));
}

/** Menu ⋯ de l'exercice (US46), puis « Retirer de la routine ». */
async function removeFromRoutine(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole('button', { name: `Actions pour ${name}` }));
  await user.click(screen.getByRole('button', { name: 'Retirer de la routine' }));
}

describe('Éditeur de routine (US16)', () => {
  it('numérote de 1 à 3 les exercices ajoutés via le sélecteur', async () => {
    const user = renderNew();
    expect(screen.getByText('Aucun exercice pour l’instant.')).toBeInTheDocument();
    await pick(user, 'Squat', 'Développé couché', 'Dips');
    expect(rows()).toEqual(['1. Squat', '2. Développé couché', '3. Dips']);
    expect(screen.queryByRole('button', { name: 'Supprimer la routine' })).not.toBeInTheDocument();
    expect(await db.routines.count()).toBe(0);
  });

  it('« Retirer de la routine » retire l’exercice et renumérote (US46)', async () => {
    const user = renderNew();
    await pick(user, 'Squat', 'Développé couché', 'Dips');
    await removeFromRoutine(user, 'Développé couché');
    expect(rows()).toEqual(['1. Squat', '2. Dips']);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('un mouvement déjà présent ne peut pas être ajouté deux fois', async () => {
    const user = renderNew();
    await pick(user, 'Squat');
    await user.click(screen.getByRole('button', { name: '+ Ajouter un exercice' }));
    expect(await screen.findByRole('button', { name: 'Enlever Squat' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ajouter Squat' })).not.toBeInTheDocument();
  });

  it('retirer puis quitter sans enregistrer laisse la routine inchangée', async () => {
    await db.routines.add(pushA);
    const { user, unmount } = await renderEdit();
    await removeFromRoutine(user, 'Dips');
    expect(rows()).toEqual(['1. Développé couché']);
    unmount();
    expect(await getRoutine(pushA.id)).toEqual(pushA);
  });

  it('Supprimer la routine puis confirmer la supprime, les entraînements restent', async () => {
    await db.routines.add(pushA);
    await db.workouts.add(workoutFixture([bench.id], { routineId: pushA.id }) as never);
    const before = await db.workouts.toArray();
    window.history.replaceState({ rang: 0 }, '', `#/routines/${pushA.id}`);

    const { user } = await renderEdit();
    await user.click(screen.getByRole('button', { name: 'Supprimer la routine' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Supprimer « Push A » ?' });
    await user.click(within(confirm).getByRole('button', { name: 'Supprimer' }));

    expect(await screen.findByText('Routine « Push A » supprimée')).toBeInTheDocument();
    await waitFor(() => expect(window.location.hash).toBe('#/'));
    expect(await getRoutine(pushA.id)).toBeUndefined();
    expect(await db.workouts.toArray()).toEqual(before);
  });

  it('affiche le nouveau nom d’un mouvement renommé (US12)', async () => {
    await db.routines.add(pushA);
    await updateMovement(bench.id, { name: 'Développé incliné' });
    await renderEdit();
    await waitFor(() => expect(rows()).toEqual(['1. Développé incliné', '2. Dips']));
  });

  it('signale un mouvement désactivé par un badge (US13)', async () => {
    await db.routines.add(pushA);
    await updateMovement(dips.id, { archived: true });
    await renderEdit();
    await waitFor(() => expect(rows()).toEqual(['1. Développé couché', '2. Dipsdésactivé']));
  });

  it('identifiant inconnu : « Routine introuvable »', async () => {
    await renderEdit(newId());
    expect(screen.getByText('Routine introuvable')).toBeInTheDocument();
  });
});

describe('Réordonner sans glisser (US17)', () => {
  it('Monter et Descendre déplacent l’exercice, renumérotent et l’annoncent', async () => {
    const user = renderNew();
    await pick(user, 'Squat', 'Développé couché', 'Dips');

    await user.click(screen.getByRole('button', { name: 'Monter Dips' }));
    await user.click(screen.getByRole('button', { name: 'Monter Dips' }));
    expect(rows()).toEqual(['1. Dips', '2. Squat', '3. Développé couché']);
    expect(screen.getByText('Dips déplacé en position 1 sur 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Descendre Squat' }));
    expect(rows()).toEqual(['1. Dips', '2. Développé couché', '3. Squat']);
  });

  it('le focus reste sur le bouton après le déplacement', async () => {
    const user = renderNew();
    await pick(user, 'Squat', 'Dips');
    const up = screen.getByRole('button', { name: 'Monter Dips' });
    await user.click(up);
    expect(rows()).toEqual(['1. Dips', '2. Squat']);
    expect(screen.getByRole('button', { name: 'Monter Dips' })).toHaveFocus();
  });

  it('Monter le premier ou Descendre le dernier ne change rien', async () => {
    const user = renderNew();
    await pick(user, 'Squat', 'Dips');
    const first = screen.getByRole('button', { name: 'Monter Squat' });
    const last = screen.getByRole('button', { name: 'Descendre Dips' });
    expect(first).toHaveAttribute('aria-disabled', 'true');
    expect(last).toHaveAttribute('aria-disabled', 'true');
    await user.click(first);
    await user.click(last);
    expect(rows()).toEqual(['1. Squat', '2. Dips']);
  });

  it('la poignée est cachée au lecteur d’écran et bloque le défilement natif', async () => {
    const user = renderNew();
    await pick(user, 'Squat');
    const handle = screen.getByTestId('poignee');
    expect(handle).toHaveAttribute('aria-hidden', 'true');
    expect(handle).toHaveClass('touch-none');
  });
});

describe('Éditeur de routine : menu ⋯ (US46)', () => {
  const incline = movementFixture({ key: 'developpe-incline', name: 'Développé incliné' });
  const withSets = routineFixture(bench.id, {
    exercises: [
      { movementId: squat.id, order: 0, restSec: 180, plannedSets: [] },
      {
        movementId: bench.id,
        order: 1,
        restSec: 150,
        plannedSets: [plannedSet(80, 8, 8), plannedSet(80, 6)],
      },
      { movementId: dips.id, order: 2, restSec: 120, plannedSets: [] },
    ],
  });

  it('le menu ⋯ remplace le ✕ : Historique, Remplacer, Retirer de la routine, Annuler', async () => {
    await db.routines.add(withSets);
    const { user } = await renderEdit(withSets.id);
    expect(screen.queryByRole('button', { name: 'Retirer Développé couché' })).toBeNull();
    await user.click(await screen.findByRole('button', { name: 'Actions pour Développé couché' }));
    const menu = screen.getByRole('dialog', { name: 'Exercice de la routine Développé couché' });
    expect(
      within(menu)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual([
      'Voir l’historique',
      'Remplacer par un autre exercice',
      'Retirer de la routine',
      'Annuler',
    ]);
    await user.click(within(menu).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(rows()).toEqual(['1. Squat', '2. Développé couché', '3. Dips']);
  });

  it('Remplacer garde position, repos, séries et répétitions (charge à 0) ; rien n’est écrit', async () => {
    await db.movements.add(incline);
    await db.routines.add(withSets);
    const { user, unmount } = await renderEdit(withSets.id);
    await user.click(await screen.findByRole('button', { name: 'Actions pour Développé couché' }));
    await user.click(screen.getByRole('button', { name: 'Remplacer par un autre exercice' }));
    await user.click(await screen.findByRole('button', { name: 'Choisir Développé incliné' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(rows()).toEqual(['1. Squat', '2. Développé incliné', '3. Dips']);
    const card = screen.getByRole('region', { name: 'Développé incliné' });
    expect(
      within(card).getByRole('button', { name: 'Modifier le temps de repos (2:30)' }),
    ).toBeInTheDocument();
    const sets = within(card).getAllByRole('listitem');
    expect(sets).toHaveLength(2);
    expect(
      within(card)
        .getAllByRole('textbox', { name: /^Répétitions prévues/ })
        .map((f) => (f as HTMLInputElement).value),
    ).toEqual(['8', '6']);
    expect(
      within(card)
        .getAllByRole('textbox', { name: /^Charge prévue en kg/ })
        .map((f) => (f as HTMLInputElement).value),
    ).toEqual(['', '']);
    expect(
      within(card)
        .getAllByRole('textbox', { name: /^RPE prévu/ })
        .map((f) => (f as HTMLInputElement).value),
    ).toEqual(['', '']);

    unmount();
    expect(await getRoutine(withSets.id)).toEqual(withSets);
  });
});
