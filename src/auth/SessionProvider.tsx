import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { useNavigate } from 'react-router-dom';
import { supabase, initialAuthLinkType } from '../lib/supabase';
import { peopleQuery } from '../lib/queries';
import { clearOfflineData } from '../lib/offlineData';
import type { Person } from '../lib/types';

interface SessionContextValue {
  loading: boolean;
  session: Session | null;
  /** Fiche de l'utilisateur connecté, null tant qu'iel n'est pas rattaché. */
  me: Person | null;
  people: Person[];
  peopleById: Map<string, Person>;
  refreshPeople: () => Promise<void>;
  /** La liste des personnes n'a pas pu être lue (hors connexion, sans copie). */
  peopleError: boolean;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  useEffect(() => { navigateRef.current = navigate; }, [navigate]);
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [people, setPeople] = useState<Person[]>([]);
  const [peopleLoaded, setPeopleLoaded] = useState(false);
  const [peopleError, setPeopleError] = useState(false);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    // getSession attend que supabase-js ait lu le jeton présent dans l'URL.
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionLoaded(true);
      if (initialAuthLinkType === 'invite' || initialAuthLinkType === 'recovery') {
        navigateRef.current('/mot-de-passe', { replace: true });
      }
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_OUT') void clearOfflineData();
      if (event === 'PASSWORD_RECOVERY') navigateRef.current('/mot-de-passe');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const refreshPeople = useCallback(async () => {
    const { data, error } = await peopleQuery();
    if (!error) setPeople(data as Person[]);
    setPeopleError(!!error);
    setPeopleLoaded(true);
  }, []);

  useEffect(() => {
    if (!userId) {
      setPeople([]);
      setPeopleLoaded(true);
      return;
    }
    setPeopleLoaded(false);
    void refreshPeople();
  }, [userId, refreshPeople]);

  const value = useMemo<SessionContextValue>(() => {
    const me = people.find((p) => p.user_id === userId) ?? null;
    return {
      loading: !sessionLoaded || !peopleLoaded,
      session,
      me,
      people,
      peopleById: new Map(people.map((p) => [p.id, p])),
      refreshPeople,
      peopleError,
    };
  }, [session, sessionLoaded, people, peopleLoaded, peopleError, userId, refreshPeople]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession hors de SessionProvider');
  return ctx;
}

/** Pour les pages protégées : la fiche est forcément rattachée. */
export function useMe(): Person {
  const { me } = useSession();
  if (!me) throw new Error('Aucune fiche rattachée');
  return me;
}
