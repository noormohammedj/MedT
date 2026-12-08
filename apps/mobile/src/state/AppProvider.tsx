import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { HospitalSearchQuery, SupportedCurrency, TravelTimeframe } from '@medt/shared';
import { createRepository, type DemoPersona, type DemoSimulator, type MedtRepository, type Session } from '@/data';
import { secureStorage, STORAGE_KEYS } from '@/data/secureStorage';

export interface SearchState extends HospitalSearchQuery {
  timeframe?: TravelTimeframe;
}

interface AppContextValue {
  repo: MedtRepository & Partial<DemoSimulator>;
  session: Session | null;
  sessionReady: boolean;
  signIn: (persona: DemoPersona) => Promise<Session>;
  signInWithEmail: (email: string) => Promise<Session>;
  signOut: () => Promise<void>;
  /** Patient flows sign in a demo patient on first use (pilot only). */
  ensurePatientSession: () => Promise<Session>;

  savedIds: string[];
  savedError: string | null;
  isSaved: (hospitalId: string) => boolean;
  toggleSaved: (hospitalId: string) => Promise<void>;

  displayCurrency: SupportedCurrency;
  setDisplayCurrency: (c: SupportedCurrency) => void;

  search: SearchState;
  setSearch: (next: SearchState | ((prev: SearchState) => SearchState)) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children, repository }: { children: ReactNode; repository?: MedtRepository & Partial<DemoSimulator> }) {
  const repo = useMemo(() => repository ?? createRepository(), [repository]);
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedError, setSavedError] = useState<string | null>(null);
  const [displayCurrency, setCurrencyState] = useState<SupportedCurrency>('SGD');
  const [search, setSearch] = useState<SearchState>({ sort: 'recommended' });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [s, currency] = await Promise.all([repo.getSession(), secureStorage.get(STORAGE_KEYS.displayCurrency)]);
        if (!active) return;
        setSession(s);
        if (currency) setCurrencyState(currency as SupportedCurrency);
      } catch {
        // Secure storage unavailable: continue signed out, but say so.
        if (active) setSavedError('Secure storage is unavailable on this device. You can browse, but nothing will be remembered.');
      } finally {
        if (active) setSessionReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [repo]);

  useEffect(() => {
    // Saved hospitals are per patient; demo mode keeps them on-device.
    if (repo.mode === 'api' && session?.role !== 'patient') return;
    repo.getSavedHospitalIds().then(setSavedIds, () => setSavedError("Couldn't load saved hospitals."));
  }, [repo, session]);

  const signIn = useCallback(async (persona: DemoPersona) => {
    const s = await repo.signIn(persona);
    setSession(s);
    return s;
  }, [repo]);

  const signInWithEmail = useCallback(async (email: string) => {
    const s = await repo.signInWithEmail(email);
    setSession(s);
    return s;
  }, [repo]);

  const signOut = useCallback(async () => {
    await repo.signOut();
    setSession(null);
  }, [repo]);

  const ensurePatientSession = useCallback(async () => {
    if (session?.role === 'patient') return session;
    return signIn('patient');
  }, [session, signIn]);

  const toggleSaved = useCallback(
    async (hospitalId: string) => {
      const previous = savedIds;
      const next = previous.includes(hospitalId) ? previous.filter((id) => id !== hospitalId) : [...previous, hospitalId];
      setSavedIds(next); // optimistic
      setSavedError(null);
      try {
        if (repo.mode === 'api') await ensurePatientSession();
        setSavedIds(await repo.setSavedHospitalIds(next));
      } catch {
        setSavedIds(previous);
        setSavedError("Couldn't update saved hospitals. Please try again.");
      }
    },
    [repo, savedIds, ensurePatientSession],
  );

  const setDisplayCurrency = useCallback((c: SupportedCurrency) => {
    setCurrencyState(c);
    secureStorage.set(STORAGE_KEYS.displayCurrency, c).catch(() => undefined /* preference only; safe to lose */);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      repo,
      session,
      sessionReady,
      signIn,
      signInWithEmail,
      signOut,
      ensurePatientSession,
      savedIds,
      savedError,
      isSaved: (id) => savedIds.includes(id),
      toggleSaved,
      displayCurrency,
      setDisplayCurrency,
      search,
      setSearch,
    }),
    [repo, session, sessionReady, signIn, signInWithEmail, signOut, ensurePatientSession, savedIds, savedError, toggleSaved, displayCurrency, setDisplayCurrency, search],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
