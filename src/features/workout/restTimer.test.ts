import {
  isOver,
  msUntilNextChange,
  remainingSec,
  restLabel,
  shiftRest,
  startRest,
  type RestTimer,
} from './restTimer';

const WORKOUT = '7f9d7c1e-5f0a-4f4e-9b0e-6a3c2d1b0a99';
const T = Date.parse('2026-12-03T18:00:00.000Z');
const s = (seconds: number) => seconds * 1000;

describe('Minuteur de repos : calculs (US28)', () => {
  it('un repos de 2:00 démarré maintenant finit dans 120 s et affiche 120 s', () => {
    const timer = startRest(WORKOUT, 120, T);
    expect(timer).toEqual({ workoutId: WORKOUT, endsAt: T + s(120) });
    expect(remainingSec(timer, T)).toBe(120);
  });

  it('décompte avec l’horloge, arrondi à la seconde au-dessus', () => {
    const timer = startRest(WORKOUT, 120, T);
    expect(remainingSec(timer, T + 1)).toBe(120);
    expect(remainingSec(timer, T + s(1))).toBe(119);
    expect(remainingSec(timer, T + s(119) + 1)).toBe(1);
    expect(remainingSec(timer, T + s(120))).toBe(0);
  });

  it('1:30 restant, puis 60 s en arrière-plan : 0:30 au retour', () => {
    const timer: RestTimer = { workoutId: WORKOUT, endsAt: T + s(90) };
    // Aucune minuterie n'a tourné : seul l'écart d'horloge compte.
    expect(remainingSec(timer, T + s(60))).toBe(30);
  });

  it('jamais négatif, et terminé une fois l’heure de fin atteinte', () => {
    const timer = startRest(WORKOUT, 60, T);
    expect(isOver(timer, T + s(59))).toBe(false);
    expect(isOver(timer, T + s(60))).toBe(true);
    expect(remainingSec(timer, T + s(600))).toBe(0);
  });

  it('+15 s et −15 s déplacent l’heure de fin', () => {
    const timer = startRest(WORKOUT, 120, T);
    expect(shiftRest(timer, 15, T).endsAt).toBe(T + s(135));
    expect(shiftRest(timer, -15, T).endsAt).toBe(T + s(105));
  });

  it('−15 s ne descend pas sous 0 : l’heure de fin s’arrête à maintenant', () => {
    const timer = startRest(WORKOUT, 10, T);
    const shifted = shiftRest(timer, -15, T + s(2));
    expect(shifted.endsAt).toBe(T + s(2));
    expect(remainingSec(shifted, T + s(2))).toBe(0);
  });

  it('prochain changement d’affichage : à la seconde suivante comptée vers la fin', () => {
    const timer = startRest(WORKOUT, 120, T);
    expect(msUntilNextChange(timer, T)).toBe(1000);
    expect(msUntilNextChange(timer, T + 300)).toBe(700);
    expect(msUntilNextChange(timer, T + s(120))).toBe(0);
  });
});

describe('restLabel (US50)', () => {
  it('nomme le mouvement et la série', () => {
    expect(restLabel('Squat', 2)).toBe('Squat · série 2');
  });

  it('sans nom de mouvement, la série seule', () => {
    expect(restLabel('', 1)).toBe('Série 1');
  });
});
