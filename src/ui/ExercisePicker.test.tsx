import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { db } from '../data/db';
import { updateMovement } from '../data/movements';
import type { Movement } from '../data/schemas';
import { clearDatabase, movementFixture } from '../test/dataFixtures';
import { ExercisePicker } from './ExercisePicker';

const bench = movementFixture({ name: 'Développé couché', key: 'developpe-couche' });
const row = movementFixture({
  name: 'Rowing barre',
  key: 'rowing-barre',
  primaryMuscle: 'dos',
  secondaryMuscles: ['biceps'],
  type: 'poids_libre',
});
const pullUp = movementFixture({
  name: 'Traction',
  key: 'traction',
  primaryMuscle: 'dos',
  secondaryMuscles: ['biceps'],
  type: 'poids_du_corps',
});
const archived = movementFixture({
  name: 'Pull-over',
  key: 'pull-over',
  primaryMuscle: 'dos',
  secondaryMuscles: [],
  type: 'poids_libre',
  archived: true,
});

/** Cible de test : une liste d'exercices, comme un entraînement en cours. */
function Host({ initial = [], validated = [] }: { initial?: Movement[]; validated?: string[] }) {
  const [open, setOpen] = useState(true);
  const [ids, setIds] = useState(initial.map((movement) => movement.id));
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ouvrir
      </button>
      <p data-testid="cible">{ids.length} exercice(s)</p>
      <ExercisePicker
        open={open}
        onClose={() => setOpen(false)}
        target="entrainement"
        selectedIds={ids}
        onAdd={(movement) => setIds((list) => [...list, movement.id])}
        onRemove={(id) => setIds((list) => list.filter((other) => other !== id))}
        hasValidatedSets={(id) => validated.includes(id)}
      />
    </>
  );
}

async function openPicker(props: Parameters<typeof Host>[0] = {}) {
  render(<Host {...props} />);
  await screen.findByRole('list', { name: 'Mouvements proposés' });
  return userEvent.setup();
}

const dialog = () => screen.getByRole('dialog', { name: 'Ajouter un exercice' });
const proposed = () =>
  within(screen.getByRole('list', { name: 'Mouvements proposés' }))
    .getAllByRole('listitem')
    .map((item) => item.querySelector('.font-semibold')?.textContent);
const chip = (group: string, name: string) =>
  within(within(dialog()).getByRole('group', { name: group })).getByRole('button', { name });
/** Bouton du pied (l'en-tête a aussi son « Fermer ») : le dernier du dialogue. */
const doneButton = () =>
  within(dialog())
    .getAllByRole('button', { name: /^(Terminé|Fermer)/ })
    .at(-1) as HTMLElement;

beforeEach(async () => {
  await clearDatabase();
  await db.movements.bulkAdd([bench, row, pullUp, archived]);
});

describe('ExercisePicker (US20)', () => {
  it('« dos » et le filtre Poids libre : seuls les mouvements de dos en poids libre', async () => {
    const user = await openPicker();
    await user.type(within(dialog()).getByRole('searchbox'), 'dos');
    await user.click(chip('Type', 'Poids libre'));
    expect(proposed()).toEqual(['Rowing barre']);
    expect(within(dialog()).getByText('1 mouvement')).toBeInTheDocument();
  });

  it('les filtres Muscle et Type se combinent', async () => {
    const user = await openPicker();
    await user.click(chip('Muscle', 'Dos'));
    expect(proposed()).toEqual(['Rowing barre', 'Traction']);
    await user.click(chip('Type', 'Poids du corps'));
    expect(proposed()).toEqual(['Traction']);
    await user.click(chip('Muscle', 'Pectoraux'));
    expect(within(dialog()).getByText(/Aucun mouvement ne correspond/)).toBeInTheDocument();
  });

  it('un mouvement désactivé n’apparaît jamais', async () => {
    const user = await openPicker();
    expect(proposed()).not.toContain('Pull-over');
    await user.type(within(dialog()).getByRole('searchbox'), 'pull');
    expect(within(dialog()).getByText(/Aucun mouvement ne correspond/)).toBeInTheDocument();
  });

  it('désactivé puis réactivé : il réapparaît (reporté de US13)', async () => {
    await openPicker();
    await updateMovement(bench.id, { archived: true });
    await waitFor(() => expect(proposed()).not.toContain('Développé couché'));
    await updateMovement(bench.id, { archived: false });
    await waitFor(() => expect(proposed()).toContain('Développé couché'));
  });

  it('ajouter 2 exercices : la modale reste ouverte, « Terminé · 2 ajoutés »', async () => {
    const user = await openPicker();
    expect(doneButton()).toHaveTextContent('Fermer');
    await user.click(screen.getByRole('button', { name: 'Ajouter Rowing barre' }));
    expect(dialog()).toBeInTheDocument();
    expect(doneButton()).toHaveTextContent('Terminé · 1 ajouté');
    await user.click(screen.getByRole('button', { name: 'Ajouter Traction' }));
    expect(dialog()).toBeInTheDocument();
    expect(doneButton()).toHaveTextContent('Terminé · 2 ajoutés');
    expect(screen.getByTestId('cible')).toHaveTextContent('2 exercice(s)');

    await user.click(doneButton());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('un exercice déjà présent affiche « Enlever » (bouton d’accent) ; un appui le retire', async () => {
    const user = await openPicker({ initial: [bench] });
    const remove = screen.getByRole('button', { name: 'Enlever Développé couché' });
    expect(remove).toHaveTextContent('Enlever');
    expect(remove).toHaveClass('bg-accent');
    expect(screen.getByRole('button', { name: 'Ajouter Traction' })).toHaveTextContent('Ajouter');

    await user.click(remove);
    expect(screen.getByRole('button', { name: 'Ajouter Développé couché' })).toBeInTheDocument();
    expect(screen.getByTestId('cible')).toHaveTextContent('0 exercice(s)');
  });

  it('le compteur suit ajouts et retraits', async () => {
    const user = await openPicker();
    await user.click(screen.getByRole('button', { name: 'Ajouter Rowing barre' }));
    await user.click(screen.getByRole('button', { name: 'Ajouter Traction' }));
    await user.click(screen.getByRole('button', { name: 'Enlever Traction' }));
    expect(doneButton()).toHaveTextContent('Terminé · 1 ajouté');
    await user.click(screen.getByRole('button', { name: 'Enlever Rowing barre' }));
    expect(doneButton()).toHaveTextContent('Fermer');
  });

  it('retirer un exercice avec des séries validées demande confirmation', async () => {
    const user = await openPicker({ initial: [bench], validated: [bench.id] });
    await user.click(screen.getByRole('button', { name: 'Enlever Développé couché' }));

    const confirm = screen.getByRole('alertdialog', { name: 'Retirer « Développé couché » ?' });
    expect(confirm).toHaveAccessibleDescription(
      'Ses séries validées seront retirées de l’entraînement.',
    );
    await user.click(within(confirm).getByRole('button', { name: 'Annuler' }));
    expect(screen.getByTestId('cible')).toHaveTextContent('1 exercice(s)');

    await user.click(screen.getByRole('button', { name: 'Enlever Développé couché' }));
    await user.click(screen.getByRole('button', { name: 'Retirer' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('cible')).toHaveTextContent('0 exercice(s)');
    // Le sélecteur reste ouvert.
    expect(dialog()).toBeInTheDocument();
  });

  it('sans série validée, le retrait est immédiat', async () => {
    const user = await openPicker({ initial: [bench] });
    await user.click(screen.getByRole('button', { name: 'Enlever Développé couché' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('cible')).toHaveTextContent('0 exercice(s)');
  });

  it('rouvert : recherche, filtres et compteur repartent de zéro', async () => {
    const user = await openPicker();
    await user.type(within(dialog()).getByRole('searchbox'), 'tract');
    await user.click(screen.getByRole('button', { name: 'Ajouter Traction' }));
    await user.click(doneButton());
    await user.click(screen.getByRole('button', { name: 'Ouvrir' }));

    await screen.findByRole('list', { name: 'Mouvements proposés' });
    expect(within(dialog()).getByRole('searchbox')).toHaveValue('');
    expect(doneButton()).toHaveTextContent('Fermer');
    expect(screen.getByRole('button', { name: 'Enlever Traction' })).toBeInTheDocument();
  });
});
