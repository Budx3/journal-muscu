// @vitest-environment node
import { clearDatabase, movementFixture } from '../test/dataFixtures';
import { db } from './db';
import { RecordNotFoundError, ValidationError } from './errors';
import {
  createMovement,
  getMovement,
  getMovementByKey,
  listMovements,
  updateMovement,
  type NewMovement,
} from './movements';

const BENCH: NewMovement = {
  name: 'Développé couché',
  primaryMuscle: 'pectoraux',
  type: 'poids_libre',
};

beforeEach(clearDatabase);

describe('createMovement', () => {
  it('crée un mouvement complet : clé, codes, valeurs par défaut, dates', async () => {
    const movement = await createMovement({ ...BENCH, secondaryMuscles: ['triceps'] });

    expect(movement).toMatchObject({
      key: 'developpe-couche',
      name: 'Développé couché',
      primaryMuscle: 'pectoraux',
      secondaryMuscles: ['triceps'],
      type: 'poids_libre',
      setupNotes: '',
      notes: '',
      archived: false,
    });
    expect(movement.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(movement.createdAt).toBe(movement.updatedAt);
    expect(await getMovement(movement.id)).toEqual(movement);
  });

  it('donne developpe-couche puis developpe-couche-2 à deux « Développé couché »', async () => {
    const first = await createMovement(BENCH);
    const second = await createMovement(BENCH);
    const third = await createMovement({ ...BENCH, name: 'Développé  couché ' });

    expect(first.key).toBe('developpe-couche');
    expect(second.key).toBe('developpe-couche-2');
    expect(third.key).toBe('developpe-couche-3');
  });

  it('ne réutilise pas la clé d’un mouvement archivé', async () => {
    const archived = await createMovement(BENCH);
    await updateMovement(archived.id, { archived: true });
    expect((await createMovement(BENCH)).key).toBe('developpe-couche-2');
  });

  it('garde une photo fournie à la création', async () => {
    const image = new Blob(['webp'], { type: 'image/webp' });
    const movement = await createMovement({ ...BENCH, image });
    expect(movement.image).toBeInstanceOf(Blob);
  });

  it('refuse un mouvement invalide sans rien écrire', async () => {
    await expect(createMovement({ ...BENCH, type: 'machine' as never })).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(createMovement({ ...BENCH, name: '  ' })).rejects.toBeInstanceOf(ValidationError);
    expect(await db.movements.count()).toBe(0);
  });

  it('crée sans collision deux mouvements de même nom lancés en même temps', async () => {
    const [a, b] = await Promise.all([createMovement(BENCH), createMovement(BENCH)]);
    expect(new Set([a.key, b.key])).toEqual(new Set(['developpe-couche', 'developpe-couche-2']));
  });
});

describe('updateMovement', () => {
  it('change le nom sans jamais changer la clé (B4)', async () => {
    const created = await createMovement(BENCH);
    const updated = await updateMovement(created.id, { name: 'Bench press' });

    expect(updated.name).toBe('Bench press');
    expect(updated.key).toBe('developpe-couche');
    expect(updated.createdAt).toBe(created.createdAt);
  });

  it('ignore une tentative de changer la clé, l’id ou la date de création', async () => {
    const created = await createMovement(BENCH);
    const updated = await updateMovement(created.id, {
      key: 'autre-cle',
      id: 'autre-id',
      createdAt: '2020-01-01T00:00:00.000Z',
    } as never);

    expect(updated.key).toBe(created.key);
    expect(updated.id).toBe(created.id);
    expect(updated.createdAt).toBe(created.createdAt);
  });

  it('met à jour updatedAt', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T10:00:00.000Z'));
    const created = await createMovement(BENCH);
    vi.setSystemTime(new Date('2026-12-02T10:00:00.000Z'));
    const updated = await updateMovement(created.id, { notes: 'Banc à 3 crans' });
    vi.useRealTimers();

    expect(updated.updatedAt).toBe('2026-12-02T10:00:00.000Z');
    expect(updated.createdAt).toBe('2026-12-01T10:00:00.000Z');
  });

  it('peut retirer la photo', async () => {
    const created = await createMovement({ ...BENCH, image: new Blob(['x']) });
    const updated = await updateMovement(created.id, { image: undefined });
    expect(updated.image).toBeUndefined();
    // Le champ disparaît de la ligne stockée, il ne reste pas à `undefined` (US14).
    expect('image' in updated).toBe(false);
  });

  it('refuse une modification invalide et laisse le mouvement intact', async () => {
    const created = await createMovement(BENCH);
    await expect(
      updateMovement(created.id, { secondaryMuscles: ['pectoraux'] }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await getMovement(created.id)).toEqual(created);
  });

  it('signale un mouvement introuvable', async () => {
    await expect(updateMovement('inconnu', { name: 'X' })).rejects.toBeInstanceOf(
      RecordNotFoundError,
    );
  });
});

describe('lecture', () => {
  it('retrouve un mouvement par sa clé', async () => {
    const created = await createMovement(BENCH);
    expect(await getMovementByKey('developpe-couche')).toEqual(created);
    expect(await getMovementByKey('squat')).toBeUndefined();
  });

  it('liste par nom dans l’ordre français, archivés inclus sauf demande contraire', async () => {
    await createMovement({ ...BENCH, name: 'Squat', primaryMuscle: 'quadriceps' });
    const archived = await createMovement({ ...BENCH, name: 'Écarté couché' });
    await createMovement({ ...BENCH, name: 'Dips', type: 'poids_du_corps' });
    await updateMovement(archived.id, { archived: true });

    expect((await listMovements()).map((m) => m.name)).toEqual(['Dips', 'Écarté couché', 'Squat']);
    expect((await listMovements({ includeArchived: false })).map((m) => m.name)).toEqual([
      'Dips',
      'Squat',
    ]);
  });
});

describe('index unique sur la clé (filet de sécurité)', () => {
  it('refuse une écriture directe avec une clé déjà prise', async () => {
    await db.movements.add(movementFixture());
    await expect(db.movements.add(movementFixture())).rejects.toMatchObject({
      name: 'ConstraintError',
    });
  });
});

describe('filtre des mouvements actifs (US13)', () => {
  it('un désactivé en sort, y revient une fois réactivé, et reste toujours en base', async () => {
    const movement = await createMovement(BENCH);
    const activeIds = async () =>
      (await listMovements({ includeArchived: false })).map((active) => active.id);

    await updateMovement(movement.id, { archived: true });
    expect(await activeIds()).toEqual([]);
    expect(await listMovements()).toHaveLength(1);

    await updateMovement(movement.id, { archived: false });
    expect(await activeIds()).toEqual([movement.id]);
  });
});
