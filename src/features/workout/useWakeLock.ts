import { useEffect } from 'react';

/**
 * Garde l'écran allumé tant que le composant est affiché (US32). Le navigateur relâche le verrou
 * en arrière-plan : il est redemandé au retour au premier plan. Sans l'API, ou si le téléphone
 * refuse (batterie faible), l'écran s'éteint comme d'habitude, sans erreur.
 */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let left = false;
    const release = (sentinel: WakeLockSentinel) => sentinel.release().catch(() => {});
    const held = () => lock !== undefined && !lock.released;

    async function acquire() {
      if (document.visibilityState !== 'visible' || held()) return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        // Arrivé trop tard (écran quitté) ou en double : relâché aussitôt.
        if (left || held()) void release(sentinel);
        else lock = sentinel;
      } catch {
        // Refus du téléphone : nouvel essai au prochain retour au premier plan.
      }
    }

    const onVisibilityChange = () => void acquire();
    document.addEventListener('visibilitychange', onVisibilityChange);
    void acquire();

    return () => {
      left = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (lock) void release(lock);
    };
  }, []);
}
