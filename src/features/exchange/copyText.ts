/**
 * Copie un texte dans le presse-papiers (US41).
 *
 * navigator.clipboard n'existe que sur une page sécurisée (HTTPS ou localhost). En HTTP sur le
 * réseau local (test depuis le téléphone), il est absent : on se replie sur l'ancienne méthode,
 * sélection d'une zone de texte cachée puis commande « copier », qui marche partout. Lève une erreur
 * si aucune des deux ne réussit.
 */
export async function copyText(text: string): Promise<void> {
  if (typeof navigator.clipboard?.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Refusée (permission, page en arrière-plan) : on tente la méthode de secours.
    }
  }
  if (!copyWithSelection(text)) throw new Error('Copie impossible');
}

function copyWithSelection(text: string): boolean {
  const previousFocus = document.activeElement;
  const area = document.createElement('textarea');
  area.value = text;
  // Lecture seule : pas de clavier qui s'ouvre sur le téléphone. Hors de la vue, mais sélectionnable.
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '0';
  area.style.left = '0';
  area.style.opacity = '0';
  document.body.append(area);
  try {
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    return typeof document.execCommand === 'function' && document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }
}
