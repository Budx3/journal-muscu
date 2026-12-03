import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

/**
 * Résultat d'une lecture de la base, relu à chaque écriture qui la concerne. Vaut `undefined` tant
 * que la première lecture n'est pas arrivée ; ensuite `{ value }`, même si la valeur est absente.
 * `query` doit être stable (fonction de module ou useCallback) : une nouvelle fonction relance la
 * lecture.
 */
export function useLiveQuery<T>(query: () => Promise<T>): { value: T } | undefined {
  const [result, setResult] = useState<{ query: () => Promise<T>; value: T }>();

  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: (value) => setResult({ query, value }),
      error: (error: unknown) => console.error('Lecture de la base impossible', error),
    });
    return () => subscription.unsubscribe();
  }, [query]);

  // Un résultat issu de la lecture précédente (autre élément) n'est jamais montré.
  return result?.query === query ? result : undefined;
}
