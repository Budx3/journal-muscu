import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Card } from './Card';
import { EmptyState } from './EmptyState';
import { IconButton, IconLink } from './IconButton';
import { ListRow } from './ListRow';

describe('Card', () => {
  it('affiche son contenu sur la surface du thème', () => {
    render(<Card data-testid="carte">Contenu</Card>);
    expect(screen.getByTestId('carte')).toHaveTextContent('Contenu');
    expect(screen.getByTestId('carte')).toHaveClass('bg-surface', 'border-line');
  });
});

describe('ListRow', () => {
  it('en lien : titre, description et chevron', () => {
    render(<ListRow title="Mouvements" description="42 mouvements" href="#/reglages/mouvements" />);
    const link = screen.getByRole('link', { name: /Mouvements/ });
    expect(link).toHaveAttribute('href', '#/reglages/mouvements');
    expect(link).toHaveTextContent('42 mouvements');
    expect(link.querySelector('svg')).not.toBeNull();
    expect(link).toHaveClass('min-h-14');
  });

  it('en bouton : déclenche l’action', async () => {
    const onClick = vi.fn();
    render(<ListRow title="Exporter" onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Exporter' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('EmptyState', () => {
  it('affiche titre, message et action', () => {
    render(
      <EmptyState
        title="Aucune routine"
        message="Crée ta première routine."
        action={<button type="button">Créer</button>}
      />,
    );
    expect(screen.getByText('Aucune routine')).toBeInTheDocument();
    expect(screen.getByText('Crée ta première routine.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Créer' })).toBeInTheDocument();
  });
});

describe('IconButton / IconLink', () => {
  it('portent un libellé accessible et une cible de 44 px', async () => {
    const onClick = vi.fn();
    render(
      <>
        <IconButton label="Retour" onClick={onClick}>
          <svg />
        </IconButton>
        <IconLink label="Réglages" href="#/reglages">
          <svg />
        </IconLink>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Retour' })).toHaveClass('size-11');
    expect(screen.getByRole('link', { name: 'Réglages' })).toHaveClass('size-11');
  });
});
