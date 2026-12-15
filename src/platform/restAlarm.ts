/**
 * Fonctions de l'appareil liées à l'entraînement (US50) : alarme de fin de repos et écran allumé.
 *
 * Les écrans ne parlent qu'à cette interface, jamais aux API du navigateur. L'app choisit
 * l'implémentation une seule fois (`selectRestAlarm`) : web (PWA) ou native (app Android).
 *
 * La couche plateforme n'est qu'un exécutant : la source de vérité reste l'heure de fin enregistrée
 * par le minuteur (US28). Elle ne stocke rien et peut se tromper (app tuée, rechargée) : `getState`
 * permet à l'app de se recaler au retour au premier plan.
 */
export interface RestAlarmState {
  /** Heure de fin du repos, en millisecondes depuis 1970. */
  endAt: number;
  /** Mouvement et série, pour la future notification (lot C). */
  label: string;
}

export interface RestAlarm {
  /** Implémentation choisie, pour les tests et le débogage. */
  readonly kind: 'web' | 'native';
  /** Un repos commence et se termine à `endAt`. Remplace un repos en cours. */
  start(endAt: number, label: string): void;
  /** Nouvelle heure de fin du repos en cours, après −15 s / +15 s. */
  adjust(newEndAt: number): void;
  /** Plus de repos : Passer, fin du repos constatée, fin de l'entraînement. */
  cancel(): void;
  /** Repos que la plateforme croit en cours, ou `null`. */
  getState(): RestAlarmState | null;
  /**
   * L'app constate la fin du repos au premier plan : signal à l'utilisateur (vibration sur le web).
   * Au lot C, le natif aura déjà sonné à l'heure de fin et pourra l'ignorer.
   */
  ring(): void;
  /** Écran allumé (US32) : `true` à l'ouverture de l'écran d'entraînement, `false` en le quittant. */
  keepAwake(on: boolean): void;
}
