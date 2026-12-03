import { goBack } from '../../app/router/navigation';
import { createMovement } from '../../data/movements';
import { useToast } from '../../ui/toast';
import { MovementForm } from './MovementForm';
import { EMPTY_DRAFT, type MovementInput } from './movementDraft';

/** Nouveau mouvement (US11). */
export function NewMovementPage() {
  const toast = useToast();

  async function save(input: MovementInput) {
    const movement = await createMovement(input);
    toast(`Mouvement « ${movement.name} » créé`);
    goBack('/reglages/mouvements');
  }

  return (
    <main className="p-4">
      <MovementForm initialDraft={EMPTY_DRAFT} onSave={save} />
    </main>
  );
}
