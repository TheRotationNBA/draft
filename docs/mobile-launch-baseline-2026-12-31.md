# Mobile launch-readiness baseline — December 31, 2026 (Eastern)

Exact live source under measurement: `f36aa08b22054a59cd807bca1aeb40831667d6c9`. The standalone diagnostic files were added on isolated branch `qa/mobile-launch-readiness-20261231`, test commit `3fb402fe6c7e1b968994774a284df8e1a439c6fa`. [Chromium run 53069523921 and synthetic JSON artifact](https://github.com/TheRotationNBA/draft/actions/runs/53069523921) completed successfully. No public markup, features, styling, Auth settings, database or live account operations were changed.

One cold sample per route in a single controlled lab run (390 × 844 CSS px, emulated touch mobile, 4× CPU slowdown, 1.6 Mbps down/750 Kbps up, 150 ms latency, gzip local static server, external requests and service workers blocked, fresh contexts). Measurements are **not** GitHub Pages CDN speed, real phone measurements, field p75 Core Web Vitals, INP, visitor analytics or engagement. Repeat on consistent hardware before using this as a regression baseline.

| Route | FCP | Observed LCP | Shell ready | Early CLS | Document KiB | Initial local KiB | More proxy | Functional |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| home | 5.25 s | 5.25 s | 11.33 s | 0.498 | 580.0 | 1969.7 | 376 ms | Pass |
| nba-draft | 0.65 s | 6.02 s | 9.38 s | 1.670 | 153.9 | 1528.4 | 546 ms | Pass |
| nfl-draft | 5.21 s | 5.21 s | 11.07 s | 1.621 | 580.0 | 2064.6 | 641 ms | Pass |
| sports-hq | 0.53 s | 0.53 s | 1.50 s | 0.256 | 1.5 | 370.5 | 110 ms | Pass |
| start-here | 0.39 s | 0.39 s | 0.58 s | 0.000 | 2.0 | 81.3 | 96 ms | Pass |
| account-gate | 0.48 s | 0.48 s | 0.73 s | 0.000 | 1.8 | 89.3 | not applicable | Pass |

- All six pages fit the viewport; all five eligible pages opened the More dialog via a real touch action; the disabled account gate remained closed and made zero external attempts. No page errors reported. Synthetic More proxy is elapsed automation/paint time, not INP.
- Home, NBA and NFL simulations missed the proposed LCP, shell-ready, early CLS and transfer budgets; Home and NFL additionally missed FCP. HQ missed early CLS only. Start Here and disabled account met all applicable proposed lab budgets.
- The heavy routes had not reported completed load events when the fixed observation window ended; do not infer load time. The observed LCP is the latest entry before that window ended. External blocked resources may alter measured layout shifts/paint. No real visitor or real account data was collected.
- Home initial local transfer breakdown: document 580.0 KiB, script 414.4 KiB, style 478.9 KiB, image 382.4 KiB, data 113.9 KiB. NFL script 508.8 KiB; NBA script 476.0 KiB. These identify large resource categories but not causation of an individual stall.

## Prioritized next engineering work

1. Stabilize first render and avoid large early layout shifts: reserve scoreboard/story/artwork/card geometry and navigation scrollport before deferred rendering; validate on the exact existing mobile legend, Home fold and navigation tests.
2. Reduce cold home and simulator transfer/parse costs: inspect duplicate initial stylesheet/script loads, separate repeated embedded artwork into cacheable versioned assets, and defer only validated noncritical work while preserving the approved media and navigation.
3. Repeat three cold samples using the exact same profile after each change, compare medians and inspect individual failures. Keep the existing release tests and do not weaken budgets for a passing label. A separate actual iPhone/Android test and field measurement are still necessary.

**Launch caveats:** Gmail/real-account pilot remains blocked by verified provider/recovery and legitimate non-staff account setup. Actual visitor engagement, subscriber conversion, retention and field Web Vitals are **unobserved**. Follow [the owner readiness checklist](mobile-launch-readiness.md), without adding analytics or authorizing new login actions from this report.
