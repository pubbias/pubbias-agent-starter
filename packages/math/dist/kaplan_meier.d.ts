/**
 * Stratified Publication-Lag Survival Curve & Empirical Maturity Weight `w(Δt) ∈ [0, 1]`.
 *
 * Clinical trials require a median of ~21–25 months from primary completion to peer-reviewed
 * journal publication. Per PubBias Iron Rule #4, recently completed trials (`< 24` months) are
 * never coarsely penalized as overdue silent trials; instead, every unreported trial is weighted
 * smoothly along an empirical piecewise-linear cumulative publication curve `w(Δt)`.
 *
 * 1:1 numerically isomorphic with `core_engine/kaplan_meier.py` (`<= 1e-6` agreement).
 * Full methodology & statutory audit protocol:
 * - [PubBias Methodology & 5-Tier Primary Result Gate](https://pubbias.com/methodology)
 * - [PubBias Global Clinical Denominator Matrix](https://pubbias.com)
 *
 * @example
 * ```ts
 * import {
 *   classifyMaturityTier,
 *   computeEmpiricalLagSummary,
 *   maturityWeight,
 * } from "@pubbias/math/kaplan-meier";
 *
 * const wRecent = maturityWeight(12); // 0.25 (inside normal peer-review window)
 * const wOverdue = maturityWeight(36); // 0.80 (overdue >24m tier)
 * const tier = classifyMaturityTier(49.5); // "CONFIRMED_GHOST"
 * const lagStats = computeEmpiricalLagSummary([11, 18, 22, 29, 41]);
 * console.log({ wRecent, wOverdue, tier, medianLag: lagStats.median_months });
 * ```
 *
 * @module
 */
/**
 * Piecewise-linear empirical cumulative publication probability knots `[elapsed_months, weight]`,
 * calibrated across completed NIH `ClinicalTrials.gov` interventional studies.
 *
 * @see https://pubbias.com/methodology
 */
export declare const MATURITY_KNOTS: ReadonlyArray<readonly [number, number]>;
/**
 * Statutory post-completion publication-lag classification tier:
 * - `"IN_PUBLICATION_WINDOW"`: `< 24` months elapsed since completion (normal peer-review window).
 * - `"OVERDUE_UNREPORTED"`: `24..36` months elapsed without verified primary results.
 * - `"CONFIRMED_GHOST"`: `> 36` months elapsed without verified primary results or L5 orphan match.
 *
 * @see https://pubbias.com/methodology
 */
export type MaturityTier = "IN_PUBLICATION_WINDOW" | "OVERDUE_UNREPORTED" | "CONFIRMED_GHOST";
/**
 * Corpus-level empirical publication-lag percentile summary (in elapsed months from completion to publication).
 */
export interface EmpiricalLagSummary {
    /** Number of positive observed publication lags included in the summary. */
    count: number;
    /** 25th-percentile publication lag in months (defaults to `14.0` when `count === 0`). */
    p25_months: number;
    /** Median (50th-percentile) publication lag in months (defaults to `22.0` when `count === 0`). */
    median_months: number;
    /** 75th-percentile publication lag in months (defaults to `34.0` when `count === 0`). */
    p75_months: number;
}
/**
 * Deterministic half-away-from-epsilon decimal rounding helper shared across all PubBias math operators.
 *
 * @param val Raw floating-point number to round.
 * @param decimals Number of decimal places (`>= 0`).
 * @returns Rounded finite number.
 */
export declare function roundTo(val: number, decimals: number): number;
/**
 * Compute deterministic publication-lag maturity weight `w(Δt) ∈ [0, 1]` via piecewise-linear
 * interpolation across {@link MATURITY_KNOTS}.
 *
 * Returns `0.0` for active/uncompleted trials or non-positive elapsed months, and saturates at
 * `1.0` once `deltaTMonths >= 84`.
 *
 * @param deltaTMonths Elapsed months since NIH primary completion (or `null` / `undefined` if ongoing).
 * @returns Interpolated empirical cumulative publication probability `w(Δt) ∈ [0, 1]`.
 * @see https://pubbias.com/methodology
 */
export declare function maturityWeight(deltaTMonths: number | null | undefined): number;
/**
 * Classify an unreported completed or terminated clinical trial into PubBias's three
 * statutory lag windows (`< 24m`, `24–36m`, `> 36m`).
 *
 * @param deltaTMonths Elapsed months since NIH primary completion.
 * @returns Canonical {@link MaturityTier} label.
 * @see https://pubbias.com/methodology
 */
export declare function classifyMaturityTier(deltaTMonths: number | null | undefined): MaturityTier;
/**
 * Compute empirical 25th, 50th (median), and 75th publication-lag percentiles (in months)
 * from observed completion-to-publication intervals.
 *
 * 1:1 numerically isomorphic with `core_engine/kaplan_meier.py::compute_empirical_lag_summary`.
 *
 * @param observedLagsMonths Sequence of observed completion-to-publication lag durations in months.
 * @returns Empirical percentile summary {@link EmpiricalLagSummary}.
 */
export declare function computeEmpiricalLagSummary(observedLagsMonths: ReadonlyArray<number>): EmpiricalLagSummary;
