import React, { useEffect, useState } from 'react';
import { Save, ShieldCheck, AlertTriangle } from 'lucide-react';
import { ORDER_STATUS } from '../../constants/tradingConstants';
import { useTradingStore } from '../../store/useTradingStore';
import { riskValidationService } from '../../services/riskValidationService';
import { PageHeader } from '../../components/common/PageHeader';
import { RiskUsageBar } from '../../components/common/RiskUsageBar';
import { ModeBadge } from '../../components/common/ModeBadge';
import { formatCurrency, formatTimeHMS } from '../../utils/formatters';

export function RiskPage() {
  const riskSettings = useTradingStore((s) => s.riskSettings);
  const accountCapital = useTradingStore((s) => s.account.capital);
  const todayPnl = useTradingStore((s) => s.account.todayPnl);
  const positions = useTradingStore((s) => s.positions);
  const orders = useTradingStore((s) => s.orders);
  const strategies = useTradingStore((s) => s.strategies);
  const dailyLossLimitBreached = useTradingStore((s) => s.dailyLossLimitBreached);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);
  const saveRiskSettings = useTradingStore((s) => s.saveRiskSettings);
  const updateStrategyCapital = useTradingStore((s) => s.updateStrategyCapital);

  const [formState, setFormState] = useState({
    dailyLossLimit: String(riskSettings.dailyLossLimit),
    maxCapitalPerStrategy: String(riskSettings.maxCapitalPerStrategy),
    maxOpenPositions: String(riskSettings.maxOpenPositions),
    maxOrderQty: String(riskSettings.maxOrderQty),
  });
  const [formErrors, setFormErrors] = useState({});

  const [strategyCapDrafts, setStrategyCapDrafts] = useState({});
  const [strategyCapErrors, setStrategyCapErrors] = useState({});

  useEffect(() => {
    setFormState({
      dailyLossLimit: String(riskSettings.dailyLossLimit),
      maxCapitalPerStrategy: String(riskSettings.maxCapitalPerStrategy),
      maxOpenPositions: String(riskSettings.maxOpenPositions),
      maxOrderQty: String(riskSettings.maxOrderQty),
    });
  }, [riskSettings]);

  useEffect(() => {
    const map = {};
    strategies.forEach((s) => {
      map[s.id] = String(s.allocatedCapital);
    });
    setStrategyCapDrafts(map);
  }, [strategies]);

  const metrics = riskValidationService.computeRiskUsageMetrics({
    todayPnl,
    positions,
    strategies,
    accountCapital,
    riskSettings,
  });

  const qtyRejectedOrders = orders.filter(
    (o) => o.status === ORDER_STATUS.REJECTED && o.reason === 'Qty limit'
  );

  const handleFieldChange = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = saveRiskSettings(formState);
    if (!res.ok) {
      setFormErrors(res.errors || {});
    } else {
      setFormErrors({});
    }
  };

  const handleSaveStrategyCapital = (strategyId) => {
    const val = strategyCapDrafts[strategyId];
    const res = updateStrategyCapital(strategyId, val);
    if (!res.ok) {
      setStrategyCapErrors((prev) => ({ ...prev, [strategyId]: res.error }));
    } else {
      setStrategyCapErrors((prev) => {
        const copy = { ...prev };
        delete copy[strategyId];
        return copy;
      });
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Risk"
        subtitle="Configure personal risk guardrails, monitor real-time utilization, and enforce strategy capital caps."
        lastUpdatedText={`Last updated ${formatTimeHMS(simulatedClockIso)}`}
      />

      {metrics.maxPositionsReached && (
        <div
          role="alert"
          className="p-3.5 rounded-[8px] border border-[#F5A524]/50 bg-[#F5A524]/15 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-[#F5A524] shrink-0 mt-0.5" />
          <div>
            <p className="text-[13px] font-semibold text-[#F5A524]">
              Maximum Open Positions Reached ({metrics.openPosCount} / {metrics.maxPos})
            </p>
            <p className="text-[12px] text-[#E6E9EF] mt-0.5">
              Open position count has reached your configured threshold. Additional position-opening market orders are blocked until exposure decreases.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Editable Risk Settings Form */}
        <section className="bg-[#12161D] border border-[#232833] rounded-[8px] p-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#232833]">
            <div>
              <h2 className="text-[15px] font-semibold text-[#E6E9EF]">
                Risk Limit Parameters
              </h2>
              <p className="text-[12px] text-[#9AA3B2]">
                Enforced centrally across all strategies and order pre-checks
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#4C8DFF] shrink-0" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            {/* 1. Daily Loss Limit */}
            <div>
              <label
                htmlFor="risk-daily-loss"
                className="block text-[12px] font-medium text-[#E6E9EF]"
              >
                Daily Loss Limit (₹)
              </label>
              <p className="text-[11px] text-[#9AA3B2] mb-1.5">
                Reaching this loss immediately stops all active strategies and locks Start buttons for the day.
              </p>
              <input
                id="risk-daily-loss"
                type="number"
                step="500"
                value={formState.dailyLossLimit}
                onChange={(e) => handleFieldChange('dailyLossLimit', e.target.value)}
                aria-invalid={Boolean(formErrors.dailyLossLimit)}
                className={`w-full min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border ${
                  formErrors.dailyLossLimit ? 'border-[#FF7A6E]' : 'border-[#232833]'
                } text-[14px] text-[#E6E9EF] tabular-nums-mono`}
              />
              {formErrors.dailyLossLimit && (
                <p role="alert" className="mt-1.5 text-[12px] text-[#FF7A6E]">
                  {formErrors.dailyLossLimit}
                </p>
              )}
            </div>

            {/* 2. Maximum Capital per Strategy */}
            <div>
              <label
                htmlFor="risk-max-strategy-cap"
                className="block text-[12px] font-medium text-[#E6E9EF]"
              >
                Maximum Capital per Strategy (₹)
              </label>
              <p className="text-[11px] text-[#9AA3B2] mb-1.5">
                Cannot be saved below any strategy&apos;s currently allocated capital (highest: {formatCurrency(metrics.highestStrategyCapital)}).
              </p>
              <input
                id="risk-max-strategy-cap"
                type="number"
                step="10000"
                value={formState.maxCapitalPerStrategy}
                onChange={(e) =>
                  handleFieldChange('maxCapitalPerStrategy', e.target.value)
                }
                aria-invalid={Boolean(formErrors.maxCapitalPerStrategy)}
                className={`w-full min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border ${
                  formErrors.maxCapitalPerStrategy
                    ? 'border-[#FF7A6E]'
                    : 'border-[#232833]'
                } text-[14px] text-[#E6E9EF] tabular-nums-mono`}
              />
              {formErrors.maxCapitalPerStrategy && (
                <p role="alert" className="mt-1.5 text-[12px] text-[#FF7A6E]">
                  {formErrors.maxCapitalPerStrategy}
                </p>
              )}
            </div>

            {/* 3. Maximum Open Positions */}
            <div>
              <label
                htmlFor="risk-max-open-pos"
                className="block text-[12px] font-medium text-[#E6E9EF]"
              >
                Maximum Open Positions
              </label>
              <p className="text-[11px] text-[#9AA3B2] mb-1.5">
                Triggers an amber warning state when concurrent open positions reach this count.
              </p>
              <input
                id="risk-max-open-pos"
                type="number"
                step="1"
                value={formState.maxOpenPositions}
                onChange={(e) => handleFieldChange('maxOpenPositions', e.target.value)}
                aria-invalid={Boolean(formErrors.maxOpenPositions)}
                className={`w-full min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border ${
                  formErrors.maxOpenPositions
                    ? 'border-[#FF7A6E]'
                    : 'border-[#232833]'
                } text-[14px] text-[#E6E9EF] tabular-nums-mono`}
              />
              {formErrors.maxOpenPositions && (
                <p role="alert" className="mt-1.5 text-[12px] text-[#FF7A6E]">
                  {formErrors.maxOpenPositions}
                </p>
              )}
            </div>

            {/* 4. Maximum Order Quantity */}
            <div>
              <label
                htmlFor="risk-max-order-qty"
                className="block text-[12px] font-medium text-[#E6E9EF]"
              >
                Maximum Order Quantity
              </label>
              <p className="text-[11px] text-[#9AA3B2] mb-1.5">
                Any single order exceeding this quantity is automatically rejected with reason &apos;Qty limit&apos;.
              </p>
              <input
                id="risk-max-order-qty"
                type="number"
                step="10"
                value={formState.maxOrderQty}
                onChange={(e) => handleFieldChange('maxOrderQty', e.target.value)}
                aria-invalid={Boolean(formErrors.maxOrderQty)}
                className={`w-full min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border ${
                  formErrors.maxOrderQty ? 'border-[#FF7A6E]' : 'border-[#232833]'
                } text-[14px] text-[#E6E9EF] tabular-nums-mono`}
              />
              {formErrors.maxOrderQty && (
                <p role="alert" className="mt-1.5 text-[12px] text-[#FF7A6E]">
                  {formErrors.maxOrderQty}
                </p>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-[8px] bg-[#4C8DFF] hover:bg-[#649CFF] text-[#0E1116] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Save Risk Settings</span>
              </button>
            </div>
          </form>
        </section>

        {/* Current Usage vs Configured Limits */}
        <section className="bg-[#12161D] border border-[#232833] rounded-[8px] p-5 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <div className="pb-4 border-b border-[#232833]">
              <h2 className="text-[15px] font-semibold text-[#E6E9EF]">
                Current Usage vs Configured Limits
              </h2>
              <p className="text-[12px] text-[#9AA3B2]">
                Real-time telemetry evaluated on every 1-second tick
              </p>
            </div>

            <RiskUsageBar
              label="1. Daily Loss Limit Usage"
              currentLabel={formatCurrency(metrics.lossAmount)}
              limitLabel={formatCurrency(riskSettings.dailyLossLimit)}
              percentage={metrics.dailyLossPct}
              status={
                dailyLossLimitBreached || metrics.dailyLossBreached
                  ? 'breached'
                  : metrics.dailyLossPct >= 75
                  ? 'warning'
                  : 'normal'
              }
              helperText={
                dailyLossLimitBreached
                  ? 'Daily loss limit breached — all strategy Start controls locked for today.'
                  : metrics.lossAmount === 0
                  ? 'Account P&L is currently net positive today.'
                  : 'Monitors cumulative realized + unrealized intraday loss.'
              }
            />

            <RiskUsageBar
              label="2. Highest Strategy Capital vs Per-Strategy Cap"
              currentLabel={formatCurrency(metrics.highestStrategyCapital)}
              limitLabel={formatCurrency(riskSettings.maxCapitalPerStrategy)}
              percentage={metrics.maxStratCapPct}
              status={metrics.maxStratCapPct >= 95 ? 'warning' : 'normal'}
              helperText="Individual strategy allocation guardrail."
            />

            <RiskUsageBar
              label="3. Total Strategy Allocation vs Account Capital"
              currentLabel={formatCurrency(metrics.totalAllocated)}
              limitLabel={formatCurrency(accountCapital)}
              percentage={metrics.totalAllocatedPct}
              status={
                metrics.totalAllocationExceeded
                  ? 'breached'
                  : metrics.totalAllocatedPct >= 95
                  ? 'warning'
                  : 'normal'
              }
              helperText={`Unallocated account capital available: ${formatCurrency(metrics.unallocatedCapital)} (${metrics.totalAllocatedPct.toFixed(1)}% allocated across ${strategies.length} strategies)`}
            />

            <RiskUsageBar
              label="4. Open Positions vs Maximum Open Positions"
              currentLabel={String(metrics.openPosCount)}
              limitLabel={String(riskSettings.maxOpenPositions)}
              percentage={metrics.openPosPct}
              status={metrics.maxPositionsReached ? 'warning' : 'normal'}
              helperText={
                metrics.maxPositionsReached
                  ? 'Limit reached — usage bar highlighted in orange and warning active.'
                  : `${riskSettings.maxOpenPositions - metrics.openPosCount} additional position slot(s) available.`
              }
            />

            <div className="p-3.5 rounded-[8px] bg-[#0E1116] border border-[#232833] space-y-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-[#E6E9EF]">
                  5. Maximum Single Order Quantity
                </span>
                <span className="tabular-nums-mono font-semibold text-[#E6E9EF]">
                  {riskSettings.maxOrderQty} qty max
                </span>
              </div>
              <p className="text-[11px] text-[#9AA3B2]">
                Orders rejected today for <code className="text-[#FF7A6E]">Qty limit</code>:{' '}
                <strong className="text-[#E6E9EF] tabular-nums-mono">
                  {qtyRejectedOrders.length}
                </strong>
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Per-Strategy Capital Allocation Guardrail Table */}
      <section className="bg-[#12161D] border border-[#232833] rounded-[8px] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#232833] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#E6E9EF]">
              Per-Strategy Capital Allocation
            </h2>
            <p className="text-[12px] text-[#9AA3B2]">
              Enforces per-strategy cap ({formatCurrency(riskSettings.maxCapitalPerStrategy)}) and account-wide capital ceiling ({formatCurrency(accountCapital)})
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-[6px] bg-[#0E1116] border border-[#232833] text-[12px] tabular-nums-mono">
            <span className="text-[#9AA3B2]">Allocated: </span>
            <span className="font-semibold text-[#E6E9EF]">
              {formatCurrency(metrics.totalAllocated)}
            </span>
            <span className="text-[#9AA3B2]"> / {formatCurrency(accountCapital)} · </span>
            <span className="text-[#9AA3B2]">Available: </span>
            <span className="font-semibold text-[#3DD68C]">
              {formatCurrency(metrics.unallocatedCapital)}
            </span>
          </div>
        </div>

        <div className="divide-y divide-[#232833]">
          {strategies.map((strat) => {
            const err = strategyCapErrors[strat.id];
            return (
              <div
                key={strat.id}
                className="px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#E6E9EF]">{strat.name}</span>
                    <ModeBadge mode={strat.mode} />
                  </div>
                  <div className="text-[11px] text-[#9AA3B2] tabular-nums-mono mt-0.5">
                    Current: {formatCurrency(strat.allocatedCapital)} · {strat.instruments.join(', ')}
                  </div>
                  {err && (
                    <p role="alert" className="mt-1 text-[12px] text-[#FF7A6E]">
                      {err}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label htmlFor={`cap-${strat.id}`} className="sr-only">
                    Allocated capital for {strat.name}
                  </label>
                  <input
                    id={`cap-${strat.id}`}
                    type="number"
                    step="10000"
                    value={strategyCapDrafts[strat.id] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStrategyCapDrafts((prev) => ({ ...prev, [strat.id]: val }));
                      if (strategyCapErrors[strat.id]) {
                        setStrategyCapErrors((prev) => {
                          const c = { ...prev };
                          delete c[strat.id];
                          return c;
                        });
                      }
                    }}
                    className={`w-[160px] min-h-[44px] px-3 rounded-[8px] bg-[#0E1116] border ${
                      err ? 'border-[#FF7A6E]' : 'border-[#232833]'
                    } text-[13px] text-[#E6E9EF] tabular-nums-mono text-right`}
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveStrategyCapital(strat.id)}
                    className="min-h-[44px] px-3.5 rounded-[8px] border border-[#232833] bg-[#0E1116] hover:bg-[#1A1F28] text-[12px] font-semibold text-[#E6E9EF] transition-colors"
                  >
                    Save
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
