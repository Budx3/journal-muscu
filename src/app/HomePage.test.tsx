import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../data/db';
import { getInProgressWorkout, saveWorkout, startWorkout } from '../data/workouts';
import {
  clearDatabase,
  movementFixture,
  routineFixture,
  workoutFixture,
} from '../test/dataFixtures';
import { ToastProvider } from '../ui/ToastProvider';
import { HomePage } from './HomePage';

const bench = movementFixture();
const pushA = routineFixture(bench.id, { name: 'Push A' });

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

  it('Lancer d’une routine démarre l’entraînement depuis la routine et l’ouvre (US23)', async () => {
    await db.movements.add(bench);
    await db.routines.add(pushA);
    renderHome();
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Lancer' }));
    await waitFor(() => expect(window.location.hash).toBe('#/entrainement'));
    expect(await getInProgressWorkout()).toMatchObject({ name: 'Push A', routineId: pushA.id });
  });
});

describe('dernier entraînement (US33)', () => {
  it('affiche le dernier entraînement terminé, qui ouvre son détail', async () => {
    await db.movements.add(bench);
    await saveWorkout(
      workoutFixture([bench.id], {
        name: 'Ancien',
        startedAt: '2026-11-20T17:00:00.000Z',
        endedAt: '2026-11-20T18:00:00.000Z',
      }),
    );
    const last = await saveWorkout(
      workoutFixture([bench.id], {
        name: 'Push A',
        startedAt: '2026-11-28T17:00:00.000Z',
        endedAt: '2026-11-28T18:05:00.000Z',
      }),
    );
    await startWorkout({ name: 'En cours' });
    renderHome();
    const section = await screen.findByRole('region', { name: 'Dernier entraînement' });
    const row = within(section).getByRole('link');
    expect(row).toHaveTextContent('Push A');
    expect(row).toHaveTextContent('28 nov. · 1 h 05 · 1 série');
    expect(row).toHaveAttribute('href', `#/historique/${last.id}`);
  });

  it('rien tant qu’aucun entraînement n’est terminé', async () => {
    renderHome();
    await screen.findByText('Aucune routine enregistrée');
    expect(screen.queryByRole('region', { name: 'Dernier entraînement' })).not.toBeInTheDocument();
  });
});

describe('un seul entraînement en cours (US24)', () => {
  beforeEach(async () => {
    await db.movements.add(bench);
    await db.routines.add(pushA);
    await startWorkout({ name: 'Pull A' });
  });

  const blockingDialog = () =>
    screen.findByRole('alertdialog', { name: 'Un entraînement est déjà en cours' });

  it('Lancer d’une routine ouvre la fenêtre de blocage et ne crée aucun second workout', async () => {
    renderHome();
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Lancer' }));
    const dialog = await blockingDialog();
    expect(dialog).toHaveTextContent(
      '« Pull A » n’est pas terminé. Termine-le avant d’en lancer un autre.',
    );
    expect(await db.workouts.count()).toBe(1);
    expect(window.location.hash).toBe('#/');
  });

  it('Démarrer un entraînement libre ouvre aussi la fenêtre de blocage', async () => {
    renderHome();
    await userEvent.setup().click(startButton());
    await blockingDialog();
    expect(await db.workouts.count()).toBe(1);
  });

  it('Reprendre ouvre l’entraînement en cours', async () => {
    renderHome();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Lancer' }));
    const dialog = await blockingDialog();
    await user.click(within(dialog).getByRole('button', { name: 'Reprendre' }));
    await waitFor(() => expect(window.location.hash).toBe('#/entrainement'));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('Fermer referme la fenêtre et reste sur l’accueil', async () => {
    renderHome();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Lancer' }));
    const dialog = await blockingDialog();
    await user.click(within(dialog).getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
    expect(await db.workouts.count()).toBe(1);
  });
});
