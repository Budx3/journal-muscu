import { act, render, screen } from '@testing-library/react';
import { JournalDb } from '../data/db';
import { DatabaseBanner } from './DatabaseBanner';

function database(): JournalDb {
  return new JournalDb(`test-${crypto.randomUUID()}`);
}

describe('DatabaseBanner', () => {
  it('ne montre rien tant que la base va bien', () => {
    const db = database();
    const { container } = render(<DatabaseBanner database={db} />);
    act(() => db.setConnectionStatus('ouverte'));
    expect(container).toBeEmptyDOMElement();
  });

  it('prévient que rien ne sera enregistré si la base ne s’ouvre pas', () => {
    const db = database();
    render(<DatabaseBanner database={db} />);
    act(() => db.setConnectionStatus('echec'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible d’ouvrir tes données : rien ne sera enregistré.',
    );
  });

  it('demande de recharger si une version plus récente a migré la base', () => {
    const db = database();
    render(<DatabaseBanner database={db} />);
    act(() => db.setConnectionStatus('perimee'));
    expect(screen.getByRole('alert')).toHaveTextContent('Une version plus récente');
    expect(screen.getByRole('button', { name: 'Recharger' })).toBeInTheDocument();
  });
});
