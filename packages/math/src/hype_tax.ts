/**
 * Monthly Hype Tax (`每月水分税`) & Browser-Local `#stack=` Sandbox Operators (`@pubbias/math/hype-tax`).
 *
 * Partitions recurring supplement or longevity intervention budgets into an **evidence-backed share**
 * proportional to each molecule's PubBias Denominator Survival Score (`0–100`) and a **publication-bias /
 * unreported-denominator exposure ("Hype Tax")** share (`monthly_usd * (1 - survival_score / 100)`).
 *
 * Design guarantees:
 * - **Zero silent omission**: Unresolved or unindexed compounds (`survival_score` missing or `null`)
 *   are explicitly surfaced in `unindexed_items` rather than silently discarded.
 * - **Zero-tracking RFC 3986 `#stack=` URLs**: {@link buildStackSandboxUrl} encodes personal stack
 *   parameters inside the client-side URL hash fragment (`#stack=slug:usd,...`) so personal budgets
 *   are never transmitted to servers during navigation.
 * - **1:1 cross-language parity**: Identical to `core_engine/hype_tax.py` (`<= 1e-6`).
 *
 * Live sandbox & methodology:
 * - [PubBias Browser-Local `#stack=` Hype Tax Calculator](https://pubbias.com/#stack=urolithin-a:115,nmn:68,resveratrol:45,creatine:18)
 * - [PubBias Methodology & Independence Charter](https://pubbias.com/methodology)
 *
 * @example
 * ```ts
 * import { computeStackHypeTax } from "@pubbias/math/hype-tax";
 *
 * const report = computeStackHypeTax(
 *   [
 *     { slug: "urolithin-a", name_en: "Urolithin A", monthly_usd: 115, survival_score: 48.2, ghost_participant_share_pct: 31.4 },
 *     { slug: "creatine", name_en: "Creatine Monohydrate", monthly_usd: 18, survival_score: 81.5, ghost_participant_share_pct: 9.8 },
 *     { slug: "experimental-xyz", monthly_usd: 55, survival_score: null },
 *   ],
 *   { source_tag: "jsr" }
 * );
 * console.log(report.monthly_hype_tax_usd, report.unindexed_items, report.sandbox_url);
 * ```
 *
 * @module
 */

import {
  type BayesianBundleInputs,
  DEFAULT_RHO_SEL,
  computeDehypeMetrics,
} from "./dehype.ts";
import { roundTo } from "./kaplan_meier.ts";

/** Default per-item monthly spend cap in USD (`$5,000/mo`) matching the PubBias `#stack=` sandbox. */
export const MAX_MONTHLY_ITEM_USD: number = 5000;

/** Default canonical PubBias web origin for `#stack=` zero-tracking browser sandbox deep links. */
export const DEFAULT_SANDBOX_ORIGIN: string = "https://pubbias.com";

/**
 * Single-intervention Monthly Hype Tax decomposition result.
 */
export interface ItemHypeTaxResult {
  /** Clamped monthly expenditure in USD (`[0, maxItemUsd]`). */
  monthly_usd: number;
  /** Clamped PubBias Denominator Survival Score (`[0, 100]`). */
  survival_score: number;
  /** Monthly expenditure exposed to unpublished-denominator attrition (`monthly_usd * (1 - score / 100)`). */
  hype_tax_usd: number;
  /** Monthly expenditure backed by disclosed primary denominator survival (`monthly_usd - hype_tax_usd`). */
  evidence_backed_usd: number;
  /** Annualized 12-month Hype Tax exposure in USD (`hype_tax_usd * 12`). */
  annual_hype_tax_usd: number;
  /** Percentage of this item's spend exposed to Hype Tax (`100 - survival_score`). */
  hype_tax_share_pct: number;
}

/**
 * Input line item for {@link computeStackHypeTax}.
 *
 * Pass `survival_score: null` (or omit both `survival_score` and `bayesian_inputs`) for unindexed
 * compounds so they are transparently reported in `unindexed_items`.
 */
export interface StackItemInput {
  /** Canonical intervention slug or raw user query token (e.g. `"urolithin-a"` or `"unknown-herb"`). */
  slug: string;
  /** Monthly expenditure in USD for this item. */
  monthly_usd: number;
  /** Baseline PubBias Denominator Survival Score (`0–100`), or `null`/`undefined` if unindexed. */
  survival_score?: number | null;
  /** Optional human-readable English display name. */
  name_en?: string;
  /** Optional lag-weighted silent burial rate (`0–100%`) for fast `ρ_sel` sensitivity projection. */
  silent_burial_rate_pct?: number;
  /** Optional `>24m` overdue unreported participant share (`0–100%`). */
  ghost_participant_share_pct?: number;
  /** Optional `>24m` overdue unreported participant count. */
  ghost_participants_count?: number;
  /** Optional full {@link BayesianBundleInputs} for exact quadrature recalculation at custom `ρ_sel`. */
  bayesian_inputs?: BayesianBundleInputs;
}

/**
 * Audited line-item breakdown inside {@link StackHypeTaxResult}.
 */
export interface StackResolvedItem {
  /** Canonical intervention slug. */
  slug: string;
  /** Human-readable English intervention name. */
  name_en: string;
  /** Clamped monthly spend in USD. */
  monthly_usd: number;
  /** Effective survival score (`0–100`) evaluated at the requested `rho_sel`. */
  survival_score: number;
  /** Monthly Hype Tax exposure in USD. */
  hype_tax_usd: number;
  /** Evidence-backed monthly spend in USD. */
  evidence_backed_usd: number;
  /** Annualized 12-month Hype Tax exposure in USD. */
  annual_hype_tax_usd: number;
  /** Overdue (`>24m`) unreported participant share (`0–100%`). */
  ghost_share_pct: number;
  /** Overdue (`>24m`) unreported participant count. */
  ghost_participants_count: number;
}

/**
 * Configuration options for {@link computeStackHypeTax}.
 */
export interface StackHypeTaxOptions {
  /** Selection-bias severity parameter `ρ_sel ∈ [0, 1]` (defaults to `0.70`). */
  rho_sel?: number;
  /** Canonical site origin for `sandbox_url` (defaults to `"https://pubbias.com"`). */
  origin?: string;
  /** Attribution query parameter `src` (defaults to `"jsr"`; pass `""` to omit). */
  source_tag?: string;
  /** Maximum per-item monthly spend cap in USD (defaults to `5000`). */
  max_item_usd?: number;
}

/**
 * Aggregate multi-intervention Monthly Hype Tax audit report & browser-local `#stack=` deep link.
 */
export interface StackHypeTaxResult {
  /** Clamped selection-bias severity parameter `ρ_sel ∈ [0, 1]` applied. */
  rho_sel: number;
  /** Total audited monthly spend in USD across resolved benchmark items. */
  monthly_total_usd: number;
  /** Total monthly Hype Tax exposure in USD across resolved benchmark items. */
  monthly_hype_tax_usd: number;
  /** Total monthly evidence-backed spend in USD (`monthly_total_usd - monthly_hype_tax_usd`). */
  monthly_backed_usd: number;
  /** Annualized 12-month Hype Tax exposure in USD (`monthly_hype_tax_usd * 12`). */
  annual_hype_tax_usd: number;
  /** Aggregate Hype Tax share of total audited spend (`0–100%`). */
  hype_tax_share_pct: number;
  /** Aggregate evidence-backed share of total audited spend (`0–100%`). */
  evidence_backed_share_pct: number;
  /** Spend-weighted composite PubBias Denominator Survival Score (`0–100`). */
  composite_survival_score: number;
  /** Sum of overdue (`>24m`) unreported participants across resolved items. */
  total_ghost_participants: number;
  /** Item-by-item Hype Tax decomposition for all resolved interventions. */
  items: StackResolvedItem[];
  /** Unindexed or unresolved tokens explicitly preserved without silent omission. */
  unindexed_items: string[];
  /** Pre-filled zero-tracking RFC 3986 `#stack=` browser sandbox deep link. */
  sandbox_url: string;
}

/**
 * Minimal `{ slug, monthly_usd }` entry for {@link buildStackSandboxUrl}.
 */
export interface StackSandboxUrlItem {
  /** Canonical PubBias intervention slug (e.g. `"urolithin-a"`). */
  slug: string;
  /** Monthly expenditure in USD. */
  monthly_usd: number;
}

/**
 * URL construction options for {@link buildStackSandboxUrl}.
 */
export interface StackSandboxUrlOptions {
  /** Base web origin (defaults to `"https://pubbias.com"`). */
  origin?: string;
  /** Attribution `src` query tag (defaults to `"jsr"`; pass `""` to omit). */
  source_tag?: string;
  /** Optional custom `ρ_sel ∈ [0, 1]`; appended to query string when different from `0.70`. */
  rho_sel?: number;
}

/**
 * Clamp a monthly USD spend input into `[0, maxItemUsd]` with 2-decimal rounding.
 *
 * @param monthlyUsd Raw monthly spend amount.
 * @param maxItemUsd Upper bound in USD (defaults to `5000`).
 * @returns Sanitized non-negative USD amount.
 */
export function clampMonthlyUsd(
  monthlyUsd: number,
  maxItemUsd: number = MAX_MONTHLY_ITEM_USD
): number {
  const num = Number(monthlyUsd);
  if (!Number.isFinite(num) || num <= 0) {
    return 0.0;
  }
  const cap = Number.isFinite(maxItemUsd) && maxItemUsd > 0 ? maxItemUsd : MAX_MONTHLY_ITEM_USD;
  return roundTo(Math.min(cap, num), 2);
}

/**
 * Evaluate or smoothly project an intervention's `0–100` Survival Score at an arbitrary selection
 * pressure `rhoSel ∈ [0, 1]`.
 *
 * Uses exact 401-point quadrature ({@link computeDehypeMetrics}) whenever `bayesianInputs` is supplied;
 * otherwise applies PubBias's linear silent-burial sensitivity projection around `DEFAULT_RHO_SEL = 0.70`.
 *
 * @param baselineScore Baseline `0–100` Survival Score evaluated at `ρ_sel = 0.70`.
 * @param silentBurialRatePct Lag-weighted silent burial rate percentage (`0–100`, defaults to `0`).
 * @param rhoSel Target selection-pressure parameter `ρ_sel ∈ [0, 1]` (defaults to `0.70`).
 * @param bayesianInputs Optional full trial vectors for exact quadrature evaluation.
 * @returns Effective Survival Score in `[0, 100]` rounded to 2 decimal places.
 */
export function projectSurvivalScoreAtRho(
  baselineScore: number,
  silentBurialRatePct: number = 0.0,
  rhoSel: number = DEFAULT_RHO_SEL,
  bayesianInputs?: BayesianBundleInputs
): number {
  const clampedRho = Math.max(0.0, Math.min(1.0, Number(rhoSel)));
  if (bayesianInputs) {
    return computeDehypeMetrics(bayesianInputs, clampedRho).pubbias_survival_score;
  }
  const base = Math.max(0.0, Math.min(100.0, Number(baselineScore || 0)));
  if (Math.abs(clampedRho - DEFAULT_RHO_SEL) <= 1e-6) {
    return roundTo(base, 2);
  }
  const sbrFrac = Math.max(0.0, Math.min(1.0, Number(silentBurialRatePct || 0) / 100.0));
  const delta = sbrFrac * ((clampedRho - DEFAULT_RHO_SEL) / 0.7) * 24.0;
  return roundTo(Math.max(0.0, Math.min(100.0, base - delta)), 2);
}

/**
 * Compute single-item Monthly Hype Tax and evidence-backed expenditure from monthly USD spend
 * and a `0–100` PubBias Denominator Survival Score.
 *
 * @param monthlyUsd Monthly expenditure in USD.
 * @param survivalScore PubBias Denominator Survival Score (`0–100`).
 * @param maxItemUsd Maximum allowed monthly spend cap (defaults to `5000`).
 * @returns Single-item decomposition ({@link ItemHypeTaxResult}).
 * @see https://pubbias.com/methodology
 */
export function computeItemHypeTax(
  monthlyUsd: number,
  survivalScore: number,
  maxItemUsd: number = MAX_MONTHLY_ITEM_USD
): ItemHypeTaxResult {
  const usd = clampMonthlyUsd(monthlyUsd, maxItemUsd);
  const score = roundTo(Math.max(0.0, Math.min(100.0, Number(survivalScore || 0))), 2);
  const hypeTax = roundTo(usd * (1.0 - score / 100.0), 2);
  const backed = roundTo(Math.max(0.0, usd - hypeTax), 2);
  return {
    monthly_usd: usd,
    survival_score: score,
    hype_tax_usd: hypeTax,
    evidence_backed_usd: backed,
    annual_hype_tax_usd: roundTo(hypeTax * 12.0, 2),
    hype_tax_share_pct: roundTo(100.0 - score, 2),
  };
}

/**
 * Construct a browser-local zero-tracking RFC 3986 `#stack=` sandbox deep link for `pubbias.com`.
 *
 * Because stack items are placed after `#stack=`, personal supplement combinations and monthly
 * spend amounts stay local to the user's browser and are never sent over HTTP page requests.
 *
 * @param items Ordered list of `{ slug, monthly_usd }` items.
 * @param options Optional origin, attribution `source_tag`, and non-default `rho_sel`.
 * @returns Canonical `https://pubbias.com/...#stack=...` URL.
 */
export function buildStackSandboxUrl(
  items: ReadonlyArray<StackSandboxUrlItem>,
  options: StackSandboxUrlOptions = {}
): string {
  const baseOrigin = (options.origin ?? DEFAULT_SANDBOX_ORIGIN).trim().replace(/\/+$/, "");
  const sourceTag = options.source_tag !== undefined ? options.source_tag.trim() : "jsr";
  const queryParts: string[] = [];

  if (sourceTag) {
    queryParts.push(`src=${encodeURIComponent(sourceTag)}`);
  }
  if (options.rho_sel !== undefined && Number.isFinite(options.rho_sel)) {
    const clampedRho = roundTo(Math.max(0.0, Math.min(1.0, Number(options.rho_sel))), 2);
    if (Math.abs(clampedRho - DEFAULT_RHO_SEL) > 1e-6) {
      queryParts.push(`rho_sel=${clampedRho.toFixed(2)}`);
    }
  }

  const stackTokens: string[] = [];
  for (let i = 0; i < items.length; i++) {
    const rawSlug = String(items[i].slug ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!rawSlug) continue;
    const roundedUsd = Math.round(clampMonthlyUsd(items[i].monthly_usd));
    stackTokens.push(`${rawSlug}:${roundedUsd}`);
  }

  const qs = queryParts.length > 0 ? `/?${queryParts.join("&")}` : "/";
  const hash = stackTokens.length > 0 ? `#stack=${stackTokens.join(",")}` : "#stack=";
  return `${baseOrigin}${qs}${hash}`;
}

/**
 * Audit a multi-supplement or longevity intervention stack: computes item-level and aggregate
 * Monthly Hype Tax, spend-weighted composite Survival Score, explicit `unindexed_items` tracking,
 * and a zero-tracking `#stack=` browser sandbox URL.
 *
 * @param items Array of resolved or candidate stack items ({@link StackItemInput}).
 * @param options Optional `rho_sel`, `origin`, `source_tag`, and `max_item_usd` overrides.
 * @returns Complete stack audit summary ({@link StackHypeTaxResult}).
 * @see https://pubbias.com/#stack=urolithin-a:115,nmn:68,resveratrol:45,creatine:18
 */
export function computeStackHypeTax(
  items: ReadonlyArray<StackItemInput>,
  options: StackHypeTaxOptions = {}
): StackHypeTaxResult {
  const rho = roundTo(
    Math.max(0.0, Math.min(1.0, Number(options.rho_sel ?? DEFAULT_RHO_SEL))),
    4
  );
  const maxItemUsd = options.max_item_usd ?? MAX_MONTHLY_ITEM_USD;

  const resolved: StackResolvedItem[] = [];
  const unindexedItems: string[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const token = String(item.slug ?? "").trim();
    if (!token) continue;

    const hasScore =
      (item.survival_score !== null &&
        item.survival_score !== undefined &&
        Number.isFinite(Number(item.survival_score))) ||
      item.bayesian_inputs !== undefined;

    if (!hasScore) {
      unindexedItems.push(token);
      continue;
    }

    const liveScore = projectSurvivalScoreAtRho(
      Number(item.survival_score ?? 0),
      Number(item.silent_burial_rate_pct ?? item.ghost_participant_share_pct ?? 0),
      rho,
      item.bayesian_inputs
    );
    const single = computeItemHypeTax(item.monthly_usd, liveScore, maxItemUsd);

    resolved.push({
      slug: token,
      name_en: item.name_en ? String(item.name_en) : token,
      monthly_usd: single.monthly_usd,
      survival_score: single.survival_score,
      hype_tax_usd: single.hype_tax_usd,
      evidence_backed_usd: single.evidence_backed_usd,
      annual_hype_tax_usd: single.annual_hype_tax_usd,
      ghost_share_pct: roundTo(Number(item.ghost_participant_share_pct ?? 0), 2),
      ghost_participants_count: Math.max(0, Math.trunc(Number(item.ghost_participants_count ?? 0))),
    });
  }

  const totalUsd = roundTo(
    resolved.reduce((acc, r) => acc + r.monthly_usd, 0.0),
    2
  );
  const totalTax = roundTo(
    resolved.reduce((acc, r) => acc + r.hype_tax_usd, 0.0),
    2
  );
  const totalBacked = roundTo(Math.max(0.0, totalUsd - totalTax), 2);
  const taxSharePct = totalUsd > 0 ? roundTo((totalTax / totalUsd) * 100.0, 1) : 0.0;
  const backedSharePct = totalUsd > 0 ? roundTo(Math.max(0.0, 100.0 - taxSharePct), 1) : 0.0;
  const compositeScore =
    totalUsd > 0
      ? roundTo(
          resolved.reduce((acc, r) => acc + r.survival_score * r.monthly_usd, 0.0) / totalUsd,
          2
        )
      : 0.0;
  const totalGhosts = resolved.reduce((acc, r) => acc + r.ghost_participants_count, 0);

  const sandboxUrl = buildStackSandboxUrl(
    resolved.map((r) => ({ slug: r.slug, monthly_usd: r.monthly_usd })),
    {
      origin: options.origin,
      source_tag: options.source_tag,
      rho_sel: rho,
    }
  );

  return {
    rho_sel: rho,
    monthly_total_usd: totalUsd,
    monthly_hype_tax_usd: totalTax,
    monthly_backed_usd: totalBacked,
    annual_hype_tax_usd: roundTo(totalTax * 12.0, 2),
    hype_tax_share_pct: taxSharePct,
    evidence_backed_share_pct: backedSharePct,
    composite_survival_score: compositeScore,
    total_ghost_participants: totalGhosts,
    items: resolved,
    unindexed_items: unindexedItems,
    sandbox_url: sandboxUrl,
  };
}
