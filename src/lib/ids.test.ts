import { idSchema } from '../data/schemas';
import { newId } from './ids';

afterEach(() => vi.unstubAllGlobals());

describe('newId', () => {
  it('donne des UUID valides et différents', () => {
    const ids = [newId(), newId()];
    expect(new Set(ids).size).toBe(2);
    for (const id of ids) expect(idSchema.safeParse(id).success).toBe(true);
  });

  it('sans crypto.randomUUID (HTTP sur le réseau local) : UUID v4 valide quand même', () => {
    const real = globalThis.crypto;
    vi.stubGlobal('crypto', { getRandomValues: real.getRandomValues.bind(real) });

    const ids = Array.from({ length: 50 }, newId);

    expect(new Set(ids).size).toBe(50);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(idSchema.safeParse(id).success).toBe(true);
    }
  });
});
