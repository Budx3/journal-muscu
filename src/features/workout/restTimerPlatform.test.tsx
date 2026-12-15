import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ToastProvider } from '../../ui/ToastProvider';
import { writeRestTimer } from './restTimerStore';
import { useRestTimerEngine } from './useRestTimerEngine';

const platform = vi.hoisted(() => {
  let state: { endAt: number; label: string } | null = null;
  return {
    reset: () => (state = null),
    restAlarm: {
      kind: 'web' as const,
      start: vi.fn((endAt: number, label: string) => (state = { endAt, label })),
      adjust: vi.fn((endAt: number) => state && (state = { ...state, endAt })),
      cancel: vi.fn(() => (state = null)),
      getState: vi.fn(() => state),
      ring: vi.fn(),
      keepAwake: vi.fn(),
    },
  };
});
vi.mock('../../platform', () => ({ restAlarm: platform.restAlarm }));

const WORKOUT = '7f9d7c1e-5f0a-4f4e-9b0e-6a3c2d1b0a99';
const NOW = Date.parse('2026-12-03T18:00:00.000Z');
const { restAlarm } = platform;

const wrapper = ({ children }: { children: ReactNode }) => (
  <ToastProvider>{children}</ToastProvider>
);
const renderEngine = () =>
  renderHook(({ id }: { id: string | undefined }) => useRestTimerEngine(id), {
    wrapper,
    initialProps: { id: WORKOUT as string | undefined },
  });

beforeEach(() => {
  localStorage.clear();
  platform.reset();
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

describe('minuteur → couche plateforme (US50)', () => {
  it('transmet start, adjust et cancel avec les bonnes heures de fin', () => {
    const { result } = renderEngine();
    act(() => result.current.start(WORKOUT, 120, 'Squat · série 2'));
    expect(restAlarm.start).toHaveBeenCalledExactlyOnceWith(NOW + 120_000, 'Squat · série 2');

    act(() => result.current.shift(15));
    expect(restAlarm.adjust).toHaveBeenLastCalledWith(NOW + 135_000);
    act(() => result.current.shift(-15));
    expect(restAlarm.adjust).toHaveBeenLastCalledWith(NOW + 120_000);

    act(() => result.current.skip());
    expect(restAlarm.cancel).toHaveBeenCalled();
    expect(restAlarm.getState()).toBeNull();
  });

  it('fin du repos au premier plan : la plateforme sonne puis le repos est annulé', () => {
    const { result } = renderEngine();
    act(() => result.current.start(WORKOUT, 10));
    act(() => vi.advanceTimersByTime(10_000));
    expect(restAlarm.ring).toHaveBeenCalledOnce();
    expect(restAlarm.getState()).toBeNull();
  });

  it('repos retrouvé après un rechargement : la plateforme est recalée sur l’heure de fin', () => {
    writeRestTimer({ workoutId: WORKOUT, endsAt: NOW + 60_000 });
    renderEngine();
    expect(restAlarm.start).toHaveBeenCalledExactlyOnceWith(NOW + 60_000, '');
  });

  it('entraînement terminé pendant un repos : la plateforme est annulée', () => {
    const { result, rerender } = renderEngine();
    act(() => result.current.start(WORKOUT, 120));
    rerender({ id: undefined });
    expect(restAlarm.cancel).toHaveBeenCalled();
    expect(restAlarm.getState()).toBeNull();
  });
});
