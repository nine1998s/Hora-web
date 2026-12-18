import test from "node:test";
import assert from "node:assert/strict";
import dataMod from "./horathainu-data.js";
import { HOUSES, SIGNS, getHoraLive, getRingLabels, mod } from "./hora-engine.mjs";

const { DATA } = dataMod;

export function runRingLabelChecks() {
  const results = [];
  const check = (name, fn) => {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
    }
  };

  check("Time mode returns exact 12 sourceTimes", () => {
    const res = getHoraLive(new Date("2026-12-15T06:00:01+07:00"), DATA);
    const labels = getRingLabels(res.chart, "time");
    assert.equal(labels.length, 12);
    assert.deepEqual(labels, res.chart.sourceTimes);
  });

  check("Zodiac mode returns exact 12 SIGNS in order (TH and EN)", () => {
    const chart = DATA[2][0];
    assert.deepEqual(getRingLabels(chart, "zodiac", "th"), SIGNS);
    assert.equal(getRingLabels(chart, "zodiac", "en").length, 12);
  });

  check("House mode anchors ตนุ at chart.asc and counts counter-clockwise across all 112 charts", () => {
    for (let d = 0; d < 7; d++) {
      for (let idx = 0; idx < 16; idx++) {
        const chart = DATA[d][idx];
        const houses = getRingLabels(chart, "house", "th");
        assert.equal(houses.length, 12);
        assert.equal(houses[chart.asc], "ตนุ", `DATA[${d}][${idx}] asc=${chart.asc}`);
        for (let i = 0; i < 12; i++) {
          assert.equal(houses[i], HOUSES[mod(i - chart.asc, 12)]);
        }
      }
    }
  });

  check("Switching modes never mutates chart, activeCell, or planetary positions", () => {
    const res = getHoraLive(new Date("2026-12-15T06:07:31+07:00"), DATA);
    const snapshot = JSON.stringify({
      activeCell: res.activeCell,
      planets: res.planets,
      asc: res.asc,
      chart: res.chart,
    });
    const t = getRingLabels(res.chart, "time");
    const z = getRingLabels(res.chart, "zodiac");
    const h = getRingLabels(res.chart, "house");
    t[0] = "X";
    z[0] = "Y";
    h[0] = "Z";
    assert.equal(
      JSON.stringify({
        activeCell: res.activeCell,
        planets: res.planets,
        asc: res.asc,
        chart: res.chart,
      }),
      snapshot
    );
  });

  check("Rejects unknown ring mode", () => {
    assert.throws(() => getRingLabels(DATA[0][0], "invalid"));
  });

  return results;
}

import { pathToFileURL } from "node:url";

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const r of runRingLabelChecks()) {
    test(`[Ring Labels] ${r.name}`, () => {
      if (!r.passed) assert.fail(r.error);
    });
  }
}
