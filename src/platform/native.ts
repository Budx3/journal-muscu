import { Capacitor } from '@capacitor/core';

/** Vrai dans l'app Android (WebView Capacitor), faux dans un navigateur (PWA, tests). */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}
