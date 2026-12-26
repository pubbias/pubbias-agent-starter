/**
 * Explicit-Denominator Truncated-Selection Bayesian De-Hype Engine (`@pubbias/math/dehype`).
 *
 * Evaluates the posterior survival of published clinical trial literature against maturity-weighted
 * unpublished NIH `ClinicalTrials.gov` denominators on a deterministic 401-point quadrature grid
 * `θ ∈ [-0.50, 1.50]` (`step = 0.005`, `< 0.2ms` per sweep):
 *
 * `p(θ | D_pub, D_NIH) ∝ p_0(θ) · ∏_{m ∈ S_pub} φ((d_hat_m - θ)/σ_m) · ∏_{i ∈ S_silent} [Φ(1.96 - θ/σ_i)]^(w_i · ρ_sel)`
 *
 * 1:1 numerically isomorphic with `core_engine/bayesian_dehype.py` (`<= 1e-6` cross-language agreement).
 * Strictly measures bibliometric evidence survival against publication bias — never clinical treatment efficacy
 * or medical recommendations.
 *
 * References & live verification:
 * - [PubBias Methodology & Mathematical Specification](https://pubbias.com/methodology)
 * - [Benchmark Mirage Audit (`NCT04664361`)](https://pubbias.com/trial/NCT04664361)
 * - [PubBias Global Clinical Denominator Matrix](https://pubbias.com)
 *
 * @example
 * ```ts
 * import { computeDehypeMetrics, trialSmdSe } from "@pubbias/math/dehype";
 * import { maturityWeight } from "@pubbias/math/kaplan-meier";
 *
 * const audit = computeDehypeMetrics(
 *   {
 *     pub_trials: [
 *       { nct_id: "NCT03150001", n: 30, d_hat: 0.62, sigma: trialSmdSe(30) },
 *       { nct_id: "NCT03150002", n: 66, d_hat: 0.58, sigma: trialSmdSe(66) },
 *     ],
 *     silent_trials: [
 *       { nct_id: "NCT04664361", n: 131, sigma: trialSmdSe(131), w: maturityWeight(49.5) },
 *     ],
 *     disclosed_participants: 96,
 *     silent_weighted_participants: 121.18,
 *     independent_disclosed_trials: 1,
 *     total_disclosed_trials: 2,
 *     prospective_share: 0.75,
 *     hard_endpoint_share: 0.5,
 *     redline_penalty: 4.0,
 *   },
 *   0.70
 * );
 * console.log(audit.pubbias_survival_score, audit.evidence_grade, audit.hype_inflation_pct);
 * ```
 *
 * @module
 */
/** Lower bound of the 401-point standardized effect quadrature grid `θ`. */
export declare const GRID_MIN: number;
/** Upper bound of the 401-point standardized effect quadrature grid `θ`. */
export declare const GRID_MAX: number;
/** Number of deterministic quadrature evaluation points across `[GRID_MIN, GRID_MAX]`. */
export declare const GRID_POINTS: number;
/** Quadrature grid step width `(GRID_MAX - GRID_MIN) / (GRID_POINTS - 1)` (`0.005`). */
export declare const GRID_STEP: number;
/** Precomputed 401-point quadrature vector `θ ∈ [-0.50, 1.50]`. */
export declare const THETA_GRID: ReadonlyArray<number>;
/** Weakly informative conservative prior mean `μ_0 = 0.05`. */
export declare const PRIOR_MEAN: number;
/** Weakly informative prior standard deviation `τ_0 = 0.35`. */
export declare const PRIOR_SD: number;
/** Two-sided `α = 0.05` statistical significance threshold `z_crit = 1.96`. */
export declare const Z_CRIT: number;
/** Default selection-bias severity parameter `ρ_sel = 0.70` (`ρ_sel ∈ [0, 1]`). */
export declare const DEFAULT_RHO_SEL: number;
/** Letter grade (`A` through `F`) mapped from the `0–100` PubBias Denominator Survival Score. */
export type EvidenceGrade = "A" | "B" | "C" | "D" | "F";
/** Categorical bibliometric denominator transparency tier corresponding to {@link EvidenceGrade}. */
export type AuditTier = "HIGH_INTEGRITY_ANCHOR" | "MODERATE_TRANSPARENCY" | "ELEVATED_ATTRITION" | "HIGH_FILE_DRAWER_RISK" | "SEVERE_DENOMINATOR_DEFICIT";
/**
 * Structural observation vector for a completed NIH trial with verified primary results (`S_pub`).
 */
export interface PublishedTrialObs {
    /** Optional 8-digit NIH `ClinicalTrials.gov` identifier (e.g. `"NCT01169259"`). */
    nct_id?: string;
    /** Deduplicated auditable participant count `N`. */
    n: number;
    /** Structural selection-threshold anchor proxy `d_hat_m` (not a clinical Cohen's `d` efficacy claim). */
    d_hat: number;
    /** Two-arm standardized mean difference standard error `σ_m = 2 / sqrt(N_eff)`. */
    sigma: number;
    /** Provenance tag describing how `d_hat` was anchored (e.g. `"NIH_STRUCTURED_TABLE_ANCHOR"`). */
    anchor_basis?: string;
}
/**
 * Structural observation vector for an unreported completed/terminated NIH trial (`S_silent`),
 * excluding L5 probable unlinked orphan rescues.
 */
export interface SilentTrialObs {
    /** Optional 8-digit NIH `ClinicalTrials.gov` identifier (e.g. `"NCT04664361"`). */
    nct_id?: string;
    /** Deduplicated auditable participant count `N`. */
    n: number;
    /** Two-arm standardized mean difference standard error `σ_i = 2 / sqrt(N_eff)`. */
    sigma: number;
    /** Empirical post-completion lag maturity weight `w(Δt) ∈ [0, 1]`. */
    w: number;
}
/**
 * Downsampled `(θ, density)` coordinate pair for rendering smooth posterior density curves.
 */
export interface CurvePoint {
    /** Standardized structural parameter value `θ`. */
    theta: number;
    /** Normalized posterior probability density `p(θ | D)`. */
    density: number;
}
/**
 * Summary statistics and 81-point density curve for a posterior distribution evaluated at `ρ_sel`.
 */
export interface PosteriorSummary {
    /** Clamped selection-pressure parameter `ρ_sel ∈ [0, 1]` used for this evaluation. */
    rho_sel: number;
    /** Trapezoidal posterior expectation `E[θ | D]`. */
    posterior_mean: number;
    /** Trapezoidal posterior standard deviation `SD[θ | D]`. */
    posterior_sd: number;
    /** Equal-tailed 95% credible interval `[q_0.025, q_0.975]`. */
    ci_95: [number, number];
    /** 81-point downsampled density curve across `[-0.50, 1.50]`. */
    curve: CurvePoint[];
}
/**
 * Four-pillar additive decomposition of the `0–100` PubBias Denominator Survival Score.
 *
 * @see https://pubbias.com/methodology
 */
export interface ScoreBreakdown {
    /** Pillar 1 (`0–40` pts): Participant-weighted statutory disclosure survival. */
    disclosure_pts: number;
    /** Pillar 2 (`0–30` pts): Bayesian posterior retention multiplied by disclosed sample depth. */
    bayesian_retention_pts: number;
    /** Pillar 3 (`0–20` pts): Independent non-industry replication and prospective/hard-endpoint design. */
    independent_replication_pts: number;
    /** Pillar 4 (`-10..10` pts): Baseline `10` minus seven-redline audit penalties. */
    redline_integrity_pts: number;
}
/**
 * Complete Bayesian file-drawer shrinkage & 4-pillar Denominator Survival Score output.
 *
 * @see https://pubbias.com/methodology
 */
export interface DehypeMetricsResult {
    /** Selection-bias severity parameter `ρ_sel ∈ [0, 1]` applied in this audit. */
    rho_sel: number;
    /** Explicit epistemic model tag confirming structural selection attenuation rather than clinical meta-analysis. */
    effect_model_type: "STRUCTURAL_SELECTION_ATTENUATION_PROXY";
    /** Whether at least one verified primary publication or NIH results table exists (`pub_trials.length > 0`). */
    has_published_numerator: boolean;
    /** Composite PubBias Denominator Survival Score (`0.00–100.00`). */
    pubbias_survival_score: number;
    /** Categorical letter grade (`A` >= 75, `B` >= 58, `C` >= 40, `D` >= 22, else `F`). */
    evidence_grade: EvidenceGrade;
    /** Canonical audit transparency tier matching {@link evidence_grade}. */
    audit_tier: AuditTier;
    /** Estimated publication-bias inflation percentage (`0–300%`), or `null` when `has_published_numerator` is `false`. */
    hype_inflation_pct: number | null;
    /** Estimated posterior shrinkage percentage (`0–100%`), or `null` when `has_published_numerator` is `false`. */
    effect_shrinkage_pct: number | null;
    /** Lag-weighted unreported participant share `SBR_N` (`0–100%`). */
    silent_burial_rate_pct: number;
    /** Naive published-only posterior (`ρ_sel = 0.0`, ignoring unreported NIH denominators). */
    naive_posterior: PosteriorSummary;
    /** Denominator-adjusted posterior integrating unreported NIH trials at `ρ_sel`. */
    dehyped_posterior: PosteriorSummary;
    /** Four-pillar additive score breakdown summing (before `[0, 100]` clamping) to `pubbias_survival_score`. */
    score_breakdown: ScoreBreakdown;
}
/**
 * Pre-reconciled statutory & structural inputs serialized per intervention for instant browser/edge recalculation.
 */
export interface BayesianBundleInputs {
    /** Disclosed primary trial observations (`S_pub`). */
    pub_trials: PublishedTrialObs[];
    /** Unreported completed/terminated trial observations (`S_silent`, L5 orphans excluded). */
    silent_trials: SilentTrialObs[];
    /** Total deduplicated participants in disclosed completed trials. */
    disclosed_participants: number;
    /** Maturity-weighted unreported completed participants `∑ N_i · w(Δt_i)`. */
    silent_weighted_participants: number;
    /** Count of disclosed trials led by independent academic/NIH/non-industry sponsors. */
    independent_disclosed_trials: number;
    /** Total count of disclosed completed trials. */
    total_disclosed_trials: number;
    /** Share (`0..1`) of auditable trials registered prospectively (or pre-2005 ICMJE exempt). */
    prospective_share: number;
    /** Share (`0..1`) of auditable trials measuring hard clinical or functional endpoints. */
    hard_endpoint_share: number;
    /** Cumulative penalty points from PubBias's seven clinical evidence audit redlines. */
    redline_penalty: number;
}
/**
 * Chebyshev complementary error function approximation `erfc(x)` (Press et al., fractional error `< 1.2e-7`
 * across all real `x`, preserving tail precision without catastrophic subtraction cancellation).
 *
 * @param x Real input argument.
 * @returns Complementary error function `erfc(x) ∈ (0, 2)`.
 */
export declare function erfcApprox(x: number): number;
/**
 * Standard normal cumulative distribution function `Φ(x) = P(Z <= x)` computed via {@link erfcApprox}.
 *
 * @param x Standard normal quantile `z`.
 * @returns Cumulative probability `Φ(x) ∈ [0, 1]`.
 */
export declare function normalCdf(x: number): number;
/**
 * Winsorized effective sample size `N_eff ∈ [12, 800]` preventing extreme single mega-trials
 * or micro-pilots from destabilizing two-arm standardized standard error estimates.
 *
 * @param enrollment Raw NIH trial participant enrollment `N`.
 * @returns Clamped effective sample size in `[12, 800]`.
 */
export declare function effectiveSampleSize(enrollment: number): number;
/**
 * Approximate two-arm standardized mean difference standard error `σ(N) = 2 / sqrt(N_eff)`.
 *
 * @param enrollment NIH trial participant enrollment `N`.
 * @returns Standard error `σ` rounded to 6 decimal places.
 */
export declare function trialSmdSe(enrollment: number): number;
/**
 * Evaluate the truncated-selection Bayesian posterior over the 401-point `θ` quadrature grid
 * using log-sum-exp stabilization and trapezoidal integration.
 *
 * When `rhoSel === 0`, reduces exactly to the naive published-only normal posterior.
 *
 * @param pubTrials Verified disclosed primary trial observations (`S_pub`).
 * @param silentTrials Maturity-weighted unreported completed trial observations (`S_silent`).
 * @param rhoSel Selection-bias pressure `ρ_sel ∈ [0, 1]` (defaults to `0.70`).
 * @param priorMean Gaussian prior mean `μ_0` (defaults to `0.05`).
 * @param priorSd Gaussian prior standard deviation `τ_0` (defaults to `0.35`).
 * @returns Posterior mean, SD, 95% credible interval, and density curve ({@link PosteriorSummary}).
 * @see https://pubbias.com/methodology
 */
export declare function evaluatePosteriorGrid(pubTrials: ReadonlyArray<PublishedTrialObs>, silentTrials: ReadonlyArray<SilentTrialObs>, rhoSel?: number, priorMean?: number, priorSd?: number): PosteriorSummary;
/**
 * Compute PubBias's composite `0–100` Denominator Survival Score, Evidence Grade (`A–F`),
 * Hype Inflation %, Effect Shrinkage %, and naive vs. denominator-adjusted posteriors at `rhoSel`.
 *
 * When `inputs.pub_trials.length === 0` (zero verified primary publications, e.g. `bpc-157`),
 * `hype_inflation_pct` and `effect_shrinkage_pct` return `null` rather than dividing by zero.
 *
 * @param inputs Pre-reconciled intervention trial bundle ({@link BayesianBundleInputs}).
 * @param rhoSel Selection-bias severity parameter `ρ_sel ∈ [0, 1]` (defaults to `0.70`).
 * @returns Full deterministic audit result ({@link DehypeMetricsResult}).
 * @see https://pubbias.com/methodology
 */
export declare function computeDehypeMetrics(inputs: BayesianBundleInputs, rhoSel?: number): DehypeMetricsResult;
