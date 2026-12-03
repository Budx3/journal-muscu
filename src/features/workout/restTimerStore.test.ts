import { readRestTimer, REST_TIMER_KEY, writeRestTimer } from './restTimerStore';

const timer = { workoutId: '7f9d7c1e-5f0a-4f4e-9b0e-6a3c2d1b0a99', endsAt: 1_796_400_000_000 };

beforeEach(() => localStorage.clear());

describe('Repos enregistré (US28)', () => {
  it('relit l’heure de fin enregistrée', () => {
    writeRestTimer(timer);
    expect(readRestTimer()).toEqual(timer);
  });

  it('effacé : plus rien à relire', () => {
    writeRestTimer(timer);
    writeRestTimer(undefined);
    expect(localStorage.getItem(REST_TIMER_KEY)).toBeNull();
    expect(readRestTimer()).toBeUndefined();
  });

  it('un contenu illisible ou mal formé est ignoré', () => {
    localStorage.setItem(REST_TIMER_KEY, '{pas du json');
    expect(readRestTimer()).toBeUndefined();
    localStorage.setItem(REST_TIMER_KEY, JSON.stringify({ workoutId: 'x', endsAt: 'demain' }));
    expect(readRestTimer()).toBeUndefined();
  });
});
