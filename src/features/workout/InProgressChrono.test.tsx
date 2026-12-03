import { render, screen, within } from '@testing-library/react';
import { AppHeader } from '../../app/AppHeader';
import { matchRoute } from '../../app/router/routes';
import { getInProgressWorkout, startWorkout } from '../../data/workouts';
import { clearDatabase } from '../../test/dataFixtures';
import { InProgressCard } from './InProgressCard';

beforeEach(async () => {
  await clearDatabase();
  // Seule l'heure est figée : la base garde ses vraies minuteries.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-03T18:00:00.000Z'));
});
afterEach(() => {
  vi.useRealTimers();
});

describe('chrono de l’entraînement en cours (US30)', () => {
  it('la carte de l’accueil et l’en-tête affichent la même valeur', async () => {
    await startWorkout({ name: 'Entraînement libre', startedAt: '2026-12-03T16:54:30.000Z' });
    const workout = (await getInProgressWorkout())!;
    const match = matchRoute('/entrainement')!;
    render(
      <>
        <AppHeader match={match} />
        <InProgressCard workout={workout} />
      </>,
    );

    const header = within(screen.getByRole('banner'));
    const card = within(screen.getByRole('region', { name: 'Entraînement en cours' }));
    expect(await header.findByRole('timer')).toHaveTextContent('1:05:30');
    expect(card.getByRole('timer')).toHaveTextContent('1:05:30');
  });

  it('l’en-tête des autres pages n’a pas de chrono', async () => {
    await startWorkout({ name: 'Entraînement libre' });
    render(<AppHeader match={matchRoute('/')!} />);
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });
});
