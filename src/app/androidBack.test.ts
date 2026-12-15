import { renderHook } from '@testing-library/react';
import { handleAndroidBack, useAndroidBack } from './androidBack';

const platform = vi.hoisted(() => ({
  handler: undefined as (() => void) | undefined,
  remove: vi.fn(),
  moveAppToBackground: vi.fn(),
}));
vi.mock('../platform/backButton', () => ({
  onBackButton: (handler: () => void) => {
    platform.handler = handler;
    return platform.remove;
  },
  moveAppToBackground: platform.moveAppToBackground,
}));

function show(path: string, state: object) {
  window.history.replaceState(state, '', `#${path}`);
}

beforeEach(() => {
  vi.clearAllMocks();
  platform.handler = undefined;
});
afterEach(() => vi.restoreAllMocks());

describe('retour Android branché sur la navigation (US51)', () => {
  it('écoute le retour tant que l’app est affichée', () => {
    const { unmount } = renderHook(() => useAndroidBack());
    expect(platform.handler).toBe(handleAndroidBack);
    unmount();
    expect(platform.remove).toHaveBeenCalledOnce();
  });

  it('sur l’accueil : arrière-plan, jamais de retour dans l’historique', () => {
    const historyBack = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    show('/', { rang: 0 });
    handleAndroidBack();
    expect(platform.moveAppToBackground).toHaveBeenCalledOnce();
    expect(historyBack).not.toHaveBeenCalled();
  });

  it('modale ouverte : retire son entrée d’historique, ce qui la ferme', () => {
    const historyBack = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    show('/entrainement', { rang: 1, modale: 1 });
    handleAndroidBack();
    expect(historyBack).toHaveBeenCalledOnce();
    expect(platform.moveAppToBackground).not.toHaveBeenCalled();
  });

  it('sous-page ouverte directement (rien derrière) : remplacée par sa parente, sans quitter', () => {
    const historyBack = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    show('/reglages/mouvements', { rang: 0 });
    // Le rang courant est lu par la navigation à l'abonnement : ici 0, rien derrière.
    handleAndroidBack();
    expect(historyBack).not.toHaveBeenCalled();
    expect(window.location.hash).toBe('#/reglages');
    expect(platform.moveAppToBackground).not.toHaveBeenCalled();
  });
});
