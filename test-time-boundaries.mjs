import test from "node:test";
import assert from "node:assert/strict";
import dataMod from "./horathainu-data.js";
import { getHoraLive, mod } from "./hora-engine.mjs";

const { DATA } = dataMod;

// Reference dates for civil weekdays 0..6 in Dec 2026 (2026-12-13 = Sunday .. 2026-12-19 = Saturday)
const WEEK_DATES = [
  "2026-12-13", // Sun (0)
  "2026-12-14", // Mon (1)
  "2026-12-15", // Tue (2)
  "2026-12-16", // Wed (3)
  "2026-12-17", // Thu (4)
  "2026-12-18", // Fri (5)
  "2026-12-19", // Sat (6)
];

export const GOLDEN_VECTORS = [
  { input: "2026-12-15T06:00:00+07:00", label: "Tue 2026-12-15 06:00:00", expect: { day: 1, period: "กลางคืน", yam: 8, k: 11 } },
  { input: "2026-12-15T06:00:01+07:00", label: "Tue 2026-12-15 06:00:01", expect: { day: 2, period: "กลางวัน", yam: 1, k: 0, chartIndex: 32 } },
  { input: "2026-12-15T06:07:30+07:00", label: "Tue 2026-12-15 06:07:30", expect: { activeCell: 11, asc: 2, k: 0 } },
  { input: "2026-12-15T06:07:31+07:00", label: "Tue 2026-12-15 06:07:31", expect: { activeCell: 0, asc: 2, k: 1 } },
  { input: "2026-12-15T07:30:00+07:00", label: "Tue 2026-12-15 07:30:00", expect: { period: "กลางวัน", yam: 1, k: 11 } },
  { input: "2026-12-15T07:30:01+07:00", label: "Tue 2026-12-15 07:30:01", expect: { period: "กลางวัน", yam: 2, k: 0 } },
  { input: "2026-12-15T18:00:00+07:00", label: "Tue 2026-12-15 18:00:00", expect: { period: "กลางวัน", yam: 8, k: 11 } },
  { input: "2026-12-15T18:00:01+07:00", label: "Tue 2026-12-15 18:00:01", expect: { period: "กลางคืน", yam: 1, k: 0 } },
  { input: "2026-12-15T00:00:00+07:00", label: "Tue 2026-12-15 00:00:00", expect: { day: 1, period: "กลางคืน", yam: 4, k: 11 } },
  { input: "2026-12-15T00:00:01+07:00", label: "Tue 2026-12-15 00:00:01", expect: { day: 1, period: "กลางคืน", yam: 5, k: 0 } },
];

export function runGoldenChecks() {
  return GOLDEN_VECTORS.map((gv) => {
    const actual = getHoraLive(new Date(gv.input), DATA);
    const mismatches = [];
    for (const [k, v] of Object.entries(gv.expect)) {
      if (actual[k] !== v) mismatches.push(`${k}: expected ${v}, got ${actual[k]}`);
    }
    return {
      label: gv.label,
      input: gv.input,
      expected: gv.expect,
      actual: {
        day: actual.day,
        dayNameTh: actual.dayNameTh,
        period: actual.period,
        yam: actual.yam,
        k: actual.k,
        activeCell: actual.activeCell,
        asc: actual.asc,
        chartIndex: actual.chartIndex,
      },
      passed: mismatches.length === 0,
      error: mismatches.join("; "),
    };
  });
}

export function runTimeBoundaryChecks() {
  const results = [];
  const check = (name, fn) => {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
    }
  };

  for (let civilDay = 0; civilDay < 7; civilDay++) {
    const dateStr = WEEK_DATES[civilDay];
    const prev = mod(civilDay - 1, 7);

    const cases = [
      ["06:00:00", prev, "กลางคืน", 8, 11],
      ["06:00:01", civilDay, "กลางวัน", 1, 0],
      ["06:07:30", civilDay, "กลางวัน", 1, 0],
      ["06:07:31", civilDay, "กลางวัน", 1, 1],
      ["07:30:00", civilDay, "กลางวัน", 1, 11],
      ["07:30:01", civilDay, "กลางวัน", 2, 0],
      ["18:00:00", civilDay, "กลางวัน", 8, 11],
      ["18:00:01", civilDay, "กลางคืน", 1, 0],
      ["23:59:59", civilDay, "กลางคืน", 4, 11],
      ["00:00:00", prev, "กลางคืน", 4, 11],
      ["00:00:01", prev, "กลางคืน", 5, 0],
      ["01:30:00", prev, "กลางคืน", 5, 11],
      ["01:30:01", prev, "กลางคืน", 6, 0],
      ["04:30:00", prev, "กลางคืน", 7, 11],
      ["04:30:01", prev, "กลางคืน", 8, 0],
    ];

    for (const [time, expDay, expPeriod, expYam, expK] of cases) {
      check(`Day ${civilDay} (${dateStr}) ${time}`, () => {
        const res = getHoraLive(new Date(`${dateStr}T${time}+07:00`), DATA);
        assert.equal(res.day, expDay);
        assert.equal(res.period, expPeriod);
        assert.equal(res.yam, expYam);
        assert.equal(res.k, expK);
      });
    }
  }

  for (const g of runGoldenChecks()) {
    results.push({ name: `Golden: ${g.label}`, passed: g.passed, error: g.error });
  }

  return results;
}

import { pathToFileURL } from "node:url";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const r of runTimeBoundaryChecks()) {
    test(`[Time Boundary] ${r.name}`, () => {
      if (!r.passed) assert.fail(r.error);
    });
  }
}
