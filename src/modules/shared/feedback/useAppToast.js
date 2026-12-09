import { useTradingStore } from '../../../store/useTradingStore';

/**
 * Thin feedback adapter for the authentication / KYC / account-security modules.
 *
 * The existing ToastNotification host (rendered inside AppShell) is the application's
 * single notification surface, so new modules reuse it for consistency instead of
 * rendering a second overlapping toast stack. Only transient UI feedback flows through
 * here — no authentication or KYC *state* is written into the trading store.
 */
export function useAppToast() {
  const pushToast = useTradingStore((s) => s.pushToast);

  return {
    success: (title, message) => pushToast({ type: 'success', title, message }),
    error: (title, message) => pushToast({ type: 'error', title, message }),
    warning: (title, message) => pushToast({ type: 'warning', title, message }),
    info: (title, message) => pushToast({ type: 'info', title, message }),
  };
}
