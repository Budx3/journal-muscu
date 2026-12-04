import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { clearDatabase, movementFixture, routineFixture } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { ImportSection } from './ImportSection';

const bench = movementFixture();

const validFile = {
  format: 'journal-muscu',
  version: 1,
  exportedAt: '2026-12-04T10:00:00.000Z',
  movements: [
    {
      key: 'developpe-incline-halteres',
      name: 'Développé incliné haltères',
      primaryMuscle: 'pectoraux',
      secondaryMuscles: ['epaules', 'triceps'],
      type: 'poids_libre',
    },
  ],
  routines: [
    {
      name: 'Push A',
      exercises: [
        {
          movementKey: 'developpe-incline-halteres',
          restSec: 120,
          plannedSets: [{ reps: 10, load: 24 }],
        },
        { movementKey: 'developpe-couche', restSec: 150, plannedSets: [{ reps: 8, load: 60 }] },
      ],
    },
  ],
  workouts: [],
};

const jsonFile = (content: unknown, name = 'routine-push.json') =>
  new File([typeof content === 'string' ? content : JSON.stringify(content)], name, {
    type: 'application/json',
  });

const renderSection = () =>
  render(
    <ToastProvider>
      <ImportSection />
    </ToastProvider>,
  );

async function chooseFile(file: File) {
  const user = userEvent.setup();
  await user.upload(screen.getByLabelText('Fichier JSON à importer'), file);
  return user;
}

beforeEach(async () => {
  await clearDatabase();
  await db.movements.add(bench);
  await db.routines.add(routineFixture(bench.id, { name: 'Push A' }));
});

describe('Réglages › Importer depuis Claude (US40)', () => {
  it('fichier valide : aperçu, et rien n’est écrit avant Importer', async () => {
    renderSection();
    await chooseFile(jsonFile(validFile));

    const preview = await screen.findByRole('region', { name: 'Aperçu de l’import' });
    expect(within(preview).getByText('routine-push.json')).toBeInTheDocument();
    expect(within(preview).getByText('Format journal-muscu v1 · valide')).toBeInTheDocument();
    expect(
      within(preview).getByText('1 mouvement, dont 1 nouveau : Développé incliné haltères'),
    ).toBeInTheDocument();
    expect(within(preview).getByText('1 routine : Push A (2) (2 exercices)')).toBeInTheDocument();
    expect(within(preview).getByText('0 entraînement')).toBeInTheDocument();
    expect(await db.movements.count()).toBe(1);
    expect(await db.routines.count()).toBe(1);
  });

  it('Annuler : rien n’est écrit, retour au choix du fichier', async () => {
    renderSection();
    const user = await chooseFile(jsonFile(validFile));
    await user.click(await screen.findByRole('button', { name: 'Annuler' }));

    expect(screen.getByRole('button', { name: 'Choisir un fichier JSON' })).toBeInTheDocument();
    expect(await db.movements.count()).toBe(1);
    expect(await db.routines.count()).toBe(1);
  });

  it('Importer : écrit tout et affiche le rapport', async () => {
    renderSection();
    const user = await chooseFile(jsonFile(validFile));
    await user.click(await screen.findByRole('button', { name: 'Importer' }));

    expect(
      await screen.findByText(
        'Import réussi : 1 mouvement ajouté, 1 routine ajoutée, 0 entraînement ignoré',
      ),
    ).toHaveAttribute('role', 'status');
    expect(await db.movements.count()).toBe(2);
    const names = (await db.routines.toArray()).map((routine) => routine.name).sort();
    expect(names).toEqual(['Push A', 'Push A (2)']);
  });

  it('muscle « cou » : fichier refusé, l’erreur indique le chemin du champ', async () => {
    renderSection();
    const movement = { ...validFile.movements[0], primaryMuscle: 'cou' };
    await chooseFile(jsonFile({ ...validFile, movements: [movement] }, 'mauvais.json'));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Fichier refusé : mauvais.json');
    expect(alert).toHaveTextContent('movements[0].primaryMuscle');
    expect(screen.queryByRole('button', { name: 'Importer' })).not.toBeInTheDocument();
    expect(await db.movements.count()).toBe(1);
  });

  it('beaucoup d’erreurs : les 5 premières, puis « et N autres »', async () => {
    renderSection();
    const movements = Array.from({ length: 7 }, (_, index) => ({
      ...validFile.movements[0],
      key: `m-${index}`,
      type: 'machine',
    }));
    await chooseFile(jsonFile({ ...validFile, movements, routines: [] }));

    const alert = await screen.findByRole('alert');
    expect(within(alert).getAllByRole('listitem')).toHaveLength(5);
    expect(alert).toHaveTextContent('et 2 autres');
  });

  it('texte qui n’est pas du JSON : message clair', async () => {
    renderSection();
    await chooseFile(jsonFile('Voici ton fichier : {', 'reponse.json'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Fichier illisible : ce n’est pas du JSON',
    );
  });
});
