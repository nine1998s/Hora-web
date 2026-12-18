import test from "node:test";
import assert from "node:assert/strict";
import dataMod from "./horathainu-data.js";
import { getHoraLive, getHoraManual } from "./hora-engine.mjs";

const { DATA } = dataMod;

export function runManualModeChecks() {
  const results = [];
  const check = (name, fn) => {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
    }
  };

  check("All 7 manually selected weekdays remain exact (no day subtraction)", () => {
    for (let d = 0; d < 7; d++) {
      const rNight = getHoraManual(d, "02:00:00", DATA);
      assert.equal(rNight.day, d, `manual day ${d} at 02:00:00 must NOT subtract a day`);
      const rBoundary = getHoraManual(d, "06:00:00", DATA);
      assert.equal(rBoundary.day, d);
      assert.equal(rBoundary.period, "กลางคืน");
      assert.equal(rBoundary.yam, 8);
      assert.equal(rBoundary.k, 11);
    }
  });

  check("Daytime & nighttime Yam selection", () => {
    const dayYam = getHoraManual(2, "10:30:01", DATA);
    assert.equal(dayYam.period, "กลางวัน");
    assert.equal(dayYam.yam, 4);
    assert.equal(dayYam.k, 0);

    const nightYam = getHoraManual(2, "21:00:01", DATA);
    assert.equal(nightYam.period, "กลางคืน");
    assert.equal(nightYam.yam, 3);
    assert.equal(nightYam.k, 0);
  });

  check("Parses HH:MM, HH:MM:SS, and HH.MM.SS formats", () => {
    const a = getHoraManual(0, "09:15", DATA);
    const b = getHoraManual(0, "09:15:00", DATA);
    const c = getHoraManual(0, "09.15.00", DATA);
    assert.equal(a.chartIndex, b.chartIndex);
    assert.equal(b.chartIndex, c.chartIndex);
    assert.equal(a.activeCell, b.activeCell);
    assert.equal(b.activeCell, c.activeCell);
  });

  check("Midnight 00:00:00 vs 00:00:01 preserves selected weekday", () => {
    const m0 = getHoraManual(3, "00:00:00", DATA);
    assert.equal(m0.day, 3);
    assert.equal(m0.period, "กลางคืน");
    assert.equal(m0.yam, 4);
    assert.equal(m0.k, 11);

    const m1 = getHoraManual(3, "00:00:01", DATA);
    assert.equal(m1.day, 3);
    assert.equal(m1.period, "กลางคืน");
    assert.equal(m1.yam, 5);
    assert.equal(m1.k, 0);
  });

  check("06:00:00 vs 06:00:01 transitions Night Yam 8 -> Day Yam 1", () => {
    const before = getHoraManual(5, "06:00:00", DATA);
    const after = getHoraManual(5, "06:00:01", DATA);
    assert.equal(before.idx, 15);
    assert.equal(after.idx, 0);
  });

  check("Rejects invalid time strings and invalid weekdays", () => {
    assert.throws(() => getHoraManual(0, "25:00:00", DATA));
    assert.throws(() => getHoraManual(0, "12:60", DATA));
    assert.throws(() => getHoraManual(0, "not-a-time", DATA));
    assert.throws(() => getHoraManual(7, "10:00", DATA));
    assert.throws(() => getHoraManual(-1, "10:00", DATA));
  });

  check("Switching from MANUAL back to LIVE restores live mode metadata", () => {
    const manual = getHoraManual(6, "12:00:00", DATA);
    assert.equal(manual.mode, "MANUAL");
    const live = getHoraLive(new Date("2026-12-15T06:00:01+07:00"), DATA);
    assert.equal(live.mode, "LIVE");
    assert.equal(live.day, 2);
  });

  return results;
}

import { pathToFileURL } from "node:url";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const r of runManualModeChecks()) {
    test(`[Manual Mode] ${r.name}`, () => {
      if (!r.passed) assert.fail(r.error);
    });
  }
}
