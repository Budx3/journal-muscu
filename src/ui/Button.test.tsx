import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, type ButtonVariant } from './Button';

describe('Button', () => {
  it.each<[ButtonVariant, string]>([
    ['principal', 'bg-primary'],
    ['secondaire', 'bg-surface'],
    ['discret', 'bg-transparent'],
    ['danger', 'bg-danger'],
  ])('variante %s : rendu avec la couleur du thème %s', (variant, colorClass) => {
    render(<Button variant={variant}>Valider</Button>);
    const button = screen.getByRole('button', { name: 'Valider' });
    expect(button).toHaveClass(colorClass, 'min-h-11');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('déclenche onClick quand il est actif', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Valider</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('désactivé : ne déclenche rien et est annoncé comme désactivé', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Valider
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Valider' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('prend toute la largeur sur demande', () => {
    render(<Button fullWidth>Valider</Button>);
    expect(screen.getByRole('button')).toHaveClass('w-full');
  });
});
