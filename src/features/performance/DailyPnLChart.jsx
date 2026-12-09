import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { DESIGN_TOKENS } from '../../constants/designTokens';
import { formatSignedPnL } from '../../utils/formatters';

function DailyBarTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const val = Number(point.pnl) || 0;
  return (
    <div className="bg-[#0E1116] border border-[#232833] rounded-[6px] px-3 py-2 shadow-lg space-y-1">
      <div className="text-[11px] text-[#9AA3B2] tabular-nums-mono">{point.label}</div>
      <div className="text-[13px] font-semibold tabular-nums-mono">
        <span className={val >= 0 ? 'text-[#3DD68C]' : 'text-[#FF7A6E]'}>
          {formatSignedPnL(val)}
        </span>
      </div>
    </div>
  );
}

export function DailyPnLChart({ data, rangeId }) {
  const { colors, typography } = DESIGN_TOKENS;

  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#E6E9EF]">
            {rangeId === 'today' ? 'Today Realized Trade P&L' : 'Daily P&L'}
          </h2>
          <p className="text-[12px] text-[#9AA3B2]">
            {rangeId === 'today'
              ? 'Net realized profit/loss per closed trade today'
              : 'Net realized profit/loss aggregated by trading session'}
          </p>
        </div>
      </div>

      <div className="w-full h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 18, left: 6, bottom: 2 }}>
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
              minTickGap={20}
            />
            <YAxis
              stroke={colors.secondaryText}
              tick={{
                fill: colors.secondaryText,
                fontSize: 11,
                fontFamily: typography.monoFont,
              }}
              tickLine={false}
              axisLine={false}
              width={74}
              tickFormatter={(v) => {
                if (v === 0) return '₹0';
                const sign = v > 0 ? '+' : '-';
                return `${sign}₹${(Math.abs(v) / 1000).toFixed(1)}k`;
              }}
            />
            <ReferenceLine
              y={0}
              stroke={colors.secondaryText}
              strokeDasharray="4 4"
              strokeOpacity={0.6}
            />
            <Tooltip
              content={<DailyBarTooltip />}
              cursor={{ fill: colors.selectedSurface, opacity: 0.5 }}
            />
            <Bar dataKey="pnl" radius={[3, 3, 0, 0]} isAnimationActive={false}>
              {data.map((entry, idx) => (
                <Cell
                  key={`cell-${idx}`}
                  fill={entry.pnl >= 0 ? colors.profit : colors.loss}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
