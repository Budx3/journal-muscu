import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useToast } from '../../ui/toast';
import { copyText } from './copyText';
import { FORMAT_PROMPT } from './formatPrompt';
import {
  applyImport,
  countLabel,
  describeImportError,
  formatImportReport,
  isNothingToImport,
  previewImport,
  type ImportOptions,
  type ImportPreview,
} from './importJson';

/** Copie le prompt de format pour Claude (US41). */
function CopyPromptButton() {
  const showToast = useToast();
  const copy = async () => {
    try {
      await copyText(FORMAT_PROMPT);
      showToast('Prompt de format copié');
    } catch (error) {
      console.error('Copie impossible', error);
      showToast('Copie impossible');
    }
  };
  return (
    <Button fullWidth variant="discret" onClick={() => void copy()}>
      Copier le prompt pour Claude
    </Button>
  );
}

/** Nombre d'erreurs listées ; au-delà, « et N autres ». */
const MAX_ERRORS_SHOWN = 5;

type Step =
  | { kind: 'repos' }
  | { kind: 'erreur'; title: string; errors: string[] }
  | { kind: 'apercu'; fileName: string; preview: ImportPreview }
  | { kind: 'rapport'; message: string };

function ErrorCard({ title, errors }: { title: string; errors: string[] }) {
  const shown = errors.slice(0, MAX_ERRORS_SHOWN);
  const more = errors.length - shown.length;
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-xl border-2 border-danger bg-surface p-4"
    >
      <p className="font-semibold text-danger">{title}</p>
      <ul className="flex flex-col gap-1 text-sm break-words">
        {shown.map((error, index) => (
          <li key={index}>{error}</li>
        ))}
      </ul>
      {more > 0 && (
        <p className="text-sm text-ink-muted">et {countLabel(more, 'autre', 'autres')}</p>
      )}
    </div>
  );
}

function PreviewCard({
  fileName,
  preview,
  busy,
  onCancel,
  onConfirm,
}: {
  fileName: string;
  preview: ImportPreview;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (options: ImportOptions) => void;
}) {
  const { file, plan } = preview;
  const [updateKnownMovements, setUpdateKnownMovements] = useState(false);
  const options = { updateKnownMovements };
  const nothing = isNothingToImport(plan, options);
  const names = (items: readonly { name: string }[]) => items.map((item) => item.name).join(', ');
  const newCount = plan.newMovements.length;
  const changedCount = plan.changedMovements.length;
  const addedRoutines = plan.routines
    .map(
      (routine) =>
        `${routine.name} (${countLabel(routine.exerciseCount, 'exercice', 'exercices')})`,
    )
    .join(', ');
  return (
    <Card role="region" className="flex flex-col gap-2" aria-label="Aperçu de l’import">
      <p className="font-semibold break-all">{fileName}</p>
      <p className="text-sm text-ink-muted">Format journal-muscu v{file.version} · valide</p>
      <p className="border-t border-line pt-2 text-sm">
        {countLabel(file.movements.length, 'mouvement', 'mouvements')}
        {newCount === 0
          ? ', aucun nouveau'
          : `, dont ${countLabel(newCount, 'nouveau', 'nouveaux')} : ${names(plan.newMovements)}`}
      </p>
      {changedCount > 0 && (
        <div className="flex flex-col gap-1 text-sm">
          <p>
            {countLabel(
              changedCount,
              'mouvement déjà présent diffère',
              'mouvements déjà présents diffèrent',
            )}{' '}
            du fichier : {names(plan.changedMovements.map(({ stored }) => stored))}.
            {!updateKnownMovements && ' Ils sont gardés tels quels.'}
          </p>
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-primary"
              checked={updateKnownMovements}
              disabled={busy}
              onChange={(event) => setUpdateKnownMovements(event.currentTarget.checked)}
            />
            <span>
              Les mettre à jour avec le fichier (restauration d’une sauvegarde, photos gardées)
            </span>
          </label>
        </div>
      )}
      <p className="border-t border-line pt-2 text-sm">
        {countLabel(file.routines.length, 'routine', 'routines')}
        {addedRoutines && ` : ${addedRoutines}`}
        {plan.skippedRoutineCount > 0 &&
          ` — ${countLabel(plan.skippedRoutineCount, 'déjà présente à l’identique (ignorée)', 'déjà présentes à l’identique (ignorées)')}`}
      </p>
      <p className="border-t border-line pt-2 text-sm">
        {countLabel(file.workouts.length, 'entraînement', 'entraînements')}
        {plan.skippedWorkoutCount > 0 &&
          ` — ${countLabel(plan.skippedWorkoutCount, 'déjà présent (ignoré)', 'déjà présents (ignorés)')}`}
      </p>
      {nothing && (
        <p className="border-t border-line pt-2 text-sm font-semibold">
          Rien à importer : tout est déjà présent.
        </p>
      )}
      <div className="mt-1 flex gap-2">
        <Button variant="secondaire" className="flex-1" disabled={busy} onClick={onCancel}>
          Annuler
        </Button>
        <Button className="flex-1" disabled={busy || nothing} onClick={() => onConfirm(options)}>
          Importer
        </Button>
      </div>
    </Card>
  );
}

/**
 * Réglages › Importer depuis Claude (US40) : choix du fichier, aperçu sans écriture, puis import
 * en une seule transaction et rapport. Copie du prompt de format (US41).
 */
export function ImportSection() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>({ kind: 'repos' });
  const [busy, setBusy] = useState(false);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const chosen = input.files?.[0];
    // Vidé tout de suite : choisir à nouveau le même fichier relance la lecture.
    input.value = '';
    if (!chosen) return;
    setBusy(true);
    try {
      const result = await previewImport(await chosen.text());
      setStep(
        result.ok
          ? { kind: 'apercu', fileName: chosen.name, preview: result.value }
          : { kind: 'erreur', title: `Fichier refusé : ${chosen.name}`, errors: result.errors },
      );
    } catch (error) {
      console.error('Lecture du fichier impossible', error);
      setStep({ kind: 'erreur', title: 'Lecture du fichier impossible', errors: [] });
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (preview: ImportPreview, options: ImportOptions) => {
    setBusy(true);
    try {
      const report = await applyImport(preview.file, options);
      setStep({ kind: 'rapport', message: `Import réussi : ${formatImportReport(report)}` });
    } catch (error) {
      console.error('Import impossible', error);
      setStep({
        kind: 'erreur',
        title: 'Import impossible : rien n’a été écrit',
        errors: describeImportError(error),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {step.kind === 'apercu' ? (
        <PreviewCard
          fileName={step.fileName}
          preview={step.preview}
          busy={busy}
          onCancel={() => setStep({ kind: 'repos' })}
          onConfirm={(options) => void confirm(step.preview, options)}
        />
      ) : (
        <>
          {step.kind === 'erreur' && <ErrorCard title={step.title} errors={step.errors} />}
          {step.kind === 'rapport' && (
            <Card role="status" className="font-semibold">
              {step.message}
            </Card>
          )}
          <Button
            fullWidth
            variant="secondaire"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            Choisir un fichier JSON
          </Button>
          <CopyPromptButton />
        </>
      )}
      {/* Sans filtre accept : selon le gestionnaire de fichiers d'Android, un .json reçu de Claude
          peut ne pas être reconnu comme application/json et serait grisé. La lecture refuse ensuite
          tout ce qui n'est pas du JSON valide. */}
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        aria-label="Fichier JSON à importer"
        onChange={(event) => void onFile(event)}
      />
    </>
  );
}
