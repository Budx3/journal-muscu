import { useRef, useState, type ReactNode } from 'react';
import { navigate, navigateFromModal } from '../../app/router/navigation';
import { WorkoutInProgressError } from '../../data/errors';
import { getWorkout } from '../../data/workouts';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { useToast } from '../../ui/toast';

export interface WorkoutLauncher {
  /** Démarre un entraînement avec `start`, puis ouvre son écran. */
  launch: (start: () => Promise<unknown>) => void;
  /** Fenêtre « Un entraînement est déjà en cours », à placer dans la page. */
  dialog: ReactNode;
}

/**
 * Démarrage d'un entraînement depuis l'accueil (US22, US23), avec la règle « un seul en cours »
 * (US24, A5) : si la base refuse, la fenêtre de blocage propose de reprendre celui qui est en cours.
 * Aucun second entraînement n'est créé.
 */
export function useWorkoutLauncher(): WorkoutLauncher {
  const showToast = useToast();
  /** Nom de l'entraînement en cours qui bloque ; `null` : fenêtre fermée. */
  const [blockedBy, setBlockedBy] = useState<string | null>(null);
  /** Un double appui ne lance pas deux démarrages. */
  const starting = useRef(false);

  async function run(start: () => Promise<unknown>) {
    if (starting.current) return;
    starting.current = true;
    try {
      await start();
      navigate('/entrainement');
    } catch (error) {
      if (error instanceof WorkoutInProgressError) {
        const current = await getWorkout(error.inProgressId).catch(() => undefined);
        setBlockedBy(current?.name ?? '');
      } else {
        console.error('Démarrage de l’entraînement impossible', error);
        showToast('Démarrage impossible');
      }
    } finally {
      starting.current = false;
    }
  }

  return {
    launch: (start) => void run(start),
    dialog: (
      <ConfirmDialog
        open={blockedBy !== null}
        title="Un entraînement est déjà en cours"
        message={`« ${blockedBy ?? ''} » n’est pas terminé. Termine-le avant d’en lancer un autre.`}
        confirmLabel="Reprendre"
        cancelLabel="Fermer"
        onConfirm={() => {
          // La fenêtre tient une entrée d'historique : l'entraînement prend sa place.
          navigateFromModal('/entrainement');
          setBlockedBy(null);
        }}
        onCancel={() => setBlockedBy(null)}
      />
    ),
  };
}
