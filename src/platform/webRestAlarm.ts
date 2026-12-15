import type { RestAlarm, RestAlarmState } from './restAlarm';

/** Vibration de fin de repos : deux impulsions. */
export const REST_END_VIBRATION = [300, 150, 300];

interface WakeLockSession {
  /** L'écran a été quitté : un verrou obtenu après coup est relâché aussitôt. */
  left: boolean;
  lock?: WakeLockSentinel;
  stop: () => void;
}

/**
 * Écran allumé par l'API Wake Lock du navigateur (US32). Elle marche aussi dans la WebView Android
 * (spike T5). Le navigateur relâche le verrou en arrière-plan : il est redemandé au retour au
 * premier plan. Sans l'API, ou si le téléphone refuse (batterie faible), l'écran s'éteint comme
 * d'habitude, sans erreur.
 */
function createWakeLock() {
  /** Demandeurs actifs : le verrou tient tant qu'il en reste un. */
  let holders = 0;
  /** Session en cours : une nouvelle à chaque passage de 0 à 1 demandeur. */
  let session: WakeLockSession | undefined;

  function begin() {
    if (!('wakeLock' in navigator)) return;
    const current: WakeLockSession = { left: false, stop: () => {} };
    const release = (sentinel: WakeLockSentinel) => sentinel.release().catch(() => {});
    const held = () => current.lock !== undefined && !current.lock.released;

    async function acquire() {
      if (document.visibilityState !== 'visible' || held()) return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        // Arrivé trop tard (écran quitté) ou en double : relâché aussitôt.
        if (current.left || held()) void release(sentinel);
        else current.lock = sentinel;
      } catch {
        // Refus du téléphone : nouvel essai au prochain retour au premier plan.
      }
    }

    const onVisibilityChange = () => void acquire();
    document.addEventListener('visibilitychange', onVisibilityChange);
    current.stop = () => {
      current.left = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (current.lock) void release(current.lock);
    };
    session = current;
    void acquire();
  }

  return (on: boolean) => {
    if (on) {
      holders += 1;
      if (holders === 1) begin();
      return;
    }
    if (holders === 0) return;
    holders -= 1;
    if (holders === 0) {
      session?.stop();
      session = undefined;
    }
  };
}

/**
 * Implémentation navigateur (PWA, et pour l'instant l'app native) : le comportement d'avant US50.
 * Sans code natif, rien ne peut sonner app fermée ou JavaScript gelé : seule la fin constatée au
 * premier plan fait vibrer (`ring`). Le repos est simplement retenu en mémoire pour `getState`.
 */
export function createWebRestAlarm(): RestAlarm {
  let state: RestAlarmState | null = null;
  const keepAwake = createWakeLock();

  return {
    kind: 'web',
    start: (endAt, label) => {
      state = { endAt, label };
    },
    adjust: (newEndAt) => {
      if (state) state = { ...state, endAt: newEndAt };
    },
    cancel: () => {
      state = null;
    },
    getState: () => state,
    ring: () => {
      try {
        if ('vibrate' in navigator) navigator.vibrate(REST_END_VIBRATION);
      } catch {
        // Vibration refusée par le navigateur : le toast suffit.
      }
    },
    keepAwake,
  };
}
