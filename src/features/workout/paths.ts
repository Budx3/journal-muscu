import { buildPath } from '../../app/router/routes';

/** Résumé d'un entraînement terminé (US31). */
export const summaryPath = (workoutId: string) =>
  buildPath('/entrainement/termine/:id', { id: workoutId });

/** Éditeur de routine pré-rempli depuis un entraînement (US21). */
export const routineFromWorkoutPath = (workoutId: string) =>
  buildPath('/routines/depuis-entrainement/:id', { id: workoutId });
