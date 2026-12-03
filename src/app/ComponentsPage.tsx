import { useState, type ReactNode } from 'react';
import { BottomSheet } from '../ui/BottomSheet';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/EmptyState';
import { ExercisePicker } from '../ui/ExercisePicker';
import { ListRow } from '../ui/ListRow';
import { NumberField } from '../ui/NumberField';
import { SavedFeedback } from '../ui/SavedFeedback';
import { TextArea } from '../ui/TextArea';
import { TextField } from '../ui/TextField';
import { useToast } from '../ui/toast';

function Demo({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-ink-muted">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Page de démonstration des composants partagés (US08), à parcourir sur le téléphone.
 * Reliée à aucun écran : on l'ouvre en tapant l'adresse …/#/composants.
 */
export function ComponentsPage() {
  const showToast = useToast();
  const [filters, setFilters] = useState({ pecs: true, dos: false });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [name, setName] = useState('');
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [note, setNote] = useState('');
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [picked, setPicked] = useState<{ id: string; name: string }[]>([]);
  const [validatedSets, setValidatedSets] = useState(false);

  return (
    <main className="flex flex-col gap-8 p-4 pb-24">
      <Demo title="Boutons">
        <div className="flex flex-wrap gap-2">
          <Button variant="principal">Principal</Button>
          <Button variant="secondaire">Secondaire</Button>
          <Button variant="discret">Discret</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Désactivé</Button>
        </div>
      </Demo>

      <Demo title="Chips">
        <div className="flex flex-wrap gap-2">
          <Chip
            label="Pectoraux"
            selected={filters.pecs}
            onToggle={(pecs) => setFilters((f) => ({ ...f, pecs }))}
          />
          <Chip
            label="Dos"
            selected={filters.dos}
            onToggle={(dos) => setFilters((f) => ({ ...f, dos }))}
          />
        </div>
      </Demo>

      <Demo title="Carte">
        <Card>
          <p className="font-semibold">Développé couché</p>
          <p className="text-ink-muted">3 séries · 90 s de repos</p>
        </Card>
      </Demo>

      <Demo title="Champs">
        <TextField label="Nom" value={name} onChange={setName} hint="Ex. : Squat barre" />
        <NumberField
          label="Charge"
          value={weight}
          onChange={setWeight}
          suffix="kg"
          error={weight !== '' && !/^\d+([.,]\d+)?$/.test(weight) ? 'Nombre attendu' : undefined}
        />
        <TextArea label="Notes" value={notes} onChange={setNotes} />
        <TextArea
          label="Note discrète"
          hideLabel
          discreet
          placeholder="Note pour l’exercice (une ligne, s’agrandit)"
          value={note}
          onChange={setNote}
        />
      </Demo>

      <Demo title="Lignes de liste">
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          <li>
            <ListRow title="Mouvements" description="Lien" href="#/composants" />
          </li>
          <li>
            <ListRow title="Ancien mouvement" badge="Désactivé" href="#/composants" />
          </li>
          <li>
            <ListRow
              title="Action"
              description="Bouton"
              onClick={() => showToast('Ligne touchée')}
            />
          </li>
        </ul>
      </Demo>

      <Demo title="État vide">
        <Card>
          <EmptyState
            title="Aucune routine"
            message="Crée ta première routine pour démarrer plus vite."
            action={<Button>Créer une routine</Button>}
          />
        </Card>
      </Demo>

      <Demo title="Fenêtres et messages">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondaire" onClick={() => setSheetOpen(true)}>
            Ouvrir la modale du bas
          </Button>
          <Button variant="secondaire" onClick={() => setConfirmOpen(true)}>
            Ouvrir la confirmation
          </Button>
          <Button variant="secondaire" onClick={() => showToast('Toast de démonstration')}>
            Afficher un toast
          </Button>
        </div>
      </Demo>

      <Demo title="Sélecteur d’exercice">
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={validatedSets}
            onChange={(event) => setValidatedSets(event.target.checked)}
            className="size-5"
          />
          Simuler des séries validées
        </label>
        <Button variant="secondaire" onClick={() => setPickerOpen(true)}>
          + Ajouter un exercice
        </Button>
        {picked.length > 0 && (
          <ul aria-label="Exercices choisis" className="list-disc pl-6">
            {picked.map((exercise) => (
              <li key={exercise.id}>{exercise.name}</li>
            ))}
          </ul>
        )}
      </Demo>

      <Demo title="Retour « enregistré »">
        <SavedFeedback savedAt={savedAt}>
          <Card>
            <Button variant="secondaire" onClick={() => setSavedAt(Date.now())}>
              Enregistrer
            </Button>
          </Card>
        </SavedFeedback>
      </Demo>

      <BottomSheet open={sheetOpen} title="Modale du bas" onClose={() => setSheetOpen(false)}>
        <p className="py-4 text-ink-muted">Contenu de la modale.</p>
        <Button fullWidth onClick={() => setSheetOpen(false)}>
          Valider
        </Button>
      </BottomSheet>

      <ExercisePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        target="entrainement"
        selectedIds={picked.map((exercise) => exercise.id)}
        onAdd={(movement) =>
          setPicked((list) => [...list, { id: movement.id, name: movement.name }])
        }
        onRemove={(movementId) =>
          setPicked((list) => list.filter((exercise) => exercise.id !== movementId))
        }
        hasValidatedSets={() => validatedSets}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Supprimer l’entraînement ?"
        message="Cette action est définitive."
        confirmLabel="Supprimer"
        danger
        onConfirm={() => {
          setConfirmOpen(false);
          showToast('Supprimé');
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </main>
  );
}
