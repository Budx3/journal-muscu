import { goBackFromModal, navigateFromModal, openModalEntry } from './navigation';

/** Attend l'événement popstate qui suit un retour dans l'historique. */
function nextPopState(): Promise<void> {
  return new Promise((resolve) =>
    window.addEventListener('popstate', () => resolve(), { once: true }),
  );
}

const modalDepth = () => (window.history.state as { modale?: number } | null)?.modale ?? 0;

describe('openModalEntry (US20, retour Android)', () => {
  beforeEach(() => {
    window.history.replaceState({ rang: 0 }, '', '#/composants');
  });

  it('ajoute une entrée sans changer l’adresse', () => {
    const length = window.history.length;
    const entry = openModalEntry(() => {});
    expect(window.history.length).toBe(length + 1);
    expect(window.location.hash).toBe('#/composants');
    expect(modalDepth()).toBe(1);
    expect(entry.isTop()).toBe(true);
    entry.release();
  });

  it('le retour ferme la modale et reste sur la page', async () => {
    const onBack = vi.fn();
    openModalEntry(onBack);
    const popped = nextPopState();
    window.history.back();
    await popped;
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(window.location.hash).toBe('#/composants');
    expect(modalDepth()).toBe(0);
  });

  it('fermer par un bouton retire l’entrée de la modale', async () => {
    const onBack = vi.fn();
    const entry = openModalEntry(onBack);
    const popped = nextPopState();
    entry.release();
    await popped;
    expect(modalDepth()).toBe(0);
    expect(onBack).not.toHaveBeenCalled();
  });

  it('modales empilées : le retour ne ferme que celle du dessus', async () => {
    const closeSheet = vi.fn();
    const closeConfirm = vi.fn();
    const sheet = openModalEntry(closeSheet);
    const confirm = openModalEntry(closeConfirm);
    expect(sheet.isTop()).toBe(false);
    expect(confirm.isTop()).toBe(true);

    const popped = nextPopState();
    window.history.back();
    await popped;
    expect(closeConfirm).toHaveBeenCalledTimes(1);
    expect(closeSheet).not.toHaveBeenCalled();
    expect(sheet.isTop()).toBe(true);

    const poppedAgain = nextPopState();
    sheet.release();
    await poppedAgain;
    expect(modalDepth()).toBe(0);
  });

  it('modale refermée puis rouverte aussitôt : elle reprend son entrée', async () => {
    const onBack = vi.fn();
    const first = openModalEntry(() => {});
    first.release();
    const second = openModalEntry(onBack);
    // Laisse passer le retour différé : il a été annulé, la modale reste ouverte.
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(onBack).not.toHaveBeenCalled();
    expect(modalDepth()).toBe(1);
    expect(second.isTop()).toBe(true);
    // Une seule entrée pour la modale : un retour suffit à revenir à la page.
    const popped = nextPopState();
    second.release();
    await popped;
    expect(modalDepth()).toBe(0);
  });
});

describe('navigateFromModal (US15)', () => {
  beforeEach(() => {
    window.history.replaceState({ rang: 0 }, '', '#/composants');
  });

  it('la nouvelle page remplace l’entrée de la modale : un seul retour ramène en arrière', async () => {
    const entry = openModalEntry(() => {});
    const length = window.history.length;
    const replaced = nextPopState();
    navigateFromModal('/routines/r1');
    await replaced;
    entry.release();
    expect(window.location.hash).toBe('#/routines/r1');
    expect(window.history.length).toBe(length);

    const popped = nextPopState();
    window.history.back();
    await popped;
    expect(window.location.hash).toBe('#/composants');
    expect(modalDepth()).toBe(0);
  });
});

describe('goBackFromModal (US16)', () => {
  it('page ouverte directement : retire la modale puis va à la page de repli', async () => {
    window.history.replaceState({ rang: 0 }, '', '#/routines/r1');
    openModalEntry(() => {});
    const popped = nextPopState();
    goBackFromModal('/');
    await popped;
    expect(window.location.hash).toBe('#/');
    expect(modalDepth()).toBe(0);
  });

  it('plusieurs pages, ouvertes directement : retire la modale puis va à la page de repli (US36)', async () => {
    window.history.replaceState({ rang: 0 }, '', '#/historique/w1/editer');
    openModalEntry(() => {});
    const popped = nextPopState();
    goBackFromModal('/historique', 2);
    await popped;
    expect(window.location.hash).toBe('#/historique');
    expect(modalDepth()).toBe(0);
  });

  it('la modale démontée avant la fin du recul ne recule pas une fois de plus (US24)', async () => {
    window.history.replaceState({ rang: 0 }, '', '#/entrainement');
    const entry = openModalEntry(() => {});
    // Navigateur lent : le recul demandé arrive après le minuteur de fermeture de la modale.
    const go = window.history.go.bind(window.history);
    const spy = vi
      .spyOn(window.history, 'go')
      .mockImplementation((delta) => void setTimeout(() => go(delta), 20));
    const popped = nextPopState();

    goBackFromModal('/');
    entry.release(); // l'entraînement supprimé démonte la confirmation encore ouverte
    await popped;
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(spy.mock.calls).toEqual([[-1]]);
    expect(window.location.hash).toBe('#/');
    spy.mockRestore();
  });
});
