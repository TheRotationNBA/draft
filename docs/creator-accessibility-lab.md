# Creator Accessibility Lab
Four distinct educational local workflows at `scope-access-lab.html?tool=contrast|chart|alt|focus`.

- **Text Contrast**: choose two opaque sRGB colors and a text sample; compute relative luminance using WCAG 2.2 sRGB transfer curve (0.04045 threshold), and contrast ratio (lighter + 0.05)/(darker + 0.05). Compare unrounded AA normal 4.5:1, AA large 3:1, AAA normal 7:1, AAA large 4.5:1. Numeric pair check only, not a conformance or legal certification.
- **Chart Palette**: original synthetic chart values Alpha 8, Beta 5, Gamma 3; choose three colors, pattern settings, direct labels, and luminance grayscale preview. Pairwise luminance ratios and pattern distinctions are informational, not color-vision or accessibility certification. Export standalone original SVG.
- **Alt Text Drafts**: text-only image context, informative/decorative/functional purpose and two user-written alternatives. Compare actual accessible-name previews using generic DOM placeholders (image role, hidden decorative placeholder, or native button). No image upload, vision simulation, screen reader emulation or accuracy score.
- **Keyboard Focus Order**: create/edit/reorder up to ten fictional controls with native buttons, no positive tabindex. Start test focuses first enabled control; use actual browser Tab/Shift+Tab, disabled controls skip, leaving the preview is allowed. Export enabled order and disabled labels; real pages still need independent testing.

All device-local saves and explicit export; no external data, uploads, medical claims, certification or account. 
References: [W3C WCAG 2.2 contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [WCAG 2.2](https://www.w3.org/TR/wcag/), [Use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [Images tutorial](https://www.w3.org/WAI/tutorials/images/), [Focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html).

Tests: `node --test tests/scope-access-lab.test.cjs`; `CHROMIUM_PATH=/path/to/chromium python tests/scope-access-lab.browser.py`. Actual 390/1440 tests include known contrast values, SVG export, accessible-name role, decorative hidden sample, native Tab and Shift+Tab movement, disabled skip, exit and persistence.
