import { RoutineEditor } from './RoutineEditor';
import { EMPTY_ROUTINE_DRAFT } from './routineDraft';

/** Nouvelle routine (US16). */
export function NewRoutinePage() {
  return <RoutineEditor initialDraft={EMPTY_ROUTINE_DRAFT} />;
}
