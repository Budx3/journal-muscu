import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chip } from './Chip';

describe('Chip', () => {
  it('annonce son état on/off et le bascule', async () => {
    const onToggle = vi.fn();
    const { rerender } = render(<Chip label="Dos" selected={false} onToggle={onToggle} />);
    const chip = screen.getByRole('button', { name: 'Dos' });
    expect(chip).toHaveAttribute('aria-pressed', 'false');
    expect(chip).toHaveClass('bg-surface');

    await userEvent.click(chip);
    expect(onToggle).toHaveBeenCalledWith(true);

    rerender(<Chip label="Dos" selected onToggle={onToggle} />);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(chip).toHaveClass('bg-primary');
    await userEvent.click(chip);
    expect(onToggle).toHaveBeenLastCalledWith(false);
  });

  it('désactivé : ne bascule pas', async () => {
    const onToggle = vi.fn();
    render(<Chip label="Dos" selected={false} onToggle={onToggle} disabled />);
    await userEvent.click(screen.getByRole('button', { name: 'Dos' }));
    expect(screen.getByRole('button', { name: 'Dos' })).toBeDisabled();
    expect(onToggle).not.toHaveBeenCalled();
  });
});
