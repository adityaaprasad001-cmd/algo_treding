import React from 'react';
import { Circle, CircleDashed, FileSearch, Send, ShieldCheck, ShieldX, TriangleAlert } from 'lucide-react';
import { KYC_STATUS, KYC_STATUS_META } from '../constants/kycConstants';

const ICONS = {
  NOT_STARTED: Circle,
  IN_PROGRESS: CircleDashed,
  SUBMITTED: Send,
  UNDER_REVIEW: FileSearch,
  ACTION_REQUIRED: TriangleAlert,
  APPROVED: ShieldCheck,
  REJECTED: ShieldX,
};

const TONES = {
  neutral: 'border-[#232833] bg-[#1A1F28] text-[#9AA3B2]',
  info: 'border-[#4C8DFF]/50 bg-[#4C8DFF]/15 text-[#4C8DFF]',
  warning: 'border-[#F5A524]/50 bg-[#F5A524]/15 text-[#F5A524]',
  success: 'border-[#3DD68C]/50 bg-[#3DD68C]/15 text-[#3DD68C]',
  danger: 'border-[#FF7A6E]/50 bg-[#FF7A6E]/15 text-[#FF7A6E]',
};

/** Consistent KYC status badge — icon + label so status is never conveyed by colour alone. */
export function KycStatusBadge({ status, size = 'md', className = '' }) {
  const meta = KYC_STATUS_META[status] || KYC_STATUS_META[KYC_STATUS.NOT_STARTED];
  const Icon = ICONS[status] || Circle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border font-semibold uppercase tracking-[0.05em] whitespace-nowrap ${
        TONES[meta.tone] || TONES.neutral
      } ${size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'} ${className}`}
    >
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
