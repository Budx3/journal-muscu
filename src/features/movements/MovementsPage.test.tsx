import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import type { Movement } from '../../data/schemas';
import { clearDatabase, movementFixture } from '../../test/dataFixtures';
import { MovementsPage } from './MovementsPage';

function movement(name: string, key: string, overrides: Partial<Movement> = {}): Movement {
  return movementFixture({ name, key, secondaryMuscles: [], ...overrides });
}

const bench = movement('Développé couché', 'developpe-couche');
const raise = movement('Élévations latérales', 'elevations-laterales', {
  primaryMuscle: 'epaules',
});
const curl = movement('Curl barre', 'curl-barre', { primaryMuscle: 'biceps' });
const skull = movement('Barre au front', 'barre-au-front', { primaryMuscle: 'triceps' });
const old = movement('Ancien tirage', 'ancien-tirage', { primaryMuscle: 'dos', archived: true });

const names = () =>
  within(screen.getByRole('list', { name: 'Mouvements' }))
    .getAllByRole('link')
    .map((link) => link.textContent);

async function openPage() {
  render(<MovementsPage />);
  await screen.findByRole('list', { name: 'Mouvements' });
  return userEvent.setup();
}

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, raise, curl, skull, old]);
});

describe('MovementsPage (US09)', () => {
  it('liste les mouvements par ordre alphabétique', async () => {
    await openPage();
    expect(names()).toEqual([
      expect.stringContaining('Ancien tirage'),
      expect.stringContaining('Barre au front'),
      expect.stringContaining('Curl barre'),
      expect.stringContaining('Développé couché'),
      expect.stringContaining('Élévations latérales'),
    ]);
  });

  it('« devel » fait apparaître « Développé couché »', async () => {
    const user = await openPage();
    await user.type(screen.getByRole('searchbox'), 'devel');
    expect(names()).toEqual([expect.stringContaining('Développé couché')]);
  });

  it('« epaules » sans accent fait apparaître les mouvements d’épaules', async () => {
    const user = await openPage();
    await user.type(screen.getByRole('searchbox'), 'epaules');
    expect(names()).toEqual([expect.stringContaining('Élévations latérales')]);
  });

  it('le filtre Bras ne garde que biceps et triceps', async () => {
    const user = await openPage();
    await user.click(screen.getByRole('button', { name: 'Bras' }));
    expect(screen.getByRole('button', { name: 'Bras' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Tous' })).toHaveAttribute('aria-pressed', 'false');
    expect(names()).toEqual([
      expect.stringContaining('Barre au front'),
      expect.stringContaining('Curl barre'),
    ]);
  });

  it('un mouvement désactivé reste listé avec le badge « Désactivé »', async () => {
    await openPage();
    expect(screen.getByRole('link', { name: /Ancien tirage/ })).toHaveTextContent('Désactivé');
    expect(screen.getByRole('link', { name: /Curl barre/ })).not.toHaveTextContent('Désactivé');
  });

  it('chaque ligne mène à la fiche du mouvement', async () => {
    await openPage();
    expect(screen.getByRole('link', { name: /Développé couché/ })).toHaveAttribute(
      'href',
      `#/mouvements/${bench.id}`,
    );
  });

  it('état vide quand rien ne correspond', async () => {
    const user = await openPage();
    await user.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByText('Aucun mouvement ne correspond')).toBeInTheDocument();
  });

  it('se met à jour quand des mouvements arrivent (chargement initial)', async () => {
    await clearDatabase();
    render(<MovementsPage />);
    await screen.findByText('Aucun mouvement ne correspond');
    await db.movements.add(bench);
    await waitFor(() => expect(names()).toHaveLength(1));
  });

  it('vignette : pictogramme sans photo, photo sinon ; nom sur deux lignes au plus (US45)', async () => {
    await db.movements.update(curl.id, { image: new Blob(['webp'], { type: 'image/webp' }) });
    await openPage();
    const link = (name: string) => screen.getByRole('link', { name: new RegExp(name) });
    const pictogram = link('Développé couché').querySelector('[data-pictogram]');
    expect(pictogram).toHaveAttribute('data-pictogram', 'barre');
    expect(pictogram).toHaveClass('size-12', 'text-muscle-pectoraux');
    expect(link('Curl barre').querySelector('img')).toBeInTheDocument();
    expect(link('Curl barre').querySelector('[data-pictogram]')).not.toBeInTheDocument();
    expect(within(link('Développé couché')).getByText('Développé couché')).toHaveClass(
      'line-clamp-2',
    );
    expect(link('Développé couché')).toHaveTextContent('Pectoraux · Barre');
  });
});
