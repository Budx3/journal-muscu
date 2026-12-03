import { useEffect, useState } from 'react';
import { formatChrono } from '../../lib/formatChrono';

/** L'heure courante, relue à chaque nouvelle seconde comptée depuis `start`. */
function useNowEverySecond(start: number): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      clearTimeout(timer);
      const current = Date.now();
      setNow(current);
      const intoSecond = (((current - start) % 1000) + 1000) % 1000;
      timer = setTimeout(tick, 1000 - intoSecond);
    }
    tick();
    // En arrière-plan, le navigateur ralentit les minuteries : on se recale au retour.
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [start]);

  return now;
}

/**
 * Durée de l'entraînement (US30). Toujours calculée depuis `startedAt` : aucun compteur à garder,
 * elle reste juste après une fermeture de l'app.
 */
export function Chrono({ startedAt, className = '' }: { startedAt: string; className?: string }) {
  const start = Date.parse(startedAt);
  const now = useNowEverySecond(start);

  return (
    <span role="timer" aria-label="Durée de l’entraînement" className={`tabular-nums ${className}`}>
      {formatChrono(now - start)}
    </span>
  );
}
