import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

vi.mock('./UpdatePrompt', () => ({ UpdatePrompt: () => null }));
vi.mock('./StorageStatus', () => ({
  StorageStatus: () => <p role="status">Stockage protégé</p>,
}));

const title = () => screen.getByRole('heading', { level: 1 });
const expectTitle = (name: string) => waitFor(() => expect(title()).toHaveTextContent(name));

/** Ouvre l'app sur une adresse, comme un lancement ou un rechargement (historique sans rang). */
function openAt(hash: string) {
  window.history.replaceState(null, '', hash);
  return render(<App />);
}

/** Bouton retour Android : recule d'une entrée dans l'historique du navigateur. */
async function androidBack() {
  await act(async () => {
    window.history.back();
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
}

describe('App (navigation, US07)', () => {
  it("va à l'historique par l'icône, et la flèche ramène à l'accueil", async () => {
    const user = userEvent.setup();
    openAt('#/');
    await user.click(screen.getByRole('link', { name: 'Historique' }));
    await expectTitle('Historique');
    await user.click(screen.getByRole('button', { name: 'Retour' }));
    await expectTitle('Entraînement');
    expect(window.location.hash).toBe('#/');
  });

  it('Réglages › Mouvements › une fiche, puis trois retours Android ramènent à l’accueil', async () => {
    const user = userEvent.setup();
    openAt('#/');
    await user.click(screen.getByRole('link', { name: 'Réglages' }));
    await expectTitle('Réglages');
    await user.click(screen.getByRole('link', { name: 'Mouvements' }));
    await expectTitle('Mouvements');
    act(() => {
      window.location.hash = '/mouvements/m1';
    });
    await expectTitle('Mouvement');

    await androidBack();
    await expectTitle('Mouvements');
    await androidBack();
    await expectTitle('Réglages');
    await androidBack();
    await expectTitle('Entraînement');
  });

  it('la flèche fait comme le retour Android quand une page de l’app est derrière', async () => {
    const user = userEvent.setup();
    openAt('#/');
    await user.click(screen.getByRole('link', { name: 'Réglages' }));
    await user.click(screen.getByRole('link', { name: 'Routines' }));
    await expectTitle('Routines');
    const before = window.history.length;
    await user.click(screen.getByRole('button', { name: 'Retour' }));
    await expectTitle('Réglages');
    // Pas d'entrée ajoutée : on a reculé dans la pile.
    expect(window.history.length).toBe(before);
  });

  it('ouverte directement sur une sous-page, la flèche mène à la page parente', async () => {
    const user = userEvent.setup();
    openAt('#/reglages/mouvements');
    expect(title()).toHaveTextContent('Mouvements');
    await user.click(screen.getByRole('button', { name: 'Retour' }));
    await expectTitle('Réglages');
    await user.click(screen.getByRole('button', { name: 'Retour' }));
    await expectTitle('Entraînement');
    expect(window.location.hash).toBe('#/');
  });

  it("une adresse inconnue renvoie à l'accueil", async () => {
    openAt('#/nimporte/quoi');
    await expectTitle('Entraînement');
    expect(window.location.hash).toBe('#/');
  });

  it('les Réglages affichent la section Sauvegarde avec l’état du stockage', () => {
    openAt('#/reglages');
    const section = screen.getByRole('region', { name: 'Sauvegarde' });
    expect(section).toHaveTextContent('Stockage protégé');
  });

  it('la page de démonstration (US08) présente chaque composant partagé', async () => {
    const user = userEvent.setup();
    openAt('#/composants');
    for (const section of [
      'Boutons',
      'Chips',
      'Carte',
      'Champs',
      'Lignes de liste',
      'État vide',
      'Fenêtres et messages',
      'Retour « enregistré »',
    ]) {
      expect(screen.getByRole('region', { name: section })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Désactivé' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Afficher un toast' }));
    expect(screen.getByText('Toast de démonstration')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ouvrir la modale du bas' }));
    expect(screen.getByRole('dialog', { name: 'Modale du bas' })).toBeInTheDocument();
  });
});
