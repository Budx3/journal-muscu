import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { HomePage } from '../../app/HomePage';
import { clearDatabase } from '../../test/dataFixtures';
import { ToastProvider } from '../../ui/ToastProvider';
import { startFreeWorkout } from './startFreeWorkout';
import { useWakeLock } from './useWakeLock';
import { RestTimerProvider } from './RestTimerProvider';
import { WorkoutPage } from './WorkoutPage';

/** Verrou simulé : `released` passe à vrai à la libération, comme dans le navigateur. */
function fakeSentinel() {
  const sentinel = {
    released: false,
    release: vi.fn(() => {
      sentinel.released = true;
      return Promise.resolve();
    }),
  };
  return sentinel;
}

let locks: ReturnType<typeof fakeSentinel>[];
const request = vi.fn((type: string) => {
  void type;
  const lock = fakeSentinel();
  locks.push(lock);
  return Promise.resolve(lock);
});

const installWakeLock = (value: unknown) =>
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value });

let visibility: DocumentVisibilityState;

beforeEach(async () => {
  await clearDatabase();
  locks = [];
  request.mockClear();
  installWakeLock({ request });
  visibility = 'visible';
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
});
afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'wakeLock');
});

async function changeVisibility(state: DocumentVisibilityState) {
  visibility = state;
  await act(async () => {
    fireEvent(document, new Event('visibilitychange'));
  });
}

const mount = () => act(async () => renderHook(() => useWakeLock()));

describe('useWakeLock (US32)', () => {
  it('demande le verrou d’écran à l’ouverture et le libère en quittant', async () => {
    const { unmount } = await mount();
    expect(request).toHaveBeenCalledExactlyOnceWith('screen');
    expect(locks[0]?.released).toBe(false);
    unmount();
    expect(locks[0]?.release).toHaveBeenCalledOnce();
  });

  it('redemande le verrou au retour au premier plan', async () => {
    await mount();
    // En arrière-plan, le navigateur relâche lui-même le verrou.
    locks[0]!.released = true;
    await changeVisibility('hidden');
    expect(request).toHaveBeenCalledTimes(1);
    await changeVisibility('visible');
    expect(request).toHaveBeenCalledTimes(2);
    expect(locks[1]?.released).toBe(false);
  });

  it('ne cumule pas les verrous tant que le premier tient', async () => {
    await mount();
    await changeVisibility('visible');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('ouvert en arrière-plan, attend le premier plan', async () => {
    visibility = 'hidden';
    await mount();
    expect(request).not.toHaveBeenCalled();
    await changeVisibility('visible');
    expect(request).toHaveBeenCalledOnce();
  });

  it('relâche aussitôt un verrou obtenu après avoir quitté l’écran', async () => {
    const lock = fakeSentinel();
    let grant: (value: typeof lock) => void = () => {};
    installWakeLock({ request: () => new Promise((resolve) => (grant = resolve)) });
    const { unmount } = await mount();
    unmount();
    await act(async () => grant(lock));
    expect(lock.release).toHaveBeenCalledOnce();
  });

  it('ne redemande rien après avoir quitté l’écran', async () => {
    const { unmount } = await mount();
    unmount();
    await changeVisibility('visible');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('sans l’API, aucune erreur', async () => {
    Reflect.deleteProperty(navigator, 'wakeLock');
    const { unmount } = await mount();
    await changeVisibility('visible');
    expect(() => unmount()).not.toThrow();
  });

  it('demande refusée (batterie faible) : aucune erreur, nouvel essai au retour', async () => {
    const refused = vi.fn(() => Promise.reject(new Error('NotAllowedError')));
    installWakeLock({ request: refused });
    const { unmount } = await mount();
    await changeVisibility('visible');
    expect(refused).toHaveBeenCalledTimes(2);
    expect(() => unmount()).not.toThrow();
  });
});

describe('écran allumé selon la page (US32)', () => {
  it('l’écran d’entraînement tient le verrou, et le libère en le quittant', async () => {
    await startFreeWorkout();
    const view = render(
      <ToastProvider>
        <RestTimerProvider>
          <WorkoutPage />
        </RestTimerProvider>
      </ToastProvider>,
    );
    await screen.findByRole('button', { name: '+ Ajouter un exercice' });
    await waitFor(() => expect(locks).toHaveLength(1));
    view.unmount();
    expect(locks[0]?.released).toBe(true);
  });

  it('l’accueil ne demande aucun verrou, même avec un entraînement en cours', async () => {
    await startFreeWorkout();
    render(
      <ToastProvider>
        <HomePage />
      </ToastProvider>,
    );
    await screen.findByRole('button', { name: 'Reprendre' });
    await changeVisibility('visible');
    expect(request).not.toHaveBeenCalled();
  });
});
