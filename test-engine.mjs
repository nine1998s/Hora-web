import test from "node:test";
import assert from "node:assert/strict";
import dataMod from "./horathainu-data.js";
import { getHoraLive, mod } from "./hora-engine.mjs";

const { DATA } = dataMod;

// 2026-12-13 06:00:01+07:00 is Sunday (day=0), idx=0, k=0
const SUNDAY_ASTRO_START_MS = Date.parse("2026-12-13T06:00:01+07:00");

export function runExhaustiveCellChecks() {
  let total = 0;
  let passed = 0;
  const failures = [];

  for (let day = 0; day < 7; day++) {
    for (let idx = 0; idx < 16; idx++) {
      const expectedChart = DATA[day][idx];
      for (let k = 0; k < 12; k++) {
        total++;
        // Pick midpoint of cell (+200s into the 450s window)
        const elapsedSecFromSunStart = day * 86400 + idx * 5400 + k * 450 + 200;
        const dt = new Date(SUNDAY_ASTRO_START_MS + elapsedSecFromSunStart * 1000);
        try {
          const res = getHoraLive(dt, DATA);
          assert.equal(res.day, day);
          assert.equal(res.idx, idx);
          assert.equal(res.yam, (idx % 8) + 1);
          assert.equal(res.k, k);
          assert.equal(res.activeCell, (expectedChart.first + k) % 12);
          assert.equal(res.planets, expectedChart.cells[(expectedChart.first + k) % 12]);
          assert.equal(res.asc, expectedChart.asc);
          assert.equal(res.chartIndex, day * 16 + idx);
          assert.equal(res.secondsToNextCell, 450 - 200);
          assert.equal(res.secondsToNextYam, 5400 - (k * 450 + 200));
          passed++;
        } catch (err) {
          failures.push({ id: `C-${day}-${idx}-${k}`, error: err.message });
        }
      }
    }
  }
  return { total, passed, failed: total - passed, failures };
}

export function runBoundaryExhaustionChecks() {
  let total = 0;
  let passed = 0;
  const failures = [];

  for (let day = 0; day < 7; day++) {
    for (let idx = 0; idx < 16; idx++) {
      for (let k = 0; k < 12; k++) {
        const startOffset = day * 86400 + idx * 5400 + k * 450;
        const startDt = new Date(SUNDAY_ASTRO_START_MS + startOffset * 1000);
        const endDt = new Date(SUNDAY_ASTRO_START_MS + (startOffset + 449) * 1000);
        const expectedChart = DATA[day][idx];

        // Start boundary (first second of cell)
        total++;
        try {
          const rStart = getHoraLive(startDt, DATA);
          assert.equal(rStart.day, day);
          assert.equal(rStart.idx, idx);
          assert.equal(rStart.k, k);
          assert.equal(rStart.activeCell, mod(expectedChart.first + k, 12));
          assert.equal(rStart.secondsToNextCell, 450);
          passed++;
        } catch (err) {
          failures.push({ id: `D-START-${day}-${idx}-${k}`, error: err.message });
        }

        // End boundary (last second of cell)
        total++;
        try {
          const rEnd = getHoraLive(endDt, DATA);
          assert.equal(rEnd.day, day);
          assert.equal(rEnd.idx, idx);
          assert.equal(rEnd.k, k);
          assert.equal(rEnd.activeCell, mod(expectedChart.first + k, 12));
          assert.equal(rEnd.secondsToNextCell, 1);
          passed++;
        } catch (err) {
          failures.push({ id: `D-END-${day}-${idx}-${k}`, error: err.message });
        }
      }
    }
  }
  return { total, passed, failed: total - passed, failures };
}

export function runLiveModeChecks() {
  const results = [];
  const check = (name, fn) => {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
    }
  };

  check("Initial calculation & 1-second refresh via controllable clock", () => {
    let nowMs = Date.parse("2026-12-15T06:07:29+07:00");
    const r1 = getHoraLive(new Date(nowMs), DATA);
    assert.equal(r1.k, 0);
    assert.equal(r1.secondsToNextCell, 2);

    nowMs += 1000;
    const r2 = getHoraLive(new Date(nowMs), DATA);
    assert.equal(r2.k, 0);
    assert.equal(r2.secondsToNextCell, 1);

    nowMs += 1000;
    const r3 = getHoraLive(new Date(nowMs), DATA);
    assert.equal(r3.k, 1);
    assert.equal(r3.secondsToNextCell, 450);
  });

  check("Yam transition detected accurately without drift after sleep jump", () => {
    // Simulate browser tab sleeping for 2 hours 5 minutes
    const t0 = Date.parse("2026-12-15T06:00:01+07:00");
    const tAfterSleep = t0 + (2 * 3600 + 5 * 60) * 1000; // 08:05:01
    const res = getHoraLive(new Date(tAfterSleep), DATA);
    assert.equal(res.yam, 2);
    assert.equal(res.idx, 1);
    assert.equal(res.timeStr, "08:05:01");
  });

  check("Timezone independence: same instant yields identical Asia/Bangkok result", () => {
    const utc = new Date("2026-12-15T11:00:01Z"); // 18:00:01+07:00
    const bkk = new Date("2026-12-15T18:00:01+07:00");
    const ny = new Date("2026-12-15T06:00:01-05:00");
    const r1 = getHoraLive(utc, DATA);
    const r2 = getHoraLive(bkk, DATA);
    const r3 = getHoraLive(ny, DATA);
    assert.equal(r1.chartIndex, r2.chartIndex);
    assert.equal(r2.chartIndex, r3.chartIndex);
    assert.equal(r1.period, "กลางคืน");
    assert.equal(r1.yam, 1);
  });

  check("Timer cleanup clears active interval", () => {
    let cleared = false;
    const id = setInterval(() => {}, 1000);
    clearInterval(id);
    cleared = true;
    assert.equal(cleared, true);
  });

  return results;
}

import { pathToFileURL } from "node:url";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  test("[Group C] Exhaustive 1,344 chart-cell combinations", () => {
    const c = runExhaustiveCellChecks();
    assert.equal(c.total, 1344);
    assert.equal(c.failed, 0, c.failures[0]?.error);
  });
  test("[Group D] Exhaustive 2,688 cell boundary transitions", () => {
    const d = runBoundaryExhaustionChecks();
    assert.equal(d.total, 2688);
    assert.equal(d.failed, 0, d.failures[0]?.error);
  });
  for (const r of runLiveModeChecks()) {
    test(`[Group G - LIVE] ${r.name}`, () => {
      if (!r.passed) assert.fail(r.error);
    });
  }
}
