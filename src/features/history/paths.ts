import { buildPath } from '../../app/router/routes';

/** Détail d'un entraînement passé (US34). */
export const historyDetailPath = (workoutId: string) =>
  buildPath('/historique/:id', { id: workoutId });

/** Édition d'un entraînement passé (US35). */
export const historyEditPath = (workoutId: string) =>
  buildPath('/historique/:id/editer', { id: workoutId });
