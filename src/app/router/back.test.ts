import { decideBack } from './back';

const back = (path: string, modalDepth = 0) => decideBack({ path, modalDepth });

describe('retour Android : que faire selon l’écran (US51)', () => {
  it('depuis une sous-page de Réglages, remonte d’un cran à chaque appui jusqu’à l’accueil', () => {
    expect(back('/mouvements/abc/editer')).toEqual({
      kind: 'page-precedente',
      parent: '/mouvements/abc',
    });
    expect(back('/mouvements/abc')).toEqual({
      kind: 'page-precedente',
      parent: '/reglages/mouvements',
    });
    expect(back('/reglages/mouvements')).toEqual({ kind: 'page-precedente', parent: '/reglages' });
    expect(back('/reglages')).toEqual({ kind: 'page-precedente', parent: '/' });
  });

  it('avec une modale ouverte (sélecteur d’exercice), la ferme sans quitter l’entraînement', () => {
    expect(back('/entrainement', 1)).toEqual({ kind: 'fermer-modale' });
    expect(back('/entrainement', 2)).toEqual({ kind: 'fermer-modale' });
  });

  it('depuis l’entraînement en cours, revient à l’accueil', () => {
    expect(back('/entrainement')).toEqual({ kind: 'page-precedente', parent: '/' });
  });

  it('sur l’accueil, met l’app en arrière-plan sans la fermer', () => {
    expect(back('/')).toEqual({ kind: 'arriere-plan' });
  });

  it('sur l’accueil avec un menu ouvert, ferme d’abord le menu', () => {
    expect(back('/', 1)).toEqual({ kind: 'fermer-modale' });
  });

  it('depuis le résumé « Bravo » ou l’historique, revient vers l’accueil', () => {
    expect(back('/entrainement/termine/abc')).toEqual({ kind: 'page-precedente', parent: '/' });
    expect(back('/historique')).toEqual({ kind: 'page-precedente', parent: '/' });
    expect(back('/historique/abc')).toEqual({ kind: 'page-precedente', parent: '/historique' });
  });

  it('sur une adresse inconnue, mène à l’accueil', () => {
    expect(back('/inconnue')).toEqual({ kind: 'page-precedente', parent: '/' });
  });
});
