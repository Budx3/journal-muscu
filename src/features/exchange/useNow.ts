import { useEffect, useState } from 'react';

/** Date du moment, relue au retour dans l'app : restée ouverte la nuit, elle change bien de jour. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') setNow(new Date());
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);

  return now;
}
