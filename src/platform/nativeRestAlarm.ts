import type { RestAlarm } from './restAlarm';

/**
 * Implémentation de l'app Android. Pour l'instant elle délègue tout au web (la WebView sait vibrer
 * et garder l'écran allumé au premier plan). Le lot C la remplira : notification compte à rebours,
 * alarme exacte à l'heure de fin, bip et vibration joués par le natif, actions −15 s / +15 s / Passer.
 */
export function createNativeRestAlarm(web: RestAlarm): RestAlarm {
  return {
    kind: 'native',
    start: (endAt, label) => web.start(endAt, label),
    adjust: (newEndAt) => web.adjust(newEndAt),
    cancel: () => web.cancel(),
    getState: () => web.getState(),
    ring: () => web.ring(),
    keepAwake: (on) => web.keepAwake(on),
  };
}
