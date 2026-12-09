import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { AUTH_STATUS } from '../constants/authConstants';

/**
 * Route guard for every authenticated screen (the existing AppShell layout route).
 * `mfa_required` is routed back to the verification step; anything else that is not
 * `authenticated` is sent to /login preserving the intended destination in `returnTo`.
 */
export function RequireAuth() {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();

  if (status === AUTH_STATUS.MFA_REQUIRED) {
    return <Navigate to="/login/mfa" replace />;
  }

  if (status !== AUTH_STATUS.AUTHENTICATED) {
    const returnTo = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }

  return <Outlet />;
}
