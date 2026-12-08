import { useSyncExternalStore } from 'react';

/**
 * Demo-only switches to exercise offline and error states without a network.
 * Has no effect in API mode except "simulate offline", which blocks sends.
 */
export interface DemoControlsState {
  simulateOffline: boolean;
  failNextRequest: boolean;
}

let state: DemoControlsState = { simulateOffline: false, failNextRequest: false };
const listeners = new Set<() => void>();

export const demoControls = {
  get: () => state,
  set(patch: Partial<DemoControlsState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  /** Returns true (once) if the next request should fail. */
  consumeFailure(): boolean {
    if (!state.failNextRequest) return false;
    demoControls.set({ failNextRequest: false });
    return true;
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useDemoControls(): DemoControlsState {
  return useSyncExternalStore(demoControls.subscribe, demoControls.get, demoControls.get);
}
