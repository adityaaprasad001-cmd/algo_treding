import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Replicates the existing TopBar brand mark (AC tile + "Algo Control") exactly so the
 * authentication screens use the original application logo. No replacement logo is generated.
 */
export function BrandMark({ to = null, className = '', subtitle = null }) {
  const content = (
    <>
      <span
        aria-hidden="true"
        className="w-6 h-6 rounded-[6px] bg-[#1A1F28] border border-[#4C8DFF]/60 flex items-center justify-center text-[11px] font-bold text-[#4C8DFF] tabular-nums-mono"
      >
        AC
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] font-bold tracking-tight text-[#E6E9EF] whitespace-nowrap leading-tight">
          Algo Control
        </span>
        {subtitle && <span className="block text-[11px] text-[#9AA3B2] leading-tight mt-0.5">{subtitle}</span>}
      </span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={`inline-flex items-center gap-2 shrink-0 rounded-[6px] py-1 ${className}`}>
        {content}
      </Link>
    );
  }

  return <div className={`inline-flex items-center gap-2 ${className}`}>{content}</div>;
}
