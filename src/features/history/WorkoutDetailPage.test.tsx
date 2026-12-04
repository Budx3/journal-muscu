import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../app/App';
import { db } from '../../data/db';
import { updateMovement } from '../../data/movements';
import type { Workout } from '../../data/schemas';
import { saveWorkout } from '../../data/workouts';
import { clearDatabase, doneSet, movementFixture } from '../../test/dataFixtures';

vi.mock('../../app/UpdatePrompt', () => ({ UpdatePrompt: () => null }));

const bench = movementFixture({ key: 'developpe-couche', name: 'Développé couché' });
const pullUp = movementFixture({
  key: 'traction',
  name: 'Traction',
  primaryMuscle: 'dos',
  secondaryMuscles: [],
  type: 'poids_du_corps',
});

const workout: Workout = {
  id: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
  name: 'Push A',
  status: 'termine',
  startedAt: '2026-11-28T17:00:00.000Z',
  endedAt: '2026-11-28T18:05:00.000Z',
  exercises: [
    {
      movementId: bench.id,
      order: 0,
      restSec: 150,
      note: 'Prise un peu plus large',
      sets: [doneSet(0, 60, 8, 8), doneSet(1, 62.5, 6)],
    },
    { movementId: pullUp.id, order: 1, restSec: 120, note: '', sets: [doneSet(0, 0, 10)] },
  ],
};

const detailHash = `#/historique/${workout.id}`;

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, pullUp]);
  await saveWorkout(workout);
});

function openAt(hash: string) {
  window.history.replaceState(null, '', hash);
  render(<App />);
  return userEvent.setup();
}

const exerciseCard = (name: string) => screen.findByRole('region', { name });
const setsOf = async (name: string) =>
  within(await exerciseCard(name))
    .getAllByRole('listitem')
    .map((item) => item.textContent);

describe('détail d’un entraînement (US34)', () => {
  it('affiche nom, date, durée, séries et les séries de chaque exercice', async () => {
    openAt(detailHash);
    expect(await screen.findByRole('heading', { name: 'Push A' })).toBeVisible();
    expect(screen.getByText(/28 nov\. · 1 h 05 · 3 séries/)).toBeVisible();
    expect(await setsOf('Développé couché')).toEqual([
      'Série 1 · 60 kg × 8 · RPE 8',
      'Série 2 · 62,5 kg × 6',
    ]);
    expect(await setsOf('Traction')).toEqual(['Série 1 · PDC × 10']);
  });

  it('une série sans RPE n’affiche pas « RPE »', async () => {
    openAt(detailHash);
    const [, second] = await setsOf('Développé couché');
    expect(second).not.toContain('RPE');
  });

  it('la note de l’exercice s’affiche sous son nom, en italique', async () => {
    openAt(detailHash);
    const card = await exerciseCard('Développé couché');
    const note = within(card).getByText('Prise un peu plus large');
    expect(note).toHaveClass('italic');
    const heading = within(card).getByRole('heading', { name: 'Développé couché' });
    expect(heading.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(await exerciseCard('Traction')).queryByText(/./, { selector: 'p' })).toBeNull();
  });

  it('les boutons Éditer et Enregistrer comme routine sont présents ; Éditer ouvre l’édition', async () => {
    const user = openAt(detailHash);
    const edit = await screen.findByRole('button', { name: 'Éditer l’entraînement' });
    expect(screen.getByRole('button', { name: 'Enregistrer comme routine' })).toBeVisible();
    await user.click(edit);
    await waitFor(() => expect(window.location.hash).toBe(`${detailHash}/editer`));
  });

  it('Enregistrer comme routine ouvre l’éditeur de routine pré-rempli (conversion de US21)', async () => {
    const user = openAt(detailHash);
    await user.click(await screen.findByRole('button', { name: 'Enregistrer comme routine' }));
    await waitFor(() =>
      expect(window.location.hash).toBe(`#/routines/depuis-entrainement/${workout.id}`),
    );
    expect(await screen.findByRole('textbox', { name: 'Nom de la routine' })).toHaveValue('Push A');
    const list = await screen.findByRole('list', { name: 'Exercices de la routine' });
    const benchCard = await within(list).findByRole('region', { name: 'Développé couché' });
    const field = (label: string) => within(benchCard).getByRole('textbox', { name: label });
    expect(field('Charge prévue en kg, série 1')).toHaveValue('60');
    expect(field('Répétitions prévues, série 1')).toHaveValue('8');
    expect(field('Charge prévue en kg, série 2')).toHaveValue('62,5');
    expect(within(list).getByRole('region', { name: 'Traction' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Enregistrer cette routine' }));
    await waitFor(() => expect(window.location.hash).toBe(detailHash));
  });

  it('(US13) un mouvement désactivé s’affiche normalement', async () => {
    await updateMovement(pullUp.id, { archived: true });
    openAt(detailHash);
    expect(await setsOf('Traction')).toEqual(['Série 1 · PDC × 10']);
    expect(screen.queryByText(/Désactivé/)).toBeNull();
  });

  it('(US12) un mouvement renommé apparaît sous son nouveau nom', async () => {
    await updateMovement(bench.id, { name: 'Développé couché barre' });
    openAt(detailHash);
    expect(await exerciseCard('Développé couché barre')).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Développé couché' })).toBeNull();
  });

  it('un entraînement en cours ou inconnu : « Entraînement introuvable »', async () => {
    openAt('#/historique/0f0e0d0c-0b0a-4908-8706-050403020100');
    expect(await screen.findByText('Entraînement introuvable')).toBeVisible();
  });
});
