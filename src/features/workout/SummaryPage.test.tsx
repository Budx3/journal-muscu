import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import type { Workout } from '../../data/schemas';
import { clearDatabase, doneSet, movementFixture, T0 } from '../../test/dataFixtures';
import { SummaryPage } from './SummaryPage';

const bench = movementFixture({ key: 'developpe-couche' });
const dips = movementFixture({ key: 'dips', name: 'Dips', type: 'poids_du_corps' });
const pullUps = movementFixture({ key: 'tractions', name: 'Tractions', type: 'leste' });
const assisted = movementFixture({ key: 'tractions-assistees', type: 'deleste' });

function finished(
  movementId: string,
  sets: Workout['exercises'][number]['sets'],
  overrides: Partial<Workout> = {},
): Workout {
  return {
    id: '3f1c2b4a-0e9d-4c6b-8a7f-5e4d3c2b1a09',
    name: 'Push A',
    status: 'termine',
    startedAt: T0,
    endedAt: '2026-11-30T17:52:00.000Z',
    exercises: [{ movementId, order: 0, restSec: 120, note: '', sets }],
    ...overrides,
  };
}

async function show(workout: Workout) {
  await db.workouts.add(workout as never);
  render(<SummaryPage id={workout.id} />);
  return screen.findByRole('heading', { name: 'Entraînement enregistré' });
}

/** Valeur affichée sous une étiquette (Durée, Séries, Volume kg). */
const stat = (label: string) =>
  screen.getByText(label).nextElementSibling?.textContent?.replace(/\s/g, ' ');

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, dips, pullUps, assisted]);
  window.history.replaceState({ rang: 1 }, '', '#/entrainement/termine/x');
});

describe('SummaryPage (US31)', () => {
  it('3 séries de 8 × 60 kg en poids libre : 1 440 kg', async () => {
    await show(finished(bench.id, [doneSet(0, 60, 8), doneSet(1, 60, 8), doneSet(2, 60, 8)]));
    expect(stat('Durée')).toBe('52 min');
    expect(stat('Séries')).toBe('3');
    expect(stat('Volume kg')).toBe('1 440');
    expect(screen.queryByText(/Volume non calculé/)).not.toBeInTheDocument();
  });

  it('poids de corps 78 kg et 3 × 10 dips : 2 340 kg', async () => {
    const sets = [doneSet(0, 0, 10), doneSet(1, 0, 10), doneSet(2, 0, 10)];
    await show(finished(dips.id, sets, { bodyweightKg: 78 }));
    expect(stat('Volume kg')).toBe('2 340');
  });

  it('assistance de 90 kg pour 78 kg : volume 0', async () => {
    await show(finished(assisted.id, [doneSet(0, 90, 8)], { bodyweightKg: 78 }));
    expect(stat('Volume kg')).toBe('0');
  });

  it('poids de corps inconnu et tractions lestées : « — » et lien vers les Réglages', async () => {
    await show(finished(pullUps.id, [doneSet(0, 10, 6)]));
    expect(stat('Volume kg')).toBe('—');
    expect(screen.getByText(/Volume non calculé : renseigne ton poids de corps/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Réglages' })).toHaveAttribute('href', '#/reglages');
  });

  it('Retour à l’accueil et Voir l’historique remplacent le résumé', async () => {
    await show(finished(bench.id, [doneSet(0, 60, 8)]));
    const user = userEvent.setup();
    const length = window.history.length;
    await user.click(screen.getByRole('button', { name: 'Voir l’historique' }));
    expect(window.location.hash).toBe('#/historique');
    await user.click(screen.getByRole('button', { name: 'Retour à l’accueil' }));
    await waitFor(() => expect(window.location.hash).toBe('#/'));
    expect(window.history.length).toBe(length);
  });

  it('un entraînement encore en cours ou absent n’a pas de résumé', async () => {
    render(<SummaryPage id="absent" />);
    expect(await screen.findByText('Entraînement introuvable')).toBeInTheDocument();
  });

  it('affiche la carte « Séries par muscle » (US48)', async () => {
    await show(finished(bench.id, [doneSet(0, 60, 8), doneSet(1, 60, 8)]));
    expect(screen.getByText('Séries par muscle')).toBeInTheDocument();
    expect(screen.getByText('Pectoraux : 2 séries directes')).toBeInTheDocument();
  });
});
