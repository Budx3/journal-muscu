import { useEffect } from 'react';
import { restAlarm } from '../../platform';

/**
 * Garde l'écran allumé tant que le composant est affiché (US32), via la couche plateforme (US50) :
 * verrou redemandé au retour au premier plan, sans erreur si l'appareil refuse.
 */
export function useWakeLock() {
  useEffect(() => {
    restAlarm.keepAwake(true);
    return () => restAlarm.keepAwake(false);
  }, []);
}
