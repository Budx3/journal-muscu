import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { getInProgressWorkout } from '../../data/workouts';
import { clearDatabase, movementFixture } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { startFreeWorkout } from './startFreeWorkout';
import { RestTimerProvider } from './RestTimerProvider';
import { WorkoutPage } from './WorkoutPage';

const bench = movementFixture({ name: 'Développé couché', key: 'developpe-couche' });

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  window.history.replaceState(null, '', '#/entrainement');
});

const renderPage = () =>
  render(
    <ToastProvider>
      <RestTimerProvider>
        <WorkoutPage />
      </RestTimerProvider>
    </ToastProvider>,
  );

describe('WorkoutPage (US22)', () => {
  it('présente un entraînement libre vide', async () => {
    await startFreeWorkout();
    renderPage();
    expect(
      await screen.findByText('Entraînement libre : ajoute ton premier exercice.'),
    ).toBeInTheDocument();
  });

  it('« + Ajouter un exercice » ouvre le sélecteur ; ajout et retrait sont écrits en base', async () => {
    await startFreeWorkout();
    renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: '+ Ajouter un exercice' }));
    const picker = screen.getByRole('dialog', { name: 'Ajouter un exercice' });

    await user.click(await within(picker).findByRole('button', { name: `Ajouter ${bench.name}` }));
    const list = await screen.findByRole('list', { name: 'Exercices' });
    expect(await within(list).findByText(bench.name)).toBeInTheDocument();
    expect((await getInProgressWorkout())?.movementIds).toEqual([bench.id]);

    await user.click(await within(picker).findByRole('button', { name: `Enlever ${bench.name}` }));
    await waitFor(async () => expect((await getInProgressWorkout())?.movementIds).toEqual([]));
  });

  it('retrouve les exercices après une fermeture de l’app', async () => {
    await startFreeWorkout();
    const first = renderPage();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: '+ Ajouter un exercice' }));
    await user.click(await screen.findByRole('button', { name: `Ajouter ${bench.name}` }));
    await screen.findByRole('list', { name: 'Exercices' });
    first.unmount();

    renderPage();
    const list = await screen.findByRole('list', { name: 'Exercices' });
    expect(await within(list).findByRole('heading', { name: bench.name })).toBeInTheDocument();
  });

  it('sans entraînement en cours, remplace la page par l’accueil', async () => {
    await act(async () => {
      renderPage();
    });
    await waitFor(() => expect(window.location.hash).toBe('#/'));
  });
});
