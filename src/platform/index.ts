import type { SaveFile } from './files';
import { saveFileNative } from './nativeFiles';
import { isNativePlatform } from './native';
import { createNativeRestAlarm } from './nativeRestAlarm';
import type { RestAlarm } from './restAlarm';
import { saveFileWeb } from './webFiles';
import { createWebRestAlarm } from './webRestAlarm';

export type { RestAlarm, RestAlarmState } from './restAlarm';
export type { Delivery, SaveFile } from './files';
export { isNativePlatform } from './native';

/** Choisit l'implémentation selon la plateforme : native dans l'app Android, web sinon. */
export function selectRestAlarm(native: boolean): RestAlarm {
  const web = createWebRestAlarm();
  return native ? createNativeRestAlarm(web) : web;
}

/** Point d'entrée unique de l'app (US50), choisi une fois au démarrage. */
export const restAlarm: RestAlarm = selectRestAlarm(isNativePlatform());

/** Enregistrement des fichiers exportés (US52) : Documents et partage natif, ou web. */
export function selectSaveFile(native: boolean): SaveFile {
  return native ? saveFileNative : saveFileWeb;
}

export const saveFile: SaveFile = selectSaveFile(isNativePlatform());
