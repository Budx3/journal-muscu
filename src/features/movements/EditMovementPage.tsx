import { useCallback } from 'react';
import { goBack } from '../../app/router/navigation';
import { buildPath } from '../../app/router/routes';
import { getMovement, updateMovement } from '../../data/movements';
import { useLiveQuery } from '../../data/useLiveQuery';
import { EmptyState } from '../../ui/EmptyState';
import { useToast } from '../../ui/toast';
import { MovementForm } from './MovementForm';
import { draftFromMovement, type MovementInput } from './movementDraft';

/** Modification d'un mouvement (US12) : le formulaire d'US11, pré-rempli. La clé ne change pas. */
export function EditMovementPage({ id }: { id: string }) {
  const toast = useToast();
  const query = useCallback(() => getMovement(id), [id]);
  const result = useLiveQuery(query);

  async function save(input: MovementInput) {
    await updateMovement(id, input);
    toast('Mouvement mis à jour');
    goBack(buildPath('/mouvements/:id', { id }));
  }

  if (!result) return <main className="p-4" />;
  const movement = result.value;

  return (
    <main className="p-4">
      {movement ? (
        // Le brouillon est pris à l'ouverture ; changer de mouvement repart d'un formulaire neuf.
        <MovementForm key={id} initialDraft={draftFromMovement(movement)} onSave={save} />
      ) : (
        <EmptyState title="Mouvement introuvable" />
      )}
    </main>
  );
}
