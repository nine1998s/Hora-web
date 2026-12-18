/**
 * Angular comparison helpers for ARMKANGHORA vs MyHora reference benchmark.
 */

export function normalizeAngle(deg) {
  let r = (((deg + 180) % 360) + 360) % 360 - 180;
  if (r === -180) r = 180;
  return r;
}

export function formatAngleDiff(deltaDeg) {
  const abs = Math.abs(deltaDeg);
  const arcmin = abs * 60;
  const arcsec = abs * 3600;
  return {
    delta_deg: Number(deltaDeg.toFixed(6)),
    abs_deg: Number(abs.toFixed(6)),
    arcmin: Number(arcmin.toFixed(3)),
    arcsec: Number(arcsec.toFixed(1)),
  };
}

export function getToleranceForBody(tolerances, method, body) {
  const m = tolerances.methods[method] || tolerances.methods.nirayana;
  if (body === "sun") return m.sun_deg;
  if (body === "moon") return m.moon_deg;
  if (body === "rahu" || body === "ketu") return m.nodes_deg;
  if (body === "ascendant") return m.ascendant_deg;
  if (body === "ayanamsa") return m.ayanamsa_deg;
  if (["mercury", "venus", "mars"].includes(body)) return m.inner_planets_deg;
  return m.outer_planets_deg;
}

export function compareCase(refCase, actualResult, tolerances) {
  if (!refCase.myhora_output) {
    return {
      case_id: refCase.case_id,
      status: "UNVERIFIED",
      reason: "No independently captured MyHora reference output recorded yet.",
      comparisons: [],
      max_diff_deg: null,
    };
  }

  const refSet = refCase.myhora_settings || {};
  const cfg = refCase.config || {};
  if (refSet.method && cfg.method && refSet.method !== cfg.method) {
    return {
      case_id: refCase.case_id,
      status: "INCOMPATIBLE METHOD",
      reason: `MyHora method (${refSet.method}) differs from ARMKANGHORA (${cfg.method}).`,
      comparisons: [],
      max_diff_deg: null,
    };
  }
  if (cfg.method === "nirayana" && refSet.ayanamsa && cfg.ayanamsa && refSet.ayanamsa !== cfg.ayanamsa) {
    return {
      case_id: refCase.case_id,
      status: "INCOMPATIBLE METHOD",
      reason: `Ayanamsa mismatch: MyHora=${refSet.ayanamsa}, ARMKANGHORA=${cfg.ayanamsa}.`,
      comparisons: [],
      max_diff_deg: null,
    };
  }

  const comparisons = [];
  let maxDiff = 0;
  let anyFail = false;

  const actualMap = new Map(actualResult.natal.planets.map((p) => [p.code, p]));
  for (const [body, refVal] of Object.entries(refCase.myhora_output.planets || {})) {
    const act = actualMap.get(body);
    if (!act) continue;
    const refLon = typeof refVal === "number" ? refVal : refVal.longitude;
    const delta = normalizeAngle(act.longitude - refLon);
    const diff = formatAngleDiff(delta);
    const tol = getToleranceForBody(tolerances, cfg.method || "nirayana", body);
    const signAgree = Math.floor(act.longitude / 30) === Math.floor(((refLon % 360) + 360) % 360 / 30);
    const pass = diff.abs_deg <= tol;
    if (!pass) anyFail = true;
    if (diff.abs_deg > maxDiff) maxDiff = diff.abs_deg;
    comparisons.push({
      body,
      myhora_lon: refLon,
      armkanghora_lon: Number(act.longitude.toFixed(6)),
      ...diff,
      tolerance_deg: tol,
      sign_agree: signAgree,
      status: pass ? "PASS" : "FAIL",
    });
  }

  if (typeof refCase.myhora_output.ascendant === "number" && actualResult.natal.ascendant) {
    const refAsc = refCase.myhora_output.ascendant;
    const actAsc = actualResult.natal.ascendant.longitude;
    const delta = normalizeAngle(actAsc - refAsc);
    const diff = formatAngleDiff(delta);
    const tol = getToleranceForBody(tolerances, cfg.method || "nirayana", "ascendant");
    const pass = diff.abs_deg <= tol;
    if (!pass) anyFail = true;
    if (diff.abs_deg > maxDiff) maxDiff = diff.abs_deg;
    comparisons.push({
      body: "ascendant",
      myhora_lon: refAsc,
      armkanghora_lon: Number(actAsc.toFixed(6)),
      ...diff,
      tolerance_deg: tol,
      sign_agree: Math.floor(actAsc / 30) === Math.floor(((refAsc % 360) + 360) % 360 / 30),
      status: pass ? "PASS" : "FAIL",
    });
  }

  return {
    case_id: refCase.case_id,
    status: anyFail ? "FAIL" : "PASS",
    reason: null,
    comparisons,
    max_diff_deg: Number(maxDiff.toFixed(6)),
  };
}
