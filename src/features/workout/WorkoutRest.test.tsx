import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { startWorkout } from '../../data/workouts';
import { clearDatabase, emptySet, movementFixture, plannedSet } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { WorkoutPage } from './WorkoutPage';

const bench = movementFixture({ name: 'Développé couché', key: 'developpe-couche' });
const NOW = Date.parse('2026-12-03T18:00:00.000Z');

beforeEach(async () => {
  localStorage.clear();
  await clearDatabase();
  await db.movements.add(bench);
  window.history.replaceState(null, '', '#/entrainement');
  // Horloge fixée, minuteries réelles : la base (fake-indexeddb) a besoin des vraies minuteries.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

async function startWith(restSec: number) {
  await startWorkout({
    name: 'Push A',
    exercises: [
      {
        movementId: bench.id,
        order: 0,
        restSec,
        note: '',
        sets: [emptySet(0, plannedSet(60, 8)), emptySet(1, plannedSet(60, 8))],
      },
    ],
  });
  render(
    <ToastProvider>
      <WorkoutPage />
    </ToastProvider>,
  );
  const card = await screen.findByRole('region', { name: bench.name });
  return { card, user: userEvent.setup() };
}

const timer = () => screen.queryByRole('timer', { name: 'Temps de repos restant' });

/** L'heure avance de `seconds` ; le retour au premier plan force le recalcul de l'affichage. */
function elapse(seconds: number) {
  vi.setSystemTime(Date.now() + seconds * 1000);
  act(() => {
    fireEvent(document, new Event('visibilitychange'));
  });
}

describe('Minuteur de repos sur l’écran d’entraînement (US28)', () => {
  it('valider une série lance le repos de l’exercice (2:00)', async () => {
    const { card, user } = await startWith(120);
    expect(timer()).toBeNull();
    await user.click(within(card).getByRole('button', { name: 'Valider la série 1' }));
    await waitFor(() => expect(timer()).toHaveTextContent('2:00'));
    expect(screen.getByRole('region', { name: 'Repos' })).toHaveClass('sticky');
  });

  it('utilise le repos propre à l’exercice', async () => {
    const { card, user } = await startWith(150);
    await user.click(within(card).getByRole('button', { name: 'Valider la série 1' }));
    await waitFor(() => expect(timer()).toHaveTextContent('2:30'));
  });

  it('une autre série validée relance le repos complet ; annuler ne l’arrête pas', async () => {
    const { card, user } = await startWith(120);
    await user.click(within(card).getByRole('button', { name: 'Valider la série 1' }));
    await waitFor(() => expect(timer()).toHaveTextContent('2:00'));
    elapse(50);
    expect(timer()).toHaveTextContent('1:10');

    await user.click(within(card).getByRole('button', { name: 'Valider la série 2' }));
    await waitFor(() => expect(timer()).toHaveTextContent('2:00'));

    elapse(20);
    await user.click(
      await within(card).findByRole('button', { name: 'Annuler la validation de la série 2' }),
    );
    await within(card).findByRole('button', { name: 'Valider la série 2' });
    expect(timer()).toHaveTextContent('1:40');
  });
});
