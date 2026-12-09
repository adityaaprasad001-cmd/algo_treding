import React from 'react';
import { CARD_CLASS } from './formStyles';

export function FormSection({
  title,
  description,
  icon: Icon = null,
  actions = null,
  children,
  className = '',
  bodyClassName = '',
  id,
}) {
  return (
    <section id={id} aria-label={title} className={`${CARD_CLASS} ${className}`}>
      <header className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#232833]">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-[#E6E9EF] leading-tight">{title}</h2>
          {description && <p className="mt-1 text-[12px] leading-[16px] text-[#9AA3B2]">{description}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {actions}
          {Icon && <Icon className="w-5 h-5 text-[#4C8DFF]" aria-hidden="true" />}
        </div>
      </header>
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
