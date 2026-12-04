import { buildPath, matchRoute, parentPath, pathFromHash, ROUTES } from './routes';

describe('pathFromHash', () => {
  it.each([
    ['', '/'],
    ['#', '/'],
    ['#/', '/'],
    ['#/reglages/mouvements', '/reglages/mouvements'],
    ['#reglages', '/reglages'],
  ])('« %s » donne « %s »', (hash, path) => {
    expect(pathFromHash(hash)).toBe(path);
  });
});

describe('matchRoute', () => {
  it.each([
    ['/', 'accueil'],
    ['/entrainement', 'entrainement'],
    ['/entrainement/termine/w1', 'entrainement-resume'],
    ['/historique', 'historique'],
    ['/historique/42', 'historique-detail'],
    ['/historique/42/editer', 'historique-editer'],
    ['/reglages', 'reglages'],
    ['/reglages/mouvements', 'reglages-mouvements'],
    ['/mouvements/nouveau', 'mouvement-nouveau'],
    ['/mouvements/abc', 'mouvement-detail'],
    ['/mouvements/abc/editer', 'mouvement-editer'],
    ['/reglages/routines', 'reglages-routines'],
    ['/routines/nouvelle', 'routine-nouvelle'],
    ['/routines/depuis-entrainement/w1', 'routine-depuis-entrainement'],
    ['/routines/r1', 'routine-detail'],
    ['/composants', 'composants'],
  ])('%s correspond à la route %s', (path, id) => {
    expect(matchRoute(path)?.route.id).toBe(id);
  });

  it('couvre les 13 routes de la spécification, celles du lot 12 et la démonstration', () => {
    expect(ROUTES).toHaveLength(16);
  });

  it('extrait et décode les paramètres', () => {
    expect(matchRoute('/mouvements/d%C3%A9velopp%C3%A9')?.params).toEqual({ id: 'développé' });
  });

  it('tolère une barre finale', () => {
    expect(matchRoute('/reglages/')?.route.id).toBe('reglages');
  });

  it.each(['/inconnu', '/reglages/autre', '/historique/1/2/3', '/mouvements/%E0'])(
    'renvoie null pour %s',
    (path) => {
      expect(matchRoute(path)).toBeNull();
    },
  );
});

describe('parentPath', () => {
  const parentOf = (path: string) => {
    const match = matchRoute(path);
    if (!match) throw new Error(`route introuvable : ${path}`);
    return parentPath(match);
  };

  it.each([
    ['/', null],
    ['/entrainement', '/'],
    ['/entrainement/termine/w1', '/'],
    ['/historique', '/'],
    ['/historique/7', '/historique'],
    ['/historique/7/editer', '/historique/7'],
    ['/reglages/mouvements', '/reglages'],
    ['/mouvements/m1', '/reglages/mouvements'],
    ['/mouvements/m1/editer', '/mouvements/m1'],
    ['/routines/r1', '/reglages/routines'],
    ['/routines/depuis-entrainement/w1', '/'],
  ])('la parente de %s est %s', (path, parent) => {
    expect(parentOf(path)).toBe(parent);
  });
});

describe('buildPath', () => {
  it('encode les paramètres', () => {
    expect(buildPath('/mouvements/:id', { id: 'a b' })).toBe('/mouvements/a%20b');
  });
});
