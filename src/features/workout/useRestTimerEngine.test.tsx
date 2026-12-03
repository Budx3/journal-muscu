import { act, fireEvent, render, screen } from '@testing-library/react';
import { ToastProvider } from '../../ui/ToastProvider';
import { RestBanner } from './RestBanner';
import { readRestTimer, writeRestTimer } from './restTimerStore';
import { REST_END_MESSAGE, REST_END_VIBRATION, useRestTimerEngine } from './useRestTimerEngine';

const WORKOUT = '7f9d7c1e-5f0a-4f4e-9b0e-6a3c2d1b0a99';
const OTHER_WORKOUT = '0b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d';
const NOW = Date.parse('2026-12-03T18:00:00.000Z');
const vibrate = vi.fn();

/** Écran minimal : le bandeau et des boutons qui valident une série avec un repos donné. */
function Harness() {
  const rest = useRestTimerEngine(WORKOUT);
  return (
    <>
      {rest.remaining !== undefined && (
        <RestBanner remaining={rest.remaining} onShift={rest.shift} onSkip={rest.skip} />
      )}
      <button type="button" onClick={() => rest.start(WORKOUT, 120)}>
        Valider (2:00)
      </button>
      <button type="button" onClick={() => rest.start(WORKOUT, 90)}>
        Valider (1:30)
      </button>
      <button type="button" onClick={() => rest.start(WORKOUT, 10)}>
        Valider (0:10)
      </button>
    </>
  );
}

const renderHarness = () =>
  render(
    <ToastProvider>
      <Harness />
    </ToastProvider>,
  );

const timer = () => screen.queryByRole('timer', { name: 'Temps de repos restant' });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const pass = (milliseconds: number) => act(() => vi.advanceTimersByTime(milliseconds));

/** Arrière-plan ou écran verrouillé : les minuteries sont gelées, l'horloge avance. */
function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

function lockFor(milliseconds: number) {
  setVisibility('hidden');
  vi.setSystemTime(Date.now() + milliseconds);
  setVisibility('visible');
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vibrate.mockReset();
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
});
afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
});

describe('Minuteur de repos (US28)', () => {
  it('repos de 2:00 : le bandeau affiche 2:00 et décompte', () => {
    renderHarness();
    expect(timer()).toBeNull();
    click('Valider (2:00)');
    expect(timer()).toHaveTextContent('2:00');
    pass(1000);
    expect(timer()).toHaveTextContent('1:59');
    pass(60_000);
    expect(timer()).toHaveTextContent('0:59');
  });

  it('1:30 restant, écran verrouillé 60 s : 0:30 au retour', () => {
    renderHarness();
    click('Valider (1:30)');
    lockFor(60_000);
    expect(timer()).toHaveTextContent('0:30');
  });

  it('fin atteinte au premier plan : vibration et toast « Fin du repos »', () => {
    renderHarness();
    click('Valider (1:30)');
    pass(89_000);
    expect(timer()).toHaveTextContent('0:01');
    expect(vibrate).not.toHaveBeenCalled();
    pass(1000);
    expect(timer()).toBeNull();
    expect(vibrate).toHaveBeenCalledWith(REST_END_VIBRATION);
    expect(screen.getByRole('status')).toHaveTextContent(REST_END_MESSAGE);
    expect(readRestTimer()).toBeUndefined();
  });

  it('fin passée en arrière-plan : bandeau retiré et toast au retour, sans vibration', () => {
    renderHarness();
    click('Valider (1:30)');
    lockFor(5 * 60_000);
    expect(timer()).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(REST_END_MESSAGE);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('+15 s et −15 s modifient l’heure de fin', () => {
    renderHarness();
    click('Valider (2:00)');
    click('Ajouter 15 secondes');
    expect(timer()).toHaveTextContent('2:15');
    expect(readRestTimer()?.endsAt).toBe(NOW + 135_000);
    click('Retirer 15 secondes');
    click('Retirer 15 secondes');
    expect(timer()).toHaveTextContent('1:45');
    expect(readRestTimer()?.endsAt).toBe(NOW + 105_000);
  });

  it('−15 s ne descend pas sous 0 : le repos se termine', () => {
    renderHarness();
    click('Valider (0:10)');
    click('Retirer 15 secondes');
    expect(timer()).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(REST_END_MESSAGE);
  });

  it('Passer fait disparaître le bandeau, sans toast ni vibration', () => {
    renderHarness();
    click('Valider (2:00)');
    click('Passer');
    expect(timer()).toBeNull();
    expect(readRestTimer()).toBeUndefined();
    pass(200_000);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('valider une autre série relance le repos complet', () => {
    renderHarness();
    click('Valider (2:00)');
    pass(50_000);
    expect(timer()).toHaveTextContent('1:10');
    click('Valider (2:00)');
    expect(timer()).toHaveTextContent('2:00');
  });

  it('après un rechargement, reprend au bon temps restant', () => {
    const first = renderHarness();
    click('Valider (2:00)');
    pass(30_000);
    first.unmount();
    vi.setSystemTime(Date.now() + 20_000);
    renderHarness();
    expect(timer()).toHaveTextContent('1:10');
  });

  it('rechargement après la fin : toast seul, sans bandeau ni vibration', () => {
    writeRestTimer({ workoutId: WORKOUT, endsAt: NOW - 30_000 });
    renderHarness();
    expect(timer()).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(REST_END_MESSAGE);
    expect(vibrate).not.toHaveBeenCalled();
  });

  it('un repos resté d’un autre entraînement est ignoré', () => {
    writeRestTimer({ workoutId: OTHER_WORKOUT, endsAt: NOW + 60_000 });
    renderHarness();
    expect(timer()).toBeNull();
    pass(120_000);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
