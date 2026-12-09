import { useEffect } from 'react';
import { useSecurityStore } from '../store/useSecurityStore';
import { useAuthStore } from '../../auth/store/useAuthStore';

/** Loads the security overview once per mount while a session id is available. */
export function useSecurityOverview() {
  const sessionId = useAuthStore((s) => s.session?.id);
  const overview = useSecurityStore((s) => s.overview);
  const loading = useSecurityStore((s) => s.loading);
  const error = useSecurityStore((s) => s.error);
  const loadOverview = useSecurityStore((s) => s.loadOverview);

  useEffect(() => {
    if (sessionId) loadOverview({ sessionId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  return { overview, loading, error, sessionId, loadOverview };
}
