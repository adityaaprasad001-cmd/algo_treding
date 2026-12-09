import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { DESIGN_TOKENS } from '../../constants/designTokens';
import { formatCurrency, formatSignedPnL } from '../../utils/formatters';

function EquityTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-[#0E1116] border border-[#232833] rounded-[6px] px-3 py-2 shadow-lg space-y-1">
      <div className="text-[11px] text-[#9AA3B2] tabular-nums-mono">{point.label}</div>
      <div className="text-[13px] font-semibold text-[#E6E9EF] tabular-nums-mono">
        Equity: {formatCurrency(point.equity)}
      </div>
      {!point.isBaseline && (
        <div className="text-[12px] tabular-nums-mono">
          <span className="text-[#9AA3B2]">Period Change: </span>
          <span className={point.stepPnl >= 0 ? 'text-[#3DD68C]' : 'text-[#FF7A6E]'}>
            {formatSignedPnL(point.stepPnl)}
          </span>
        </div>
      )}
    </div>
  );
}

export function EquityCurveChart({ data, startingEquity, endingEquity }) {
  const { colors, typography } = DESIGN_TOKENS;

  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#E6E9EF]">Equity Curve</h2>
          <p className="text-[12px] text-[#9AA3B2] tabular-nums-mono">
            Start {formatCurrency(startingEquity)} → Realized equity{' '}
            {formatCurrency(endingEquity)}
          </p>
        </div>
        {data.length > 0 && (
          <span className="tabular-nums-mono text-[14px] font-semibold text-[#E6E9EF]">
            {formatCurrency(endingEquity)}
          </span>
        )}
      </div>

      <div className="w-full h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 20, left: 8, bottom: 2 }}>
            <defs>
              <linearGradient id="equityAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors.accent} stopOpacity={0.22} />
                <stop offset="100%" stopColor={colors.accent} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke={colors.border}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="axisLabel"
              stroke={colors.secondaryText}
              tick={{
                fill: colors.secondaryText,
                fontSize: 11,
                fontFamily: typography.monoFont,
              }}
              tickLine={false}
              axisLine={{ stroke: colors.border }}
              minTickGap={24}
            />
            <YAxis
              domain={['auto', 'auto']}
              stroke={colors.secondaryText}
              tick={{
                fill: colors.secondaryText,
                fontSize: 11,
                fontFamily: typography.monoFont,
              }}
              tickLine={false}
              axisLine={false}
              width={82}
              tickFormatter={(val) => `₹${(val / 100000).toFixed(2)}L`}
            />
            <ReferenceLine
              y={startingEquity}
              stroke={colors.secondaryText}
              strokeDasharray="4 4"
              strokeOpacity={0.5}
            />
            <Tooltip content={<EquityTooltip />} />
            <Area
              type="monotone"
              dataKey="equity"
              stroke={colors.accent}
              strokeWidth={2}
              fill="url(#equityAreaFill)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
