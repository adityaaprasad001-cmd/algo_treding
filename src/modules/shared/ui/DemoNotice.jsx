import React from 'react';
import { FlaskConical, TriangleAlert } from 'lucide-react';

/** Standardised disclosure for simulated (mock) behaviour. Never implies real verification. */
export function DemoNotice({ title = 'Demo mode', children, tone = 'info', className = '' }) {
  const isWarning = tone === 'warning';
  const Icon = isWarning ? TriangleAlert : FlaskConical;
  const styles = isWarning
    ? 'border-[#F5A524]/40 bg-[#F5A524]/10'
    : 'border-[#4C8DFF]/40 bg-[#4C8DFF]/10';

  return (
    <div role="note" className={`rounded-[8px] border px-3.5 py-3 flex items-start gap-2.5 ${styles} ${className}`}>
      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${isWarning ? 'text-[#F5A524]' : 'text-[#4C8DFF]'}`} aria-hidden="true" />
      <div className="min-w-0 text-[12px] leading-[17px]">
        <span className={`font-semibold uppercase tracking-[0.04em] ${isWarning ? 'text-[#F5A524]' : 'text-[#4C8DFF]'}`}>
          {title}
        </span>
        <div className="mt-0.5 text-[#E6E9EF]">{children}</div>
      </div>
    </div>
  );
}
