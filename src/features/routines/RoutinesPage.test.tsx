import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { clearDatabase, movementFixture, routineFixture } from '../../test/dataFixtures';
import { RoutinesPage } from './RoutinesPage';

beforeEach(async () => {
  await clearDatabase();
  window.history.replaceState({ rang: 0 }, '', '#/reglages/routines');
});

describe('RoutinesPage (Réglages › Routines)', () => {
  it('liste les routines, chacune menant à son éditeur', async () => {
    const bench = movementFixture();
    const routine = routineFixture(bench.id);
    await db.movements.add(bench);
    await db.routines.add(routine);
    render(<RoutinesPage />);
    const list = await screen.findByRole('list', { name: 'Routines' });
    const link = within(list).getByRole('link', { name: /Push A/ });
    expect(link).toHaveTextContent('1 exercice');
    expect(link).toHaveAttribute('href', `#/routines/${routine.id}`);
  });

  it('sans routine, propose d’en créer une', async () => {
    render(<RoutinesPage />);
    expect(await screen.findByText('Aucune routine enregistrée')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: '+ Nouvelle routine' }));
    expect(window.location.hash).toBe('#/routines/nouvelle');
  });
});
