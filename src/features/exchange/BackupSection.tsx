import { useState } from 'react';
import { useLiveQuery } from '../../data/useLiveQuery';
import { daysSince, formatDaysAgo } from '../../lib/localDay';
import { Button } from '../../ui/Button';
import { isNativePlatform, type Delivery } from '../../platform';
import { Card } from '../../ui/Card';
import { useToast } from '../../ui/toast';
import {
  backupHint,
  backupReminder,
  exportedMessage,
  getBackupState,
  type BackupState,
} from './backupStatus';
import { exportHistoryAsCsv } from './exportCsv';
import { exportAllAsJson } from './exportJson';
import { useNow } from './useNow';

/** Date du dernier export ; carte orange quand il est temps de sauvegarder (US39). */
function LastBackup({ state, native }: { state: BackupState; native: boolean }) {
  const now = useNow();
  const title = backupReminder(state, now);

  if (title) {
    return (
      <div className="flex flex-col gap-1 rounded-xl border-2 border-warning bg-surface p-4">
        <p className="font-semibold text-warning">{title}</p>
        <p className="text-sm text-ink-muted">{backupHint(native)}</p>
      </div>
    );
  }
  const { lastExportAt } = state;
  return (
    <Card>
      <p>
        Dernière sauvegarde :{' '}
        {lastExportAt ? formatDaysAgo(daysSince(lastExportAt, now)) : 'jamais'}
      </p>
    </Card>
  );
}

/**
 * Réglages › Sauvegarde : dernier export (US39) et boutons d'export (US37, US38). Dans l'app
 * native, le fichier va dans Documents puis la feuille de partage (US52).
 */
export function BackupSection({ native = isNativePlatform() }: { native?: boolean }) {
  const backup = useLiveQuery(getBackupState);
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (exportFile: () => Promise<Delivery>) => {
    setBusy(true);
    try {
      const message = exportedMessage(await exportFile());
      if (message) showToast(message);
    } catch (error) {
      console.error('Export impossible', error);
      showToast('Export impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {backup && <LastBackup state={backup.value} native={native} />}
      <Button fullWidth disabled={busy} onClick={() => void run(exportAllAsJson)}>
        Exporter tout (JSON)
      </Button>
      <Button
        fullWidth
        variant="secondaire"
        disabled={busy}
        onClick={() => void run(exportHistoryAsCsv)}
      >
        Exporter l’historique (CSV)
      </Button>
      <p className="px-1 text-sm text-ink-muted">Les photos ne sont pas incluses</p>
    </>
  );
}
