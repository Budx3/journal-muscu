import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Garde-fous de la signature des releases (US53) : la clé ne peut pas fuiter par le dépôt. */
const root = process.cwd();
const read = (...path: string[]) => readFileSync(join(root, ...path), 'utf-8');

describe('clé de signature hors du dépôt (US53)', () => {
  it('aucun keystore suivi par Git', () => {
    const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf-8' }).split('\n');
    expect(tracked.filter((path) => /\.(jks|keystore|p12)$/i.test(path))).toEqual([]);
  });

  it('le .gitignore refuse les keystores', () => {
    const ignored = read('.gitignore').split(/\r?\n/);
    expect(ignored).toEqual(expect.arrayContaining(['*.jks', '*.keystore', '*.p12']));
  });

  it('la CI des pull requests ne lit aucun secret', () => {
    expect(read('.github', 'workflows', 'ci.yml')).not.toMatch(/secrets\./);
  });

  it('le workflow de release ne part que d’un tag, jamais d’une pull request', () => {
    const release = read('.github', 'workflows', 'release.yml');
    expect(release).toMatch(/push:\s*\n\s*tags: \['v\*'\]/);
    expect(release).not.toMatch(/pull_request/);
  });
});
