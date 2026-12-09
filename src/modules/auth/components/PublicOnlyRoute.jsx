import React from 'react';
import { Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { AUTH_STATUS } from '../constants/authConstants';
import { sanitizeReturnTo } from '../utils/authValidation';

/** Public authentication routes; already-authenticated visitors are sent back to the terminal. */
export function PublicOnlyRoute() {
  const status = useAuthStore((s) => s.status);
  const [params] = useSearchParams();

  if (status === AUTH_STATUS.AUTHENTICATED) {
    return <Navigate to={sanitizeReturnTo(params.get('returnTo'), '/')} replace />;
  }

  return <Outlet />;
}
