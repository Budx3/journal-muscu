import { shouldShowUpdateBanner } from './updateBanner';

describe('shouldShowUpdateBanner', () => {
  const base = { updateAvailable: true, dismissed: false, onWorkoutScreen: false };

  it("s'affiche quand une nouvelle version est disponible", () => {
    expect(shouldShowUpdateBanner(base)).toBe(true);
  });

  it("ne s'affiche pas sans nouvelle version", () => {
    expect(shouldShowUpdateBanner({ ...base, updateAvailable: false })).toBe(false);
  });

  it('reste masqué après « Plus tard »', () => {
    expect(shouldShowUpdateBanner({ ...base, dismissed: true })).toBe(false);
  });

  it("ne s'affiche pas sur l'écran d'un entraînement en cours", () => {
    expect(shouldShowUpdateBanner({ ...base, onWorkoutScreen: true })).toBe(false);
  });

  it("réapparaît en quittant l'écran d'entraînement si la version attend toujours", () => {
    const onWorkout = shouldShowUpdateBanner({ ...base, onWorkoutScreen: true });
    const backHome = shouldShowUpdateBanner({ ...base, onWorkoutScreen: false });
    expect([onWorkout, backHome]).toEqual([false, true]);
  });
});
