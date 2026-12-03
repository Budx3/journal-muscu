import { useCallback, useEffect, useRef, useState } from 'react';
import { SavedFeedback } from '../../ui/SavedFeedback';
import { TextArea } from '../../ui/TextArea';

interface ExerciseNoteProps {
  /** Nom de l'exercice, pour le libellé lu par les lecteurs d'écran. */
  exerciseName: string;
  /** Note enregistrée au montage. */
  initial: string;
  /** Écrit la note en base ; `false` si l'écriture a échoué. */
  onSave: (note: string) => Promise<boolean>;
}

/**
 * Note libre d'un exercice (US27). Écrite à la sortie du champ, seulement si elle a changé : le
 * retour « ✓ Note enregistrée » ne s'affiche qu'après une écriture réussie d'une note modifiée.
 */
export function ExerciseNote({ exerciseName, initial, onSave }: ExerciseNoteProps) {
  const [text, setText] = useState(initial);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const typed = useRef(initial);
  const stored = useRef(initial);
  const save = useRef(onSave);
  useEffect(() => {
    save.current = onSave;
  });

  /** Écrit la saisie si elle a changé. Ne lit que des références : utilisable à tout moment. */
  const commit = useCallback(async () => {
    const note = typed.current;
    const previous = stored.current;
    if (note === previous) return;
    stored.current = note;
    if (await save.current(note)) setSavedAt(Date.now());
    else stored.current = previous;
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
    <SavedFeedback savedAt={savedAt} message="✓ Note enregistrée">
      <TextArea
        label={`Note pour l’exercice ${exerciseName}`}
        hideLabel
        discreet
        placeholder="Note pour l’exercice"
        value={text}
        onChange={(value) => {
          typed.current = value;
          setText(value);
        }}
        onBlur={() => void commit()}
      />
    </SavedFeedback>
  );
}
