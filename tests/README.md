# Tests

Browser regression tests for `index.html` (Playwright, Chromium).

```bash
cd tests && npm install && npx playwright install chromium
bash run.sh            # compares the working tree against origin/main
```

| File | What it checks |
|---|---|
| `inapp.js` | The app's own suites: `runCalculationTests`, `runCommandCenterTests`, `runAnalyticsTests`, `runMtdReportTests` |
| `calc-golden.js` | **Financial golden**: every calc function (P&L, premium, collateral, ROC, max loss/profit, breakeven, hold, status, tax per trade; win stats, aggregate ROC, realized, risk, analytics model, MTD, Command Center) on the built-in dataset + `cohort-seed.js`, old build vs new build — must be identical |
| `cohort-seed.js` | Entry-date cohort scenarios (opened & closed in the same month, closed one/two months later, still open, opened the month before, partial closes) |
| `xr-golden.js` | X share image is pixel-identical to `main` with default settings |
| `xr-split.js` | X report: separate trade-list filter and image layouts |
| `owner.js` | Screenshot import writes the chosen account owner to every profile |
| `theme-e2e.js` | Light / Dark / System theme switching + a contrast audit of every screen and overlay in both themes |
| `shots.js`, `overlays.js`, `sheet.js` | Screenshot helpers for visual review (`OUT=dir node shots.js 8899 prefix dark`) |

The tests run with a fixed clock and never touch real data (each run uses a fresh browser profile).
