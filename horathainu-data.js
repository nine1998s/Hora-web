/* eslint-disable @typescript-eslint/no-require-imports */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const DATA_FILE_PATH = path.join(__dirname, "ARMKANGHORA_HORATHAINU_DATA.json");

function deepFreeze(obj) {
  if (obj && typeof obj === "object" && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const key of Object.keys(obj)) {
      deepFreeze(obj[key]);
    }
  }
  return obj;
}

/**
 * Validates the authoritative 7 × 16 = 112 chart Horathainu database.
 */
function validateHorathainuData(data) {
  const errors = [];
  let totalCharts = 0;
  let totalCells = 0;
  let totalSourceTimes = 0;
  let totalAscRecords = 0;
  let totalPlanetDigits = 0;

  if (!Array.isArray(data) || data.length !== 7) {
    errors.push(`Expected 7 weekday arrays, got ${Array.isArray(data) ? data.length : typeof data}`);
    return {
      valid: false,
      weekdays: Array.isArray(data) ? data.length : 0,
      totalCharts,
      totalCells,
      totalSourceTimes,
      totalAscRecords,
      totalPlanetDigits,
      errors,
    };
  }

  for (let day = 0; day < 7; day++) {
    const dayArr = data[day];
    if (!Array.isArray(dayArr) || dayArr.length !== 16) {
      errors.push(`Day ${day}: expected 16 charts, got ${Array.isArray(dayArr) ? dayArr.length : typeof dayArr}`);
      continue;
    }

    for (let idx = 0; idx < 16; idx++) {
      const chart = dayArr[idx];
      totalCharts++;
      if (!chart || typeof chart !== "object") {
        errors.push(`DATA[${day}][${idx}]: chart is not an object`);
        continue;
      }

      if (!Number.isInteger(chart.asc) || chart.asc < 0 || chart.asc > 11) {
        errors.push(`DATA[${day}][${idx}]: invalid asc=${chart.asc}`);
      } else {
        totalAscRecords++;
      }

      if (!Number.isInteger(chart.first) || chart.first < 0 || chart.first > 11) {
        errors.push(`DATA[${day}][${idx}]: invalid first=${chart.first}`);
      }

      if (!Array.isArray(chart.cells) || chart.cells.length !== 12) {
        errors.push(`DATA[${day}][${idx}]: expected 12 cells`);
      } else {
        const seen = new Map();
        for (let c = 0; c < 12; c++) {
          totalCells++;
          const val = chart.cells[c];
          if (typeof val !== "string" || !/^[0-9]*$/.test(val)) {
            errors.push(`DATA[${day}][${idx}].cells[${c}]: invalid value "${val}"`);
            continue;
          }
          for (const ch of val) {
            totalPlanetDigits++;
            seen.set(ch, (seen.get(ch) || 0) + 1);
          }
        }
        for (let d = 0; d <= 9; d++) {
          const count = seen.get(String(d)) || 0;
          if (count !== 1) {
            errors.push(`DATA[${day}][${idx}]: planet digit ${d} appears ${count} times (expected 1)`);
          }
        }
      }

      if (!Array.isArray(chart.sourceTimes) || chart.sourceTimes.length !== 12) {
        errors.push(`DATA[${day}][${idx}]: expected 12 sourceTimes`);
      } else {
        for (let c = 0; c < 12; c++) {
          const st = chart.sourceTimes[c];
          if (typeof st !== "string" || !/^\d{2}\.\d{2}\.\d{2}$/.test(st)) {
            errors.push(`DATA[${day}][${idx}].sourceTimes[${c}]: invalid format "${st}"`);
          } else {
            totalSourceTimes++;
          }
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    weekdays: data.length,
    totalCharts,
    totalCells,
    totalSourceTimes,
    totalAscRecords,
    totalPlanetDigits,
    errors,
  };
}

function loadHorathainuData(filePath = DATA_FILE_PATH) {
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw);
  const validation = validateHorathainuData(parsed);
  if (!validation.valid) {
    throw new Error(`Horathainu database integrity check failed:\n${validation.errors.slice(0, 10).join("\n")}`);
  }
  return { data: deepFreeze(parsed), validation };
}

const loaded = loadHorathainuData();

module.exports = {
  DATA: loaded.data,
  DATA_VALIDATION: loaded.validation,
  DATA_FILE_PATH,
  validateHorathainuData,
  loadHorathainuData,
};
