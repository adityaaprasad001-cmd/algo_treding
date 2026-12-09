import React from 'react';
import { Info, CheckCircle2, TriangleAlert, CircleAlert } from 'lucide-react';

const TONES = {
  info: { box: 'border-[#4C8DFF]/40 bg-[#4C8DFF]/10', iconText: 'text-[#4C8DFF]', Fallback: Info },
  success: { box: 'border-[#3DD68C]/40 bg-[#3DD68C]/10', iconText: 'text-[#3DD68C]', Fallback: CheckCircle2 },
  warning: { box: 'border-[#F5A524]/40 bg-[#F5A524]/10', iconText: 'text-[#F5A524]', Fallback: TriangleAlert },
  danger: { box: 'border-[#FF7A6E]/40 bg-[#FF7A6E]/10', iconText: 'text-[#FF7A6E]', Fallback: CircleAlert },
};

export function NoticeBanner({
  tone = 'info',
  icon: Icon = null,
  title = null,
  children,
  className = '',
  role = 'status',
}) {
  const meta = TONES[tone] || TONES.info;
  const IconCmp = Icon || meta.Fallback;

  return (
    <div role={role} className={`rounded-[8px] border px-3.5 py-3 flex items-start gap-2.5 ${meta.box} ${className}`}>
      <IconCmp className={`w-4 h-4 shrink-0 mt-0.5 ${meta.iconText}`} aria-hidden="true" />
      <div className="min-w-0 text-[13px] leading-[19px] text-[#E6E9EF]">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
    </div>
  );
}
