import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UpdatePrompt } from './UpdatePrompt';

const sw = vi.hoisted(() => ({
  needRefresh: false,
  native: false,
  register: vi.fn(),
  updateServiceWorker: vi.fn(() => Promise.resolve()),
}));

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => {
    sw.register();
    return {
      needRefresh: [sw.needRefresh, vi.fn()],
      offlineReady: [false, vi.fn()],
      updateServiceWorker: sw.updateServiceWorker,
    };
  },
}));

vi.mock('../platform/native', () => ({ isNativePlatform: () => sw.native }));

const banner = () => screen.queryByRole('status', { name: 'Mise à jour' });

describe('UpdatePrompt', () => {
  beforeEach(() => {
    sw.needRefresh = true;
    sw.native = false;
    sw.register.mockClear();
    sw.updateServiceWorker.mockClear();
  });

  it('enregistre le service worker sur le web (US49)', () => {
    render(<UpdatePrompt onWorkoutScreen={false} />);
    expect(sw.register).toHaveBeenCalled();
  });

  it("n'enregistre aucun service worker dans l'app native, ni bandeau (US49)", () => {
    sw.native = true;
    render(<UpdatePrompt onWorkoutScreen={false} />);
    expect(sw.register).not.toHaveBeenCalled();
    expect(banner()).not.toBeInTheDocument();
  });

  it('affiche le bandeau quand une nouvelle version est prête', () => {
    render(<UpdatePrompt onWorkoutScreen={false} />);
    expect(banner()).toHaveTextContent('Nouvelle version disponible');
  });

  it("n'affiche rien sans nouvelle version", () => {
    sw.needRefresh = false;
    render(<UpdatePrompt onWorkoutScreen={false} />);
    expect(banner()).not.toBeInTheDocument();
  });

  it("n'affiche rien sur l'écran d'un entraînement en cours, puis réapparaît à l'accueil", () => {
    const { rerender } = render(<UpdatePrompt onWorkoutScreen />);
    expect(banner()).not.toBeInTheDocument();
    rerender(<UpdatePrompt onWorkoutScreen={false} />);
    expect(banner()).toBeInTheDocument();
  });

  it('« Mettre à jour » active la nouvelle version et recharge', async () => {
    render(<UpdatePrompt onWorkoutScreen={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }));
    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true);
  });

  it('« Plus tard » masque le bandeau sans mettre à jour', async () => {
    render(<UpdatePrompt onWorkoutScreen={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
    expect(banner()).not.toBeInTheDocument();
    expect(sw.updateServiceWorker).not.toHaveBeenCalled();
  });
});
