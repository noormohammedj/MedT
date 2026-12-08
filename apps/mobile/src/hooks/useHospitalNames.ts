import { useEffect, useState } from 'react';
import { useApp } from '@/state/AppProvider';

const cache = new Map<string, string>();

/** Resolves hospital names from the public catalogue (cached per app session). */
export function useHospitalNames(ids: string[]): string {
  const { repo } = useApp();
  const key = ids.join(',');
  const [names, setNames] = useState(() => ids.map((id) => cache.get(id) ?? '…').join(', '));
  useEffect(() => {
    let active = true;
    Promise.all(
      ids.map(async (id) => {
        if (cache.has(id)) return cache.get(id)!;
        try {
          const { hospital } = await repo.getHospital(id);
          cache.set(id, hospital.name);
          return hospital.name;
        } catch {
          return 'Hospital (details unavailable)';
        }
      }),
    ).then((resolved) => active && setNames(resolved.join(', ')));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo, key]);
  return names;
}
