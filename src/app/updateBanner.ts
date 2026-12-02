export interface UpdateBannerState {
  /** Une nouvelle version est installée et attend d'être activée. */
  updateAvailable: boolean;
  /** L'utilisateur a choisi « Plus tard » depuis le lancement de l'app. */
  dismissed: boolean;
  /** L'utilisateur est sur l'écran d'un entraînement en cours : on ne l'interrompt pas. */
  onWorkoutScreen: boolean;
}

/**
 * Le bandeau s'affiche quand une version est prête, sauf après « Plus tard » (jusqu'au prochain
 * lancement) et jamais sur l'écran d'entraînement : il réapparaît une fois revenu à l'accueil.
 */
export function shouldShowUpdateBanner({
  updateAvailable,
  dismissed,
  onWorkoutScreen,
}: UpdateBannerState): boolean {
  return updateAvailable && !dismissed && !onWorkoutScreen;
}
