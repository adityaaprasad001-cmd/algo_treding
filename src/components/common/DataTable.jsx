import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export function DataTable({
  columns,
  rows,
  rowKey,
  sortConfig,
  onSort,
  onRowClick,
  selectedRowId,
  emptyNode,
  compactRows = false,
}) {
  if (!rows || rows.length === 0) {
    return emptyNode || null;
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[#232833] bg-[#0E1116]/40">
            {columns.map((col) => {
              const isSorted = sortConfig?.key === col.key;
              const isSortable = Boolean(col.sortable && onSort);
              const alignClass =
                col.align === 'right'
                  ? 'text-right'
                  : col.align === 'center'
                  ? 'text-center'
                  : 'text-left';

              return (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-2.5 xl:px-3 ${
                    isSortable ? 'py-0' : 'py-2.5'
                  } text-[11px] font-semibold uppercase tracking-[0.04em] text-[#9AA3B2] whitespace-nowrap ${alignClass} ${
                    col.headerClassName || ''
                  }`}
                >
                  {isSortable ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.key)}
                      className={`min-h-[44px] px-1.5 -mx-1.5 inline-flex items-center gap-1 uppercase hover:text-[#E6E9EF] transition-colors ${
                        col.align === 'right' ? 'ml-auto' : ''
                      }`}
                    >
                      <span>{col.header}</span>
                      {isSorted ? (
                        sortConfig.direction === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-[#4C8DFF]" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-[#4C8DFF]" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#232833]">
          {rows.map((row) => {
            const id = typeof rowKey === 'function' ? rowKey(row) : row[rowKey || 'id'];
            const isSelected = selectedRowId && selectedRowId === id;

            return (
              <tr
                key={id}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`transition-colors ${
                  isSelected ? 'bg-[#1A1F28]' : 'hover:bg-[#1A1F28]/60'
                } ${onRowClick ? 'cursor-pointer' : ''}`}
              >
                {columns.map((col) => {
                  const alignClass =
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                      ? 'text-center'
                      : 'text-left';

                  return (
                    <td
                      key={col.key}
                      className={`px-2.5 xl:px-3 ${
                        compactRows ? 'py-1.5' : 'py-2.5'
                      } text-[13px] xl:text-[14px] text-[#E6E9EF] align-middle ${alignClass} ${
                        col.cellClassName || ''
                      }`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
