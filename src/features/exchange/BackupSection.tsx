import { useState } from 'react';
import { getSettings } from '../../data/settings';
import { useLiveQuery } from '../../data/useLiveQuery';
import { daysSince, formatDaysAgo } from '../../lib/localDay';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { useToast } from '../../ui/toast';
import type { Delivery } from './deliverFile';
import { exportHistoryAsCsv } from './exportCsv';
import { exportAllAsJson } from './exportJson';

/** Boutons d'export de Réglages › Sauvegarde (US37, US38). */
export function BackupSection() {
  const settings = useLiveQuery(getSettings);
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

  const lastExportAt = settings?.value.lastExportAt;

  return (
    <>
      {settings && (
        <Card>
          <p>
            Dernière sauvegarde :{' '}
            {lastExportAt ? formatDaysAgo(daysSince(lastExportAt, new Date())) : 'jamais'}
          </p>
        </Card>
      )}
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
