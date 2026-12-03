import { render, screen } from '@testing-library/react';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  it('affiche un contenu provisoire sans titre (le titre est dans l’en-tête)', () => {
    render(<HomePage />);
    expect(screen.getByRole('main')).toHaveTextContent('Tes routines apparaîtront ici.');
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
