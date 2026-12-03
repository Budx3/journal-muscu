import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '../../data/db';
import { compressImage, ImageCompressionError } from '../../lib/compressImage';
import { clearDatabase, movementFixture } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { EditMovementPage } from './EditMovementPage';
import { NewMovementPage } from './NewMovementPage';

vi.mock('../../lib/compressImage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/compressImage')>()),
  compressImage: vi.fn(),
}));
const compress = vi.mocked(compressImage);

const COMPRESSED = new Blob([new Uint8Array(150_000)], { type: 'image/webp' });
const photo = (name = 'photo.jpg') =>
  new File([new Uint8Array(4 * 1024 * 1024)], name, { type: 'image/jpeg' });
const fileInput = () => screen.getByLabelText<HTMLInputElement>('Choisir une photo');
const saveButton = () => screen.getByRole('button', { name: 'Enregistrer le mouvement' });

function renderWithToasts(page: React.ReactNode) {
  render(<ToastProvider>{page}</ToastProvider>);
  return userEvent.setup();
}

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  const chip = (group: string, name: string) =>
    within(screen.getByRole('group', { name: group })).getByRole('button', { name });
  await user.type(screen.getByRole('textbox', { name: 'Nom' }), 'Presse à cuisses');
  await user.click(chip('Muscle principal', 'Quadriceps'));
  await user.click(chip('Type', 'Poids libre'));
}

beforeEach(async () => {
  await clearDatabase();
  compress.mockReset();
  compress.mockResolvedValue(COMPRESSED);
});

describe('Photo d’un mouvement (US14)', () => {
  it('Android : le choix accepte toute image, sans imposer l’appareil photo', () => {
    renderWithToasts(<NewMovementPage />);
    expect(fileInput()).toHaveAttribute('type', 'file');
    expect(fileInput()).toHaveAttribute('accept', 'image/*');
    // Avec `capture`, Android ouvrirait directement l'appareil photo, sans la galerie.
    expect(fileInput()).not.toHaveAttribute('capture');
  });

  it('création : la photo compressée est enregistrée avec le mouvement', async () => {
    const user = renderWithToasts(<NewMovementPage />);
    await fillRequired(user);
    await user.upload(fileInput(), photo());

    expect(await screen.findByRole('img', { name: 'Photo du mouvement' })).toBeInTheDocument();
    expect(compress).toHaveBeenCalledTimes(1);
    await user.click(saveButton());

    await waitFor(async () => expect(await db.movements.count()).toBe(1));
    const stored = await db.movements.toCollection().first();
    expect(stored?.image).toBeInstanceOf(Blob);
    expect(stored?.image?.size).toBe(COMPRESSED.size);
    expect(stored?.image?.size).toBeLessThan(300_000);
  });

  it('échec de compression : message clair, mouvement enregistré sans photo', async () => {
    compress.mockRejectedValue(new ImageCompressionError('Photo illisible'));
    const user = renderWithToasts(<NewMovementPage />);
    await fillRequired(user);
    await user.upload(fileInput(), photo('photo.heic'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de traiter cette photo. Le mouvement sera enregistré sans photo.',
    );
    expect(screen.queryByRole('img', { name: 'Photo du mouvement' })).not.toBeInTheDocument();
    await user.click(saveButton());

    await waitFor(async () => expect(await db.movements.count()).toBe(1));
    expect((await db.movements.toCollection().first())?.image).toBeUndefined();
  });

  it('pendant la compression, Enregistrer est bloqué', async () => {
    let finish: (blob: Blob) => void = () => {};
    compress.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const user = renderWithToasts(<NewMovementPage />);
    await fillRequired(user);
    await user.upload(fileInput(), photo());

    expect(screen.getByRole('button', { name: 'Compression de la photo…' })).toBeDisabled();
    expect(saveButton()).toBeDisabled();
    finish(COMPRESSED);
    await waitFor(() => expect(saveButton()).toBeEnabled());
  });

  describe('modification', () => {
    const withPhoto = movementFixture({ image: new Blob(['ancienne'], { type: 'image/webp' }) });

    async function openEdit() {
      await db.movements.add(withPhoto);
      const user = renderWithToasts(<EditMovementPage id={withPhoto.id} />);
      await screen.findByRole('img', { name: 'Photo du mouvement' });
      return user;
    }

    it('remplacer la photo', async () => {
      const user = await openEdit();
      expect(screen.queryByRole('button', { name: '+ Ajouter une photo' })).not.toBeInTheDocument();
      // Le bouton ouvre le choix de fichier ; on fournit le fichier directement au champ.
      await user.upload(fileInput(), photo());
      await waitFor(() => expect(compress).toHaveBeenCalledTimes(1));
      await user.click(saveButton());
      await screen.findByText('Mouvement mis à jour');

      expect(await (await db.movements.get(withPhoto.id))?.image?.arrayBuffer()).toEqual(
        await COMPRESSED.arrayBuffer(),
      );
    });

    it('retirer la photo', async () => {
      const user = await openEdit();
      await user.click(screen.getByRole('button', { name: 'Retirer la photo' }));
      expect(screen.getByRole('button', { name: '+ Ajouter une photo' })).toBeInTheDocument();
      await user.click(saveButton());
      await screen.findByText('Mouvement mis à jour');

      const stored = await db.movements.get(withPhoto.id);
      expect(stored && 'image' in stored).toBe(false);
    });

    it('échec au remplacement : l’ancienne photo est gardée', async () => {
      compress.mockRejectedValue(new ImageCompressionError('Photo illisible'));
      const user = await openEdit();
      await user.upload(fileInput(), photo());

      expect(await screen.findByRole('alert')).toHaveTextContent('L’ancienne photo est conservée.');
      await user.click(saveButton());
      await screen.findByText('Mouvement mis à jour');
      expect(await (await db.movements.get(withPhoto.id))?.image?.text()).toBe('ancienne');
    });
  });
});
