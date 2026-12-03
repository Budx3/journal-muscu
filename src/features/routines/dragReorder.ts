/**
 * Calculs du glisser-déposer de l'éditeur de routine (US17) : fonctions pures, sans DOM.
 * Les positions sont celles des cartes avant le glissement, en pixels depuis le haut de la page.
 */

export interface ItemBox {
  top: number;
  height: number;
}

/**
 * Position cible de la carte glissée : le nombre d'autres cartes dont le milieu est au-dessus du
 * milieu actuel de la carte glissée.
 */
export function dropIndex(boxes: ItemBox[], from: number, draggedCenter: number): number {
  return boxes.reduce(
    (count, box, index) =>
      index !== from && box.top + box.height / 2 < draggedCenter ? count + 1 : count,
    0,
  );
}

/**
 * Décalage vertical d'une carte pendant le glissement : les cartes entre l'origine et la cible
 * glissent d'un cran pour libérer l'emplacement cible. `step` = hauteur de la carte glissée + écart.
 */
export function shiftOf(index: number, from: number, to: number, step: number): number {
  if (from < to && index > from && index <= to) return -step;
  if (from > to && index >= to && index < from) return step;
  return 0;
}

/** Zone près du bord de l'écran où la page défile seule pendant un glissement. */
export const AUTO_SCROLL_EDGE = 72;
const AUTO_SCROLL_MAX_SPEED = 14;

/**
 * Pixels à faire défiler à cette image : négatif près du haut, positif près du bas, plus vite
 * en approchant du bord ; 0 ailleurs.
 */
export function autoScrollSpeed(pointerY: number, viewportHeight: number): number {
  const fromTop = AUTO_SCROLL_EDGE - pointerY;
  if (fromTop > 0)
    return -Math.ceil(
      (Math.min(fromTop, AUTO_SCROLL_EDGE) / AUTO_SCROLL_EDGE) * AUTO_SCROLL_MAX_SPEED,
    );
  const fromBottom = pointerY - (viewportHeight - AUTO_SCROLL_EDGE);
  if (fromBottom > 0)
    return Math.ceil(
      (Math.min(fromBottom, AUTO_SCROLL_EDGE) / AUTO_SCROLL_EDGE) * AUTO_SCROLL_MAX_SPEED,
    );
  return 0;
}
