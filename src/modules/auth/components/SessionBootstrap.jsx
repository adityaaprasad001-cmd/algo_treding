import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { BrandMark } from '../../shared/ui/BrandMark';

/**
 * Resolves the mock session (session bootstrap) before any route renders so protected
 * routes never flash-redirect on refresh. Idempotent under React StrictMode.
 */
export function SessionBootstrap({ children }) {
  const isBootstrapping = useAuthStore((s) => s.isBootstrapping);

  useEffect(() => {
    useAuthStore.getState().bootstrap();
  }, []);

  if (isBootstrapping) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Restoring session"
        className="min-h-screen bg-[#0E1116] text-[#E6E9EF] flex flex-col items-center justify-center gap-4 p-6"
      >
        <BrandMark subtitle="Personal Algo Trading · Control Terminal" />
        <div className="flex items-center gap-2 text-[13px] text-[#9AA3B2]">
          <Loader2 className="w-4 h-4 animate-spin text-[#4C8DFF]" aria-hidden="true" />
          <span>Restoring session…</span>
        </div>
      </div>
    );
  }

  return children;
}
