import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { createRoutine, getRoutine } from '../../data/routines';
import { getInProgressWorkout, startWorkout } from '../../data/workouts';
import { clearDatabase, emptySet, movementFixture, plannedSet } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { RestTimerProvider } from './RestTimerProvider';
import { WorkoutPage } from './WorkoutPage';

const bench = movementFixture({ name: 'Développé couché', key: 'developpe-couche' });

beforeEach(async () => {
  localStorage.clear();
  await clearDatabase();
  await db.movements.add(bench);
  window.history.replaceState(null, '', '#/entrainement');
});
afterEach(() => {
  vi.useRealTimers();
});

async function startWith(restSec: number, routineId?: string) {
  await startWorkout({
    name: 'Push A',
    ...(routineId ? { routineId } : {}),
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
      <RestTimerProvider>
        <WorkoutPage />
      </RestTimerProvider>
    </ToastProvider>,
  );
  const card = await screen.findByRole('region', { name: bench.name });
  return { card, user: userEvent.setup() };
}

const storedRest = async () => (await getInProgressWorkout())?.exercises[0]?.restSec;
const pill = (card: HTMLElement) =>
  within(card).getByRole('button', { name: /^Modifier le temps de repos/ });

async function openSetting(card: HTMLElement, user: ReturnType<typeof userEvent.setup>) {
  await user.click(pill(card));
  return within(card).getByRole('group', { name: 'Temps de repos' });
}

describe('Réglage du repos pendant l’entraînement (US29)', () => {
  it('pastille « Repos 2:00 ✎ », réglage −/+ puis OK', async () => {
    const { card, user } = await startWith(120);
    expect(pill(card)).toHaveTextContent('Repos 2:00 ✎');
    const setting = await openSetting(card, user);
    expect(within(setting).getByRole('status')).toHaveTextContent('2:00');

    await user.click(within(setting).getByRole('button', { name: 'Augmenter le repos' }));
    await waitFor(async () => expect(await storedRest()).toBe(135));
    await waitFor(() => expect(within(setting).getByRole('status')).toHaveTextContent('2:15'));

    await user.click(within(setting).getByRole('button', { name: 'OK' }));
    expect(pill(card)).toHaveTextContent('Repos 2:15 ✎');
  });

  it('1:00 : + donne 1:15, − donne 0:55', async () => {
    const { card, user } = await startWith(60);
    const setting = await openSetting(card, user);
    await user.click(within(setting).getByRole('button', { name: 'Augmenter le repos' }));
    await waitFor(async () => expect(await storedRest()).toBe(75));
    await user.click(within(setting).getByRole('button', { name: 'Diminuer le repos' }));
    await user.click(within(setting).getByRole('button', { name: 'Diminuer le repos' }));
    await waitFor(async () => expect(await storedRest()).toBe(55));
  });

  it('3:00 : + donne 4:00', async () => {
    const { card, user } = await startWith(180);
    const setting = await openSetting(card, user);
    await user.click(within(setting).getByRole('button', { name: 'Augmenter le repos' }));
    await waitFor(async () => expect(await storedRest()).toBe(240));
  });

  it('bornes : 10:00 au plus, 0:05 au moins', async () => {
    const { card, user } = await startWith(600);
    const setting = await openSetting(card, user);
    await user.click(within(setting).getByRole('button', { name: 'Augmenter le repos' }));
    await waitFor(() => expect(within(setting).getByRole('status')).toHaveTextContent('10:00'));
    expect(await storedRest()).toBe(600);
  });

  it('la routine d’origine garde son repos', async () => {
    const routine = await createRoutine({
      name: 'Push A',
      exercises: [{ movementId: bench.id, order: 0, restSec: 150, plannedSets: [] }],
    });
    const { card, user } = await startWith(150, routine.id);
    const setting = await openSetting(card, user);
    await user.click(within(setting).getByRole('button', { name: 'Diminuer le repos' }));
    await waitFor(async () => expect(await storedRest()).toBe(135));
    expect((await getRoutine(routine.id))?.exercises[0]?.restSec).toBe(150);
  });

  it('le prochain repos prend la nouvelle durée ; le repos en cours garde la sienne', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.parse('2026-12-03T18:00:00.000Z'));
    const { card, user } = await startWith(120);
    const timer = () => screen.queryByRole('timer', { name: 'Temps de repos restant' });

    await user.click(within(card).getByRole('button', { name: 'Valider la série 1' }));
    await waitFor(() => expect(timer()).toHaveTextContent('2:00'));

    const setting = await openSetting(card, user);
    await user.click(within(setting).getByRole('button', { name: 'Diminuer le repos' }));
    await waitFor(async () => expect(await storedRest()).toBe(105));
    expect(timer()).toHaveTextContent('2:00');

    await user.click(within(card).getByRole('button', { name: 'Valider la série 2' }));
    await waitFor(() => expect(timer()).toHaveTextContent('1:45'));
  });
});
