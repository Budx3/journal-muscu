import { useState } from 'react';
import { listMovements } from '../data/movements';
import { EQUIPMENTS, type Movement } from '../data/schemas';
import { useLiveQuery } from '../data/useLiveQuery';
import { filterMovements, type EquipmentFilter } from '../features/movements/filterMovements';
import { MUSCLE_GROUPS, type MuscleGroupId } from '../features/movements/groups';
import { EQUIPMENT_LABELS, movementSubtitle } from '../features/movements/labels';
import { MovementThumbnail } from '../features/movements/MovementPictogram';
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

/** Filtre « Matériel » (US45), à la place du filtre « Type » d'US20. */
const EQUIPMENT_FILTERS: readonly { id: EquipmentFilter; label: string }[] = [
  { id: 'tous', label: 'Tous' },
  ...EQUIPMENTS.map((equipment) => ({ id: equipment, label: EQUIPMENT_LABELS[equipment] })),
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
  const [equipment, setEquipment] = useState<EquipmentFilter>('tous');
  const [addedCount, setAddedCount] = useState(0);
  const [pendingRemoval, setPendingRemoval] = useState<Movement | null>(null);
  const movements = useLiveQuery(activeMovements);
  const visible = movements && filterMovements(movements.value, search, groupId, equipment);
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
          <FilterChips
            title="Matériel"
            options={EQUIPMENT_FILTERS}
            value={equipment}
            onChange={setEquipment}
          />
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

/**
 * Une ligne de chips compactes à choix unique, qui défile de côté (US45) ; appuyer sur la chip
 * active la garde.
 */
function FilterChips<T extends string>({ title, options, value, onChange }: FilterChipsProps<T>) {
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-1">
      <p className="text-sm font-medium text-ink-muted">{title}</p>
      {/* py-1.5 : la zone d'appui de 44 px des chips n'est pas rognée par le défilement. */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5">
        {options.map((option) => (
          <Chip
            key={option.id}
            compact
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
    <li className="flex items-center gap-3 rounded-xl border border-line p-2">
      <MovementThumbnail movement={movement} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {/* Nom complet sur deux lignes au plus (US45) : six développés couchés se distinguent. */}
        <span className="line-clamp-2 text-[15px] leading-snug font-semibold break-words">
          {movement.name}
        </span>
        <span className="truncate text-xs text-ink-muted">{movementSubtitle(movement)}</span>
      </span>
      {added ? (
        <button
          // Nouvelle clé à chaque bascule : l'animation rejoue.
          key="enlever"
          type="button"
          aria-label={`Enlever ${movement.name}`}
          onClick={onRemove}
          className="inline-flex min-h-11 min-w-21 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-accent px-3 text-sm font-semibold text-on-accent motion-safe:animate-pop"
        >
          Enlever
        </button>
      ) : (
        <Button
          key="ajouter"
          variant="secondaire"
          aria-label={`Ajouter ${movement.name}`}
          onClick={onAdd}
          // Plus étroit qu'un bouton ordinaire (US45) : la place va au nom.
          className="min-w-21 shrink-0 px-3! text-sm!"
        >
          Ajouter
        </Button>
      )}
    </li>
  );
}
