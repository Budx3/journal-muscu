import { useState } from 'react';
import { useLiveQuery } from '../../data/useLiveQuery';
import { localDay } from '../../lib/localDay';
import { Button } from '../../ui/Button';
import { isNativePlatform } from '../../platform';
import { backupReminder, getBackupState, uninstallNote } from './backupStatus';
import { readHiddenDay, writeHiddenDay } from './reminderStore';
import { useNow } from './useNow';

/**
 * Rappel discret de l'accueil (US39) : lien vers l'export, masquable jusqu'au lendemain. Dans
 * l'app native, rappelle que désinstaller l'app efface ses données (US52).
 */
export function BackupReminder({ native = isNativePlatform() }: { native?: boolean }) {
  const state = useLiveQuery(getBackupState);
  const now = useNow();
  const [hiddenDay, setHiddenDay] = useState(readHiddenDay);

  const title = state && backupReminder(state.value, now);
  const today = localDay(now);
  if (!title || hiddenDay === today) return null;
  const note = uninstallNote(native);

  const hide = () => {
    writeHiddenDay(today);
    setHiddenDay(today);
  };

  return (
    <aside
      aria-label="Rappel de sauvegarde"
      className="flex flex-col rounded-lg border border-warning px-3 pt-2 text-sm"
    >
      <p className="text-warning">{title}</p>
      {note && <p className="text-ink-muted">{note}</p>}
      <div className="flex items-center justify-between">
        <a href="#/reglages" className="flex min-h-11 items-center font-semibold underline">
          Sauvegarder
        </a>
        <Button variant="discret" onClick={hide}>
          Masquer
        </Button>
      </div>
    </aside>
  );
}
