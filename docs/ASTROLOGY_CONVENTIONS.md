# Modular Thai Astrology Engine — Conventions & Policy

## Architecture (`src/lib/astrology/`)
1. `types.ts` — Strictly typed contracts for birth input, ephemeris output, rule calculations, interpretations, and versioned calculation records.
2. `ephemeris.ts` — Pluggable `AstronomicalDataProvider` interface. Currently ships with `UnconfiguredEphemerisProvider`, which explicitly returns `status: "ephemeris_not_configured"` and **never fabricates planetary longitudes, Lahiri ayanamsa positions, or exact Lagna degrees**.
3. `rules.ts` — Verified, deterministic traditional Thai calendar/time rules that do not require an ephemeris:
   - **Day-of-week ruling planet (ดาวประจำวันเกิด)**
   - **Thaksa 8-position birth-day arrangement (ภูมิทักษาทั้ง 8):** บริวาร, อายุ, เดช, ศรี, มูละ, อุตสาหะ, มนตรี, กาลกิณี following the canonical clockwise sequence `อาทิตย์ (1) → จันทร์ (2) → อังคาร (3) → พุธ (4) → เสาร์ (7) → พฤหัสบดี (5) → ราหู (8) → ศุกร์ (6)`.
     - *Wednesday convention:* Supports `wednesday_night_rahu` (default `true`): births/times on Wednesday from 18:00 onward use **พุธกลางคืน / พระราหู (8)**.
   - **Yamm Atthakala (ยามอัฐกาล — 8 day & 8 night periods):** Divides daytime (`sunrise → sunset`) and nighttime (`sunset → next sunrise`) into 8 equal periods (90 minutes each under conventional mean `06:00 / 18:00` sunrise/sunset).
     - *Transparency:* Whenever true astronomical sunrise/sunset is unavailable, the engine records `sunrise_source: "conventional_mean_0600_1800"` and reminds the astrologer that exact local sunrise/sunset should be verified for borderline times.
4. `interpretation.ts` — Builds a neutral, editable interpretation scaffold from the calculated facts. Astrologers always review, edit, and approve interpretations before publishing a `consultation_reports` record to the customer.
5. `index.ts` — Orchestrates all layers and stamps `engine_version` (currently `1.0.0-rules`) and exact `inputs` for reproducibility.

## Connecting a Verified Ephemeris
To enable exact sidereal (Lahiri / Suryasiddhanta) planetary longitudes and Lagna calculation in production:
1. Install a verified astronomical library (e.g., `astronomy-engine` or Swiss Ephemeris bindings).
2. Implement `AstronomicalDataProvider` in `src/lib/astrology/ephemeris.ts` applying the chosen ayanamsa convention (Lahiri or traditional Thai Suryasiddhanta).
3. Swap the default provider export and bump `engine_version`.
