import { useState } from 'react';
import { listMovements } from '../data/movements';
import { MOVEMENT_TYPES, type Movement } from '../data/schemas';
import { useLiveQuery } from '../data/useLiveQuery';
import { filterMovements, type MovementTypeFilter } from '../features/movements/filterMovements';
import { MUSCLE_GROUPS, type MuscleGroupId } from '../features/movements/groups';
import { MOVEMENT_TYPE_LABELS, MUSCLE_LABELS } from '../features/movements/labels';
import { MovementImage } from '../features/movements/MovementImage';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Chip } from './Chip';
import { ConfirmDialog } from './ConfirmDialog';
import { doneLabel } from './exercisePickerLabels';
import { TextField } from './TextField';

/** Où vont les exercices choisis : entraînement en cours (US22), routine (US16), historique (US35). */
export type PickerTarget = 'entrainement' | 'routine' | 'historique';

const TARGET_LABELS: Record<PickerTarget, string> = {
  entrainement: 'de l’entraînement',
  routine: 'de la routine',
  historique: 'de l’entraînement passé',
};

const TYPE_FILTERS: readonly { id: MovementTypeFilter; label: string }[] = [
  { id: 'tous', label: 'Tous' },
  ...MOVEMENT_TYPES.map((type) => ({ id: type, label: MOVEMENT_TYPE_LABELS[type] })),
];

/** Seuls les mouvements actifs se choisissent : un mouvement désactivé n'apparaît jamais (A1). */
const activeMovements = () => listMovements({ includeArchived: false });

export interface ExercisePickerProps {
  open: boolean;
  onClose: () => void;
  target: PickerTarget;
  /** Mouvements déjà présents dans la cible : ils affichent « Enlever ». */
  selectedIds: readonly string[];
  onAdd: (movement: Movement) => void;
  onRemove: (movementId: string) => void;
  /** Vrai si l'exercice a des séries validées : le retirer demande confirmation. */
  hasValidatedSets?: (movementId: string) => boolean;
}

/**
 * Sélecteur d'exercice partagé (US20) : modale du bas pour chercher, filtrer et ajouter plusieurs
 * exercices d'affilée. Elle reste ouverte après chaque ajout ; le compteur du bas suit ajouts et
 * retraits. La cible (entraînement, routine, historique) fournit la liste et les fonctions
 * d'ajout et de retrait ; le sélecteur n'écrit rien lui-même.
 */
export function ExercisePicker(props: ExercisePickerProps) {
  // Monté à chaque ouverture : recherche, filtres et compteur repartent de zéro.
  return props.open ? <PickerSheet {...props} /> : null;
}

function PickerSheet({
  onClose,
  target,
  selectedIds,
  onAdd,
  onRemove,
  hasValidatedSets = () => false,
}: ExercisePickerProps) {
  const [search, setSearch] = useState('');
  const [groupId, setGroupId] = useState<MuscleGroupId>('tous');
  const [type, setType] = useState<MovementTypeFilter>('tous');
  const [addedCount, setAddedCount] = useState(0);
  const [pendingRemoval, setPendingRemoval] = useState<Movement | null>(null);
  const movements = useLiveQuery(activeMovements);
  const visible = movements && filterMovements(movements.value, search, groupId, type);
  const selected = new Set(selectedIds);

  function add(movement: Movement) {
    onAdd(movement);
    setAddedCount((count) => count + 1);
  }

  function remove(movementId: string) {
    onRemove(movementId);
    setAddedCount((count) => Math.max(0, count - 1));
  }

  function askRemove(movement: Movement) {
    if (hasValidatedSets(movement.id)) setPendingRemoval(movement);
    else remove(movement.id);
  }

  return (
    <>
      <BottomSheet
        open
        tall
        title="Ajouter un exercice"
        onClose={onClose}
        footer={
          <Button fullWidth onClick={onClose}>
            {doneLabel(addedCount)}
          </Button>
        }
      >
        <div className="flex flex-col gap-3 pt-2">
          <TextField
            label="Rechercher un mouvement"
            type="search"
            value={search}
            onChange={setSearch}
            placeholder="Ex. développé, dos"
            autoComplete="off"
          />
          <FilterChips
            title="Muscle"
            options={MUSCLE_GROUPS}
            value={groupId}
            onChange={setGroupId}
          />
          <FilterChips title="Type" options={TYPE_FILTERS} value={type} onChange={setType} />
          {visible && (
            <p className="text-sm text-ink-muted" aria-live="polite">
              {visible.length} mouvement{visible.length > 1 ? 's' : ''}
            </p>
          )}
          {visible && visible.length === 0 && (
            <p className="rounded-xl border border-line p-4 text-ink-muted">
              Aucun mouvement ne correspond. Modifie la recherche ou les filtres.
            </p>
          )}
          {visible && visible.length > 0 && (
            <ul aria-label="Mouvements proposés" className="flex flex-col gap-2">
              {visible.map((movement) => (
                <PickerRow
                  key={movement.id}
                  movement={movement}
                  added={selected.has(movement.id)}
                  onAdd={() => add(movement)}
                  onRemove={() => askRemove(movement)}
                />
              ))}
            </ul>
          )}
        </div>
      </BottomSheet>
      <ConfirmDialog
        open={pendingRemoval !== null}
        title={`Retirer « ${pendingRemoval?.name ?? ''} » ?`}
        message={`Ses séries validées seront retirées ${TARGET_LABELS[target]}.`}
        confirmLabel="Retirer"
        danger
        onConfirm={() => {
          if (pendingRemoval) remove(pendingRemoval.id);
          setPendingRemoval(null);
        }}
        onCancel={() => setPendingRemoval(null)}
      />
    </>
  );
}

interface FilterChipsProps<T extends string> {
  title: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Une ligne de chips à choix unique ; appuyer sur la chip active la garde. */
function FilterChips<T extends string>({ title, options, value, onChange }: FilterChipsProps<T>) {
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-1">
      <p className="text-sm font-medium text-ink-muted">{title}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Chip
            key={option.id}
            label={option.label}
            selected={option.id === value}
            onToggle={() => onChange(option.id)}
          />
        ))}
      </div>
    </div>
  );
}

interface PickerRowProps {
  movement: Movement;
  added: boolean;
  onAdd: () => void;
  onRemove: () => void;
}

function PickerRow({ movement, added, onAdd, onRemove }: PickerRowProps) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-line px-3 py-2">
      <MovementImage image={movement.image} className="size-10 shrink-0 rounded-lg" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold">{movement.name}</span>
        <span className="truncate text-sm text-ink-muted">
          {MUSCLE_LABELS[movement.primaryMuscle]} · {MOVEMENT_TYPE_LABELS[movement.type]}
        </span>
      </span>
      {added ? (
        <button
          // Nouvelle clé à chaque bascule : l'animation rejoue.
          key="enlever"
          type="button"
          aria-label={`Enlever ${movement.name}`}
          onClick={onRemove}
          className="inline-flex min-h-11 min-w-26 cursor-pointer items-center justify-center rounded-lg bg-accent px-4 font-semibold text-on-accent motion-safe:animate-pop"
        >
          Enlever
        </button>
      ) : (
        <Button
          key="ajouter"
          variant="secondaire"
          aria-label={`Ajouter ${movement.name}`}
          onClick={onAdd}
          className="min-w-26"
        >
          Ajouter
        </Button>
      )}
    </li>
  );
}
