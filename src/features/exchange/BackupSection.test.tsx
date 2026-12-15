import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { updateSettings } from '../../data/settings';
import { clearDatabase, movementFixture, workoutFixture } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { BackupSection } from './BackupSection';
import { captureDownloads } from '../../platform/testFiles';

beforeEach(clearDatabase);

const renderSection = () =>
  render(
    <ToastProvider>
      <BackupSection />
    </ToastProvider>,
  );

describe('Réglages › Sauvegarde (US37)', () => {
  const downloads = captureDownloads();

  it('signale que les photos ne sont pas incluses', async () => {
    renderSection();
    expect(screen.getByText('Les photos ne sont pas incluses')).toBeInTheDocument();
    expect(await screen.findByText('Dernière sauvegarde : jamais')).toBeInTheDocument();
  });

  it('après un export, affiche « Dernière sauvegarde : aujourd’hui »', async () => {
    renderSection();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Exporter tout (JSON)' }));
    expect(await screen.findByText('Dernière sauvegarde : aujourd’hui')).toBeInTheDocument();
    expect(screen.getByText('Fichier exporté')).toBeInTheDocument();
    expect(downloads.names()).toHaveLength(1);
  });

  it('export vieux de 16 jours : carte d’alerte, qui disparaît après un export (US39)', async () => {
    const bench = movementFixture();
    await db.movements.add(bench);
    await db.workouts.add(workoutFixture([bench.id]) as never);
    const old = new Date();
    old.setDate(old.getDate() - 16);
    await updateSettings({ lastExportAt: old.toISOString() });
    renderSection();

    const title = 'Dernière sauvegarde il y a 16 jours';
    expect(await screen.findByText(title)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Exporter tout (JSON)' }));
    expect(await screen.findByText('Dernière sauvegarde : aujourd’hui')).toBeInTheDocument();
    expect(screen.queryByText(title)).not.toBeInTheDocument();
  });
});

describe('Réglages › Sauvegarde dans l’app native (US52)', () => {
  it('la carte d’alerte dit que désinstaller l’app efface les données', async () => {
    const bench = movementFixture();
    await db.movements.add(bench);
    await db.workouts.add(workoutFixture([bench.id]) as never);
    render(
      <ToastProvider>
        <BackupSection native />
      </ToastProvider>,
    );
    expect(
      await screen.findByText(
        'Tes données ne vivent que dans cette app : la désinstaller les efface. Exporte-les régulièrement.',
      ),
    ).toBeInTheDocument();
  });
});
