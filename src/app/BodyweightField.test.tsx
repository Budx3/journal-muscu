import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSettings, updateSettings } from '../data/settings';
import { clearDatabase } from '../test/dataFixtures';
import { BodyweightField } from './BodyweightField';

beforeEach(clearDatabase);

async function renderField() {
  const view = render(<BodyweightField />);
  const field = await screen.findByRole('textbox', { name: 'Poids de corps (kg)' });
  return { ...view, field, user: userEvent.setup() };
}

const storedWeight = async () => (await getSettings()).bodyweightKg;

describe('BodyweightField (US42)', () => {
  it('enregistre à la sortie du champ et affiche « Poids enregistré »', async () => {
    const { field, user } = await renderField();
    await user.type(field, '78');
    expect(await storedWeight()).toBeUndefined();
    await user.tab();
    expect(await screen.findByText('✓ Poids enregistré : 78 kg')).toBeInTheDocument();
    expect(await storedWeight()).toBe(78);
  });

  it('accepte la virgule et réaffiche la valeur enregistrée', async () => {
    const { field, user, unmount } = await renderField();
    await user.type(field, '78,5{Enter}');
    expect(await screen.findByText('✓ Poids enregistré : 78,5 kg')).toBeInTheDocument();
    unmount();
    expect((await renderField()).field).toHaveValue('78,5');
  });

  it('sans changement, n’affiche rien', async () => {
    await updateSettings({ bodyweightKg: 78 });
    const { field, user } = await renderField();
    await user.click(field);
    await user.tab();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('refuse une saisie invalide sans rien écrire', async () => {
    await updateSettings({ bodyweightKg: 78 });
    const { field, user } = await renderField();
    await user.clear(field);
    await user.type(field, '-5');
    await user.tab();
    expect(screen.getByText('Saisis un nombre positif, ex. 78,5')).toBeInTheDocument();
    expect(field).toBeInvalid();
    expect(await storedWeight()).toBe(78);
  });

  it('un champ vidé efface le poids, sans message', async () => {
    await updateSettings({ bodyweightKg: 78 });
    const { field, user } = await renderField();
    await user.clear(field);
    await user.tab();
    await waitFor(async () => expect(await getSettings()).not.toHaveProperty('bodyweightKg'));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('enregistre si la page est quittée champ encore actif', async () => {
    const { field, user, unmount } = await renderField();
    await user.type(field, '81');
    unmount();
    await waitFor(async () => expect(await storedWeight()).toBe(81));
  });

  it('enregistre si l’app passe en arrière-plan champ encore actif', async () => {
    const { field, user } = await renderField();
    await user.type(field, '82');
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await act(async () => {
      fireEvent(document, new Event('visibilitychange'));
    });
    visibility.mockRestore();
    await waitFor(async () => expect(await storedWeight()).toBe(82));
  });
});
