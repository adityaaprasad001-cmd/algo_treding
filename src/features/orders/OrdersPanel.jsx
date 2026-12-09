import React, { useMemo, useState } from 'react';
import { ORDER_STATUS } from '../../constants/tradingConstants';
import { useTradingStore } from '../../store/useTradingStore';
import { DataTable } from '../../components/common/DataTable';
import { ModeBadge } from '../../components/common/ModeBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmationDialog } from '../../components/dialogs/ConfirmationDialog';
import { formatPrice, formatTimeHMS } from '../../utils/formatters';

const ORDER_TABS = [
  { id: ORDER_STATUS.OPEN, label: 'Open' },
  { id: ORDER_STATUS.EXECUTED, label: 'Executed' },
  { id: ORDER_STATUS.REJECTED, label: 'Rejected' },
];

export function OrdersPanel() {
  const orders = useTradingStore((s) => s.orders);
  const strategies = useTradingStore((s) => s.strategies);
  const cancelOpenOrder = useTradingStore((s) => s.cancelOpenOrder);

  const [activeTab, setActiveTab] = useState(ORDER_STATUS.OPEN);
  const [pendingCancelOrder, setPendingCancelOrder] = useState(null);

  const strategyMap = useMemo(
    () => Object.fromEntries(strategies.map((s) => [s.id, s])),
    [strategies]
  );

  const counts = useMemo(
    () => ({
      [ORDER_STATUS.OPEN]: orders.filter((o) => o.status === ORDER_STATUS.OPEN).length,
      [ORDER_STATUS.EXECUTED]: orders.filter((o) => o.status === ORDER_STATUS.EXECUTED).length,
      [ORDER_STATUS.REJECTED]: orders.filter((o) => o.status === ORDER_STATUS.REJECTED).length,
    }),
    [orders]
  );

  const visibleOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status === activeTab)
        .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()),
    [orders, activeTab]
  );

  const columns = [
    {
      key: 'time',
      header: 'Time',
      render: (ord) => (
        <div className="tabular-nums-mono whitespace-nowrap">
          <div className="text-[13px] text-[#E6E9EF]">{formatTimeHMS(ord.time)}</div>
          <div className="text-[11px] text-[#9AA3B2]">{ord.id}</div>
        </div>
      ),
    },
    {
      key: 'strategy',
      header: 'Strategy',
      render: (ord) => {
        const strat = strategyMap[ord.strategyId];
        return (
          <div className="flex items-center gap-2 min-w-[160px]">
            <span className="text-[13px] text-[#E6E9EF] truncate max-w-[200px]">
              {strat ? strat.name : ord.strategyId}
            </span>
            {strat && <ModeBadge mode={strat.mode} />}
          </div>
        );
      },
    },
    {
      key: 'symbol',
      header: 'Symbol',
      render: (ord) => (
        <span className="font-semibold text-[#E6E9EF] tabular-nums-mono whitespace-nowrap">
          {ord.symbol}
        </span>
      ),
    },
    {
      key: 'side',
      header: 'Side',
      render: (ord) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold uppercase tracking-[0.04em] ${
            ord.side === 'BUY'
              ? 'bg-[#1F7A52]/25 text-[#3DD68C] border border-[#3DD68C]/40'
              : 'bg-[#B3433D]/25 text-[#FF7A6E] border border-[#FF7A6E]/40'
          }`}
        >
          {ord.side}
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (ord) => (
        <span className="text-[12px] text-[#9AA3B2] font-medium uppercase tabular-nums-mono">
          {ord.type}
        </span>
      ),
    },
    {
      key: 'qty',
      header: 'Quantity',
      align: 'right',
      render: (ord) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">{ord.qty}</span>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      render: (ord) => (
        <span className="tabular-nums-mono text-[#E6E9EF]">
          ₹{formatPrice(ord.price)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (ord) => {
        if (ord.status === ORDER_STATUS.OPEN) {
          return (
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#F5A524]">
              <span className="w-2 h-2 rounded-full bg-[#F5A524]" />
              <span>Open</span>
            </span>
          );
        }
        if (ord.status === ORDER_STATUS.EXECUTED) {
          return (
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#3DD68C]">
              <span className="w-2 h-2 rounded-full bg-[#3DD68C]" />
              <span>Executed</span>
            </span>
          );
        }
        return (
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[#FF7A6E]">
              <span className="w-2 h-2 rounded-full bg-[#FF7A6E]" />
              <span>Rejected</span>
            </span>
            {ord.reason && (
              <div className="text-[11px] text-[#FF7A6E] font-medium">
                Reason: {ord.reason}
              </div>
            )}
          </div>
        );
      },
    },
  ];

  if (activeTab === ORDER_STATUS.OPEN) {
    columns.push({
      key: 'cancel',
      header: 'Action',
      align: 'right',
      render: (ord) => (
        <button
          type="button"
          onClick={() => setPendingCancelOrder(ord)}
          className="min-h-[44px] px-3 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[12px] font-medium text-[#E6E9EF] hover:text-[#FF7A6E] whitespace-nowrap transition-colors"
        >
          Cancel Order
        </button>
      ),
    });
  }

  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden">
      <div className="px-4 pt-3 border-b border-[#232833] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#E6E9EF]">Orders</h2>
          <p className="text-[12px] text-[#9AA3B2] pb-2 sm:pb-0">
            Active working orders, completed executions, and RMS/risk rejections
          </p>
        </div>

        {/* Exact three tabs: Open, Executed, Rejected */}
        <div role="tablist" aria-label="Order status tabs" className="flex items-center gap-1">
          {ORDER_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-3.5 text-[13px] font-medium border-b-2 inline-flex items-center gap-2 transition-colors ${
                  isSelected
                    ? 'border-[#4C8DFF] text-[#E6E9EF] bg-[#1A1F28]/60 rounded-t-[6px]'
                    : 'border-transparent text-[#9AA3B2] hover:text-[#E6E9EF]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-[4px] text-[11px] tabular-nums-mono ${
                    isSelected
                      ? 'bg-[#4C8DFF]/20 text-[#4C8DFF]'
                      : 'bg-[#0E1116] text-[#9AA3B2]'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={visibleOrders}
        rowKey="id"
        emptyNode={
          <EmptyState
            title={`No ${activeTab} orders`}
            description={
              activeTab === ORDER_STATUS.OPEN
                ? 'There are no pending working orders on the exchange book.'
                : activeTab === ORDER_STATUS.EXECUTED
                ? 'No orders have been executed in this session yet.'
                : 'No rejected orders recorded.'
            }
          />
        }
      />

      <ConfirmationDialog
        open={Boolean(pendingCancelOrder)}
        title="Cancel open order?"
        description="This immediately withdraws the selected working order from the broker order book."
        confirmLabel="Cancel Order"
        cancelLabel="Keep Order"
        variant="danger"
        onCancel={() => setPendingCancelOrder(null)}
        onConfirm={() => {
          if (pendingCancelOrder) {
            cancelOpenOrder(pendingCancelOrder.id);
          }
          setPendingCancelOrder(null);
        }}
      >
        {pendingCancelOrder && (
          <div className="p-3 rounded-[8px] bg-[#0E1116] border border-[#232833] text-[13px] space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#9AA3B2]">Order ID:</span>
              <span className="text-[#E6E9EF] tabular-nums-mono">
                {pendingCancelOrder.id}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9AA3B2]">Instrument:</span>
              <span className="text-[#E6E9EF] font-semibold tabular-nums-mono">
                {pendingCancelOrder.symbol}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9AA3B2]">Order Spec:</span>
              <span className="text-[#E6E9EF] tabular-nums-mono">
                {pendingCancelOrder.side} · {pendingCancelOrder.type} · {pendingCancelOrder.qty} qty @ ₹{formatPrice(pendingCancelOrder.price)}
              </span>
            </div>
          </div>
        )}
      </ConfirmationDialog>
    </section>
  );
}
