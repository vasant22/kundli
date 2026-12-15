# कुंडली / Kundli — Vedic Birth Chart Web App

Free, static, browser-only Vedic astrology (Kundli / जन्मपत्री) app for **mybapuji.com**.
All calculations run in the visitor's browser — **no backend, no database, no API keys, no tracking**.

| Item | Choice |
| --- | --- |
| Chart styles | North Indian & South Indian (toggle) |
| Language | Hindi (default) + English |
| Ayanamsa | Lahiri (sidereal), whole-sign houses |
| Ephemeris | Swiss Ephemeris via WebAssembly (`swisseph-wasm`, Moshier mode) |
| Place search | Open-Meteo Geocoding (free, no key) |
| License | AGPL-3.0 |

## Status

**Main app complete (Phases 1–13)** — a full browser-only Vedic Kundli app, live at **kundli.mybapuji.com** (custom domain; HTTPS auto-provisions). Source: <https://github.com/vasant22/kundli>.

**Kundli Matching (`/match/`) complete** — two-step form, Ashtakoot Guna Milan (36 points), Mangal Dosha, bilingual report with PNG/PDF export. All koota values and totals validated: **2152/2152 koota values and 269/269 totals across 269 test pairs** (see `tests/fixtures/ashtakoot-calibration.json`).

User-side remainders: manual spot checks of the app, linking the app from mybapuji.com, and cross-device checks.

## Development

Requires Node.js 18+.

```bash
npm install      # install dependencies
npm run dev      # start dev server -> http://localhost:5173
npm run build    # production build into dist/
npm run preview  # preview the production build locally
```

> **Note:** opening `index.html` directly from disk (`file://...`) shows a blank page —
> the whole UI is rendered by JavaScript and must be served. Always view the app via
> `npm run dev` (or `npm run preview`) and open the printed local address.

## Deployment

The app deploys to **GitHub Pages** (custom domain `kundli.mybapuji.com`) via GitHub Actions — step-by-step in [`DEPLOY.md`](./DEPLOY.md).

## Contributing

Bug reports and pull requests are welcome — please open an issue or a PR on GitHub
(<https://github.com/basanthariom/kundli>).

For local development, Node.js 18+ is enough:

```bash
npm install
npm run dev    # dev server
npm test       # test suite
```

## Privacy

- All calculations run in the visitor's browser. Nothing is stored — no analytics, no trackers, no cookies, no external scripts.
- Network requests go only to the free **Open-Meteo** service: the optional place search (button + live suggestions while typing), and — when coordinates are typed manually — a small lookup that fills the **time zone** automatically.

## Accuracy & known differences

- Ephemeris: **Swiss Ephemeris 2.10.03** (compiled to WebAssembly in this repo; Moshier fallback is bundled). Sidereal mode: **Lahiri**; houses: **whole-sign**.
- `tests/accuracy.test.js` verifies six birth charts (lagna + every planet's rashi and longitude, ≤ 0.01°) against values generated with **pyswisseph 2.10.03** (the Python binding of Swiss Ephemeris, the same library version as the WASM build).
- Known acceptable differences between implementations:
  - **Rahu**: this app uses the **Mean node** by default (a True Node option exists); programs that default to True can differ by up to ~1°.
  - **Lahiri variants**: implementations differ by arcseconds–arcminutes; we follow Swiss Ephemeris' Lahiri.
  - **House display**: we show whole-sign houses; some programs use Placidus/KP cusps for a planet's “house” column. Planet rashis are unaffected.

## Kundli Matching — rules & known variations

The `/match/` page adds **Ashtakoot Guna Milan (36 points)** plus **Mangal Dosha** checks for two
people. Code: `src/match.js` (page), `src/ashtakoot.js` (all 8 kootas), `src/mangaldosha.js`,
`src/matchcard.js` (PNG scorecard).

Every lookup table was checked before coding and then validated cell-by-cell: **2152/2152 koota
values and 269/269 totals across 269 test pairs** — see `tests/fixtures/ashtakoot-calibration.json`.
The Graha-Maitri matrix follows the open-source PyJHora library (license); classical tables come
from Saravali.de's "Maitreya" documentation.

Known variations where published sources differ (adjust the noted spots if your tradition differs;
each is commented in the code):

- **Varna** — Kshatriya→Vaishya→Shudra→Brahmin cycles through the signs (some books map by
  element only, swapping Air/Earth = Vaishya/Shudra).
- **Vashya** — 5×5 score table with half-sign splits for Dhanu/Makar; some published tables differ
  in a few cells (e.g. Chatushpada–Vanachara = 0, Manava–Jalachara = 0.5 here).
- **Tara** — each direction gives 1.5 unless its count ≡ 3/5/7 (mod 9); display names follow the
  usual convention (validated on 20+ pairs).
- **Gana** — asymmetric table (rows = groom, columns = bride); some published tables read
  transposed relative to this one — we keep the orientation above (validated 9/9 cells).
- **Graha Maitri** — the scale includes 0.5/1/3/4/5 values for enemy combinations (some sources
  use 0/1/2/3/4/5).
- **Bhakoot** — flat rule: 2/12, 5/9, 6/8 → 0, else 7. Classical "nivaran" cases (same lord or
  mutual-friend lords) are shown as an informational **note only** — the dosha is not cancelled;
  flip this if your tradition cancels.
- **Nadi** — strict same-Nadi = 0; classical exceptions (e.g. same nakshatra, different pada) are
  **not** applied — flagged in code comments for review.
- **Mangal Dosha** — houses {1, 4, 7, 8, 12} counted from **both Lagna and Moon** (the 2nd house
  is not counted — checked with dedicated probe charts). Own-sign/exaltation and "both manglik"
  cancellations are surfaced as notes only.
- **Score bands** — below 18 not recommended · 18–24 average · 24–32 good · 32–36 excellent.

## पंचांग / Panchang — rules & known variations

The Panchang feature (full page at `/panchang/`; homepage widget at `/panchang-widget/` for the
mybapuji.com iframe) shares the same Swiss-Ephemeris core; the formulas are commented in
`src/panchang.js`, `src/sunrise.js`, `src/muhurat.js` and `src/panchang-extras.js`.

- **Anchoring**: everything is computed at the place's sunrise (sidereal Lahiri). Tithi /
  Nakshatra / Yoga / Karana show the element(s) running from sunrise, end times in `HH:MM:SS`
  (extended `24+H` across midnight; “upto Full Night” when the first element ends past the next
  sunrise). Each limb is capped at two entries.
- **Samvat years**: Shaka & Kali flip on the first sunrise after the Chaitra new moon; **Vikram
  flips ~2 weeks earlier** — first sunrise after the Phalguna full moon (purnimanta Chaitra 1).
  Samvatsara name = 60-year cycle, `idx = (Shaka + 12) mod 60`.
- **Ritu** is reckoned on the **tropical (sayana) Sun** at sunrise, boundaries at 330°+60k (as
  in the usual panchang conventions).
- **Pravishte / Gate** (Bengali solar day-count): smooth count, checked on 2026–2027 edges.
  Two one-day edge cases (a “2”-repeat in 2026 Srabon; 16–17 Jul 2027) can differ between
  published panchang tables.
- **Moon rise/set**: first event after the date's sunrise (next-day spills shown as `24+H`);
  disc = upper limb + refraction (some panchang tables use centre/no-refraction for the Moon
  and differ ~4 min by design — a known convention difference, not a bug).
- **Accepted variations**: element end times can differ between published panchang tables by up
  to ~3 min (our values sit within ~1 min of minute-precision tables). The 2025-03-29
  Chatushpada→Naga karana change falls within ~1 min of sunrise — a table may show one more/fewer
  entry that day.
- **Modern planets** (Uranus/Neptune/Pluto) are excluded by design (no role in classical Vedic
  astrology); a labelled note under the planets table says so.
- **Widget location** is fixed in `src/widget-location.js` (currently Mumbai); no geocoding ever
  runs for widget visitors.
- **Future additions** noted: multi-day (“next 7 days”) panchang table, festival/vrat
  highlighting, Choghadiya.

**Validation record**: 63 New-Delhi dates (all elements incl. end times), 12 city×date combos
(elements + 5 muhurat windows per city), muhurat tables checked on all 7 weekdays, 4 Samvat-flip
years checked (2024–2027). Run `npm test`.

## License

AGPL-3.0 — required because Swiss Ephemeris is AGPL. See [`LICENSE`](./LICENSE).

Calculations by [Swiss Ephemeris](https://www.astro.com/swisseph/) (Astrodienst AG), used under AGPL.
Geocoding by [Open-Meteo.com](https://open-meteo.com).
