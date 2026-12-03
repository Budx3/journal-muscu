import { useCallback, useEffect, useRef, useState } from 'react';
import { getSettings, updateSettings } from '../data/settings';
import { useLiveQuery } from '../data/useLiveQuery';
import { formatKg } from '../lib/formatSet';
import { parseNumber } from '../lib/parseNumber';
import { Card } from '../ui/Card';
import { NumberField } from '../ui/NumberField';
import { SavedFeedback } from '../ui/SavedFeedback';

/** Poids de corps courant (US42), copié dans chaque entraînement au démarrage. */
export function BodyweightField() {
  const settings = useLiveQuery(getSettings);
  // Le champ n'est monté qu'une fois la valeur lue : la saisie n'est jamais écrasée ensuite.
  return settings ? <BodyweightInput initial={settings.value.bodyweightKg} /> : null;
}

function BodyweightInput({ initial }: { initial: number | undefined }) {
  const [text, setText] = useState(() =>
    initial === undefined ? '' : String(initial).replace('.', ','),
  );
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState<{ at: number; kg: number }>();
  const typed = useRef(text);
  const stored = useRef(initial);

  /** Écrit la saisie si elle a changé. Ne lit que des références : utilisable à tout moment. */
  const commit = useCallback(async () => {
    const parsed = parseNumber(typed.current);
    if (parsed.kind === 'invalide') {
      setError('Saisis un nombre positif, ex. 78,5');
      return;
    }
    const kg = parsed.kind === 'nombre' ? parsed.value : undefined;
    const previous = stored.current;
    if (kg === previous) return;
    stored.current = kg;
    try {
      await updateSettings({ bodyweightKg: kg });
      if (kg !== undefined) setSaved({ at: Date.now(), kg });
    } catch (cause) {
      stored.current = previous;
      console.error('Enregistrement du poids de corps impossible', cause);
      setError('Enregistrement impossible');
    }
  }, []);

  // Le retour Android et la mise en arrière-plan ne font pas toujours sortir du champ.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') void commit();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void commit();
    };
  }, [commit]);

  return (
    <SavedFeedback
      savedAt={saved?.at ?? null}
      message={saved ? `✓ Poids enregistré : ${formatKg(saved.kg)}` : undefined}
    >
      <Card className="flex flex-col gap-2">
        <NumberField
          label="Poids de corps (kg)"
          mode="decimal"
          suffix="kg"
          placeholder="Ex. 78"
          enterKeyHint="done"
          value={text}
          error={error}
          onChange={(value) => {
            typed.current = value;
            setText(value);
            setError(undefined);
          }}
          onBlur={() => void commit()}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        <p className="text-sm text-ink-muted">
          Copié dans chaque entraînement au lancement. Sert au volume des exercices au poids du
          corps, lestés et délestés.
        </p>
      </Card>
    </SavedFeedback>
  );
}
