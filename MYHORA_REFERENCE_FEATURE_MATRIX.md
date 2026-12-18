# MyHora Reference Feature Matrix

**Reference URL:** https://myhora.com/astrology/thai.aspx  
**Note:** Observed strictly from publicly accessible documentation/search metadata and the uploaded concentric wheel visual reference. No source code, proprietary database, private API, or copyrighted text from MyHora was copied.

| # | Feature | Input Requirements | Calculation Dependencies | Output Format | ARMKANGHORA Status | Benchmark Status |
|---|---|---|---|---|---|---|
| A | Birth Information (BE/CE) | Era, date, optional name | BE↔CE offset (543), leap year | Preserved local date + JD | Implemented (`time.ts`) | UNVERIFIED |
| B | Birth Location | Country, province, district, lat/lon | Searchable presets + manual coords | Decimal lat/lon | Implemented (`constants.ts`, UI) | UNVERIFIED |
| C | Birth Time & Timezone | HH:MM:SS, accuracy, IANA TZ | ICU historical tzdata + DST | UTC ISO, offset, DST flag | Implemented (`time.ts`) | UNVERIFIED |
| D | Transit Date/Time | Era, date, time | Same resolver as natal | Transit snapshot | Implemented (`index.ts`) | UNVERIFIED |
| E | Transit Location | Label, lat/lon, IANA TZ | Independent from natal | Transit overlay + aspects | Implemented (`ThaiAstrologyStudio`) | UNVERIFIED |
| F | Calendar: Suriyayatra | Birth JD (UT) | Chulasakarat epoch, Ahargana, mean+manda | Sidereal longitudes | Implemented (simplified manda; `suriyayatra.ts`) | UNVERIFIED |
| F2 | Calendar: Nirayana | Birth JD (UT/TT) | `astronomy-engine` 2.1.19 (MIT) | Tropical & sidereal longitudes | Implemented (`ephemeris.ts`) | UNVERIFIED |
| G | Ayanamsa Configuration | Lahiri, Fagan-Bradley, Raman, KP, Tropical | IAU precession from J2000 | Degrees to 6 decimals | Implemented (`ayanamsa.ts`) | UNVERIFIED |
| H | Ascendant Methods | Local time, lat/lon, method | Spherical RAMC & Thai Anto-nati sunrise | Longitude, sign, DMS, nakshatra | Implemented (`ascendant.ts`) | UNVERIFIED |
| I | Planetary Positions | Planet set (9/10/12), Ketu/Node mode | VSOP87/ELP2000 + Meeus nodes | Table + wheel + JSON | Implemented (`ephemeris.ts`) | UNVERIFIED |
| J | Concentric Zodiac Wheel | Natal + optional transit | SVG polar geometry (Aries at 12 o'clock CCW) | Multi-ring SVG + pins | Implemented (`ThaiHoroscopeWheel.tsx`) | N/A (Visual) |
| K | House Systems | Ascendant, MC, system | Whole Sign, Equal, Sripati Bhava | 12 cusps + midpoints | Implemented (`houses.ts`) | UNVERIFIED |
| L | Divisional Charts | Planetary longitudes | D3 Drekkana, D9 Navamsa, D10 Dasamsa | Wheel modes + table columns | Implemented (`divisional.ts`) | UNVERIFIED |
| M1 | ทักษา / มหาทักษา | Astrological weekday, Wed-night Rahu, age | Classical 8-planet clockwise ring | Natal + running age slots | Implemented (`thai-techniques.ts`) | UNVERIFIED |
| M2 | ตรีวัย & ตนุเศษ | Ascendant, age, planet signs | Trine rulers & inclusive counting | 3 life stages + planet | Implemented (`thai-techniques.ts`) | UNVERIFIED |
| M3 | วิมโสตรีทศา (120y) | Sidereal Moon longitude | Nakshatra elapsed fraction | 9 Mahadashas + Antardashas | Implemented (`thai-techniques.ts`) | UNVERIFIED |
| M4 | อัษโตตรีทศา (108y) | Sidereal Moon longitude | Abhijit/Ardra-start rule | — | NOT IMPLEMENTED | UNVERIFIED |
| M5 | สิบลัคนา / ดิถีจันทรคติ | Optional advanced Thai methods | Pending verified specification | — | NOT IMPLEMENTED | UNVERIFIED |
| M6 | มุมสัมพันธ์ดาว (Aspects) | Planet longitudes | 0°/60°/90°/120°/180° + orbs | Natal & Natal↔Transit lists | Implemented (`thai-techniques.ts`) | UNVERIFIED |
| N | Map-based coordinate picker | Interactive map tile | External map library/API | — | NOT IMPLEMENTED (presets + manual lat/lon provided) | N/A |
