import { render, screen } from '@testing-library/react';
import { AppHeader } from './AppHeader';
import { matchRoute } from './router/routes';

function renderHeader(path: string) {
  const match = matchRoute(path);
  if (!match) throw new Error(`route introuvable : ${path}`);
  return render(<AppHeader match={match} />);
}

const backButton = () => screen.queryByRole('button', { name: 'Retour' });
const historyLink = () => screen.queryByRole('link', { name: 'Historique' });
const settingsLink = () => screen.queryByRole('link', { name: 'Réglages' });

describe('AppHeader', () => {
  it("à l'accueil : titre, icônes Historique et Réglages, pas de flèche retour", () => {
    renderHeader('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Entraînement' })).toBeInTheDocument();
    expect(backButton()).not.toBeInTheDocument();
    expect(historyLink()).toHaveAttribute('href', '#/historique');
    expect(settingsLink()).toHaveAttribute('href', '#/reglages');
  });

  it("pendant l'entraînement : flèche retour et icône Réglages, sans Historique", () => {
    renderHeader('/entrainement');
    expect(backButton()).toBeInTheDocument();
    expect(settingsLink()).toBeInTheDocument();
    expect(historyLink()).not.toBeInTheDocument();
  });

  it.each([
    ['/historique', 'Historique'],
    ['/reglages', 'Réglages'],
    ['/reglages/mouvements', 'Mouvements'],
    ['/mouvements/nouveau', 'Nouveau mouvement'],
    ['/routines/r1', 'Modifier la routine'],
  ])('sur la sous-page %s : flèche retour et titre « %s », sans icônes', (path, title) => {
    renderHeader(path);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(backButton()).toBeInTheDocument();
    expect(historyLink()).not.toBeInTheDocument();
    expect(settingsLink()).not.toBeInTheDocument();
  });
});
