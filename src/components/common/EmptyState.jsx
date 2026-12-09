import React from 'react';

export function EmptyState({ title, description, action }) {
  return (
    <div className="py-10 px-4 text-center flex flex-col items-center justify-center">
      <p className="text-[14px] font-semibold text-[#E6E9EF]">{title}</p>
      {description && (
        <p className="mt-1 text-[13px] text-[#9AA3B2] max-w-md">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
