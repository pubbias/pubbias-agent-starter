/**
 * `@pubbias/math` — Zero-Dependency Explicit-Denominator Bayesian Publication-Bias Shrinkage,
 * Kaplan-Meier Publication-Lag Maturity `w(Δt)`, and `#stack=` Monthly Hype Tax Kernel.
 *
 * Powers [PubBias (`pubbias.com`)](https://pubbias.com) — *"PubMed indexes the published numerator.
 * PubBias audits the unpublished denominator."*
 *
 * Runs deterministically in `< 0.2ms` with **zero runtime dependencies** across **Deno, Node.js,
 * Cloudflare Workers, Bun, and Web Browsers**, maintaining `<= 1e-6` numerical parity with PubBias's
 * offline Python reference implementation (`core_engine/`).
 *
 * Canonical documentation & statutory protocol:
 * - [PubBias Methodology & 5-Tier Primary Result Gate](https://pubbias.com/methodology)
 * - [Benchmark Mirage Audit (`NCT04664361`)](https://pubbias.com/trial/NCT04664361)
 * - [Browser-Local `#stack=` Hype Tax Sandbox](https://pubbias.com/#stack=urolithin-a:115,nmn:68,resveratrol:45,creatine:18)
 * - [Keyless Streamable HTTP MCP Discovery](https://pubbias.com/.well-known/mcp.json)
 *
 * @example
 * ```ts
 * import {
 *   classifyMaturityTier,
 *   computeDehypeMetrics,
 *   computeStackHypeTax,
 *   maturityWeight,
 *   trialSmdSe,
 * } from "@pubbias/math";
 *
 * // 1. Publication-lag maturity calibration w(Δt) ∈ [0, 1] (<24m peer-review window protected)
 * const w49m = maturityWeight(49.5); // 0.9275 -> "CONFIRMED_GHOST"
 * console.log(classifyMaturityTier(49.5), w49m);
 *
 * // 2. Explicit-denominator truncated-normal Bayesian file-drawer shrinkage
 * const metrics = computeDehypeMetrics({
 *   pub_trials: [{ n: 48, d_hat: 0.54, sigma: trialSmdSe(48) }],
 *   silent_trials: [{ n: 131, sigma: trialSmdSe(131), w: w49m }],
 *   disclosed_participants: 48,
 *   silent_weighted_participants: 131 * w49m,
 *   independent_disclosed_trials: 1,
 *   total_disclosed_trials: 1,
 *   prospective_share: 0.8,
 *   hard_endpoint_share: 0.5,
 *   redline_penalty: 5.0,
 * });
 * console.log(metrics.pubbias_survival_score, metrics.evidence_grade, metrics.hype_inflation_pct);
 *
 * // 3. Multi-supplement Monthly Hype Tax & zero-tracking #stack= browser sandbox URL
 * const stack = computeStackHypeTax([
 *   { slug: "urolithin-a", monthly_usd: 115, survival_score: metrics.pubbias_survival_score },
 *   { slug: "creatine", monthly_usd: 18, survival_score: 81.5 },
 * ]);
 * console.log(stack.monthly_hype_tax_usd, stack.sandbox_url);
 * ```
 *
 * @module
 */

export {
  MATURITY_KNOTS,
  classifyMaturityTier,
  computeEmpiricalLagSummary,
  maturityWeight,
  roundTo,
  type EmpiricalLagSummary,
  type MaturityTier,
} from "./kaplan_meier.ts";

export {
  DEFAULT_RHO_SEL,
  GRID_MAX,
  GRID_MIN,
  GRID_POINTS,
  GRID_STEP,
  PRIOR_MEAN,
  PRIOR_SD,
  THETA_GRID,
  Z_CRIT,
  computeDehypeMetrics,
  effectiveSampleSize,
  erfcApprox,
  evaluatePosteriorGrid,
  normalCdf,
  trialSmdSe,
  type AuditTier,
  type BayesianBundleInputs,
  type CurvePoint,
  type DehypeMetricsResult,
  type EvidenceGrade,
  type PosteriorSummary,
  type PublishedTrialObs,
  type ScoreBreakdown,
  type SilentTrialObs,
} from "./dehype.ts";

export {
  DEFAULT_SANDBOX_ORIGIN,
  MAX_MONTHLY_ITEM_USD,
  buildStackSandboxUrl,
  clampMonthlyUsd,
  computeItemHypeTax,
  computeStackHypeTax,
  projectSurvivalScoreAtRho,
  type ItemHypeTaxResult,
  type StackHypeTaxOptions,
  type StackHypeTaxResult,
  type StackItemInput,
  type StackResolvedItem,
  type StackSandboxUrlItem,
  type StackSandboxUrlOptions,
} from "./hype_tax.ts";
