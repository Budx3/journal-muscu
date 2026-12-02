import { render, screen } from '@testing-library/react';
import { StorageStatus } from './StorageStatus';

describe('StorageStatus', () => {
  it('affiche « Stockage protégé » une fois la protection accordée', async () => {
    render(<StorageStatus load={() => Promise.resolve('protege')} />);
    expect(screen.getByRole('status')).toHaveTextContent('Vérification du stockage…');
    expect(await screen.findByText('Stockage protégé')).toBeInTheDocument();
  });

  it('invite à exporter quand le stockage n’est pas garanti', async () => {
    render(<StorageStatus load={() => Promise.resolve('non_garanti')} />);
    expect(
      await screen.findByText('Stockage non garanti : exporte régulièrement'),
    ).toBeInTheDocument();
  });

  it('affiche « non garanti » sans erreur quand le navigateur n’a pas l’API', async () => {
    // jsdom, comme certains navigateurs, n'a pas navigator.storage.persist.
    expect(navigator.storage?.persist).toBeUndefined();
    render(<StorageStatus />);
    expect(
      await screen.findByText('Stockage non garanti : exporte régulièrement'),
    ).toBeInTheDocument();
  });
});
