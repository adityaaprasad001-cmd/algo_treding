# PHASE 1 FINAL INDEPENDENT AUDIT REPORT
## Personal Algo Trading — Control Panel UI (`BRD-ALGO-001` | Version `2.1`)

- **Audit Date:** 2026-12-04 (`Asia/Calcutta`)
- **Audited Artifact:** `/home/user` (`personal-algo-trading-control-panel@2.1.0`)
- **Authoritative Specification:** `/home/user/uploads/Personal_Algo_Trading_UI_BRD.pdf` (`BRD-ALGO-001`, v2.1, 2 December 2026, 10 pages)
- **Audit Mode:** Strictly Read-Only Independent Verification (zero source, configuration, style, dataset, or dependency modifications performed)
- **Evidence Directory:** `/home/user/audit-evidence/` (`01_dashboard_desktop.png` through `16_mobile_kill_switch_390.png`)

---

## 1. Executive Summary

An independent, end-to-end architectural, functional, mathematical, visual, security, and responsive audit was conducted on the Phase 1 implementation of the **Personal Algo Trading — Control Panel UI** against **BRD-ALGO-001 (v2.1)**. Rather than relying on the prior implementation summary (`README.md`), every source module (`58` files under `src/`), Vite production build, financial calculation routine, centralized risk rule, simulation tick loop, CSV export payload, and rendered DOM screen across five viewports (`1440×900`, `1280×800`, `834×1112`, `390×844`, `360×800`) was independently executed and verified.

### Headline Results

| Metric | Result | Notes |
| :--- | :--- | :--- |
| **Overall Audit Decision** | **APPROVED WITH CONDITIONS** | Zero P0/P1 blockers; 3 Medium (P2) & 5 Low (P3) defects logged for remediation before Phase 2 |
| **Functional Compliance (`FR-01` – `FR-22`)** | **95.45%** (`21 / 22` PASS, `1` PARTIAL) | `FR-18` marked `PARTIAL` due to forward-compounded multi-day Equity Curve baseline |
| **Non-Functional Compliance (`NFR-01` – `NFR-07`)** | **85.71%** (`6 / 7` PASS, `1` PARTIAL) | `NFR-06` / UI Spec marked `PARTIAL` due to 3 secondary control groups `< 44px` tall |
| **Combined `FR + NFR` Compliance (`29` total)** | **93.10%** (`27 / 29` PASS, `2` PARTIAL) | `0` FAIL, `0` BLOCKED, `0` NOT TESTED across BRD requirements |
| **Critical (`P0`) Defects** | **0** | Kill Switch, Square-Off, Live Mode confirmation, and Risk pre-checks operate reliably |
| **High (`P1`) Defects** | **0** | Directional LONG/SHORT P&L, Square-Off realized transition, and strategy stats are exact |
| **Medium (`P2`) Defects** | **3** | `DEF-01` (Equity Curve baseline), `DEF-02` (Square-off `entryTime`), `DEF-03` (Aggregate capital cap) |
| **Low (`P3`) Defects** | **5** | `DEF-04` (Sub-44px secondary pills), `DEF-05` (Scroll/sticky banners), `DEF-06` (`-₹0.00`), `DEF-07` (X-axis clip), `DEF-08` (Dead exports/reset toasts) |

### Summary Conclusion on Phase 1 Acceptance

Phase 1 **can be accepted with conditions**. All core trading control, safety, emergency shutdown, error-isolation, and single-owner monitoring capabilities work cohesively from one shared Zustand state model with zero runtime or console errors. Before connecting a live trading engine in Phase 2, the engineering team should resolve the three P2 items (`DEF-01`, `DEF-02`, `DEF-03`) and five P3 polish items documented in Section 12.

---

## 2. Audit Scope and Methodology

### 2.1 Documents Reviewed (Source Hierarchy Applied)

1. **Authoritative Specification:** `/home/user/uploads/Personal_Algo_Trading_UI_BRD.pdf` — all 10 pages extracted and cross-referenced (Document Control, Contents, Sections 1–17, FR-01..FR-22, Section 8 Risk & Safety Rules, Section 9 Data Requirements, Section 10 UI Specification, Section 11 NFR-01..NFR-07, Section 14 Acceptance Criteria, Section 16 Open Questions).
2. **Actual Source Code:** Complete static inspection of root config files (`package.json`, `vite.config.js`, `tailwind.config.js`, `postcss.config.js`, `index.html`) and all `58` JavaScript/JSX/CSS files in `/home/user/src/`.
3. **Independently Executed Application Behaviour:** Live Vite dev server (`http://localhost:5173`) exercised via automated headless Chromium (`Playwright v1.59 / Chromium v1255`) and Vite SSR module runner (`vite.createServer({ middlewareMode: true })`).
4. **Prior Implementation Report:** `/home/user/README.md` (inspected strictly as background reference; no standalone `PHASE_1_IMPLEMENTATION_REPORT.md` file existed on disk—the previous turn's report was delivered inline and summarized in `README.md`).

### 2.2 Complete Inventory of Inspected Implementation Files

- **Root Configuration (`5` files):** `package.json` (27 lines), `vite.config.js` (19 lines), `tailwind.config.js` (64 lines), `postcss.config.js` (7 lines), `index.html` (21 lines).
- **Entry, Routing & Styles (`4` files):** `src/main.jsx` (12), `src/app/App.jsx` (7), `src/app/router.jsx` (30), `src/styles/globals.css` (51).
- **Constants (`3` files):** `src/constants/designTokens.js` (31), `src/constants/navigation.js` (62), `src/constants/tradingConstants.js` (66).
- **Data, Services, Simulation, Store & Hooks (`7` files):** `src/data/initialMockData.js` (625), `src/services/tradingDataProvider.js` (61), `src/services/riskValidationService.js` (154), `src/services/loggingService.js` (28), `src/simulation/simulationEngine.js` (47), `src/store/useTradingStore.js` (950), `src/hooks/useMarketSimulation.js` (20).
- **Utilities (`3` files):** `src/utils/financialMath.js` (192), `src/utils/formatters.js` (96), `src/utils/csvExport.js` (30).
- **Shared Components (`21` files):**
  - `src/components/common/`: `DataTable.jsx` (103), `EmptyState.jsx` (14), `ErrorBoundary.jsx` (38), `ErrorState.jsx` (33), `LoadingState.jsx` (21), `ModeBadge.jsx` (25), `PageHeader.jsx` (28), `PnLValue.jsx` (30), `RiskUsageBar.jsx` (70), `StatCard.jsx` (43), `StatusBadge.jsx` (38), `TableFilters.jsx` (19).
  - `src/components/dialogs/`: `ConfirmationDialog.jsx` (96), `KillSwitchDialog.jsx` (55).
  - `src/components/feedback/`: `KillSwitchBanner.jsx` (32), `OperationalBanners.jsx` (96), `ToastNotification.jsx` (69).
  - `src/components/layout/`: `AppShell.jsx` (41), `MobileNav.jsx` (132), `Sidebar.jsx` (97), `SimulationControlsPopover.jsx` (116), `TopBar.jsx` (157).
- **Feature Modules (`19` files):**
  - `src/features/dashboard/`: `DashboardPage.jsx` (130), `DashboardStrategiesTable.jsx` (141), `IntradayPnLChart.jsx` (104), `LatestAlertsPanel.jsx` (73), `RiskSummaryPanel.jsx` (83).
  - `src/features/strategies/`: `StrategiesPage.jsx` (380), `StrategyActionsCell.jsx` (116), `StrategyDetailDrawer.jsx` (323), `LiveModeConfirmDialog.jsx` (47).
  - `src/features/positions/` & `orders/`: `PositionsOrdersPage.jsx` (69), `PositionsTable.jsx` (242), `OrdersPanel.jsx` (279).
  - `src/features/trade-log/`: `TradeLogPage.jsx` (407).
  - `src/features/performance/`: `PerformancePage.jsx` (149), `EquityCurveChart.jsx` (158), `DailyPnLChart.jsx` (89), `StrategyStatsTable.jsx` (93).
  - `src/features/risk/`: `RiskPage.jsx` (424).
  - `src/features/logs/`: `LogsPage.jsx` (196).
- **Existing Automated Tests in Repository:** `0` (`package.json` has `"dev"`, `"build"`, `"preview"` scripts only; no Vitest/Jest suite is bundled in the project).

### 2.3 Tools Used, Tests Executed, and Tests Not Executed

- **Executed:** Static AST/regex symbol & security scan; `npm audit --json`; `vite build` verification; direct SSR module execution of `financialMath.js`, `formatters.js`, `riskValidationService.js`, `tradingDataProvider.js`, and `useTradingStore.js`; Playwright Chromium E2E interaction testing, CSV file download inspection, computed CSS style/geometry extraction, and 35 route-viewport overflow assertions (`7` routes × `5` viewports).
- **Not Executed / Environment Limitations:**
  1. **Secondary Browser Engines (Firefox / WebKit):** Only Chromium (`v1255`) was installed in the sandbox environment; installing additional browser binaries was skipped per read-only/minimal-footprint audit rules. Cross-browser rendering on WebKit/Safari and Firefox is therefore **NOT TESTED**.
  2. **Screen-Reader Assistive Technology Voiceover:** Semantic ARIA attributes (`role="dialog"`, `aria-modal="true"`, `aria-live="polite"`, `role="progressbar"`, `<label htmlFor>`) and keyboard Escape handling were verified via DOM/Playwright, but live NVDA/VoiceOver audio readout could not be executed in a headless Linux container.

---

## 3. Project Architecture Assessment

### 3.1 State Management & Data Architecture

- **Single Shared Source of Truth:** `src/store/useTradingStore.js` (Zustand v5) holds all seven BRD Section 9 entities (`account`, `strategies`, `positions`, `orders`, `trades`, `riskSettings`, `logs`) alongside `intradaySeries` and simulation/staleness telemetry. All seven feature modules subscribe via granular Zustand selectors (`useTradingStore((s) => s.positions)`, etc.).
- **Zero Hardcoded UI Datasets:** Static scan confirmed that all mock seed records reside exclusively in `src/data/initialMockData.js` and are hydrated through `src/services/tradingDataProvider.js:18–59`.
- **Atomic Derived Recalculation:** Whenever prices tick (`tickSimulation`), a position is squared off (`squareOffPosition`), or Kill Switch executes (`executeKillSwitch`), `recomputeDerivedState()` (`useTradingStore.js:29–73`) recalculates strategy `todayPnl`, strategy `tradesToday`, account `todayPnl`, `usedMargin`, `availableMargin`, `account.mode`, and `intradaySeries` in a single synchronous `set(...)` call, preventing cross-screen drift.

### 3.2 Simulation Engine & Timer Hygiene

- **Single Scheduler:** `src/hooks/useMarketSimulation.js:9–19` registers exactly one `setInterval(tickSimulation, 1000)` inside `AppShell.jsx:14` and returns `() => clearInterval(intervalId)` on unmount. Static search across all `58` files confirmed **zero per-page or duplicate `setInterval` timers**.
- **Minor Timer Hygiene Observation:** `pushToast` (`useTradingStore.js:85–95`) schedules `setTimeout(..., 3800)` without storing timeout handles, and `TradeLogPage.jsx:33–36` uses a cleaned-up `160ms` hydration `setTimeout`. On `resetSimulationSnapshot()` (`useTradingStore.js:756–775`), existing toasts are not cleared (`DEF-08`).

### 3.3 Service Boundaries, Dead Code & Error Isolation

- **Error Isolation (`NFR-02`):** Verified in `src/components/layout/AppShell.jsx:17–33` and `src/features/dashboard/DashboardPage.jsx:73–122`. `<TopBar />` (containing the Kill Switch) and `<KillSwitchDialog />` sit **outside** the `<ErrorBoundary>` wrapping `<Outlet />`, and Dashboard wraps `IntradayPnLChart`, `RiskSummaryPanel`, `DashboardStrategiesTable`, `PositionsTable`, and `LatestAlertsPanel` in individual `<ErrorBoundary>` instances. A crash inside Recharts or any table cannot disable the Kill Switch.
- **Dead Exports & Unused Token Module (`DEF-08`, P3):**
  1. `src/constants/designTokens.js` exports `DESIGN_TOKENS`, which has **0 imports** anywhere in `src/`; components instead hardcode arbitrary Tailwind hex classes (`bg-[#12161D]`, `border-[#232833]`) rather than referencing `DESIGN_TOKENS` or the `terminal.*` theme keys configured in `tailwind.config.js:8–24`.
  2. `src/utils/financialMath.js:84–120` exports `buildPerformanceSeries`, which has **0 imports**; `src/features/performance/EquityCurveChart.jsx:105–157` implements a separate `buildChartPointsFromTrades` helper inside the chart component file.
  3. `src/utils/formatters.js:50–52` exports `formatInteger`, which has **0 imports**.

---

## 4. FR-01 to FR-22 Compliance Matrix

| Req ID | Priority | Expected Behaviour (BRD v2.1) | Actual Behaviour | Evidence (Files, Lines, Screenshots) | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | Must | Show broker connection status (Connected / Disconnected) with colour and text. | Displays `#3DD68C` dot + `Broker connected` when online; switches immediately to `#FF7A6E` dot + `Broker disconnected` (plus global red banner) when offline. | `TopBar.jsx:48–64, 118–136`; `OperationalBanners.jsx:24–46`; `01_dashboard_desktop.png`, `11_broker_disconnected_state.png` | **PASS** |
| **FR-02** | Must | Show market status (Open / Closed) and current time. | Displays green `#3DD68C` dot + `Market open · HH:MM:SS` on desktop (`Open HH:MM:SS` on mobile) advancing 1s per tick. | `TopBar.jsx:67–81, 138–140`; `simulationEngine.js:34–46`; `01_dashboard_desktop.png`, `14_mobile_dashboard_390.png` | **PASS** |
| **FR-03** | Must | Show today's total P&L across all strategies, with `+` or `-` sign and colour. | Displays signed tabular mono P&L (`+₹25,971.50` in `#3DD68C`; `-₹38,726.50` in `#FF7A6E`) equal to exact sum of all 6 strategies' `todayPnl`. | `TopBar.jsx:98–108`; `PnLValue.jsx:4–29`; `01_dashboard_desktop.png`, `13_daily_loss_limit_breach.png` | **PASS** |
| **FR-04** | Must | Show global trading mode badge: Paper or Live. Live must be visually distinct. | Renders `LIVE` badge with `#FF7A6E` border & `#B3433D`/15 red fill whenever `>=1` strategy is `live`, plus `{n} Live · {n} Paper` count (`PAPER` grey badge when 0 live). | `TopBar.jsx:84–93, 143–151`; `ModeBadge.jsx:4–25`; `useTradingStore.js:46, 68` | **PASS** |
| **FR-05** | Must | Kill switch button on every screen. Opens confirm dialog; on confirm, stops all strategies, cancels open orders, and (if ticked) squares off all positions. | Solid `#B3433D` red `Kill Switch` (`44px` tall) visible at top-right on all 7 routes & all 5 viewports (`360px`–`1440px`). Dialog checkbox ticked by default; stops active strategies, preserves `Error` on `STRAT-06`, cancels open orders, squares off all 4 positions into executed orders + trades, shows global kill banner, and logs `ERROR` event. | `TopBar.jsx:110–117`; `KillSwitchDialog.jsx:6–54`; `useTradingStore.js:595–680`; `09_kill_switch_dialog.png`, `10_global_kill_switch_banner.png`, `16_mobile_kill_switch_390.png` | **PASS** |
| **FR-06** | Must | Summary cards: total capital, used margin, available margin, today's P&L, open positions. | 5 cards across on desktop (`xl:grid-cols-5`): `₹25,00,000.00`, `₹11,01,585.50`, `₹13,98,414.50`, `+₹25,971.50`, and `4` (`Limit: 4 / 6 max`). | `DashboardPage.jsx:39–69`; `StatCard.jsx:3–42`; `01_dashboard_desktop.png` | **PASS** |
| **FR-07** | Must | Strategy cards/rows on Dashboard: name, status, mode, today's P&L, trades today, quick start/pause. | Renders Section-6-aligned Strategies table on desktop/tablet and purpose-built strategy cards on `<768px` mobile with name, instruments, mode, status, capital, today's P&L, trades today, and quick `Start`/`Pause`/`Stop`/`Acknowledge`. | `DashboardStrategiesTable.jsx:13–141`; `StrategyActionsCell.jsx:7–115`; `01_dashboard_desktop.png` | **PASS** |
| **FR-08** | Must | Intraday P&L line chart for today. | Recharts `LineChart` anchored at `09:15` (`₹0.00`) through current simulated minute (`14:18`), dashed zero `ReferenceLine`, live 1s endpoint update, dynamic `#3DD68C`/`#FF7A6E` stroke. | `IntradayPnLChart.jsx:33–103`; `initialMockData.js:391–417`; `01_dashboard_desktop.png`, `13_daily_loss_limit_breach.png` | **PASS** |
| **FR-09** | Should | Latest 5 alerts/log events with link to Logs. | Displays newest 5 `logs` entries with level pill (`ERROR`/`WARN`/`INFO`), strategy ID, `HH:MM:SS`, message, and working `View Logs` link to `/logs`. | `LatestAlertsPanel.jsx:32–73`; `11_broker_disconnected_state.png` | **PASS** |
| **FR-10** | Must | Strategy table with columns listed in section 5; sortable by P&L and status. | Displays `Strategy`, `Instruments`, `Mode`, `Status`, `Capital`, `Today's P&L`, `Trades`, `Actions` with working `asc`/`desc` sort toggles on `Status` and `Today's P&L`. | `StrategiesPage.jsx:57–196`; `DataTable.jsx:38–55`; `02_strategies_desktop.png` | **PASS** |
| **FR-11** | Must | Start, pause and stop actions per strategy. Status updates immediately: Running, Paused, Stopped, Error. | Exact BRD Section 6 action mapping (`Running` -> `Pause`+`Stop`; `Paused` -> `Start`+`Stop`; `Stopped` -> `Start` only; `Error` -> `Acknowledge` only). Updates propagate immediately to Dashboard, TopBar, and Logs. | `StrategyActionsCell.jsx:26–113`; `useTradingStore.js:169–248` | **PASS** |
| **FR-12** | Must | Switch a strategy between Paper and Live. Switching to Live requires confirmation. | Switching `PAPER -> LIVE` opens `LiveModeConfirmDialog`; confirming updates strategy badge to `LIVE`, updates TopBar `{n} Live` count, shows toast, and writes `WARNING` log. Switching `LIVE -> PAPER` executes directly and logs `INFO`. | `StrategiesPage.jsx:38–52`; `LiveModeConfirmDialog.jsx:5–46`; `useTradingStore.js:274–307` | **PASS** |
| **FR-13** | Must | Strategy detail view: description, instruments, timeframe, parameters (read-only), allocated capital, recent trades. | Slide-over `StrategyDetailDrawer` displays ID, mode, status, fault alert (if Error), description, timeframe, today's P&L, trades today, instruments, capital editor, read-only `params` key-value list, and recent 6 trades. | `StrategyDetailDrawer.jsx:15–322`; `03_strategy_detail_drawer.png` | **PASS** |
| **FR-14** | Must | Strategy in Error status shows the error message and cannot be started until acknowledged. | `STRAT-06` displays red `Error` badge + `ERR_RMS_408` error text, hides `Start`, blocks programmatic `startStrategy('STRAT-06')`, and transitions to `Stopped` only after clicking `Acknowledge`. | `StatusBadge.jsx:29–34`; `riskValidationService.js:103–108`; `useTradingStore.js:250–272`; `02_strategies_desktop.png`, `03_strategy_detail_drawer.png` | **PASS** |
| **FR-15** | Must | Open positions: symbol, strategy, side, qty, avg price, LTP, P&L; square-off button per row with confirm. | Displays all 8 columns (and mobile cards); clicking `Square Off` opens confirmation modal showing live LTP & estimated realized P&L, removes position on confirm, updates margin/P&L, creates executed closing order + completed trade, and logs event. | `PositionsTable.jsx:12–241`; `useTradingStore.js:339–409`; `04_positions_and_orders.png` | **PASS** |
| **FR-16** | Must | Orders with tabs Open / Executed / Rejected: time, strategy, symbol, side, type, qty, price, status; cancel for open orders; rejection reason shown. | Exact 3 tabs with live badge counts (`Open 3`, `Executed 6`, `Rejected 3`), confirmation-gated `Cancel Order` on open orders, and explicit `Reason: Qty limit` / `Reason: RMS trigger sync timeout (ERR_RMS_408)` on rejected orders. | `OrdersPanel.jsx:15–278`; `useTradingStore.js:411–433`; `04_positions_and_orders.png` | **PASS** |
| **FR-17** | Must | Trade log filters: date range, strategy, symbol, profit/loss only. Export filtered rows to CSV. | All 5 filter dimensions work individually and in combination. Downloaded CSV verified on disk: exact 9-column header, RFC-4180 quoting on commas (`"04 Dec 2026, 09:51:10"`, `"+₹3,900.00"`), and strictly filtered rows exported. | `TradeLogPage.jsx:20–406`; `csvExport.js:1–30`; `05_trade_log.png` | **PASS** |
| **FR-18** | Must | Performance: equity curve and daily P&L chart for selected date range (Today, 1W, 1M, 3M, 1Y, All). | Both Recharts render and update dynamically across all 6 ranges. **Partial defect (`DEF-01`):** On multi-day ranges (`1W`–`All`), Equity Curve starts at `₹25,00,000.00` at the *start* of each range and compounds forward (ending at `₹25,55,556.00` on `1M` and `₹26,59,256.00` on `All`), conflicting with Dashboard's current `Total Capital` (`₹25,00,000.00`) and omitting a Day-0 baseline point. | `PerformancePage.jsx:21–148`; `EquityCurveChart.jsx:39–157`; `DailyPnLChart.jsx:31–88`; `06_performance.png` | **PARTIAL** |
| **FR-19** | Must | Per-strategy stats table: total P&L, trades, win rate, avg win, avg loss, max drawdown. | Independently recalculated across all 6 strategies for `Today`, `1W`, `1M`, `3M`, `1Y`, and `All`; 100% mathematical match with trade ledger. | `StrategyStatsTable.jsx:7–92`; `financialMath.js:126–191`; `06_performance.png` | **PASS** |
| **FR-20** | Must | Risk settings form for the limits in section 8, with save and current-usage bars. | Editable form for all 4 limits + live `RiskUsageBar` meters + per-strategy capital editor. Inline validation blocks saving `maxCapitalPerStrategy < ₹5,00,000.00` or strategy capital `> ₹6,00,000.00`. | `RiskPage.jsx:12–423`; `riskValidationService.js:31–153`; `07_risk.png` | **PASS** |
| **FR-21** | Must | Logs table: time, level, strategy, message; filter by level and strategy; newest first. | Renders newest-first audit stream with `Level` (`INFO`, `WARNING`, `ERROR`) and `Strategy` (`SYSTEM` + `STRAT-01..06`) filters; records all required operator and system events. | `LogsPage.jsx:40–195`; `loggingService.js:1–28`; `08_logs.png` | **PASS** |
| **FR-22** | Must | Toast alert on screen for errors, rejected orders, risk breaches and kill switch events. | Custom accessible `ToastNotification` stack displays color- + icon-differentiated alerts on errors, `Qty limit` rejections, daily loss breaches, broker disconnects, mode switches, square-offs, and Kill Switch execution. | `ToastNotification.jsx:5–68`; `useTradingStore.js:85–95`; `10_global_kill_switch_banner.png`, `11_broker_disconnected_state.png`, `13_daily_loss_limit_breach.png` | **PASS** |

---

## 5. Financial Calculation Audit

All calculations in `src/utils/financialMath.js`, `src/utils/formatters.js`, and `src/store/useTradingStore.js` were independently executed via Vite SSR and verified by hand arithmetic.

### 5.1 Position Unrealized P&L (`calculatePositionPnL`, `src/utils/financialMath.js:6–15`)

Formula implemented:
- **LONG (`BUY`):** `Math.round(((ltp - avgPrice) * qty) * 100) / 100`
- **SHORT (`SELL` / `SHORT`):** `Math.round(((avgPrice - ltp) * qty) * 100) / 100`

| Test Case | Direction | Avg Price | LTP | Qty | Expected Arithmetic | Observed Output | Status |
| :--- | :--- | ---: | ---: | ---: | :--- | ---: | :--- |
| Profitable LONG | `BUY` | `100.00` | `110.00` | `10` | `(110 - 100) × 10 = +100.00` | `100` (`+₹100.00`) | **PASS** |
| Losing LONG | `BUY` | `100.00` | `92.50` | `10` | `(92.5 - 100) × 10 = -75.00` | `-75` (`-₹75.00`) | **PASS** |
| Initial `POS-101` (`NIFTY 31DEC FUT`) | `BUY` | `24,385.50` | `24,442.25` | `150` | `(24442.25 - 24385.50) × 150 = +8,512.50` | `8512.5` (`+₹8,512.50`) | **PASS** |
| Initial `POS-102` (`BANKNIFTY 31DEC FUT`) | `SELL` | `52,490.00` | `52,398.50` | `60` | `(52490.00 - 52398.50) × 60 = +5,490.00` | `5490` (`+₹5,490.00`) | **PASS** |
| Initial `POS-103` (`RELIANCE`) | `BUY` | `1,312.40` | `1,319.85` | `200` | `(1319.85 - 1312.40) × 200 = +1,490.00` | `1490` (`+₹1,490.00`) | **PASS** |
| Initial `POS-104` (`HDFCBANK`) | `SELL` | `1,794.00` | `1,801.20` | `180` | `(1794.00 - 1801.20) × 180 = -1,296.00` | `-1296` (`-₹1,296.00`) | **PASS** |
| Zero P&L | `BUY` | `24,385.50` | `24,385.50` | `150` | `0 × 150 = 0.00` | `0` (`₹0.00`) | **PASS** |
| Fractional move | `BUY` | `100.10` | `100.25` | `33` | `0.15 × 33 = +4.95` | `4.95` (`+₹4.95`) | **PASS** |
| Large quantity | `SELL` | `1,312.45` | `1,308.10` | `25,000` | `4.35 × 25000 = +108,750.00` | `108750` (`+₹1,08,750.00`) | **PASS** |

### 5.2 Realized vs. Unrealized P&L & Square-Off Transition (`useTradingStore.js:339–409`)

1. **Initial Session State (`t = 0`):**
   - Open Positions Unrealized P&L = `8,512.50 + 5,490.00 + 1,490.00 - 1,296.00 = +₹14,196.50`.
   - Today's Completed Trades Realized P&L (`TRD-2403`..`TRD-2408`, 6 trades on `2026-12-04`) = `3,900.00 + 3,870.00 - 2,075.00 + 2,296.00 + 1,160.00 + 2,624.00 = +₹11,775.00`.
   - Expected `account.todayPnl` = `14,196.50 + 11,775.00 = +₹25,971.50`.
   - Observed `account.todayPnl` = **`25971.5`** (`+₹25,971.50`); sum of `strategies[0..5].todayPnl` = **`25971.5`**. Exact match.
2. **Square-Off Double-Counting Verification (`squareOffPosition('POS-101')`):**
   - Before square-off: `STRAT-01.todayPnl = +12,412.50` (`+3,900.00` realized + `+8,512.50` unrealized), `STRAT-01.tradesToday = 1`, `account.todayPnl = +25,971.50`, `account.usedMargin = ₹11,01,585.50`.
   - Immediately after `squareOffPosition('POS-101')`: `POS-101` removed from `positions`; exactly `1` trade (`pnl = +8,512.50`) added to `trades`; `STRAT-01.tradesToday = 2`; `STRAT-01.todayPnl = +12,412.50` (zero double counting); `account.todayPnl = +25,971.50`; `account.usedMargin` reduced by `24,385.50 × 150 × 0.14 = ₹5,12,095.50` to **`₹5,89,490.00`**. **PASS** (note `DEF-02` regarding hardcoded `entryTime: '2026-12-04T10:30:00'` on the generated `Trade`).
3. **Dashboard vs. Performance Intentional Scope Distinction:**
   - Dashboard `Today's P&L` (`+₹25,971.50`) includes **realized + open unrealized** P&L, whereas Performance (`Today` = `+₹11,775.00`) explicitly labels its metric `Period Realized P&L` (`Closed executions in period`) computed strictly from completed `trades`.

### 5.3 Account Margin & Capital Formulas (`financialMath.js:20–29`)

- **Documented Assumption Check:** The BRD does not prescribe a broker SPAN+Exposure margin formula. `calculateUsedMargin` multiplies each open position's entry notional (`avgPrice × qty`) by an instrument-specific `marginRate` (`0.14` NIFTY FUT, `0.15` BANKNIFTY FUT, `0.20` cash equity; fallback `0.22`):
  - `POS-101`: `24,385.50 × 150 × 0.14 = 512,095.50`
  - `POS-102`: `52,490.00 × 60 × 0.15 = 472,410.00`
  - `POS-103`: `1,312.40 × 200 × 0.20 = 52,496.00`
  - `POS-104`: `1,794.00 × 180 × 0.20 = 64,584.00`
  - Sum = **`₹11,01,585.50`**; `availableMargin = 2,500,000.00 - 1,101,585.50 = ₹13,98,414.50`. Mathematically exact; however, this `marginRate` assumption is not documented in `README.md` (which only notes NSE symbols/INR).

### 5.4 Performance Statistics & Drawdown Methodology (`financialMath.js:126–191`, `EquityCurveChart.jsx:105–157`)

1. **Independent Recalculation (`1W` Range = 7 days `2026-11-28` to `2026-12-04`, `15` trades):**
   - `STRAT-01`: Trades = `3` (`+3,900`, `+8,775`, `+9,450`) → `totalPnl = +22,125.00`, `winRate = 100.0%`, `avgWin = +7,375.00`, `avgLoss = 0`, `maxDrawdown = 0`. Observed: **exact match**.
   - `STRAT-02`: Trades = `3` chronologically:
     - `2026-11-29` (`5 daysAgo`): `(52085 - 51940) × 60 = +8,700` → `cum = +8,700`, `peak = +8,700`, `dd = 0`
     - `2026-12-03` (`1 daysAgo`): `(52180 - 52245) × 60 = -3,900` → `cum = +4,800`, `peak = +8,700`, `dd = 4,800 - 8,700 = -3,900`
     - `2026-12-04` (`today`): `+3,870` → `cum = +8,670`, `peak = +8,700`, `dd = -30`
     - Expected: `totalPnl = +8,670.00`, `trades = 3`, `winRate = 66.7%`, `avgWin = (8700 + 3870)/2 = +6,285.00`, `avgLoss = -3,900.00`, `maxDrawdown = -3,900.00`. Observed: **exact match**.
   - Sum across all 6 strategies (`1W` = `44,416`, `1M` = `55,556`, `3M` = `105,446`, `1Y` = `140,456`, `All` = `159,256`) matches direct trade ledger sum across all 6 ranges.
   - **Zero/Breakeven Trade Note:** In `calculateStrategyPerformanceStats` (`financialMath.js:157–161`), `pnl > 0` counts as a win and `pnl < 0` counts as a loss, so a `pnl === 0` trade increments `count` (denominator of `winRate`, matching BRD Glossary `"Percentage of trades that made a profit"`) without diluting `avgWin` or `avgLoss`. Division-by-zero is safely guarded for empty, all-winning, and all-losing histories.
2. **Drawdown Methodology Explained:**
   - **Per-strategy table (`financialMath.js:152–166`):** Computes absolute currency peak-to-trough decline (`cumulative - peak`, initialized at `peak = 0`) across chronologically sorted individual trades for that strategy.
   - **Portfolio summary card (`PerformancePage.jsx:48–54`):** Computes currency peak-to-trough decline across `chartPoints` (which are per-trade on `Today` and **daily-aggregated** on `1W`–`All`, so intraday intra-session drawdowns on past days are smoothed at daily close granularity).
   - **Equity Curve Forward-Compounding Issue (`DEF-01`, P2):** `buildChartPointsFromTrades` (`EquityCurveChart.jsx:139–156`) starts `running = 2,500,000` at the beginning of whichever historical range is selected, causing ending equity to read `₹25,44,416.00` (`1W`), `₹25,55,556.00` (`1M`), and `₹26,59,256.00` (`All`), whereas current `account.capital` on Dashboard is `₹25,00,000.00`.

### 5.5 Currency and Number Formatting (`formatters.js:3–52`)

- `en-IN` grouping (`₹25,00,000.00`), two decimal places, explicit `+`/`-` signs on all non-zero P&L values, and `.tabular-nums-mono` (`font-variant-numeric: tabular-nums`) are consistently applied.
- **Formatting Defect (`DEF-06`, P3):** `formatCurrency(-0.003)` returns `"-₹0.00"` and `formatPrice(-0.003)` returns `"-0.00"` because `if (numeric < 0)` is evaluated before 2-decimal rounding (`formatSignedPnL` properly uses a `±0.004` deadband and outputs `"₹0.00"`).

---

## 6. Risk and Safety Audit

`src/services/riskValidationService.js` was audited alongside every caller (`useTradingStore.js`, `DashboardPage.jsx`, `RiskSummaryPanel.jsx`, `OperationalBanners.jsx`, `StrategyActionsCell.jsx`, `RiskPage.jsx`). Risk logic is genuinely centralized in `riskValidationService`.

| Test Case | Input / Scenario | Expected Outcome | Observed Outcome | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Order qty `== maxOrderQty` (`500`) | Accepted (`valid: true`) | `{ valid: true, reason: null }`; order created cleanly | **PASS** |
| **TC-02** | Order qty `== maxOrderQty + 1` (`501`) | Rejected with reason `'Qty limit'` + toast + `WARNING` log | `{ valid: false, reason: 'Qty limit' }`; rejected order appended to `Rejected` tab, toast & log emitted | **PASS** |
| **TC-03** | Open positions `== maxOpenPositions` (`6 / 6`) | Warning banner shown & usage bar turns orange (`#F5A524`) | `isMaxOpenPositionsReached(6, risk) === true`; global amber banner rendered (`OperationalBanners.jsx:84–93`) and `RiskUsageBar` bar color `#F5A524` | **PASS** |
| **TC-04** | Market order when positions `== 6 / 6` (incl. rapid triple call `4 → 5 → 6 → 7`) | 5th & 6th succeed; 7th rejected before state mutation | Synchronous test: `r1: {ok:true}`, `r2: {ok:true}`, `r3: {ok:false, reason:'Max open positions limit reached'}`, `positions.length === 6` | **PASS** |
| **TC-05** | Strategy capital `== maxCapitalPerStrategy` (`₹6,00,000`) | Accepted & logged | `{ valid: true, error: null }`; saved and logged | **PASS** |
| **TC-06** | Strategy capital `> maxCapitalPerStrategy` (`₹6,00,001`) OR lowering limit `< ₹5,00,000` | Blocked before state mutation; inline error explains offending amount/strategy | Both blocked cleanly with inline `role="alert"` message (`RiskPage.jsx:200–204, 381–385`). *Note `DEF-03`: aggregate sum across all 6 strategies is not capped against `account.capital` (`₹25,00,000`).* | **PASS** *(per-strategy)* / **DEF-03** *(aggregate)* |
| **TC-07** | Daily P&L just above loss limit (`-₹34,999.99` vs `-₹35,000.00`) | Strategies remain running (`false`) | `isDailyLossLimitBreached(-34999.99, risk) === false` | **PASS** |
| **TC-08** | Daily P&L exactly at limit (`-₹35,000.00`) | Breached (`true`): active strategies set to `'Stopped - loss limit'`, Start disabled, red banner + toast + `ERROR` log | `isDailyLossLimitBreached(-35000, risk) === true`; all non-Error strategies set to `Stopped - loss limit` (`13_daily_loss_limit_breach.png`) | **PASS** |
| **TC-09** | Daily P&L beyond limit (`-₹35,000.01`) across 5 consecutive 1s ticks | Breached once; no duplicate breach logs on subsequent ticks | Guard `if (breachedNow && !state.dailyLossLimitBreached)` (`useTradingStore.js:138`) produced exactly `1` breach log across 5 ticks | **PASS** |
| **TC-10** | Attempt to restart any strategy after daily loss breach (incl. acknowledging `STRAT-06` Error first) | Blocked (`Start` button `disabled` + store guard rejects `startStrategy`) | `Start` buttons disabled in DOM (`startDisabledOnLossBreach: true`); `canStartStrategy` returns `{ allowed: false }` | **PASS** |
| **TC-11** | Broker disconnection followed by `Start` attempt | Red topbar pill, global red banner on all screens, `Start` buttons disabled | Verified (`11_broker_disconnected_state.png`); `Start` buttons disabled; recovery on `Reconnect Broker` restores controls | **PASS** |
| **TC-12** | Stale market data (`>5s` paused feed) followed by `Start` attempt | Stale-data warning banner shown (`NFR-02`) | Amber stale-data banner appears (`12_stale_data_warning.png`). Note: `canStartStrategy` does **not** disable `Start` during stale data (`allowed: true`), which matches BRD Section 8 (only Broker Disconnected and Daily Loss Limit disable `Start`), though operators should heed the warning banner. | **PASS** |

> **Operational Risk Specialist Observation:** On automatic Daily Loss Limit breach (`useTradingStore.js:138–158`), active strategies transition to `Stopped - loss limit` (halting new signal entries per BRD Section 8), while existing open exchange positions remain open unless manually squared off or closed via Kill Switch. This matches the literal BRD specification, though Phase 2 engine integration should clarify whether engine-side loss limits also auto-square-off open exposure.

---

## 7. Simulation and Data Consistency Audit

- **1-Second Scheduler (`useMarketSimulation.js`, `simulationEngine.js`):** Fires every `1000ms`. `computeNextSimulatedPositions` combines a deterministic sine wave with bounded jitter and snaps every price delta strictly to `tickSize = 0.05` (`Math.round(rawDelta / tickSize) * tickSize`), preventing sub-paise floating-point drift.
- **Simulated Exchange Clock:** Advances `simulatedClockIso` by `+1s` per tick (`14:18:24 → 14:18:25...`) and updates or appends the current `HH:MM` point on `intradaySeries`. *(Minor observation: if left running for `>1h 12m` past `15:30:00`, `advanceSimulatedClock` does not automatically flip `account.marketOpen` to `false`).*
- **Stale-Data Watchdog (`useTradingStore.js:104–113`):** Tracks wall-clock `lastUpdatedWallMs`. When `feedPaused` or `!brokerConnected` halts ticks for `>= 5000ms`, `isStaleData` flips to `true` and updates `staleSeconds` (`6s`, `7s`, ...). Resuming the feed immediately resets `isStaleData: false` and `staleSeconds: 0` on the next tick (`staleClearedAfterResume: true`).
- **Reset Mock Session (`useTradingStore.js:756–775`):** Verified programmatically: restores `4` positions, `12` orders, `41` trades, `10` logs, default `riskSettings` (`35000 / 600000 / 6 / 500`), `dailyLossLimitBreached: false`, and `killSwitchBanner: null`. Minor defect (`DEF-08`): prior active toast notifications remain on screen until their `3.8s` timer expires rather than clearing immediately on reset.

---

## 8. Visual Design Audit

### 8.1 Design Token & Computed DOM Verification

Computed styles were extracted directly from the live Chromium DOM at `1440×900`:

| Token / Spec | BRD Section 10 Requirement | Observed Computed DOM Value | Compliance |
| :--- | :--- | :--- | :--- |
| **Background** | `#0E1116` (`rgb(14, 17, 22)`) | `rgb(14, 17, 22)` on `<body>` | **PASS** |
| **Surface** | `#12161D` (`rgb(18, 22, 29)`) | `rgb(18, 22, 29)` on TopBar, Sidebar, StatCards, Panels | **PASS** |
| **Selected Surface** | `#1A1F28` (`rgb(26, 31, 40)`) | `#1A1F28` on active nav item & selected table rows | **PASS** |
| **Border** | `#232833` (`rgb(35, 40, 51)`) | `rgb(35, 40, 51)` (`1px solid`) across panels & dividers | **PASS** |
| **Primary Text** | `#E6E9EF` (`rgb(230, 233, 239)`) | `rgb(230, 233, 239)` (contrast `14.91:1` on Surface) | **PASS** |
| **Secondary Text** | `#9AA3B2` | `#9AA3B2` (contrast `7.13:1` on Surface, `6.50:1` on Selected) | **PASS** |
| **Accent** | `#4C8DFF` | `#4C8DFF` active nav dot/icon, active tab border, links (`5.66:1`) | **PASS** |
| **Profit / Running** | `#3DD68C` (fill `#1F7A52`) | `#3DD68C` text/dot (`9.67:1`), `#1F7A52`/25 fill on Start/BUY | **PASS** |
| **Loss / Error / Kill** | `#FF7A6E` (fill `#B3433D`) | `rgb(179, 67, 61)` (`#B3433D`) solid Kill Switch (`5.55:1` white text), `#FF7A6E` negative P&L & Error | **PASS** |
| **Warning / Paused** | `#F5A524` | `#F5A524` Paused dot/text (`8.88:1`), orange limit-hit bars | **PASS** |
| **UI Font & Sizes** | `Inter` `14px` base; `22px` bold title; `11–12px` labels | `Inter` `14px` body; `22px` (`700`) `<h1>`; `11px` uppercase labels | **PASS** |
| **Financial Font** | `JetBrains Mono` tabular figures | `"JetBrains Mono"`, `font-variant-numeric: tabular-nums` | **PASS** |
| **Corner Radius & Sidebar** | `8px` radius; `~220px` left menu | `8px` card radius; `220px` desktop sidebar (`196px` on tablet) | **PASS** |
| **Control Min Height** | Buttons and inputs `>= 44px` tall | Primary buttons, Kill Switch, inputs, selects = `44px`; **3 secondary groups measure `27px–40px`** (`DEF-04`) | **PARTIAL** |

### 8.2 Visual Quality & Screenshot Evidence Review

All 16 required states were captured and visually inspected in `/home/user/audit-evidence/`:

1. `audit-evidence/01_dashboard_desktop.png` — Desktop Dashboard (`1440×900`)
2. `audit-evidence/02_strategies_desktop.png` — Desktop Strategies table (`1440×900`)
3. `audit-evidence/03_strategy_detail_drawer.png` — Strategy Detail Drawer on `STRAT-06` (`Error` state)
4. `audit-evidence/04_positions_and_orders.png` — Positions & Orders (`Open` tab active)
5. `audit-evidence/05_trade_log.png` — Trade Log with filter bar and export control
6. `audit-evidence/06_performance.png` — Performance Equity Curve, Daily P&L bars, and stats table
7. `audit-evidence/07_risk.png` — Risk parameters form, live usage bars, and per-strategy allocations
8. `audit-evidence/08_logs.png` — Operational Logs table (newest-first)
9. `audit-evidence/09_kill_switch_dialog.png` — Kill Switch confirmation modal (`Also square off all open positions` checked)
10. `audit-evidence/10_global_kill_switch_banner.png` — Post-Kill-Switch global red banner, flat positions (`0`), `₹0.00` used margin
11. `audit-evidence/11_broker_disconnected_state.png` — Broker Disconnected red topbar pill, global banner, and toast
12. `audit-evidence/12_stale_data_warning.png` — Stale-Data (`>5s`) amber warning banner with `Resume Feed` button
13. `audit-evidence/13_daily_loss_limit_breach.png` — Daily Loss Limit Breached (`-₹38,726.50`), red banner, `BREACHED` usage bar, `Stopped - loss limit` statuses, and red Intraday P&L plunge below zero line
14. `audit-evidence/14_mobile_dashboard_390.png` — Mobile Dashboard (`390×844`) with 2-row TopBar & bottom navigation
15. `audit-evidence/15_mobile_strategies_390.png` — Mobile Strategies (`390×844`) with purpose-built mobile control cards
16. `audit-evidence/16_mobile_kill_switch_390.png` — Mobile Kill Switch confirmation modal (`390×844`)

**Visual Strengths:** Restrained institutional aesthetic; zero decorative gradients, neon glows, or emojis; crisp `1px` `#232833` hairlines; consistent right-aligned tabular numerals; clear color+text+sign redundancy on every financial and status indicator.

**Visual Defects Identified:**
- **`DEF-04` (P3):** Sub-44px secondary buttons (`Performance` range pills `38px`, `Trade Log` outcome pills `40px`, sortable `<th>` buttons `27px`, mobile inline `Paper`/`Live` button `36px`).
- **`DEF-05` (P3):** At `1440×900`, the bottom 2 rows of the Dashboard Strategies table and the bottom Open Positions + Latest Alerts row (`y = 1085px`) sit below the fold due to `44px` action button heights; additionally, `KillSwitchBanner` and `OperationalBanners` are not `sticky` beneath `TopBar` when scrolled down.
- **`DEF-07` (P3):** On `IntradayPnLChart.jsx:55`, the final X-axis tick label (`14:18`) clips by ~2px on its right edge (`01_dashboard_desktop.png`, `13_daily_loss_limit_breach.png`).

---

## 9. Responsive and Cross-Browser Audit

All `7` routes (`/`, `/strategies`, `/positions-orders`, `/trade-log`, `/performance`, `/risk`, `/logs`) were tested programmatically across all `5` required viewports (`35` route-viewport combinations):

| Device Class | Viewport | Max `scrollWidth` Observed | Horizontal Overflow | Navigation Pattern | Kill Switch Reachable & Bounding Box | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Desktop (Wide)** | `1440 × 900` | `1440px` across all 7 routes | `0px` | `220px` left sidebar | Yes (`x: 1295..1419`, `124×44px`) | **PASS** |
| **Desktop (Standard)** | `1280 × 800` | `1280px` across all 7 routes | `0px` | `220px` left sidebar | Yes (`x: 1135..1259`, `124×44px`) | **PASS** |
| **Tablet** | `834 × 1112` | `834px` across all 7 routes | `0px` | `196px` condensed sidebar | Yes (`x: 696..820`, `124×44px`) | **PASS** |
| **Mobile (BRD Target)** | `390 × 844` | `390px` across all 7 routes | `0px` | 5-slot bottom bar + *More* sheet | Yes (`x: 273..380`, `106×44px`) | **PASS** |
| **Mobile (Compact)** | `360 × 800` | `360px` across all 7 routes | `0px` | 5-slot bottom bar + *More* sheet | Yes (`x: 243..350`, `106×44px`) | **PASS** |

- **Mobile Usability (`390×844` & `360×800`):** Main content includes `pb-24` (`96px` bottom padding, `AppShell.jsx:25`), preventing the fixed `52px` bottom navigation bar from obscuring bottom table rows or buttons. Wide historical tables (`Trade Log`, `Logs`, `Orders`, `Performance Stats`) scroll horizontally inside `overflow-x-auto` containers while `Strategies` and `Positions` switch to zero-horizontal-scroll mobile cards (`15_mobile_strategies_390.png`).
- **Cross-Browser Limitation:** Verified on **Chromium `1255`**. Firefox and WebKit were unavailable in the offline sandbox (**NOT TESTED**).

---

## 10. Security and Reliability Audit

| Security / Reliability Check | Method | Finding | Classification |
| :--- | :--- | :--- | :--- |
| **Broker API Keys / Secrets (`NFR-03`)** | Regex scan across all `58` source files + `index.html` | `0` occurrences of API keys, tokens, credentials, or `.env` secrets | **Verified Safe** |
| **Accidental Live Broker / Order Network Calls** | Playwright network request interceptor across full E2E run | `0` API/WebSocket calls; the **only** external requests were `GET https://fonts.googleapis.com/...` and `https://fonts.gstatic.com/...` | **Verified Safe** *(see note below)* |
| **Unsafe HTML / Code Execution (`XSS`)** | Static scan for `dangerouslySetInnerHTML`, `eval`, `new Function` | `0` occurrences; all values rendered via React JSX escaping | **Verified Safe** |
| **Browser Dialog Blocking** | Static scan for `window.alert`, `window.confirm`, `window.prompt` | `0` occurrences; custom accessible React modals used throughout | **Verified Safe** |
| **Local CSV Generation Safety** | Code review of `src/utils/csvExport.js:1–30` | Uses `Blob` + `URL.createObjectURL` + immediate `URL.revokeObjectURL(url)` cleanup. *(Note: Phase 2 external symbol/reason strings starting with `=`, `+`, `-`, `@` should consider spreadsheet formula-injection prefixing if untrusted strings are exported; signed `"+₹..."` in quotes is standard for currency).* | **Potential Phase 2 Hardening Note** |
| **External Font CDN Dependency in Private/Air-Gapped Host (`NFR-03`)** | Inspection of `index.html:8–13` | Loads `Inter` and `JetBrains Mono` from Google Fonts CDN; if deployed on an air-gapped private VPN/LAN (`NFR-03`), browser falls back to system sans/monospace fonts cleanly without breaking functionality. | **Low Operational Observation** |
| **Dependency Vulnerabilities** | `npm audit --json` (non-mutating) | `0` info, `0` low, `0` moderate, `0` high, `0` critical vulnerabilities across `164` packages | **Verified Safe** |
| **Console & Runtime Reliability (`NFR-07`)** | Playwright `console.error` & `pageerror` listeners across all 7 routes & 5 viewports | `0` console errors and `0` uncaught runtime/promise exceptions | **Verified Safe** |

---

## 11. Phase 2 Architecture Readiness Assessment

Evaluation of `tradingDataProvider.js`, `useMarketSimulation.js`, `useTradingStore.js`, `riskValidationService.js`, and `loggingService.js` for replacing mock simulation with a real trading engine + broker API:

1. **Initial Hydration (`Ready`):** `tradingDataProvider.getInitialSnapshot()` cleanly encapsulates initial state assembly; swapping it to an async `fetchInitialSnapshot()` REST call requires adding an initial `isLoading` / `fetchError` state in `useTradingStore` (currently synchronous at module load, `useTradingStore.js:75`).
2. **Real-Time Stream Ingestion (`Ready`):** `useMarketSimulation.js` is isolated in a single hook mounted once in `AppShell.jsx`. Replacing the `1s` mock interval with a WebSocket message handler (`LTP_TICK`, `ORDER_UPDATE`, `STRATEGY_STATUS`, `HEARTBEAT`) while keeping a `1s` local watchdog timer for `isStaleData` (`now - lastUpdatedWallMs >= 5000`) requires **zero changes** to the 7 UI feature modules.
3. **Command Action Separation (`Requires Async Refactor in Store`):** Currently, command actions in `useTradingStore.js` (`startStrategy`, `pauseStrategy`, `stopStrategy`, `setStrategyMode`, `squareOffPosition`, `cancelOpenOrder`, `saveRiskSettings`, `executeKillSwitch`) mutate state **synchronously** and optimistically. Before Phase 2 live broker integration, these store actions must become `async` command dispatchers supporting `pending`/in-flight button locking, engine ACK/NACK handling, and server-authoritative order/trade IDs (replacing local counters `orderSeq`, `tradeSeq`, `posSeq`, `logCounter`).
4. **Entity Schema Completeness (`Requires Minor Field Addition`):** Adding `entryTime` (and `exchangeOrderId`) to `Position` records in the engine contract will eliminate the synthetic `10:30:00` timestamp fallback (`DEF-02`).

---

## 12. Consolidated Defect Register

| ID | Severity | Module | Issue | Steps to Reproduce | Recommended Resolution |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DEF-01** | **P2 (Medium)** | Performance (`src/features/performance/EquityCurveChart.jsx:105–157`, `PerformancePage.jsx:48–56`) | Multi-day Equity Curve (`1W`, `1M`, `3M`, `1Y`, `All`) initializes `running = account.capital` (`₹25,00,000.00`) at the *start* of each selected window and compounds forward (`1M` ends at `₹25,55,556.00`; `All` ends at `₹26,59,256.00`) without prepending a Day-0 baseline point, contradicting Dashboard's current `Total Capital` (`₹25,00,000.00`). | 1. View `Total Capital` (`₹25,00,000.00`) on Dashboard. 2. Open `/performance` and switch between `1W`, `1M`, and `All`. 3. Observe ending equity changing (`₹25.44L`, `₹25.57L`, `₹26.59L`) and missing pre-Day-1 baseline point. | Anchor current realized equity at `account.capital` (`₹25,00,000.00`) and back-calculate historical starting equity for each window (`currentCapital - rangeRealizedPnl`), and prepend an initial Day-0 anchor point to `chartPoints` (matching `Today`). |
| **DEF-02** | **P2 (Medium)** | Positions & Store (`src/store/useTradingStore.js:354, 634`, `src/data/initialMockData.js:134–177`) | Squaring off any open position (single `Square Off` or `Kill Switch`) hardcodes `entryTime: '2026-12-04T10:30:00'` on the newly created `Trade` record because `Position` lacks an `entryTime` field. | 1. Note `ORD-9029` opened `BANKNIFTY 31DEC FUT` at `11:16:04`. 2. Go to `/positions-orders` and click `Square Off` on `BANKNIFTY 31DEC FUT`. 3. Inspect newest row in `/trade-log`: `Entry: 10:30:00` is displayed instead of `11:16:04`. | Add `entryTime` to `Position` objects in `INITIAL_POSITIONS` and `submitSimulatedOrder` (`useTradingStore.js:518`), and pass `pos.entryTime` when constructing `completedTrade` in `squareOffPosition` and `executeKillSwitch`. |
| **DEF-03** | **P2 (Medium)** | Risk & Capital (`src/services/riskValidationService.js:31–48`, `src/store/useTradingStore.js:295–331`) | Individual strategy `allocatedCapital` updates are validated against `maxCapitalPerStrategy` (`₹6,00,000.00`), but total allocated capital across all 6 strategies is not validated against `account.capital` (`₹25,00,000.00`), allowing sum of allocations to exceed 100% (`₹31,50,000.00`) while `RiskUsageBar` clamps at `100%`. | 1. Open `/risk`. 2. Set `STRAT-04`, `STRAT-05`, and `STRAT-06` capital inputs each to `600000` and click `Save`. 3. Total allocated capital becomes `₹31,50,000.00` (`126.0%` of `₹25,00,000.00`). | Pass `strategies`, `strategyId`, and `account.capital` into `validateStrategyCapital` and block saves when recalculated `sum(allocatedCapital) > account.capital` with an inline validation message. |
| **DEF-04** | **P3 (Low)** | UI Spec Geometry (`PerformancePage.jsx:77`, `TradeLogPage.jsx:326`, `DataTable.jsx:40`, `StrategiesPage.jsx:331`) | Three secondary button groups render below BRD Section 10's `44px` minimum button height: `Performance` range buttons (`38px`), `Trade Log` outcome buttons (`40px`), `DataTable` column sort buttons (`27px`), and mobile `Strategies` mode toggle (`36px`). | Inspect computed `getBoundingClientRect().height` on `/performance`, `/trade-log`, and `/strategies`. | Increase pill button classes from `min-h-[38px]` / `min-h-[40px]` / `min-h-[36px]` to `min-h-[44px]` and expand sort-header button hit targets. |
| **DEF-05** | **P3 (Low)** | Shell & Dashboard Layout (`AppShell.jsx:19–20`, `DashboardPage.jsx`) | (a) `KillSwitchBanner` and `OperationalBanners` are not `sticky` below `TopBar`, scrolling out of view on long pages; (b) on `1440×900` / `1280×800` desktop, bottom 2 strategy rows and Open Positions detail table (`y = 1085px`) sit below the fold (`OB-1` tension with `44px` row heights). | 1. Trigger `Broker Disconnect` via Mock Diagnostics at bottom of Sidebar—observe banner is off-screen until scrolling to top. 2. Measure section Y-offsets on `1440×900` Dashboard. | Wrap `<TopBar />`, `<KillSwitchBanner />`, and `<OperationalBanners />` inside a single `sticky top-0 z-40` header container, and tighten vertical gaps/chart height (`~185px`) on desktop to bring more rows above `900px`. |
| **DEF-06** | **P3 (Low)** | Formatting (`src/utils/formatters.js:13–25`) | `formatCurrency` and `formatPrice` check `numeric < 0` before 2-decimal rounding, formatting values in `(-0.005, 0)` (e.g., `-0.003`) as `"-₹0.00"` and `"-0.00"`. | Call `formatCurrency(-0.003)` → returns `"-₹0.00"`. | Round `const rounded = Math.round(numeric * 100) / 100` (or apply `±0.004` deadband) before evaluating sign in `formatCurrency` and `formatPrice`. |
| **DEF-07** | **P3 (Low)** | Dashboard Chart (`src/features/dashboard/IntradayPnLChart.jsx:55`) | Rightmost X-axis tick (`14:18`) on Intraday P&L `LineChart` clips by ~2px against the right chart margin (`margin.right = 12`). | Open `/` at `1440×900` and inspect bottom-right X-axis label (`01_dashboard_desktop.png`, `13_daily_loss_limit_breach.png`). | Increase `LineChart` `margin.right` from `12` to `20` (or set `padding={{ right: 12 }}` on `XAxis`). |
| **DEF-08** | **P3 (Low)** | Store & Utilities (`designTokens.js:1`, `financialMath.js:84`, `formatters.js:50`, `useTradingStore.js:703–775`) | Unused exports (`DESIGN_TOKENS`, `buildPerformanceSeries`, `formatInteger`); duplicated chart-point builder in `EquityCurveChart.jsx`; unguarded repeat clicks on diagnostic `simulateDailyLossBreach()`; active toasts not cleared on `resetSimulationSnapshot()`. | Inspect module import graph and click `Reset Mock Session` immediately after `Kill Switch` (`11_broker_disconnected_state.png`). | Consolidate `buildChartPointsFromTrades` into `financialMath.js`, wire `DESIGN_TOKENS` into Recharts/Tailwind, clear `toasts: []` (and pending `setTimeout` IDs) on reset, and guard `if (state.dailyLossLimitBreached) return;` in `simulateDailyLossBreach`. |

---

## 13. Acceptance Decision

**Decision: `APPROVED WITH CONDITIONS`**

### Justification

1. **Why Not `REJECTED`:** Every critical safety and operational control mandated by BRD-ALGO-001 (`FR-01`..`FR-17`, `FR-19`..`FR-22`) works accurately and deterministically. The Global Kill Switch is reachable on all 7 screens across all 5 viewports (`360px` to `1440px`), preserves `Error` states, cancels open orders, squares off positions without P&L double counting, and remains isolated outside route error boundaries. Centralized risk rules (`Qty limit`, `Max Open Positions`, per-strategy `Max Capital`, `Daily Loss Limit`, `Error` acknowledgment lock, and `Broker Disconnected` lock) enforce pre-mutation safety checks without console or runtime errors.
2. **Why `APPROVED WITH CONDITIONS` Instead of Unconditional `APPROVED`:** Independent financial and DOM verification identified 3 Medium (`P2`) issues (`DEF-01` multi-day Equity Curve baseline direction, `DEF-02` hardcoded square-off `entryTime`, and `DEF-03` aggregate strategy capital vs. total account capital check) and 5 Low (`P3`) UI/hygiene defects (`DEF-04`..`DEF-08`). Resolving these items is straightforward and ensures spotless accounting continuity ahead of Phase 2 broker integration.

---

## 14. Recommended Remediation Order

*(Audit-only recommendation — no changes have been applied to the codebase)*

1. **`DEF-02` (`Position.entryTime` fidelity):** Add `entryTime` to `INITIAL_POSITIONS` and `submitSimulatedOrder`, and propagate `pos.entryTime` into squared-off `Trade` records so all downstream trade history and intraday performance charts use true entry timestamps.
2. **`DEF-01` (`EquityCurveChart` baseline alignment):** Move `buildChartPointsFromTrades` into `src/utils/financialMath.js` (replacing unused `buildPerformanceSeries`), anchor ending equity to `account.capital`, back-compute window starting equity (`account.capital - rangeNetPnl`), and include the Day-0 starting anchor point on multi-day ranges.
3. **`DEF-03` (Aggregate capital validation):** Extend `riskValidationService.validateStrategyCapital` and `useTradingStore.updateStrategyCapital` to reject allocations where `sum(strategies.allocatedCapital) > account.capital`.
4. **`DEF-06` (`-₹0.00` negative-zero rounding):** Normalize `Math.round(numeric * 100) / 100` prior to sign evaluation in `formatCurrency` and `formatPrice`.
5. **`DEF-05` & `DEF-07` (Sticky global banners & chart margin):** Group `KillSwitchBanner` and `OperationalBanners` inside the `sticky top-0` header wrapper in `AppShell.jsx`, and increase `IntradayPnLChart` `margin.right` to `20`.
6. **`DEF-04` (`44px` secondary button heights):** Update segmented filter/range controls in `PerformancePage.jsx`, `TradeLogPage.jsx`, `StrategiesPage.jsx`, and `DataTable.jsx` to `min-h-[44px]`.
7. **`DEF-08` (Dead-export cleanup & toast timer reset):** Wire `DESIGN_TOKENS` into Recharts stroke/grid props, remove unused helpers, guard `simulateDailyLossBreach` idempotency, and clear active toast timers inside `resetSimulationSnapshot`.

---

## 15. Final Sign-Off

| Audit Summary Item | Count / Value |
| :--- | :--- |
| **Functional Requirements Verified `PASS` (`FR-01` – `FR-22`)** | `21 / 22` (`95.45%`) |
| **Functional Requirements `PARTIAL`** | `1 / 22` (`FR-18`) |
| **Functional Requirements `FAIL`** | `0 / 22` |
| **Functional Requirements `NOT TESTED` / `BLOCKED` / `N/A`** | `0 / 22` |
| **Non-Functional Requirements Verified `PASS` (`NFR-01` – `NFR-07`)** | `6 / 7` (`85.71%`; `NFR-06` `PARTIAL`) |
| **Cross-Browser Coverage Note** | Chromium `v1255` `PASS`; Firefox & WebKit `NOT TESTED` (sandbox limitation) |
| **Critical Defects (`P0`)** | `0` |
| **High Defects (`P1`)** | `0` |
| **Medium Defects (`P2`)** | `3` (`DEF-01`, `DEF-02`, `DEF-03`) |
| **Low Defects (`P3`)** | `5` (`DEF-04`, `DEF-05`, `DEF-06`, `DEF-07`, `DEF-08`) |
| **Source Files Modified During Audit** | `0` (Strict Read-Only Audit Verified) |
| **Final Audit Date** | `2026-12-04` |
| **Final Audit Conclusion** | **APPROVED WITH CONDITIONS** |
