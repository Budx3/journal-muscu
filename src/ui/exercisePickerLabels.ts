/** Libellé du bouton du bas du sélecteur d'exercice (US20) : « Fermer », puis « Terminé · 2 ajoutés ». */
export function doneLabel(addedCount: number): string {
  if (addedCount <= 0) return 'Fermer';
  return `Terminé · ${addedCount} ajouté${addedCount > 1 ? 's' : ''}`;
}
