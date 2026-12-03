import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../data/db';
import { getInProgressWorkout, startWorkout } from '../data/workouts';
import { clearDatabase } from '../test/dataFixtures';
import { ToastProvider } from '../ui/ToastProvider';
import { HomePage } from './HomePage';

beforeEach(async () => {
  await clearDatabase();
  window.history.replaceState(null, '', '#/');
});

const renderHome = () =>
  render(
    <ToastProvider>
      <HomePage />
    </ToastProvider>,
  );

const startButton = () => screen.getByRole('button', { name: 'Démarrer un entraînement libre' });

describe('HomePage', () => {
  it('affiche les routines sous le démarrage libre, sans titre de page (US15)', async () => {
    renderHome();
    expect(await screen.findByText('Aucune routine enregistrée')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('démarre un entraînement libre et ouvre son écran (US22)', async () => {
    renderHome();
    await userEvent.setup().click(startButton());
    await waitFor(() => expect(window.location.hash).toBe('#/entrainement'));
    expect(await getInProgressWorkout()).toMatchObject({ name: 'Entraînement libre' });
  });

  it('montre la carte « En cours », et « Reprendre » ouvre l’entraînement (US22)', async () => {
    await startWorkout({ name: 'Entraînement libre' });
    renderHome();
    const card = await screen.findByRole('region', { name: 'Entraînement en cours' });
    expect(card).toHaveTextContent('En cours : Entraînement libre');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reprendre' }));
    expect(window.location.hash).toBe('#/entrainement');
  });

  it('avec un entraînement déjà en cours, affiche un message et ne crée rien (US22)', async () => {
    await startWorkout({ name: 'Entraînement libre' });
    renderHome();
    await userEvent.setup().click(startButton());
    expect(await screen.findByText('Un entraînement est déjà en cours')).toBeInTheDocument();
    expect(await db.workouts.count()).toBe(1);
    expect(window.location.hash).toBe('#/');
  });
});
