import { useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { HistoryIcon, MoreIcon, SwapIcon, TrashIcon } from './icons';

interface ExerciseMenuProps {
  /** Nom de l'exercice : titre de la modale et nom accessible du bouton ⋯. */
  name: string;
  /** Petite ligne au-dessus du nom : « Exercice », « Exercice de la routine ». */
  context: string;
  /** « Supprimer de l'entraînement » ou « Retirer de la routine ». */
  removeLabel: string;
  /** « Voir l'historique » (US47), en tête de liste. */
  onHistory: () => void;
  onReplace: () => void;
  onRemove: () => void;
}

const ACTION =
  'flex min-h-14 w-full cursor-pointer items-center gap-3.5 rounded-lg px-1 text-left text-base font-medium hover:bg-surface-muted';

/**
 * Menu ⋯ d'une carte d'exercice (US46), partagé par l'entraînement en cours et l'éditeur de
 * routine : un bouton de 44 px qui ouvre une modale du bas avec « Voir l'historique » (US47),
 * « Remplacer », « Supprimer » (ou « Retirer ») et « Annuler ». Le menu se ferme avant l'action :
 * elle peut ouvrir sa propre modale.
 */
export function ExerciseMenu({
  name,
  context,
  removeLabel,
  onHistory,
  onReplace,
  onRemove,
}: ExerciseMenuProps) {
  const [open, setOpen] = useState(false);

  function choose(action: () => void) {
    setOpen(false);
    action();
  }

  return (
    <>
      <IconButton label={`Actions pour ${name}`} onClick={() => setOpen(true)}>
        <MoreIcon />
      </IconButton>
      <BottomSheet
        open={open}
        eyebrow={context}
        title={name}
        closeLabel={null}
        onClose={() => setOpen(false)}
        footer={
          <Button variant="secondaire" fullWidth onClick={() => setOpen(false)}>
            Annuler
          </Button>
        }
      >
        <div className="flex flex-col py-1">
          <button type="button" className={ACTION} onClick={() => choose(onHistory)}>
            <HistoryIcon />
            Voir l’historique
          </button>
          <button type="button" className={ACTION} onClick={() => choose(onReplace)}>
            <SwapIcon />
            Remplacer par un autre exercice
          </button>
          <button
            type="button"
            className={`${ACTION} text-danger`}
            onClick={() => choose(onRemove)}
          >
            <TrashIcon />
            {removeLabel}
          </button>
        </div>
      </BottomSheet>
    </>
  );
}
