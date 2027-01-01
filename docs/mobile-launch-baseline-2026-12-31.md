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

## Measured scoped optimization — same lab profile, separate isolated candidate

The baseline attribution replay [53069807923](https://github.com/TheRotationNBA/draft/actions/runs/53069807923) added a capped diagnostic of static DOM tag/class labels and geometry for large layout shifts (no text, private URLs, identifiers or field telemetry). It found the highest shifts came from whole startup sections moving when the masthead/scoreboard/nav/game panels mount, not a change in artwork dimensions.

The [asset-only run 53070002907](https://github.com/TheRotationNBA/draft/actions/runs/53070002907), commit `e74316ba2ce64d46dc5358e51f9b34e2aed96cae`, moved four exact previously embedded WebP assets out of render-blocking `sports.css`; artwork/credits/dimensions and all CSS except four URL values are unchanged. The stylesheet is 8,282 source characters instead of 626,232. All four original binary Git blob hashes verified in CI:

| Asset | Bytes | Original Git blob SHA |
|---|---:|---|
| assets/sports-art/realcourt-original.webp | 71,470 | f944095ae29f009a9ae048b777f9da5b3d73484d |
| assets/sports-art/realball-original.webp | 113,830 | 510f57a8b13d6e8a57e4166d2837d64e58ecc9f6 |
| assets/sports-art/historic-original.webp | 115,954 | 39c44d1f5e3e3325da2060559a67f1d46eaf3a40 |
| assets/sports-art/crowd-original.webp | 162,264 | 993064934986fe849cab6c2bb56d13d40fd1e01f |

The [second optimized run 53070232366](https://github.com/TheRotationNBA/draft/actions/runs/53070232366), commit `8665b5af8c72763a1813acc0fbc7906febc54d54`, adds only early application of already-approved final mobile HQ header/tab styles and a 110px minimum navigation height **while its real tab container is empty**. The temporary reservation disappears on hydration; no populated layout, content, interaction, branding or HTML/JS route changed. All six functional checks and original byte checks passed.

| Route | FCP seconds | Observed LCP seconds | Shell ready seconds | Early CLS | Local transfer KiB | Functional |
|---|---:|---:|---:|---:|---:|---|
| home | 5.264 → 0.560 | 5.264 → 3.592 | 11.430 → 9.276 | 0.498 → 0.498 | 1969.7 → 1591.8 | Pass |
| nba-draft | 0.636 → 0.812 | 6.012 → 2.692 | 9.526 → 5.904 | 1.670 → 1.634 | 1528.4 → 1380.6 | Pass |
| nfl-draft | 5.208 → 0.496 | 5.208 → 2.168 | 11.014 → 9.364 | 1.624 → 1.501 | 1994.2 → 1818.9 | Pass |
| sports-hq | 0.552 → 0.528 | 0.552 → 0.528 | 1.474 → 1.435 | 0.252 → 0.001 | 370.5 → 370.8 | Pass |
| start-here | 0.392 → 0.384 | 0.392 → 0.384 | 0.587 → 0.565 | 0.000 → 0.000 | 81.3 → 81.3 | Pass |
| account-gate | 0.444 → 0.428 | 0.444 → 0.428 | 0.721 → 0.693 | 0.000 → 0.000 | 89.3 → 89.3 | Pass |

Each cell compares a single cold sample from attribution baseline run 53069807923 to a single sample from optimized run 53070232366; not a statistically stable field estimate. The intermediate asset-only run corroborated Home FCP .600s/LCP 3.616s, NBA LCP 2.728s, NFL FCP .504s/LCP 2.168s; local transfer fell to the same 1,591.8/1,380.6/1,818.9 KiB respectively. Stylesheet transfer on Home/NFL dropped from 478.9 to 36.0 KiB and NBA from 469.0 to 26.1 KiB; some original images now transfer independently only when used. HQ-only reservation changed early CLS .252 to .001 between the two optimized samples, with essentially unchanged sub-0.6s FCP/LCP and 1.4–1.5s shell readiness.

**What is not fixed:** Home and NFL shell-ready still exceed the provisional 6.5s lab target, transfer remains above 1,500 KiB, and large early CLS remains on Home and both simulator shells. The asset-only NBA CLS sample was 1.780 (baseline 1.670; final sample 1.634), illustrating startup timing variability. Faster CSS lets earlier content paint before existing DOM rearrangement; it does not guarantee a layout stability improvement. These changes improve measured cold lab speed and HQ layout stability only. A separate reviewed structural first-render alignment project is needed for the main shells; do not add large blank placeholders, hide interactive content, or alter existing routes to make a score green.

No actual visitor analytics, physical-device account UAT, Gmail pilot or field Core Web Vitals were measured. No production deploy, Auth/SMTP configuration, billing or database changes occurred in this isolated work. Recheck the full integrated release workflow and preserve the existing mobile touch/coverage/scroll assertions at deployment.
