# Algo Control — Personal Algorithmic Trading Control Panel (Phase 1)

**Document Reference:** `BRD-ALGO-001` | **Version:** `2.1` | **Phase:** `Phase 1 — Interactive Mock UI`

A single-owner, institutional-grade Personal Algorithmic Trading Control Panel built with **React (JavaScript ES6+ JSX)**, **Vite**, **Tailwind CSS**, **React Router DOM**, **Lucide React**, **Recharts**, and **Zustand**.

---

## Quick Start

```bash
npm install
npm run dev
```

Production build verification:

```bash
npm run build
npm run preview
```

---

## Implemented Modules

1. **Dashboard (`/`)**: 5-card account summary, 2:1 Intraday P&L Recharts curve (`09:15` to current simulated clock) + live Risk utilization bars, quick-control Strategies table, and 2:1 Open Positions + Latest 5 Alerts feed.
2. **Strategies (`/strategies`)**: Sortable (`Today's P&L`, `Status`) and filterable strategy table, status-accurate lifecycle controls (`Start`, `Pause`, `Stop`, `Acknowledge`), `Paper`/`Live` mode switching with mandatory confirmation for `LIVE`, and slide-over Strategy Detail Drawer (read-only engine parameters, timeframe, instruments, recent trades, and validated capital allocation).
3. **Positions & Orders (`/positions-orders`)**: Live mark-to-market positions with confirmation-gated `Square Off`, plus `Open` / `Executed` / `Rejected` order tabs with live counts, open-order cancellation, and explicit rejection reasons (`Qty limit`, RMS fault codes).
4. **Trade Log (`/trade-log`)**: Filter by date range, strategy, symbol, and P&L outcome (`All`, `Profit only`, `Loss only`), with RFC-4180 escaped browser CSV export of strictly filtered rows.
5. **Performance (`/performance`)**: Period selector (`Today`, `1W`, `1M`, `3M`, `1Y`, `All`) driving Portfolio Equity Curve, Daily/Session P&L bar chart, and per-strategy statistics (`Total P&L`, `Trades`, `Win Rate`, `Average Win`, `Average Loss`, `Maximum Drawdown`) derived directly from shared trade history.
6. **Risk (`/risk`)**: Centralized validation and configuration for `Daily Loss Limit`, `Maximum Capital per Strategy`, `Maximum Open Positions`, and `Maximum Order Quantity`, with inline error reporting and per-strategy capital guardrails.
7. **Logs (`/logs`)**: Newest-first operational audit log (`INFO`, `WARNING`, `ERROR`) recording all strategy lifecycle actions, mode changes, square-offs, order cancellations/rejections, risk changes, fault acknowledgments, and Kill Switch executions.

---

## Documented Phase 1 Assumptions

- **Market & Currency**: Because the BRD specifies a `09:15` intraday chart start and lists NSE/Indian brokers (`Zerodha Kite Connect`, `Upstox`, `Angel One`) in Section 16, Phase 1 uses NSE equity/index derivatives symbols (`NIFTY`, `BANKNIFTY`, `FINNIFTY`, `RELIANCE`, `HDFCBANK`, `TCS`, `INFY`, `SBIN`, `ICICIBANK`) and `₹` (INR) formatted to 2 decimal places (`en-IN`) with explicit `+` / `-` signs on all P&L values.
- **Safety & Scope**: Strictly single-owner Phase 1 mock simulation. No authentication/KYC, no strategy code editor, no backtester, and zero live broker connectivity or credential storage.
- **Phase 2 Engine Readiness**: All initial state hydration is isolated in `src/services/tradingDataProvider.js`, risk pre-checks in `src/services/riskValidationService.js`, and audit formatting in `src/services/loggingService.js`, allowing Phase 2 to replace the mock tick scheduler with WebSocket/REST broker-engine adapters without rewriting UI screens.
