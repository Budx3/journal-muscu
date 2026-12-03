import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { getInProgressWorkout, startWorkout } from '../../data/workouts';
import { clearDatabase, emptySet, movementFixture } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { RestTimerProvider } from './RestTimerProvider';
import { WorkoutPage } from './WorkoutPage';

const bench = movementFixture({ name: 'Développé couché', key: 'developpe-couche' });

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  window.history.replaceState(null, '', '#/entrainement');
});

async function startWith(note: string) {
  await startWorkout({
    name: 'Push A',
    exercises: [{ movementId: bench.id, order: 0, restSec: 120, note, sets: [emptySet(0)] }],
  });
  render(
    <ToastProvider>
      <RestTimerProvider>
        <WorkoutPage />
      </RestTimerProvider>
    </ToastProvider>,
  );
  const card = await screen.findByRole('region', { name: bench.name });
  const field = within(card).getByRole('textbox', {
    name: `Note pour l’exercice ${bench.name}`,
  });
  return { card, field, user: userEvent.setup() };
}

describe('Note d’exercice (US27)', () => {
  it('note saisie puis sortie du champ : animation, message et note en base', async () => {
    const { card, field, user } = await startWith('');
    await user.type(field, 'Douleur épaule gauche');
    await user.tab();
    // La zone de message existe toujours (vide au repos) : on attend le texte lui-même.
    expect(await within(card).findByText('✓ Note enregistrée')).toHaveAttribute('role', 'status');
    expect(within(card).getByTestId('liseré-enregistré')).toBeInTheDocument();
    expect((await getInProgressWorkout())?.exercises[0]?.note).toBe('Douleur épaule gauche');
  });

  it('sortie du champ sans changement : aucune animation', async () => {
    const { card, field, user } = await startWith('Banc à 30°');
    expect(field).toHaveValue('Banc à 30°');
    await user.click(field);
    await user.type(field, 'x');
    await user.keyboard('{Backspace}');
    await user.tab();
    await waitFor(() => expect(within(card).getAllByRole('status')[0]).toHaveTextContent(''));
    expect(within(card).queryByTestId('liseré-enregistré')).not.toBeInTheDocument();
    expect((await getInProgressWorkout())?.exercises[0]?.note).toBe('Banc à 30°');
  });
});
