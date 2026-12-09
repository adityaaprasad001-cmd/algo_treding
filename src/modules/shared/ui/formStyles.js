/**
 * Shared control styling for the authentication, KYC and account-security modules.
 * Mirrors the existing Phase 1 input pattern (44px min height, 8px radius, terminal palette)
 * so the new screens read as a native extension of the trading terminal.
 */
export function controlClass({ error = false, mono = false, className = '' } = {}) {
  return [
    'w-full min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border text-[14px] text-[#E6E9EF]',
    'placeholder:text-[#9AA3B2]/60 transition-colors',
    'disabled:opacity-60 disabled:cursor-not-allowed',
    'focus:border-[#4C8DFF]',
    error ? 'border-[#FF7A6E]' : 'border-[#232833]',
    mono ? 'tabular-nums-mono' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export const CARD_CLASS = 'bg-[#12161D] border border-[#232833] rounded-[8px]';

export const ERROR_TEXT_CLASS = 'mt-1.5 text-[12px] text-[#FF7A6E] flex items-start gap-1.5';
