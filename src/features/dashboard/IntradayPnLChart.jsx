import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { DESIGN_TOKENS } from '../../constants/designTokens';
import { useTradingStore } from '../../store/useTradingStore';
import { formatSignedPnL, formatTimeHMS } from '../../utils/formatters';
import { PnLValue } from '../../components/common/PnLValue';

function IntradayTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const val = Number(payload[0].value) || 0;
  return (
    <div className="bg-[#0E1116] border border-[#232833] rounded-[6px] px-3 py-2 shadow-lg">
      <div className="text-[11px] text-[#9AA3B2] tabular-nums-mono">
        Session Time: {label} IST
      </div>
      <div className="mt-1 text-[13px] font-semibold tabular-nums-mono">
        <span className={val >= 0 ? 'text-[#3DD68C]' : 'text-[#FF7A6E]'}>
          {formatSignedPnL(val)}
        </span>
      </div>
    </div>
  );
}

export function IntradayPnLChart() {
  const intradaySeries = useTradingStore((s) => s.intradaySeries);
  const todayPnl = useTradingStore((s) => s.account.todayPnl);
  const simulatedClockIso = useTradingStore((s) => s.simulatedClockIso);

  const { colors, typography } = DESIGN_TOKENS;
  const strokeColor = todayPnl >= 0 ? colors.profit : colors.loss;

  return (
    <section className="bg-[#12161D] border border-[#232833] rounded-[8px] p-3.5 h-full flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h2 className="text-[14px] font-semibold text-[#E6E9EF]">
            Intraday P&amp;L (09:15 – {formatTimeHMS(simulatedClockIso).slice(0, 5)})
          </h2>
          <p className="text-[11px] text-[#9AA3B2]">
            Cumulative realized + mark-to-market session P&amp;L across all strategies
          </p>
        </div>
        <PnLValue value={todayPnl} size="lg" />
      </div>

      <div className="w-full h-[185px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={intradaySeries}
            margin={{ top: 8, right: 22, left: 6, bottom: 2 }}
          >
            <CartesianGrid
              stroke={colors.border}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="time"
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
              stroke={colors.secondaryText}
              tick={{
                fill: colors.secondaryText,
                fontSize: 11,
                fontFamily: typography.monoFont,
              }}
              tickLine={false}
              axisLine={false}
              width={76}
              tickFormatter={(v) => {
                if (v === 0) return '₹0';
                const sign = v > 0 ? '+' : '-';
                const absK = Math.abs(v) / 1000;
                return `${sign}₹${absK.toFixed(1)}k`;
              }}
            />
            <ReferenceLine
              y={0}
              stroke={colors.secondaryText}
              strokeDasharray="4 4"
              strokeOpacity={0.65}
            />
            <Tooltip content={<IntradayTooltip />} />
            <Line
              type="monotone"
              dataKey="pnl"
              stroke={strokeColor}
              strokeWidth={2}
              dot={false}
              activeDot={{
                r: 4,
                fill: strokeColor,
                stroke: colors.background,
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
