import React from 'react';

export function TableFilters({ children, onReset, hasActiveFilters = false }) {
  return (
    <div className="bg-[#12161D] border border-[#232833] rounded-[8px] p-3 flex flex-wrap items-end gap-3">
      {children}
      {hasActiveFilters && onReset && (
        <button
          type="button"
          onClick={onReset}
          className="min-h-[44px] px-3.5 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[13px] font-medium text-[#9AA3B2] hover:text-[#E6E9EF] transition-colors"
        >
          Reset Filters
        </button>
      )}
    </div>
  );
}
