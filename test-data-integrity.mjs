import test from "node:test";
import assert from "node:assert/strict";
import dataMod from "./horathainu-data.js";
import { formatSecDot, getHoraLive, getRingLabels, mod } from "./hora-engine.mjs";

const { DATA, DATA_VALIDATION, validateHorathainuData } = dataMod;

export function runDataIntegrityChecks() {
  const results = [];
  const check = (name, fn) => {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
    }
  };

  check("Exactly 7 weekday arrays", () => assert.equal(DATA.length, 7));
  check("Exactly 16 charts per weekday", () => {
    for (let d = 0; d < 7; d++) assert.equal(DATA[d].length, 16, `day ${d}`);
  });
  check("Exactly 112 charts in total", () => assert.equal(DATA.flat().length, 112));
  check("Every chart has exactly 12 cells", () => {
    for (const day of DATA) for (const chart of day) assert.equal(chart.cells.length, 12);
  });
  check("Every asc index is between 0 and 11", () => {
    for (const day of DATA)
      for (const chart of day) assert.ok(Number.isInteger(chart.asc) && chart.asc >= 0 && chart.asc <= 11);
  });
  check("Every first index is between 0 and 11", () => {
    for (const day of DATA)
      for (const chart of day) assert.ok(Number.isInteger(chart.first) && chart.first >= 0 && chart.first <= 11);
  });
  check("Every cell contains valid planet digits (0-9) or empty string", () => {
    for (const day of DATA)
      for (const chart of day)
        for (const cell of chart.cells) assert.match(cell, /^[0-9]*$/);
  });
  check("Every sourceTimes array contains exactly 12 entries matching formula", () => {
    for (let d = 0; d < 7; d++) {
      for (let idx = 0; idx < 16; idx++) {
        const chart = DATA[d][idx];
        assert.equal(chart.sourceTimes.length, 12);
        const base = 21600 + idx * 5400;
        for (let i = 0; i < 12; i++) {
          const expected = formatSecDot(base + (mod(i - chart.first, 12) + 1) * 450);
          assert.equal(chart.sourceTimes[i], expected, `DATA[${d}][${idx}].sourceTimes[${i}]`);
        }
      }
    }
  });
  check("Every chart contains all 10 planetary digits (0-9) exactly once", () => {
    for (let d = 0; d < 7; d++) {
      for (let idx = 0; idx < 16; idx++) {
        const joined = DATA[d][idx].cells.join("");
        assert.equal(joined.length, 10, `DATA[${d}][${idx}] total digits`);
        for (let p = 0; p <= 9; p++) {
          assert.equal(joined.split(String(p)).length - 1, 1, `DATA[${d}][${idx}] digit ${p}`);
        }
      }
    }
  });
  check("Original data is immutable and never mutated by engine", () => {
    const before = JSON.stringify(DATA);
    const live = getHoraLive(new Date("2026-12-15T06:00:01+07:00"), DATA);
    const labels = getRingLabels(live.chart, "time");
    labels[0] = "MUTATED";
    assert.throws(() => {
      live.chart.cells[0] = "999";
    });
    assert.equal(JSON.stringify(DATA), before);
    assert.equal(DATA_VALIDATION.valid, true);
    assert.equal(validateHorathainuData(DATA).errors.length, 0);
  });

  return results;
}

import { pathToFileURL } from "node:url";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const r of runDataIntegrityChecks()) {
    test(`[Data Integrity] ${r.name}`, () => {
      if (!r.passed) assert.fail(r.error);
    });
  }
}
