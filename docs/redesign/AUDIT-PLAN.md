# OptionFlow redesign — audit report & implementation plan

Checkpoint: `main` at `f802c35` (PR #76). Every phase below ships as its own
PR on top of that; nothing is merged to `main` without review.

---

## 1. Architecture (as found)

| Area | Finding |
|---|---|
| Code | One file, `index.html` (~19k lines), vanilla JS, no build step. Service worker `firebase-messaging-sw.js`. `check.js` is the separate GitHub Actions price-alert job (reads Firestore `optionflow/main`; unaffected). |
| Storage | `localStorage` per profile (`mustafa` unprefixed, `ayse_` / `sevi_` / `ikbal_` prefixed). Trades: `opt_v22` = object keyed by **Turkish month name without year** (`'Eylul'` holds every September). LEAPS `leaps_v1`, stock positions `stock_positions_v1`, planned `planned_v1`, tax `tax_v1`, overrides, deleted ids, scalars (port size, NLV start, data version). Backups in IndexedDB `optflow_backups`. |
| Sync | Per-profile Firestore docs, 3-way merge with tombstones (`syncNow`), shared stores (`kurlar`, `yufe`, month notes). Long-polling fallback. |
| Calc layer | `calc*` functions (lines ~1960–3400): P&L from source fields (stored `t.pnl` wins for closed trades), collateral (override > stored `teminat` > default per type), ROC, win stats (breakevens separate), max loss/profit, breakeven, portfolio risk. Command Center VM, analytics engine (`an*`), MTD engine, tax (`calcTaxForTrade`). |
| Tests in app | `runCalculationTests` (~45 asserts), `runCommandCenterTests` (39), `runAnalyticsTests` (46), `runMtdReportTests` (27). |

### Screens & navigation
- 9 screens via `switchScreen(name)`: dashboard, positions, trades, statistics (Analytics), risk, reports, leaps, vergi (Tax), settings.
- Navigation exists three times: desktop sidebar (≥1100px), mobile tab bar (Overview · Positions · Trades · Analytics · More) and the More sheet.
- Overlays: profile selector + Family (Aile) dashboard, expiry calendar, diagnostics, sync conflicts, X share report, MTD report, Spread/Reddit report, screenshot import, IBKR CSV import, share card, trade form/detail, roll / what-if / IC side close / move / assignment, NLV modal.

### Design system
- Light-only token set on `:root` (surfaces, text, borders, accent, status colours, radii, shadows, type scale) plus legacy aliases.
- **No dark mode.** `toggleTheme()` exists but is dead (forced light, no button).
- ~800 literal colours in JS-built markup are rewritten at runtime to light values by `_ofMapColor` + a `MutationObserver`. That rewriter is the single lever for dark mode.
- Chart.js colours come from `chartTheme()` (light literals). Share images (X report, MTD, spread card, share card) are canvas-drawn and theme-independent — they stay as they are.
- `meta theme-color` / manifest still use the old brown (`#5C5049`, `#3D3530`).

### Date attribution today
| Feature | Date used |
|---|---|
| Dashboard year/month chips, Command Center, Reports table | **opened** (via `t.month` bucket + `getTradeYear`) |
| Analytics engine (`anFilterRow`, `entryYM`) | **opened** — already an entry-date cohort engine |
| Equity curve / win-rate trend / heatmap | filtered by opened year, plotted by **closed** date |
| MTD report | **closed** (calendar accounting — intentionally different) |
| X / Spread report | configurable (opened / closed / either) |
| Tax | **closed** year (incl. partial-close dates) |

### Removal candidates (dependencies checked)
| Module | Data | Plan |
|---|---|---|
| IBKR CSV import | none of its own (writes normal trades) | remove entry point; trades it created stay |
| Black Swan simulator | none | remove from Risk |
| Planned Trades | `planned_v1`, synced, linked from trades (`plannedId`) | **hide UI only**; load / sync / backup paths stay so no records are lost |
| "Records" (Family modal) | computed, nothing stored | hide |
| Duplicate charts (equity ×3, monthly ×4, stats ×3) | display only | keep one of each |

### Findings to fix or confirm (verified before any change)
1. **Month bucket ≠ opened date.** Buckets have no year and the trade form lets the bucket drift from `opened`. The cohort engine will use `t.opened` only.
2. **Average daily collateral (dashboard)** uses the current calendar year regardless of the selected year, treats "all" as the current month, and sums realized P&L across all years. To be replaced by the cohort engine's period-aware calculation.
3. **NLV card** adds stored `t.pnl` of closed trades only (ignores partial closes), while the Command Center uses `calcTradePnl` — the two can disagree.
4. **Open LEAPS** are not part of `getAllTrades()` (closed LEAPS are).
5. **Unrealized P&L is not available**: the app tracks underlying stock prices, not option marks. It will be shown as "not tracked", never estimated.
6. **Tax: partial closes across two tax years — VERIFIED, not changed.** Reproduced with `tests/tax-findings.js` (fixed FX rate 10, one short put, 2 contracts, $200 premium, one contract closed in Dec 2025 for $40 and one in Jan 2026 for $60; true P&L $100 = 1,000 TL):
   - **Still open (partial closes only):** the trade is listed in **both** 2025 and 2026, each time with the full matrah (1,000 TL), so 2,000 TL is declared instead of 1,000 TL.
   - **Closed by the last partial:** the whole matrah (including the 2025 close) is attributed to **2026**; 2025 shows nothing.
   - Cause: `calcTaxForTrade` always sums *all* partial closes against the *whole* opening premium, and the year selection only checks whether *any* partial falls in the year.
   - Decision needed (tax methodology, so left untouched): allocate per partial close — each close realizes the proportional share of the opening premium at the opening FX rate, minus the close at its own FX rate, in the year of that close.

---

## 2. Target product

### Navigation
- Primary: **Dashboard · Trades · Analytics** (bottom tab bar on mobile, sidebar on desktop — as in the reference image).
- **More**: Risk Monitor, Reports, X Sharing, Screenshots, Family Dashboard, Calendar, LEAPS, Tax, Settings / Data.
- "Positions" becomes the **Open** tab of Trades.

### Theme
Light · Dark · System (persisted per device). Charcoal / near-black dark surfaces, white light surfaces, restrained green/red, SF Pro system stack, tabular numerals.

### Global date filter (entry-date cohort)
- Quick periods **1M · 3M · 6M · YTD · 1Y · ALL**, a **year → 12-month grid**, and a **custom range**.
- Applies to Dashboard, Analytics (strategy / ticker / monthly) and the Reports table; persists across screens; Analytics can override it locally.
- A trade belongs to the period containing its **opened** date — permanently.

### Cohort metrics (for the selected period)
Opened count, closed / open split, gross premium, net premium, realized P&L (closed cohort trades and realized partials), unrealized P&L ("not tracked"), win rate, profit factor, average win/loss, average hold, average daily collateral, ROC (realized ÷ average daily collateral), utilization. Every definition is documented next to the code.

### Dashboard hierarchy
1. Hero: NLV (+ change).
2. Primary row: Realized P&L · Premium Collected · Net Premium · Avg Daily Collateral · Realized ROC · Collateral Utilization.
3. Secondary strip: Win rate, Profit factor, Avg P&L/trade, Avg hold, Open trades, Open risk.
4. Monthly cohort P&L chart, Strategy performance, Open positions.

---

## 3. Phases (one PR each)

| Phase | Content | Guard |
|---|---|---|
| **A** (2–3) ✅ | Theme system (light/dark/system), premium restyle of shell, sidebar + 3-tab bar + More, theme-aware charts, theme colour meta | calc golden = 0 diff; screenshots light/dark |
| **B** (4–5) ✅ | Cohort engine + global date selector + new Dashboard | cohort scenario tests 1–8; golden for untouched calcs |
| **C** (6–7) ✅ | Trades (Open/Closed + New Trade), Analytics (strategy, ticker, monthly cohort, risk-adjusted), retained modules restyled, removals | module smoke tests (X share, screenshots, Family, Tax, backup/restore) |
| **D** (8–10) ✅ | Responsive polish, full regression, docs | everything above |

### Data integrity rules for every phase
- No storage keys renamed, no records rewritten, no migrations.
- Calculation functions are not edited unless a finding above is verified by a failing test first.
- Tax formulas untouched.
- Before merging a phase, export a JSON backup from Settings → Data (the app also keeps automatic backups in IndexedDB).


---

## 4. Phase C / D result (as shipped)

**Trades:** Open · Closed tabs with counts, `+ New Trade`, ticker search; view (cards/list/group), calendar, opening year/month and strategy filters live under one collapsible *Filters & view*.

**Analytics:** four analyses — *Strategy* (trades, net P&L, win rate, profit factor, avg win/loss, avg hold, avg collateral, ROC), *Ticker* (trades, net P&L, win rate, avg loss, avg collateral, ROC), *Monthly* (opening-month cohorts per year: opened / closed / open / realized / unrealized "not tracked" / premium / win rate, with a bar chart) and *Risk-adjusted* (profit factor, max drawdown, win/loss ratio, realized ROC, utilization, equity + drawdown). Entry / Exits / Setup stay as secondary tabs. The global period (or an Analytics-only override) drives all of them.

**Removed from the UI, data untouched:**
| Item | What remains |
|---|---|
| IBKR CSV import button | `showIBKRImport()`; trades it created stay |
| Black Swan simulator | markup hidden in DOM; no stored data |
| Planned Trades section | markup hidden; `planned_v1`, sync, backup, migrations and trade links unchanged |
| Family "Records" block | hidden; computed on the fly, nothing stored |
| Duplicate "classic statistics" (win/loss donut, strategy chart, win-rate trend, premium trend, equity curve, heatmap) | hidden in DOM |

**Verification (`tests/run.sh`):** app suites 179 · financial golden 0 diffs (94 trades) · cohort 20 · modules/backup round-trip 27 · responsive (9 screens × 4 widths × 2 themes, no horizontal overflow, no small touch targets) · performance (2,000 trades: dashboard 33 ms, analytics 124 ms) · X image golden 0 diffs · theme + contrast 0 failures · offline 3.
