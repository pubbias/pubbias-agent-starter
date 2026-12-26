import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_RHO_SEL,
  MATURITY_KNOTS,
  buildStackSandboxUrl,
  classifyMaturityTier,
  computeDehypeMetrics,
  computeEmpiricalLagSummary,
  computeItemHypeTax,
  computeStackHypeTax,
  maturityWeight,
  normalCdf,
  trialSmdSe,
} from "../dist/index.js";
import { computeDehypeMetrics as dehypeSubpath } from "../dist/dehype.js";
import { maturityWeight as kmSubpath } from "../dist/kaplan_meier.js";
import { computeStackHypeTax as taxSubpath } from "../dist/hype_tax.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const EXPECTED_VERSION = "1.2.0";

// 1. Version & manifest parity between jsr.json and package.json
const jsrCfg = JSON.parse(readFileSync(resolve(ROOT, "jsr.json"), "utf8"));
const pkgCfg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
assert.equal(jsrCfg.name, "@pubbias/math");
assert.equal(pkgCfg.name, "@pubbias/math");
assert.equal(jsrCfg.version, EXPECTED_VERSION);
assert.equal(pkgCfg.version, EXPECTED_VERSION);
assert.equal(jsrCfg.license, "MIT");
assert.equal(pkgCfg.license, "MIT");
assert.equal(pkgCfg.dependencies, undefined, "@pubbias/math must have zero runtime dependencies");

// 2. Verify @module JSDoc presence across all 4 TypeScript entrypoints & clean .d.ts imports
for (const modName of ["index", "kaplan_meier", "dehype", "hype_tax"]) {
  const tsText = readFileSync(resolve(ROOT, "src", `${modName}.ts`), "utf8");
  assert.ok(tsText.includes("@module"), `src/${modName}.ts missing @module JSDoc tag`);
  assert.ok(
    tsText.includes("https://pubbias.com/methodology"),
    `src/${modName}.ts missing canonical methodology backlink`
  );
  const dtsText = readFileSync(resolve(ROOT, "dist", `${modName}.d.ts`), "utf8");
  assert.ok(!dtsText.includes('.ts"') && !dtsText.includes(".ts'"), `dist/${modName}.d.ts leaked .ts specifier`);
}

// 3. Subpath identity & numerical sanity checks
assert.equal(dehypeSubpath, computeDehypeMetrics);
assert.equal(kmSubpath, maturityWeight);
assert.equal(taxSubpath, computeStackHypeTax);
assert.equal(DEFAULT_RHO_SEL, 0.7);
assert.equal(MATURITY_KNOTS.length, 9);
assert.equal(maturityWeight(0), 0);
assert.equal(maturityWeight(24), 0.58);
assert.equal(maturityWeight(36), 0.8);
assert.equal(classifyMaturityTier(18), "IN_PUBLICATION_WINDOW");
assert.equal(classifyMaturityTier(30), "OVERDUE_UNREPORTED");
assert.equal(classifyMaturityTier(49.5), "CONFIRMED_GHOST");
assert.ok(Math.abs(normalCdf(0) - 0.5) < 1e-7);

const lagSummary = computeEmpiricalLagSummary([12, 22, 34]);
assert.equal(lagSummary.median_months, 22);

const metrics = computeDehypeMetrics({
  pub_trials: [
    { n: 30, d_hat: 0.62, sigma: trialSmdSe(30) },
    { n: 66, d_hat: 0.58, sigma: trialSmdSe(66) },
  ],
  silent_trials: [{ n: 131, sigma: trialSmdSe(131), w: maturityWeight(49.48) }],
  disclosed_participants: 96,
  silent_weighted_participants: 121.49,
  independent_disclosed_trials: 1,
  total_disclosed_trials: 2,
  prospective_share: 0.75,
  hard_endpoint_share: 0.5,
  redline_penalty: 4.0,
});
assert.ok(metrics.pubbias_survival_score > 0 && metrics.pubbias_survival_score < 100);
assert.ok(metrics.hype_inflation_pct !== null && metrics.hype_inflation_pct > 0);

// Zero-numerator safety (BPC-157 edge case)
const zeroNum = computeDehypeMetrics({
  pub_trials: [],
  silent_trials: [{ n: 42, sigma: trialSmdSe(42), w: 0.98 }],
  disclosed_participants: 0,
  silent_weighted_participants: 41.16,
  independent_disclosed_trials: 0,
  total_disclosed_trials: 0,
  prospective_share: 0.5,
  hard_endpoint_share: 0,
  redline_penalty: 6.0,
});
assert.equal(zeroNum.has_published_numerator, false);
assert.equal(zeroNum.hype_inflation_pct, null);
assert.equal(zeroNum.effect_shrinkage_pct, null);

// Hype tax & explicit unindexed preservation
const singleTax = computeItemHypeTax(100, 48.25);
assert.equal(singleTax.hype_tax_usd, 51.75);
assert.equal(singleTax.evidence_backed_usd, 48.25);

const stackRes = computeStackHypeTax([
  { slug: "urolithin-a", monthly_usd: 115, survival_score: 48.2 },
  { slug: "unknown-compound", monthly_usd: 50, survival_score: null },
]);
assert.deepEqual(stackRes.unindexed_items, ["unknown-compound"]);
assert.equal(stackRes.sandbox_url, buildStackSandboxUrl([{ slug: "urolithin-a", monthly_usd: 115 }]));

console.log(`[smoke_test] PASSED — @pubbias/math v${EXPECTED_VERSION} (ESM + .d.ts + JSR @module GREEN)`);
