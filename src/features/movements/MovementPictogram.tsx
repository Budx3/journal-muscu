import type { ReactNode } from 'react';
import type { Equipment, Movement, Muscle } from '../../data/schemas';
import { MovementImage } from './MovementImage';

/**
 * Tracés des pictogrammes (US45), repris de l'artboard « Planche des pictogrammes » : un dessin par
 * matériel, en trait, sur une grille de 24, dans le style de src/ui/icons.tsx.
 */
const DRAWINGS: Record<Equipment, ReactNode> = {
  barre: (
    <>
      <path d="M1.5 12h21" />
      <rect x="4" y="6" width="3" height="12" rx="1" />
      <rect x="17" y="6" width="3" height="12" rx="1" />
      <path d="M8.5 9v6M15.5 9v6" />
    </>
  ),
  halteres: (
    <>
      <path d="M8 12h8" />
      <rect x="3" y="8" width="5" height="8" rx="1.5" />
      <rect x="16" y="8" width="5" height="8" rx="1.5" />
    </>
  ),
  kettlebell: (
    <>
      <path d="M8.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5" />
      <circle cx="12" cy="15" r="6" />
    </>
  ),
  // Variante A « tour à câble ».
  poulie: (
    <>
      <path d="M4 21V3h11" />
      <path d="M2 21h5" />
      <circle cx="15" cy="6" r="3" />
      <path d="M18 6v9" />
      <path d="M15.5 15h5v2a2.5 2.5 0 0 1-5 0z" />
    </>
  ),
  machine: (
    <>
      <rect x="3" y="3" width="6" height="18" rx="1" />
      <path d="M3 8h6M3 12h6M3 16h6" />
      <path d="M9 6h8a3 3 0 0 1 3 3v12" />
      <path d="M14 21h7" />
    </>
  ),
  poids_du_corps: (
    <>
      <circle cx="12" cy="4.5" r="2" />
      <path d="M12 7v7" />
      <path d="M6 10l6-1.5 6 1.5" />
      <path d="M8.5 21l3.5-7 3.5 7" />
    </>
  ),
  // Disque.
  autre: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
};

/**
 * Couleur du muscle principal : trait dans la teinte, fond à 20 % de la teinte (variables
 * --jm-muscle-* de src/ui/theme.css). Noms de classes écrits en entier pour que Tailwind les trouve.
 */
const MUSCLE_CLASSES: Record<Muscle, string> = {
  pectoraux: 'bg-muscle-pectoraux/20 text-muscle-pectoraux',
  dos: 'bg-muscle-dos/20 text-muscle-dos',
  epaules: 'bg-muscle-epaules/20 text-muscle-epaules',
  biceps: 'bg-muscle-biceps/20 text-muscle-biceps',
  triceps: 'bg-muscle-triceps/20 text-muscle-triceps',
  quadriceps: 'bg-muscle-quadriceps/20 text-muscle-quadriceps',
  ischios: 'bg-muscle-ischios/20 text-muscle-ischios',
  fessiers: 'bg-muscle-fessiers/20 text-muscle-fessiers',
  mollets: 'bg-muscle-mollets/20 text-muscle-mollets',
  abdos: 'bg-muscle-abdos/20 text-muscle-abdos',
};

interface MovementPictogramProps {
  movement: Pick<Movement, 'equipment' | 'primaryMuscle'>;
  className: string;
}

/**
 * Pictogramme par défaut d'un mouvement sans photo (US45) : le dessin dit le matériel, la couleur
 * le muscle principal. Décoratif : le nom et le muscle sont écrits à côté.
 */
export function MovementPictogram({ movement, className }: MovementPictogramProps) {
  return (
    <span
      aria-hidden="true"
      data-pictogram={movement.equipment}
      data-muscle={movement.primaryMuscle}
      className={`flex items-center justify-center ${MUSCLE_CLASSES[movement.primaryMuscle]} ${className}`}
    >
      <svg
        className="size-[62%]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
      >
        {DRAWINGS[movement.equipment]}
      </svg>
    </span>
  );
}

const THUMBNAIL_CLASSES = 'size-12 shrink-0 rounded-lg';

/** Vignette 48 px des listes (US45) : la photo du mouvement, sinon son pictogramme. */
export function MovementThumbnail({
  movement,
}: {
  movement: Pick<Movement, 'image' | 'equipment' | 'primaryMuscle'>;
}) {
  return (
    <MovementImage
      image={movement.image}
      className={THUMBNAIL_CLASSES}
      fallback={<MovementPictogram movement={movement} className={THUMBNAIL_CLASSES} />}
    />
  );
}
