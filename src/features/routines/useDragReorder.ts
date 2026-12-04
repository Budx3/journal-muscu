import { useEffect, useState, type CSSProperties, type PointerEvent } from 'react';
import { autoScrollSpeed, dropIndex, shiftOf, type ItemBox } from './dragReorder';

/** État affiché pendant un glissement. */
export interface DragView {
  from: number;
  to: number;
  /** Déplacement vertical de la carte glissée depuis son emplacement, en pixels. */
  offset: number;
  /** Hauteur de la carte glissée + écart entre deux cartes. */
  step: number;
}

interface Session {
  pointerId: number;
  from: number;
  to: number;
  /** Position du doigt au départ, en pixels depuis le haut de la page. */
  startY: number;
  /** Dernière position du doigt dans l'écran. */
  clientY: number;
  boxes: ItemBox[];
  /** Hauteur de la carte glissée + écart entre deux cartes. */
  step: number;
  frame: number | undefined;
}

type HandleEvent = PointerEvent<HTMLElement>;

/** Gestionnaires à poser sur chaque poignée, avec `data-index` = position de la carte. */
export interface HandleHandlers {
  onPointerDown: (event: HandleEvent) => void;
  onPointerMove: (event: HandleEvent) => void;
  onPointerUp: (event: HandleEvent) => void;
  onPointerCancel: (event: HandleEvent) => void;
  onLostPointerCapture: (event: HandleEvent) => void;
  onContextMenu: (event: { preventDefault: () => void }) => void;
}

type Drop = (from: number, to: number) => void;

/**
 * Suivi d'un glissement, hors de React : un seul glissement à la fois. Les cartes sont les
 * éléments frères de la carte (`li`) qui contient la poignée.
 */
function createDragController(onView: (view: DragView | undefined) => void) {
  let session: Session | undefined;
  let onDrop: Drop = () => undefined;

  function update() {
    if (!session) return;
    const offset = session.clientY + window.scrollY - session.startY;
    const box = session.boxes[session.from];
    if (!box) return;
    session.to = dropIndex(session.boxes, session.from, box.top + box.height / 2 + offset);
    onView({ from: session.from, to: session.to, offset, step: session.step });
  }

  /** Défilement automatique près des bords, image par image, tant que le doigt y reste. */
  function autoScroll() {
    if (!session) return;
    session.frame = undefined;
    const speed = autoScrollSpeed(session.clientY, window.innerHeight);
    if (speed === 0) return;
    const before = window.scrollY;
    window.scrollBy(0, speed);
    if (window.scrollY === before) return;
    update();
    session.frame = requestAnimationFrame(autoScroll);
  }

  function stop(commit: boolean) {
    const current = session;
    if (!current) return;
    if (current.frame !== undefined) cancelAnimationFrame(current.frame);
    session = undefined;
    onView(undefined);
    if (commit && current.to !== current.from) onDrop(current.from, current.to);
  }

  const isCurrent = (event: HandleEvent) => session?.pointerId === event.pointerId;

  const handlers: HandleHandlers = {
    onPointerDown(event) {
      if (session || (event.pointerType === 'mouse' && event.button !== 0)) return;
      const index = Number(event.currentTarget.dataset.index);
      const card = event.currentTarget.closest('li');
      const items = card?.parentElement ? Array.from(card.parentElement.children) : [];
      const boxes = items.map((item) => {
        const rect = item.getBoundingClientRect();
        return { top: rect.top + window.scrollY, height: rect.height };
      });
      const box = boxes[index];
      if (!box) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const next = boxes[index + 1];
      const previous = boxes[index - 1];
      const gap = next
        ? next.top - (box.top + box.height)
        : previous
          ? box.top - (previous.top + previous.height)
          : 0;
      const step = box.height + Math.max(0, gap);
      session = {
        pointerId: event.pointerId,
        from: index,
        to: index,
        startY: event.clientY + window.scrollY,
        clientY: event.clientY,
        boxes,
        step,
        frame: undefined,
      };
      onView({ from: index, to: index, offset: 0, step });
    },
    onPointerMove(event) {
      if (!session || !isCurrent(event)) return;
      session.clientY = event.clientY;
      update();
      session.frame ??= requestAnimationFrame(autoScroll);
    },
    onPointerUp(event) {
      if (isCurrent(event)) stop(true);
    },
    onPointerCancel(event) {
      if (isCurrent(event)) stop(false);
    },
    onLostPointerCapture(event) {
      if (isCurrent(event)) stop(true);
    },
    // Appui long sur la poignée : pas de menu contextuel.
    onContextMenu(event) {
      event.preventDefault();
    },
  };

  return {
    handlers,
    /** Action appelée au lâcher ; mise à jour à chaque rendu (elle lit le brouillon courant). */
    setOnDrop(drop: Drop) {
      onDrop = drop;
    },
    dispose: () => stop(false),
  };
}

/** Style d'une carte pendant le glissement : la carte glissée suit le doigt, les autres s'écartent. */
function itemStyle(view: DragView | undefined, index: number): CSSProperties | undefined {
  if (!view) return undefined;
  if (index === view.from) {
    return { transform: `translateY(${view.offset}px)`, position: 'relative', zIndex: 10 };
  }
  return {
    transform: `translateY(${shiftOf(index, view.from, view.to, view.step)}px)`,
    transition: 'transform 150ms ease',
  };
}

/**
 * Glisser-déposer vertical d'une liste (US17), au doigt ou à la souris, avec les événements de
 * pointeur du navigateur. Seule la poignée démarre un glissement : elle bloque le défilement natif
 * (`touch-action: none`) et capture le pointeur ; le reste de la carte laisse la page défiler.
 *
 * Chaque carte est un `li` de la liste, dans l'ordre affiché. Chaque poignée reçoit `handlers` et `data-index`. `onMove(from, to)` n'est appelé qu'au lâcher,
 * si la position a changé.
 */
export function useDragReorder(onMove: Drop) {
  const [view, setView] = useState<DragView>();
  const [controller] = useState(() => createDragController(setView));

  useEffect(() => {
    controller.setOnDrop(onMove);
  });
  useEffect(() => controller.dispose, [controller]);

  return {
    view,
    handlers: controller.handlers,
    itemStyle: (index: number) => itemStyle(view, index),
  };
}
