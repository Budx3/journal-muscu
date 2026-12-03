import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { ConfirmDialog } from './ConfirmDialog';

function SheetDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ouvrir
      </button>
      <BottomSheet open={open} title="Filtres" onClose={() => setOpen(false)}>
        <input aria-label="Recherche" />
      </BottomSheet>
    </>
  );
}

describe('BottomSheet', () => {
  it('fermée : rien n’est affiché', () => {
    render(<BottomSheet open={false} title="Filtres" onClose={() => {}} children="x" />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ouverte : fenêtre modale titrée, qui prend le focus', async () => {
    render(<SheetDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));
    const dialog = screen.getByRole('dialog', { name: 'Filtres' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
  });

  it('Échap ferme et rend le focus au bouton d’ouverture', async () => {
    render(<SheetDemo />);
    const opener = screen.getByRole('button', { name: 'Ouvrir' });
    await userEvent.click(opener);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('le bouton Fermer ferme', async () => {
    render(<SheetDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('la saisie dans la modale garde le focus', async () => {
    render(<SheetDemo />);
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));
    const input = screen.getByRole('textbox', { name: 'Recherche' });
    await userEvent.type(input, 'abc');
    expect(input).toHaveFocus();
    expect(input).toHaveValue('abc');
  });
});

describe('ConfirmDialog', () => {
  const props = {
    open: true,
    title: 'Supprimer ?',
    message: 'Action définitive.',
    confirmLabel: 'Supprimer',
  };

  it('affiche une alerte titrée, focus sur Annuler', () => {
    render(<ConfirmDialog {...props} onConfirm={() => {}} onCancel={() => {}} />);
    const dialog = screen.getByRole('alertdialog', { name: 'Supprimer ?' });
    expect(dialog).toHaveAccessibleDescription('Action définitive.');
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveFocus();
  });

  it('Confirmer et Annuler appellent chacun leur action', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog {...props} onConfirm={onConfirm} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('Échap annule', async () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog {...props} onConfirm={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('en mode danger, le bouton de confirmation est rouge', () => {
    render(<ConfirmDialog {...props} danger onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveClass('bg-danger');
  });

  it('fermée : rien n’est affiché', () => {
    render(<ConfirmDialog {...props} open={false} onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
