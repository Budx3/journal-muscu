import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { clearDatabase } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { NewMovementPage } from './NewMovementPage';

function openPage() {
  render(
    <ToastProvider>
      <NewMovementPage />
    </ToastProvider>,
  );
  return userEvent.setup();
}

const chip = (group: string, name: string) =>
  within(screen.getByRole('group', { name: group })).getByRole('button', { name });
const saveButton = () => screen.getByRole('button', { name: 'Enregistrer le mouvement' });

beforeEach(clearDatabase);

describe('NewMovementPage (US11)', () => {
  it('nom vide : Enregistrer est désactivé, avec la mention', async () => {
    const user = openPage();
    await user.click(chip('Muscle principal', 'Pectoraux'));
    await user.click(chip('Type', 'Poids libre'));
    expect(saveButton()).toBeDisabled();
    expect(screen.getByText('Nom, muscle principal, type et matériel requis')).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'Nom' }), 'Écarté');
    expect(saveButton()).toBeEnabled();
    expect(
      screen.queryByText('Nom, muscle principal, type et matériel requis'),
    ).not.toBeInTheDocument();
  });

  it('le muscle principal n’est plus proposé en secondaire', async () => {
    const user = openPage();
    await user.click(chip('Muscles secondaires', 'Pectoraux'));
    await user.click(chip('Muscle principal', 'Pectoraux'));
    expect(
      within(screen.getByRole('group', { name: 'Muscles secondaires' })).queryByRole('button', {
        name: 'Pectoraux',
      }),
    ).not.toBeInTheDocument();
  });

  it('enregistre les codes et une clé valide, puis confirme par un toast', async () => {
    const user = openPage();
    await user.type(screen.getByRole('textbox', { name: 'Nom' }), 'Écarté à la poulie');
    await user.click(chip('Muscle principal', 'Pectoraux'));
    await user.click(chip('Muscles secondaires', 'Épaules'));
    await user.click(chip('Type', 'Poids libre'));
    await user.type(screen.getByRole('textbox', { name: 'Notes réglage' }), 'Poulie au 5e trou');
    await user.dblClick(saveButton());

    expect(await screen.findByText('Mouvement « Écarté à la poulie » créé')).toBeInTheDocument();
    await waitFor(async () => expect(await db.movements.count()).toBe(1));
    expect(await db.movements.toCollection().first()).toMatchObject({
      key: 'ecarte-a-la-poulie',
      name: 'Écarté à la poulie',
      primaryMuscle: 'pectoraux',
      secondaryMuscles: ['epaules'],
      type: 'poids_libre',
      setupNotes: 'Poulie au 5e trou',
      notes: '',
      archived: false,
    });
  });

  it('« Écarté poulie vis-à-vis » : matériel pré-rempli à Poulie, changé en Machine (US45)', async () => {
    const user = openPage();
    const pressedEquipment = () =>
      within(screen.getByRole('group', { name: 'Matériel' }))
        .queryAllByRole('button', { pressed: true })
        .map((button) => button.textContent);
    expect(pressedEquipment()).toEqual([]);

    await user.type(screen.getByRole('textbox', { name: 'Nom' }), 'Écarté poulie vis-à-vis');
    await user.click(chip('Muscle principal', 'Pectoraux'));
    await user.click(chip('Type', 'Poids libre'));
    expect(pressedEquipment()).toEqual(['Poulie']);

    await user.click(chip('Matériel', 'Machine'));
    expect(pressedEquipment()).toEqual(['Machine']);
    await user.click(saveButton());

    expect(
      await screen.findByText('Mouvement « Écarté poulie vis-à-vis » créé'),
    ).toBeInTheDocument();
    expect(await db.movements.toCollection().first()).toMatchObject({ equipment: 'machine' });
  });
});
