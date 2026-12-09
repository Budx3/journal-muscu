import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import { db } from '../../data/db';
import { getRoutine, listRoutines } from '../../data/routines';
import {
  clearDatabase,
  movementFixture,
  plannedSet,
  routineFixture,
} from '../../test/dataFixtures';

vi.mock('../../app/UpdatePrompt', () => ({ UpdatePrompt: () => null }));

const bench = movementFixture({ key: 'developpe-couche', name: 'Développé couché' });
const dips = movementFixture({ key: 'dips', name: 'Dips' });
const pushA = routineFixture(bench.id, {
  exercises: [
    { movementId: bench.id, order: 0, restSec: 150, plannedSets: [plannedSet(60, 8, 8)] },
  ],
});

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, dips]);
  window.history.replaceState(null, '', '#/');
});

type User = ReturnType<typeof userEvent.setup>;

function openApp() {
  render(<App />);
  return userEvent.setup();
}

async function pick(user: User, name: string) {
  await user.click(screen.getByRole('button', { name: '+ Ajouter un exercice' }));
  await user.click(await screen.findByRole('button', { name: `Ajouter ${name}` }));
  await user.click(screen.getByRole('button', { name: /^Terminé/ }));
}

const nameField = () => screen.findByRole('textbox', { name: 'Nom de la routine' });
const save = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Enregistrer cette routine' }));
const onHome = () => waitFor(() => expect(window.location.hash).toBe('#/'));

async function createFromHome(user: User) {
  await user.click(await screen.findByRole('button', { name: 'Créer ma première routine' }));
  await nameField();
}

async function editFromHome(user: User) {
  await user.click(await screen.findByRole('button', { name: 'Options de Push A' }));
  await user.click(screen.getByRole('button', { name: 'Éditer' }));
  await nameField();
}

describe('Enregistrer une routine (US19)', () => {
  it('un brouillon valide apparaît sur l’accueil', async () => {
    const user = openApp();
    await createFromHome(user);
    await user.type(await nameField(), '  Push A  ');
    await pick(user, 'Dips');
    await save(user);

    expect(await screen.findByText('Routine « Push A » enregistrée')).toBeInTheDocument();
    await onHome();
    const card = await screen.findByRole('article', { name: 'Push A' });
    expect(card).toHaveTextContent('1 exercice');
    expect(await db.routines.count()).toBe(1);
  });

  it('un nom vide devient « Routine sans nom »', async () => {
    const user = openApp();
    await createFromHome(user);
    await user.type(await nameField(), '   ');
    await pick(user, 'Dips');
    await save(user);

    expect(await screen.findByText('Routine « Routine sans nom » enregistrée')).toBeInTheDocument();
    expect((await listRoutines()).map((routine) => routine.name)).toEqual(['Routine sans nom']);
  });

  it('sans exercice, rien n’est enregistré et un message le dit', async () => {
    const user = openApp();
    await createFromHome(user);
    await user.type(await nameField(), 'Vide');
    await save(user);

    expect(await screen.findByText('Ajoute au moins un exercice')).toBeInTheDocument();
    expect(window.location.hash).toBe('#/routines/nouvelle');
    expect(await db.routines.count()).toBe(0);
  });

  it('modifie la routine existante en gardant repos et séries prévues', async () => {
    await db.routines.add(pushA);
    const user = openApp();
    await editFromHome(user);
    await user.clear(await nameField());
    await user.type(await nameField(), 'Push B');
    await pick(user, 'Dips');
    await save(user);

    await onHome();
    expect(await screen.findByRole('article', { name: 'Push B' })).toBeInTheDocument();
    const saved = await getRoutine(pushA.id);
    expect(saved?.exercises[0]).toEqual(pushA.exercises[0]);
    expect(saved?.exercises.map((exercise) => exercise.movementId)).toEqual([bench.id, dips.id]);
    expect(saved?.createdAt).toBe(pushA.createdAt);
    expect(await db.routines.count()).toBe(1);
  });

  it('la flèche retour abandonne les modifications sans rien demander', async () => {
    await db.routines.add(pushA);
    const user = openApp();
    await editFromHome(user);
    await user.type(await nameField(), ' modifié');
    await user.click(await screen.findByRole('button', { name: 'Actions pour Développé couché' }));
    await user.click(screen.getByRole('button', { name: 'Retirer de la routine' }));
    await user.click(screen.getByRole('button', { name: 'Retour' }));

    await onHome();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    const card = await screen.findByRole('article', { name: 'Push A' });
    expect(within(card).getByText('1 exercice')).toBeInTheDocument();
    expect(await getRoutine(pushA.id)).toEqual(pushA);
  });

  it('l’ordre changé est conservé après enregistrement (US17)', async () => {
    await db.routines.add(pushA);
    const user = openApp();
    await editFromHome(user);
    await pick(user, 'Dips');
    await user.click(screen.getByRole('button', { name: 'Monter Dips' }));
    await save(user);

    await onHome();
    const saved = await getRoutine(pushA.id);
    expect(saved?.exercises.map((exercise) => [exercise.movementId, exercise.order])).toEqual([
      [dips.id, 0],
      [bench.id, 1],
    ]);
    expect(saved?.exercises[1]?.plannedSets).toEqual(pushA.exercises[0]?.plannedSets);
  });
});
