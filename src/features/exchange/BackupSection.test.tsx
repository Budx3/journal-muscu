import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { clearDatabase } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { BackupSection } from './BackupSection';
import { captureDownloads } from './testDelivery';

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
});
