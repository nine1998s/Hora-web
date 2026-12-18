import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { buildSync } from "esbuild";
import { compareCase } from "./compare-results.mjs";

const ROOT = process.cwd();
const DIR = path.join(ROOT, "tests", "benchmark", "myhora");

async function loadEngine() {
  const outFile = path.join(DIR, `.tmp-engine-${Date.now()}.mjs`);
  buildSync({
    entryPoints: [path.join(ROOT, "src", "modules", "thai-astrology", "index.ts")],
    bundle: true,
    platform: "node",
    format: "esm",
    packages: "external",
    outfile: outFile,
  });
  try {
    return await import(pathToFileURL(outFile).href);
  } finally {
    try { fs.unlinkSync(outFile); } catch {}
  }
}

async function main() {
  const { calculateThaiAstrology } = await loadEngine();
  const cases = JSON.parse(fs.readFileSync(path.join(DIR, "reference-cases.json"), "utf8"));
  const tolerances = JSON.parse(fs.readFileSync(path.join(DIR, "tolerance-config.json"), "utf8"));

  const results = [];
  const mismatches = [];
  let pass = 0, fail = 0, unverified = 0, incompatible = 0;

  for (const c of cases) {
    const actual = calculateThaiAstrology({
      birth: c.birth,
      transit: c.transit ?? null,
      config: c.config ?? {},
    });
    const cmp = compareCase(c, actual, tolerances);
    if (cmp.status === "PASS") pass++;
    else if (cmp.status === "FAIL") { fail++; mismatches.push(cmp); }
    else if (cmp.status === "INCOMPATIBLE METHOD") incompatible++;
    else unverified++;

    const sun = actual.natal.planets.find((p) => p.code === "sun");
    results.push({
      ...cmp,
      category: c.category,
      method: c.config?.method ?? "nirayana",
      ayanamsa: c.config?.ayanamsa ?? "lahiri",
      armkanghora_sun: sun ? `${sun.longitude.toFixed(3)}°` : "—",
      armkanghora_asc: actual.natal.ascendant ? `${actual.natal.ascendant.longitude.toFixed(3)}°` : "—",
    });
  }

  fs.writeFileSync(path.join(DIR, "mismatch-report.json"), JSON.stringify({ generated_at: new Date().toISOString(), summary: { total: cases.length, pass, fail, unverified, incompatible }, mismatches }, null, 2));

  const lines = [
    "# MyHora Reference Benchmark Report",
    "",
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Total Cases:** ${cases.length}`,
    `- **PASS:** ${pass} | **FAIL:** ${fail} | **UNVERIFIED:** ${unverified} | **INCOMPATIBLE METHOD:** ${incompatible}`,
    "",
    "| Case ID | Category | Method | Ayanamsa | ARMKANGHORA Sun | ARMKANGHORA Asc | Max Diff (°) | Status |",
    "|---|---|---|---|---|---|---:|---|",
    ...results.map((r) => `| ${r.case_id} | ${r.category} | ${r.method} | ${r.ayanamsa} | ${r.armkanghora_sun} | ${r.armkanghora_asc} | ${r.max_diff_deg ?? "—"} | ${r.status} |`),
    "",
  ];
  fs.writeFileSync(path.join(DIR, "benchmark-report.md"), lines.join("\n"));
  console.log(`BENCHMARK DONE: total=${cases.length} pass=${pass} fail=${fail} unverified=${unverified} incompatible=${incompatible}`);
}

main().catch((err) => { console.error(err); process.exit(1); });
