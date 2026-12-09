import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#4C8DFF] hover:bg-[#649CFF] active:bg-[#3F7DEB] text-[#0E1116] font-semibold border border-[#4C8DFF]',
  secondary:
    'bg-[#12161D] hover:bg-[#1A1F28] text-[#E6E9EF] font-medium border border-[#232833]',
  ghost:
    'bg-transparent hover:bg-[#1A1F28] text-[#9AA3B2] hover:text-[#E6E9EF] font-medium border border-transparent',
  danger:
    'bg-[#B3433D] hover:bg-[#C64A43] active:bg-[#9E3934] text-white font-semibold border border-[#FF7A6E]/40',
  dangerOutline:
    'bg-transparent hover:bg-[#B3433D]/15 text-[#FF7A6E] font-semibold border border-[#FF7A6E]/50',
  success:
    'bg-[#1F7A52] hover:bg-[#25905F] text-white font-semibold border border-[#3DD68C]/50',
};

const SIZES = {
  md: 'min-h-[44px] px-4 text-[14px]',
  sm: 'min-h-[44px] px-3 text-[13px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  icon: Icon = null,
  iconRight: IconRight = null,
  fullWidth = false,
  className = '',
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-[8px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : null}
      {children}
      {IconRight && !loading ? (
        <IconRight className="w-4 h-4 shrink-0" aria-hidden="true" />
      ) : null}
    </button>
  );
}
