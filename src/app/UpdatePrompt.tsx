import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { isNativePlatform } from '../platform/native';
import { UpdateBanner } from '../ui/UpdateBanner';
import { shouldShowUpdateBanner } from './updateBanner';

interface UpdatePromptProps {
  /** Vrai sur l'écran d'un entraînement en cours (branché avec l'entraînement, US22/US24). */
  onWorkoutScreen: boolean;
}

/** Cherche une nouvelle version à chaque retour au premier plan (l'app reste souvent en mémoire). */
function checkForUpdatesOnResume(registration: ServiceWorkerRegistration | undefined) {
  if (!registration) return;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void registration.update();
  });
}

/**
 * Service worker et bandeau de mise à jour, sur le web seulement. Dans l'app Android (US49), aucun
 * service worker n'est enregistré : il servirait d'anciens fichiers après une mise à jour de l'APK,
 * qui apporte lui-même les nouveaux fichiers.
 */
export function UpdatePrompt(props: UpdatePromptProps) {
  if (isNativePlatform()) return null;
  return <WebUpdatePrompt {...props} />;
}

function WebUpdatePrompt({ onWorkoutScreen }: UpdatePromptProps) {
  const {
    needRefresh: [updateAvailable],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registration) => checkForUpdatesOnResume(registration),
  });
  // « Plus tard » est gardé en mémoire seulement : le bandeau revient au prochain lancement.
  const [dismissed, setDismissed] = useState(false);

  if (!shouldShowUpdateBanner({ updateAvailable, dismissed, onWorkoutScreen })) return null;

  return (
    <UpdateBanner
      // Active la nouvelle version puis recharge la page ; les données (IndexedDB) ne sont pas touchées.
      onUpdate={() => void updateServiceWorker(true)}
      onLater={() => setDismissed(true)}
    />
  );
}
