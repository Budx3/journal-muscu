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
  equipment: 'barre',
});
const pullUp = movementFixture({
  name: 'Traction',
  key: 'traction',
  primaryMuscle: 'dos',
  secondaryMuscles: ['biceps'],
  type: 'poids_du_corps',
  equipment: 'poids_du_corps',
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
  it('« dos » et le filtre Barre : seuls les mouvements de dos à la barre', async () => {
    const user = await openPicker();
    await user.type(within(dialog()).getByRole('searchbox'), 'dos');
    await user.click(chip('Matériel', 'Barre'));
    expect(proposed()).toEqual(['Rowing barre']);
    expect(within(dialog()).getByText('1 mouvement')).toBeInTheDocument();
  });

  it('les filtres Muscle et Matériel se combinent ; plus de filtre Type (US45)', async () => {
    const user = await openPicker();
    expect(within(dialog()).queryByRole('group', { name: 'Type' })).not.toBeInTheDocument();
    await user.click(chip('Muscle', 'Dos'));
    expect(proposed()).toEqual(['Rowing barre', 'Traction']);
    await user.click(chip('Matériel', 'Poids du corps'));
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

describe('ExercisePicker : matériel et pictogrammes (US45)', () => {
  const dumbbellPress = movementFixture({
    name: 'Développé couché haltères',
    key: 'developpe-couche-halteres',
    equipment: 'halteres',
  });
  const curl = movementFixture({
    name: 'Curl haltères',
    key: 'curl-halteres',
    primaryMuscle: 'biceps',
    secondaryMuscles: [],
    equipment: 'halteres',
  });
  // « Poulie » n'est pas dans le nom : la recherche le trouve par son matériel.
  const fly = movementFixture({
    name: 'Écarté vis-à-vis',
    key: 'ecarte-vis-a-vis',
    secondaryMuscles: [],
    equipment: 'poulie',
  });
  const weightedDips = movementFixture({
    name: 'Dips',
    key: 'dips',
    type: 'leste',
    equipment: 'poids_du_corps',
  });
  const withPhoto = movementFixture({
    name: 'Pec deck',
    key: 'pec-deck',
    equipment: 'machine',
    image: new Blob(['webp'], { type: 'image/webp' }),
  });

  beforeEach(async () => {
    await db.movements.bulkAdd([dumbbellPress, curl, fly, weightedDips, withPhoto]);
  });

  const rowOf = (name: string) =>
    screen.getByRole('button', { name: `Ajouter ${name}` }).closest('li') as HTMLElement;

  it('sans photo : pictogramme du matériel, dans la couleur du muscle principal', async () => {
    await openPicker();
    const pictogram = rowOf('Développé couché haltères').querySelector('[data-pictogram]');
    expect(pictogram).toHaveAttribute('data-pictogram', 'halteres');
    expect(pictogram).toHaveAttribute('data-muscle', 'pectoraux');
    expect(pictogram).toHaveClass('text-muscle-pectoraux', 'bg-muscle-pectoraux/20');
    expect(pictogram).toHaveAttribute('aria-hidden', 'true');
  });

  it('le matériel modifié change le pictogramme dans le sélecteur ouvert', async () => {
    await openPicker();
    await updateMovement(dumbbellPress.id, { equipment: 'machine' });
    await waitFor(() =>
      expect(rowOf('Développé couché haltères').querySelector('[data-pictogram]')).toHaveAttribute(
        'data-pictogram',
        'machine',
      ),
    );
    expect(rowOf('Développé couché haltères')).toHaveTextContent('Pectoraux · Machine');
  });

  it('avec photo : la photo, pas le pictogramme', async () => {
    await openPicker();
    const row = rowOf('Pec deck');
    expect(row.querySelector('img')).toBeInTheDocument();
    expect(row.querySelector('[data-pictogram]')).not.toBeInTheDocument();
  });

  it('sous le nom : « Muscle · Matériel », et le type seulement s’il est lesté ou délesté', async () => {
    await openPicker();
    expect(rowOf('Développé couché haltères')).toHaveTextContent('Pectoraux · Haltères');
    expect(rowOf('Dips')).toHaveTextContent('Pectoraux · Poids du corps · Lesté');
    expect(rowOf('Traction')).not.toHaveTextContent('Poids libre');
  });

  it('nom complet sur deux lignes au plus, jamais coupé en une seule', async () => {
    await openPicker();
    const name = within(rowOf('Développé couché haltères')).getByText('Développé couché haltères');
    expect(name).toHaveClass('line-clamp-2');
    expect(name).not.toHaveClass('truncate');
  });

  it('Matériel Haltères + Muscle Pectoraux : seuls les pectoraux aux haltères ; « Tous » les remontre', async () => {
    const user = await openPicker();
    const all = proposed();
    await user.click(chip('Matériel', 'Haltères'));
    await user.click(chip('Muscle', 'Pectoraux'));
    expect(proposed()).toEqual(['Développé couché haltères']);
    await user.click(chip('Matériel', 'Tous'));
    await user.click(chip('Muscle', 'Tous'));
    expect(proposed()).toEqual(all);
  });

  it('le filtre Matériel propose « Tous » puis les 7 matériels', async () => {
    await openPicker();
    const group = within(dialog()).getByRole('group', { name: 'Matériel' });
    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual([
      'Tous',
      'Barre',
      'Haltères',
      'Kettlebell',
      'Poulie',
      'Machine',
      'Poids du corps',
      'Autre',
    ]);
  });

  it('la recherche trouve aussi le libellé du matériel', async () => {
    const user = await openPicker();
    await user.type(within(dialog()).getByRole('searchbox'), 'poulie');
    expect(proposed()).toEqual(['Écarté vis-à-vis']);
  });

  it('boutons plus étroits, mêmes noms accessibles et cible tactile de 44 px', async () => {
    const user = await openPicker({ initial: [curl] });
    const add = screen.getByRole('button', { name: 'Ajouter Développé couché haltères' });
    const remove = screen.getByRole('button', { name: 'Enlever Curl haltères' });
    for (const button of [add, remove]) {
      expect(button).toHaveClass('min-h-11', 'min-w-21');
      expect(button).not.toHaveClass('min-w-26');
    }
    await user.click(add);
    expect(
      screen.getByRole('button', { name: 'Enlever Développé couché haltères' }),
    ).toBeInTheDocument();
  });
});

describe('ExercisePicker : mode remplacement (US46)', () => {
  const incline = movementFixture({ name: 'Développé incliné', key: 'developpe-incline' });

  function ReplaceHost({ target = 'entrainement' }: { target?: 'entrainement' | 'routine' }) {
    const [open, setOpen] = useState(true);
    const [picked, setPicked] = useState('');
    return (
      <>
        <p data-testid="choix">{picked}</p>
        <ExercisePicker
          open={open}
          onClose={() => setOpen(false)}
          target={target}
          selectedIds={[bench.id, incline.id]}
          replacing={{ movement: bench, onPick: (movement) => setPicked(movement.name) }}
        />
      </>
    );
  }

  async function openReplace(target?: 'entrainement' | 'routine') {
    await db.movements.add(incline);
    render(<ReplaceHost target={target} />);
    await screen.findByRole('list', { name: 'Mouvements proposés' });
    return userEvent.setup();
  }

  const replaceDialog = () => screen.getByRole('dialog', { name: 'Remplacer Développé couché' });
  const rowOf = (name: string) =>
    within(screen.getByRole('list', { name: 'Mouvements proposés' }))
      .getAllByRole('listitem')
      .find((item) => item.querySelector('.font-semibold')?.textContent === name) as HTMLElement;

  it('titre « Remplacer » + nom, lien Annuler, aide ; ni compteur ni « Terminé »', async () => {
    await openReplace();
    const sheet = replaceDialog();
    expect(within(sheet).getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: /^(Terminé|Fermer)/ })).toBeNull();
    expect(
      within(sheet).getByText(
        'Le nouvel exercice prend sa place, son repos et sa note. Ses séries repartent à vide.',
      ),
    ).toBeInTheDocument();
  });

  it('présélectionne le muscle de l’exercice remplacé ; les filtres restent utilisables', async () => {
    const user = await openReplace();
    expect(
      within(within(replaceDialog()).getByRole('group', { name: 'Muscle' })).getByRole('button', {
        name: 'Pectoraux',
      }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(proposed()).not.toContain('Rowing barre');
    await user.click(
      within(within(replaceDialog()).getByRole('group', { name: 'Muscle' })).getByRole('button', {
        name: 'Dos',
      }),
    );
    expect(proposed()).toEqual(['Rowing barre', 'Traction']);
  });

  it('l’exercice actuel et ceux déjà présents sont grisés et ne se choisissent pas', async () => {
    await openReplace();
    expect(within(rowOf('Développé couché')).getByText('Actuel')).toBeInTheDocument();
    expect(within(rowOf('Développé incliné')).getByText('Déjà dans la séance')).toBeInTheDocument();
    expect(rowOf('Développé couché')).toHaveClass('opacity-55');
    expect(screen.queryByRole('button', { name: 'Choisir Développé couché' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Choisir Développé incliné' })).toBeNull();
  });

  it('« Choisir » appelle le choix puis ferme le sélecteur', async () => {
    const user = await openReplace();
    await user.click(
      within(within(replaceDialog()).getByRole('group', { name: 'Muscle' })).getByRole('button', {
        name: 'Dos',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Choisir Rowing barre' }));
    expect(screen.getByTestId('choix')).toHaveTextContent('Rowing barre');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('dans une routine : « Déjà dans la routine » et séries prévues gardées', async () => {
    await openReplace('routine');
    expect(
      within(rowOf('Développé incliné')).getByText('Déjà dans la routine'),
    ).toBeInTheDocument();
    expect(
      within(replaceDialog()).getByText(
        'Le nouvel exercice prend sa place et son repos. Ses séries prévues sont gardées, charge à 0.',
      ),
    ).toBeInTheDocument();
  });
});
