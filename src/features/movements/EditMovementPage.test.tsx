import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { createRoutine, getRoutine } from '../../data/routines';
import { newId } from '../../lib/ids';
import { clearDatabase, movementFixture, routineFixture } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { EditMovementPage } from './EditMovementPage';

const bench = movementFixture({ setupNotes: 'Barre au 4e trou.', notes: 'Coudes rentrés.' });

async function openPage(id: string = bench.id) {
  render(
    <ToastProvider>
      <EditMovementPage id={id} />
    </ToastProvider>,
  );
  await screen.findByText(/Muscle principal|Mouvement introuvable/);
  return userEvent.setup();
}

const pressed = (group: string) =>
  within(screen.getByRole('group', { name: group }))
    .getAllByRole('button', { pressed: true })
    .map((button) => button.textContent);

async function rename(user: ReturnType<typeof userEvent.setup>, name: string) {
  const field = screen.getByRole('textbox', { name: 'Nom' });
  await user.clear(field);
  await user.type(field, name);
  await user.click(screen.getByRole('button', { name: 'Enregistrer le mouvement' }));
  await screen.findByText('Mouvement mis à jour');
}

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
});

describe('EditMovementPage (US12)', () => {
  it('pré-remplit tous les champs', async () => {
    await openPage();
    expect(screen.getByRole('textbox', { name: 'Nom' })).toHaveValue('Développé couché');
    expect(screen.getByRole('textbox', { name: 'Notes réglage' })).toHaveValue('Barre au 4e trou.');
    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveValue('Coudes rentrés.');
    expect(pressed('Muscle principal')).toEqual(['Pectoraux']);
    expect(pressed('Muscles secondaires')).toEqual(['Épaules', 'Triceps']);
    expect(pressed('Type')).toEqual(['Poids libre']);
    expect(pressed('Matériel')).toEqual(['Barre']);
  });

  it('le matériel se change comme les autres champs (US45)', async () => {
    const user = await openPage();
    await user.click(
      within(screen.getByRole('group', { name: 'Matériel' })).getByRole('button', {
        name: 'Haltères',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Enregistrer le mouvement' }));
    await screen.findByText('Mouvement mis à jour');
    expect(await db.movements.get(bench.id)).toMatchObject({ equipment: 'halteres' });
  });

  it('renommer garde le matériel enregistré, sans nouvelle déduction (US45)', async () => {
    await db.movements.update(bench.id, { equipment: 'machine' });
    const user = await openPage();
    await rename(user, 'Développé couché haltères');
    expect(await db.movements.get(bench.id)).toMatchObject({ equipment: 'machine' });
  });

  it('renommer garde la clé, l’id et la date de création', async () => {
    const user = await openPage();
    await rename(user, 'Développé couché prise serrée');
    expect(await db.movements.get(bench.id)).toMatchObject({
      id: bench.id,
      key: 'developpe-couche',
      name: 'Développé couché prise serrée',
      createdAt: bench.createdAt,
      setupNotes: 'Barre au 4e trou.',
    });
    expect(await db.movements.count()).toBe(1);
  });

  it('une routine cite l’id : elle retrouve le nouveau nom', async () => {
    const routine = await createRoutine(routineFixture(bench.id));
    const user = await openPage();
    await rename(user, 'Développé barre');
    const movementId = (await getRoutine(routine.id))?.exercises[0]?.movementId ?? '';
    expect((await db.movements.get(movementId))?.name).toBe('Développé barre');
  });

  it('id inconnu : « Mouvement introuvable »', async () => {
    await openPage(newId());
    expect(screen.getByText('Mouvement introuvable')).toBeInTheDocument();
  });
});
