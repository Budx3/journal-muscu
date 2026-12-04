import { useState } from 'react';
import { useLiveQuery } from '../../data/useLiveQuery';
import { daysSince, formatDaysAgo } from '../../lib/localDay';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useToast } from '../../ui/toast';
import { backupReminder, getBackupState, type BackupState } from './backupStatus';
import type { Delivery } from './deliverFile';
import { exportHistoryAsCsv } from './exportCsv';
import { exportAllAsJson } from './exportJson';
import { useNow } from './useNow';

/** Date du dernier export ; carte orange quand il est temps de sauvegarder (US39). */
function LastBackup({ state }: { state: BackupState }) {
  const now = useNow();
  const title = backupReminder(state, now);

  if (title) {
    return (
      <div className="flex flex-col gap-1 rounded-xl border-2 border-warning bg-surface p-4">
        <p className="font-semibold text-warning">{title}</p>
        <p className="text-sm text-ink-muted">
          Tes données ne vivent que dans ce téléphone. Exporte-les régulièrement.
        </p>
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

/** Réglages › Sauvegarde : dernier export (US39) et boutons d'export (US37, US38). */
export function BackupSection() {
  const backup = useLiveQuery(getBackupState);
  const showToast = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (exportFile: () => Promise<Delivery>) => {
    setBusy(true);
    try {
      if ((await exportFile()) !== 'annule') showToast('Fichier exporté');
    } catch (error) {
      console.error('Export impossible', error);
      showToast('Export impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {backup && <LastBackup state={backup.value} />}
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
