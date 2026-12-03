import { useEffect, useState } from 'react';
import { getRoutine } from '../../data/routines';
import type { Routine } from '../../data/schemas';
import { EmptyState } from '../../ui/EmptyState';
import { RoutineEditor } from './RoutineEditor';
import { draftFromRoutine } from './routineDraft';

/**
 * Modifier une routine (US16). Lue une seule fois à l'ouverture, sans suivre la base : après une
 * suppression, la page ne clignote pas sur « introuvable » avant de se fermer.
 */
export function EditRoutinePage({ id }: { id: string }) {
  const [loaded, setLoaded] = useState<{ id: string; routine: Routine | undefined }>();

  useEffect(() => {
    let current = true;
    getRoutine(id).then(
      (routine) => {
        if (current) setLoaded({ id, routine });
      },
      (error: unknown) => console.error('Lecture de la routine impossible', error),
    );
    return () => {
      current = false;
    };
  }, [id]);

  if (loaded?.id !== id) return <main className="p-4" />;
  if (!loaded.routine) {
    return (
      <main className="p-4">
        <EmptyState title="Routine introuvable" />
      </main>
    );
  }
  return <RoutineEditor key={id} routineId={id} initialDraft={draftFromRoutine(loaded.routine)} />;
}
