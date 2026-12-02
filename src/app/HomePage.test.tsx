import { render, screen } from '@testing-library/react';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  it('affiche le titre « Entraînement »', () => {
    render(<HomePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Entraînement' })).toBeInTheDocument();
  });
});
