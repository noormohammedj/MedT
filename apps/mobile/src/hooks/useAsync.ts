import { useCallback, useEffect, useEffectEvent, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading'; data?: T; error?: undefined }
  | { status: 'success'; data: T; error?: undefined }
  | { status: 'error'; data?: T; error: unknown };

type Settled<T> = { request: object; ok: true; data: T } | { request: object; ok: false; error: unknown; data?: T };

/**
 * Loads data with explicit loading/success/error states and a reload().
 * Each change of `deps` (or a reload) is a new request; until it settles the
 * state is "loading" and keeps the previous data for a calm refresh.
 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]): AsyncState<T> & { reload: () => void } {
  // A fresh identity per request; results are matched against it.
  const [request, setRequest] = useState<object>(() => ({}));
  const [prevDeps, setPrevDeps] = useState(deps);
  if (deps.length !== prevDeps.length || deps.some((d, i) => !Object.is(d, prevDeps[i]))) {
    // Adjusting state during render when inputs change (React-recommended pattern).
    setPrevDeps(deps);
    setRequest({});
  }
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const run = useEffectEvent(load);

  useEffect(() => {
    let active = true;
    run().then(
      (data) => active && setSettled({ request, ok: true, data }),
      (error: unknown) => active && setSettled((prev) => ({ request, ok: false, error, data: prev?.data })),
    );
    return () => {
      active = false;
    };
  }, [request]);

  const reload = useCallback(() => setRequest({}), []);

  let state: AsyncState<T>;
  if (!settled || settled.request !== request) state = { status: 'loading', data: settled?.data };
  else if (settled.ok) state = { status: 'success', data: settled.data };
  else state = { status: 'error', error: settled.error, data: settled.data };
  return { ...state, reload };
}
