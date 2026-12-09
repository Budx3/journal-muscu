import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { EQUIPMENTS, MOVEMENT_TYPES, MUSCLES } from '../../data/schemas';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { TextArea } from '../../ui/TextArea';
import { TextField } from '../../ui/TextField';
import { EQUIPMENT_LABELS, MOVEMENT_TYPE_LABELS, MUSCLE_LABELS } from './labels';
import { PhotoField } from './PhotoField';
import {
  choosePrimary,
  equipmentForDraft,
  toggleSecondary,
  toMovementInput,
  type MovementDraft,
  type MovementInput,
} from './movementDraft';

function Choices({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <p id={id} className="text-sm font-medium text-ink">
        {title}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

interface MovementFormProps {
  initialDraft: MovementDraft;
  /** Enregistre puis quitte l'écran. Une erreur laisse la saisie en place. */
  onSave: (input: MovementInput) => Promise<void>;
}

/** Formulaire d'un mouvement, pour la création (US11), la modification (US12) et la photo (US14). */
export function MovementForm({ initialDraft, onSave }: MovementFormProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  // Bloque un second appui avant que l'écran ait été redessiné.
  const busy = useRef(false);
  const input = toMovementInput(draft);
  const equipment = equipmentForDraft(draft);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!input || busy.current || photoBusy) return;
    busy.current = true;
    setSaving(true);
    setFailed(false);
    try {
      await onSave(input);
    } catch (error) {
      console.error('Enregistrement du mouvement impossible', error);
      busy.current = false;
      setSaving(false);
      setFailed(true);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      <PhotoField
        image={draft.image}
        onChange={(image) => setDraft((current) => ({ ...current, image }))}
        onBusyChange={setPhotoBusy}
      />
      <TextField
        label="Nom"
        value={draft.name}
        onChange={(name) => setDraft({ ...draft, name })}
        placeholder="Ex. Développé incliné"
        autoComplete="off"
      />
      <Choices title="Muscle principal">
        {MUSCLES.map((muscle) => (
          <Chip
            key={muscle}
            label={MUSCLE_LABELS[muscle]}
            selected={muscle === draft.primaryMuscle}
            onToggle={() => setDraft(choosePrimary(draft, muscle))}
          />
        ))}
      </Choices>
      <Choices title="Muscles secondaires">
        {MUSCLES.filter((muscle) => muscle !== draft.primaryMuscle).map((muscle) => (
          <Chip
            key={muscle}
            label={MUSCLE_LABELS[muscle]}
            selected={draft.secondaryMuscles.includes(muscle)}
            onToggle={() => setDraft(toggleSecondary(draft, muscle))}
          />
        ))}
      </Choices>
      <Choices title="Type">
        {MOVEMENT_TYPES.map((type) => (
          <Chip
            key={type}
            label={MOVEMENT_TYPE_LABELS[type]}
            selected={type === draft.type}
            onToggle={() => setDraft({ ...draft, type })}
          />
        ))}
      </Choices>
      <Choices title="Matériel">
        {EQUIPMENTS.map((code) => (
          <Chip
            key={code}
            label={EQUIPMENT_LABELS[code]}
            selected={code === equipment}
            // Un choix manuel arrête le pré-remplissage depuis le nom.
            onToggle={() => setDraft({ ...draft, equipment: code })}
          />
        ))}
      </Choices>
      <TextArea
        label="Notes réglage"
        value={draft.setupNotes}
        onChange={(setupNotes) => setDraft({ ...draft, setupNotes })}
        placeholder="Ex. banc cran 3, poulie au 5e trou"
      />
      <TextArea
        label="Notes"
        value={draft.notes}
        onChange={(notes) => setDraft({ ...draft, notes })}
        placeholder="Consignes d’exécution, sensations…"
      />
      {failed && (
        <p role="alert" className="text-sm text-danger">
          Enregistrement impossible. Réessaie.
        </p>
      )}
      <Button type="submit" fullWidth disabled={!input || saving || photoBusy}>
        Enregistrer le mouvement
      </Button>
      {!input && (
        <p className="text-sm text-ink-muted">Nom, muscle principal, type et matériel requis</p>
      )}
    </form>
  );
}
