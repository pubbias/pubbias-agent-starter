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
import { roundTo } from "./kaplan_meier.js";
/** Lower bound of the 401-point standardized effect quadrature grid `θ`. */
export const GRID_MIN = -0.5;
/** Upper bound of the 401-point standardized effect quadrature grid `θ`. */
export const GRID_MAX = 1.5;
/** Number of deterministic quadrature evaluation points across `[GRID_MIN, GRID_MAX]`. */
export const GRID_POINTS = 401;
/** Quadrature grid step width `(GRID_MAX - GRID_MIN) / (GRID_POINTS - 1)` (`0.005`). */
export const GRID_STEP = (GRID_MAX - GRID_MIN) / (GRID_POINTS - 1);
/** Precomputed 401-point quadrature vector `θ ∈ [-0.50, 1.50]`. */
export const THETA_GRID = Array.from({ length: GRID_POINTS }, (_, idx) => roundTo(GRID_MIN + idx * GRID_STEP, 6));
/** Weakly informative conservative prior mean `μ_0 = 0.05`. */
export const PRIOR_MEAN = 0.05;
/** Weakly informative prior standard deviation `τ_0 = 0.35`. */
export const PRIOR_SD = 0.35;
/** Two-sided `α = 0.05` statistical significance threshold `z_crit = 1.96`. */
export const Z_CRIT = 1.96;
/** Default selection-bias severity parameter `ρ_sel = 0.70` (`ρ_sel ∈ [0, 1]`). */
export const DEFAULT_RHO_SEL = 0.7;
const MIN_CDF_FLOOR = 1e-15;
/**
 * Chebyshev complementary error function approximation `erfc(x)` (Press et al., fractional error `< 1.2e-7`
 * across all real `x`, preserving tail precision without catastrophic subtraction cancellation).
 *
 * @param x Real input argument.
 * @returns Complementary error function `erfc(x) ∈ (0, 2)`.
 */
export function erfcApprox(x) {
    const z = Math.abs(x);
    const t = 1.0 / (1.0 + 0.5 * z);
    const ans = t *
        Math.exp(-z * z -
            1.26551223 +
            t *
                (1.00002368 +
                    t *
                        (0.37409196 +
                            t *
                                (0.09678418 +
                                    t *
                                        (-0.18628806 +
                                            t *
                                                (0.27886807 +
                                                    t *
                                                        (-1.13520398 +
                                                            t *
                                                                (1.48851587 +
                                                                    t * (-0.82215223 + t * 0.17087277)))))))));
    return x >= 0.0 ? ans : 2.0 - ans;
}
/**
 * Standard normal cumulative distribution function `Φ(x) = P(Z <= x)` computed via {@link erfcApprox}.
 *
 * @param x Standard normal quantile `z`.
 * @returns Cumulative probability `Φ(x) ∈ [0, 1]`.
 */
export function normalCdf(x) {
    return 0.5 * erfcApprox(-x / Math.SQRT2);
}
/**
 * Winsorized effective sample size `N_eff ∈ [12, 800]` preventing extreme single mega-trials
 * or micro-pilots from destabilizing two-arm standardized standard error estimates.
 *
 * @param enrollment Raw NIH trial participant enrollment `N`.
 * @returns Clamped effective sample size in `[12, 800]`.
 */
export function effectiveSampleSize(enrollment) {
    const n = Number(enrollment || 0);
    if (n < 12.0)
        return 12.0;
    if (n > 800.0)
        return 800.0;
    return n;
}
/**
 * Approximate two-arm standardized mean difference standard error `σ(N) = 2 / sqrt(N_eff)`.
 *
 * @param enrollment NIH trial participant enrollment `N`.
 * @returns Standard error `σ` rounded to 6 decimal places.
 */
export function trialSmdSe(enrollment) {
    return roundTo(2.0 / Math.sqrt(effectiveSampleSize(enrollment)), 6);
}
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
export function evaluatePosteriorGrid(pubTrials, silentTrials, rhoSel = DEFAULT_RHO_SEL, priorMean = PRIOR_MEAN, priorSd = PRIOR_SD) {
    const rho = Math.max(0.0, Math.min(1.0, Number(rhoSel)));
    const inv2Tau2 = 1.0 / (2.0 * priorSd * priorSd);
    const logUnnorm = new Float64Array(GRID_POINTS);
    let maxLp = -Infinity;
    for (let idx = 0; idx < GRID_POINTS; idx++) {
        const theta = THETA_GRID[idx];
        const dPrior = theta - priorMean;
        let lp = -(dPrior * dPrior) * inv2Tau2;
        for (let m = 0; m < pubTrials.length; m++) {
            const pt = pubTrials[m];
            const sigmaM = Number(pt.sigma);
            const diff = Number(pt.d_hat) - theta;
            lp -= (diff * diff) / (2.0 * sigmaM * sigmaM);
        }
        if (rho > 0.0) {
            for (let i = 0; i < silentTrials.length; i++) {
                const st = silentTrials[i];
                const wI = Number(st.w);
                if (wI <= 0.0)
                    continue;
                const sigmaI = Number(st.sigma);
                const zGap = Z_CRIT - theta / sigmaI;
                const cdfVal = Math.max(MIN_CDF_FLOOR, normalCdf(zGap));
                lp += wI * rho * Math.log(cdfVal);
            }
        }
        logUnnorm[idx] = lp;
        if (lp > maxLp) {
            maxLp = lp;
        }
    }
    const weights = new Float64Array(GRID_POINTS);
    const trapWeights = new Float64Array(GRID_POINTS);
    let sumTrap = 0.0;
    for (let idx = 0; idx < GRID_POINTS; idx++) {
        const w = Math.exp(logUnnorm[idx] - maxLp);
        weights[idx] = w;
        const tw = w * (idx === 0 || idx === GRID_POINTS - 1 ? 0.5 : 1.0);
        trapWeights[idx] = tw;
        sumTrap += tw;
    }
    const normConst = sumTrap * GRID_STEP;
    let meanVal = 0.0;
    const probs = new Float64Array(GRID_POINTS);
    for (let idx = 0; idx < GRID_POINTS; idx++) {
        const p = trapWeights[idx] / sumTrap;
        probs[idx] = p;
        meanVal += THETA_GRID[idx] * p;
    }
    let varVal = 0.0;
    for (let idx = 0; idx < GRID_POINTS; idx++) {
        const diff = THETA_GRID[idx] - meanVal;
        varVal += diff * diff * probs[idx];
    }
    const sdVal = Math.sqrt(Math.max(0.0, varVal));
    let cum = 0.0;
    let ciLow = THETA_GRID[0];
    let ciHigh = THETA_GRID[GRID_POINTS - 1];
    let foundLow = false;
    let foundHigh = false;
    for (let idx = 0; idx < GRID_POINTS; idx++) {
        const p = probs[idx];
        const prevCum = cum;
        cum += p;
        const th = THETA_GRID[idx];
        if (!foundLow && cum >= 0.025) {
            if (idx > 0 && p > 0) {
                const frac = (0.025 - prevCum) / p;
                ciLow = THETA_GRID[idx - 1] + frac * GRID_STEP;
            }
            else {
                ciLow = th;
            }
            foundLow = true;
        }
        if (!foundHigh && cum >= 0.975) {
            if (idx > 0 && p > 0) {
                const frac = (0.975 - prevCum) / p;
                ciHigh = THETA_GRID[idx - 1] + frac * GRID_STEP;
            }
            else {
                ciHigh = th;
            }
            foundHigh = true;
        }
    }
    const curve = [];
    for (let idx = 0; idx < GRID_POINTS; idx += 5) {
        curve.push({
            theta: THETA_GRID[idx],
            density: roundTo(weights[idx] / normConst, 5),
        });
    }
    return {
        rho_sel: roundTo(rho, 4),
        posterior_mean: roundTo(meanVal, 6),
        posterior_sd: roundTo(sdVal, 6),
        ci_95: [roundTo(ciLow, 6), roundTo(ciHigh, 6)],
        curve,
    };
}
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
export function computeDehypeMetrics(inputs, rhoSel = DEFAULT_RHO_SEL) {
    const { pub_trials, silent_trials, disclosed_participants, silent_weighted_participants, independent_disclosed_trials, total_disclosed_trials, prospective_share, hard_endpoint_share, redline_penalty, } = inputs;
    const naiveRes = evaluatePosteriorGrid(pub_trials, silent_trials, 0.0);
    const dehypedRes = evaluatePosteriorGrid(pub_trials, silent_trials, rhoSel);
    const thetaNaive = naiveRes.posterior_mean;
    const thetaDehyped = dehypedRes.posterior_mean;
    const hasPublishedNumerator = pub_trials.length > 0;
    const referenceNaive = hasPublishedNumerator ? thetaNaive : Math.max(thetaNaive, 0.35);
    let effectShrinkagePct = null;
    let hypeInflationPct = null;
    if (hasPublishedNumerator) {
        const rawDiff = Math.max(0.0, referenceNaive - thetaDehyped);
        effectShrinkagePct = roundTo(Math.min(100.0, (rawDiff / Math.max(referenceNaive, 0.05)) * 100.0), 2);
        hypeInflationPct = roundTo(Math.min(300.0, (rawDiff / Math.max(thetaDehyped, 0.04)) * 100.0), 2);
    }
    const denomWeightedN = Number(disclosed_participants) + Number(silent_weighted_participants);
    const sbrN = denomWeightedN > 0 ? Number(silent_weighted_participants) / denomWeightedN : 0.0;
    const clampedRho = Math.max(0.0, Math.min(1.0, Number(rhoSel)));
    const rhoScale = 0.4 + 0.6 * (clampedRho / 0.7);
    const effectiveSbr = Math.min(1.0, sbrN * rhoScale);
    const p1Disclosure = denomWeightedN > 0 ? 40.0 * (1.0 - effectiveSbr) : 8.0;
    const retention = Math.max(0.0, Math.min(1.0, thetaDehyped / Math.max(referenceNaive, 0.08)));
    const depth = 1.0 - Math.exp(-Math.max(0.0, Number(disclosed_participants)) / 250.0);
    const p2Bayesian = 30.0 * retention * depth;
    const indTarget = Math.max(3.0, 0.5 * Math.max(1.0, Number(total_disclosed_trials)));
    const indRatio = Math.max(0.0, Math.min(1.0, Number(independent_disclosed_trials) / indTarget));
    const designQual = 0.5 * Math.max(0.0, Math.min(1.0, Number(prospective_share))) +
        0.5 * Math.max(0.0, Math.min(1.0, Number(hard_endpoint_share)));
    const p3Replication = 10.0 * indRatio + 10.0 * (total_disclosed_trials > 0 ? designQual : 0.2 * designQual);
    const p4Integrity = Math.max(-10.0, 10.0 - Number(redline_penalty));
    const survivalScore = Math.max(0.0, Math.min(100.0, p1Disclosure + p2Bayesian + p3Replication + p4Integrity));
    let grade;
    let tierCode;
    if (survivalScore >= 75.0) {
        grade = "A";
        tierCode = "HIGH_INTEGRITY_ANCHOR";
    }
    else if (survivalScore >= 58.0) {
        grade = "B";
        tierCode = "MODERATE_TRANSPARENCY";
    }
    else if (survivalScore >= 40.0) {
        grade = "C";
        tierCode = "ELEVATED_ATTRITION";
    }
    else if (survivalScore >= 22.0) {
        grade = "D";
        tierCode = "HIGH_FILE_DRAWER_RISK";
    }
    else {
        grade = "F";
        tierCode = "SEVERE_DENOMINATOR_DEFICIT";
    }
    return {
        rho_sel: roundTo(Number(rhoSel), 4),
        effect_model_type: "STRUCTURAL_SELECTION_ATTENUATION_PROXY",
        has_published_numerator: hasPublishedNumerator,
        pubbias_survival_score: roundTo(survivalScore, 2),
        evidence_grade: grade,
        audit_tier: tierCode,
        hype_inflation_pct: hypeInflationPct,
        effect_shrinkage_pct: effectShrinkagePct,
        silent_burial_rate_pct: roundTo(sbrN * 100.0, 2),
        naive_posterior: naiveRes,
        dehyped_posterior: dehypedRes,
        score_breakdown: {
            disclosure_pts: roundTo(p1Disclosure, 2),
            bayesian_retention_pts: roundTo(p2Bayesian, 2),
            independent_replication_pts: roundTo(p3Replication, 2),
            redline_integrity_pts: roundTo(p4Integrity, 2),
        },
    };
}
