import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { NumberField } from './NumberField';
import { TextField } from './TextField';

function ControlledText() {
  const [value, setValue] = useState('');
  return <TextField label="Nom" value={value} onChange={setValue} hint="Ex. : Squat" />;
}

describe('TextField', () => {
  it('relie le libellé et l’aide au champ, et transmet la saisie', async () => {
    render(<ControlledText />);
    const input = screen.getByRole('textbox', { name: 'Nom' });
    expect(input).toHaveAccessibleDescription('Ex. : Squat');
    await userEvent.type(input, 'Squat');
    expect(input).toHaveValue('Squat');
  });

  it('annonce une erreur', () => {
    render(<TextField label="Nom" value="" onChange={() => {}} error="Obligatoire" />);
    const input = screen.getByRole('textbox', { name: 'Nom' });
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Obligatoire');
  });

  it('désactivé', () => {
    render(<TextField label="Nom" value="x" onChange={() => {}} disabled />);
    expect(screen.getByRole('textbox', { name: 'Nom' })).toBeDisabled();
  });
});

describe('NumberField', () => {
  it('ouvre un clavier décimal, garde la virgule et affiche l’unité', async () => {
    const onChange = vi.fn();
    render(<NumberField label="Charge" value="" onChange={onChange} suffix="kg" />);
    const input = screen.getByRole('textbox', { name: 'Charge' });
    expect(input).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByText('kg')).toBeInTheDocument();
    await userEvent.type(input, ',');
    expect(onChange).toHaveBeenCalledWith(',');
  });

  it('mode entier', () => {
    render(<NumberField label="Répétitions" value="8" onChange={() => {}} mode="numeric" />);
    expect(screen.getByRole('textbox', { name: 'Répétitions' })).toHaveAttribute(
      'inputmode',
      'numeric',
    );
  });
});
