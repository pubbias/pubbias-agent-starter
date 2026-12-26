# `@pubbias/math` — Explicit-Denominator Bayesian Publication-Bias & Kaplan-Meier Lag Kernel

> *"PubMed indexes the published numerator. PubBias audits the unpublished denominator."*

[![JSR @pubbias/math](https://jsr.io/badges/@pubbias/math)](https://jsr.io/@pubbias/math)
[![JSR Score](https://jsr.io/badges/@pubbias/math/score)](https://jsr.io/@pubbias/math/score)
[![Live Creatine Denominator Badge](https://pubbias.com/badge/intervention/creatine.svg)](https://pubbias.com/intervention/creatine)
[![Live Urolithin A Denominator Badge](https://pubbias.com/badge/intervention/urolithin-a.svg)](https://pubbias.com/intervention/urolithin-a)
[![NCT04664361 5-Tier Gate Verdict](https://pubbias.com/badge/nct/NCT04664361.svg)](https://pubbias.com/trial/NCT04664361)

**`@pubbias/math`** (`v1.2.0`) is the **100% deterministic, zero-dependency TypeScript mathematical kernel** powering [**PubBias (`pubbias.com`)**](https://pubbias.com) — an independent, non-commercial statutory clinical trial denominator audit reconciling **5,355 NIH `ClinicalTrials.gov` interventional studies (586,662 deduplicated completed participants; 25.0% `>24m` overdue unreported participant share as of `2026-12-25`)** across **36 benchmark supplements, peptides, longevity molecules, and devices**.

- **Zero runtime dependencies & `< 0.2ms` per 401-point quadrature sweep**
- **5-Runtime Native ESM**: Runs identically in **Deno**, **Node.js**, **Cloudflare Workers (`workerd`)**, **Bun**, and **Web Browsers**
- **Strict `isolatedDeclarations: true` TypeScript**: Fast-checked `.d.ts` declarations with 100% `@module` & symbol JSDoc
- **`<= 1e-6` Cross-Language Isomorphism**: Verified in CI against PubBias's offline Python reference kernel ([`pubbias` on PyPI](https://pypi.org/project/pubbias/))

Full mathematical derivation & statutory protocol: [**`https://pubbias.com/methodology`**](https://pubbias.com/methodology)

---

## Installation (JSR & npm Across All Runtimes)

```bash
# Deno (native JSR)
deno add jsr:@pubbias/math

# Node.js / npm / pnpm / Yarn / Bun via JSR
npx jsr add @pubbias/math
pnpm add jsr:@pubbias/math
bunx jsr add @pubbias/math

# Standard npm registry
npm install @pubbias/math
```

---

## Quickstart (`TypeScript` / `ESM`)

### 1. Empirical Publication-Lag Maturity Calibration `w(Δt) ∈ [0, 1]` (`@pubbias/math/kaplan-meier`)

Completed clinical trials take a median of ~21–25 months to clear peer review. Rather than mislabeling recent completions (`< 24m`) as silent file-drawer trials, `maturityWeight(Δt)` interpolates empirical cumulative publication probability across `[0, 84]` elapsed months:

```ts
import {
  classifyMaturityTier,
  computeEmpiricalLagSummary,
  maturityWeight,
} from "@pubbias/math/kaplan-meier";

console.log(maturityWeight(12));          // 0.25 -> inside normal peer-review window
console.log(classifyMaturityTier(12));    // "IN_PUBLICATION_WINDOW"

console.log(maturityWeight(49.48));       // 0.9274 -> >36m confirmed silent denominator
console.log(classifyMaturityTier(49.48)); // "CONFIRMED_GHOST"

const lagSummary = computeEmpiricalLagSummary([9.5, 16.0, 22.4, 31.2, 44.0]);
console.log(lagSummary); // { count: 5, p25_months: 16, median_months: 22.4, p75_months: 31.2 }
```

### 2. Explicit-Denominator Truncated-Selection Bayesian Shrinkage (`@pubbias/math/dehype`)

Integrates verified primary trial disclosures (`S_pub`) against maturity-weighted unreported completed NIH trials (`S_silent`) under configurable selection-bias severity `ρ_sel ∈ [0, 1]` (default `0.70`):

$$p(\theta \mid D_{\text{pub}}, D_{\text{NIH}}) \propto p_0(\theta) \prod_{m \in S_{\text{pub}}} \phi\!\left(\frac{\hat{d}_m - \theta}{\sigma_m}\right) \prod_{i \in S_{\text{silent}}} \left[\Phi\!\left(1.96 - \frac{\theta}{\sigma_i}\right)\right]^{w(\Delta t_i)\,\rho_{\text{sel}}}$$

```ts
import { computeDehypeMetrics, trialSmdSe } from "@pubbias/math/dehype";
import { maturityWeight } from "@pubbias/math/kaplan-meier";

const result = computeDehypeMetrics(
  {
    pub_trials: [
      { nct_id: "NCT03150001", n: 30, d_hat: 0.62, sigma: trialSmdSe(30) },
      { nct_id: "NCT03150002", n: 66, d_hat: 0.58, sigma: trialSmdSe(66) },
    ],
    silent_trials: [
      // Benchmark completed trial >4 years overdue with 0 verified primary results:
      // https://pubbias.com/trial/NCT04664361
      { nct_id: "NCT04664361", n: 131, sigma: trialSmdSe(131), w: maturityWeight(49.48) },
      { nct_id: "NCT04100009", n: 80, sigma: trialSmdSe(80), w: maturityWeight(36.0) },
    ],
    disclosed_participants: 96,
    silent_weighted_participants: 131 * maturityWeight(49.48) + 80 * maturityWeight(36.0),
    independent_disclosed_trials: 1,
    total_disclosed_trials: 2,
    prospective_share: 0.75,
    hard_endpoint_share: 0.5,
    redline_penalty: 5.0,
  },
  0.70 // sweep ρ_sel ∈ [0, 1] at 60fps in UI or sensitivity analyses
);

console.log({
  survivalScore: result.pubbias_survival_score, // 0–100 composite survival score
  grade: result.evidence_grade,                 // "A" | "B" | "C" | "D" | "F"
  hypeInflationPct: result.hype_inflation_pct,  // null when pub_trials is empty
  naiveMean: result.naive_posterior.posterior_mean,
  dehypedMean: result.dehyped_posterior.posterior_mean,
  pillars: result.score_breakdown,
});
```

### 3. `#stack=` Monthly Hype Tax & Zero-Tracking Sandbox Deep Links (`@pubbias/math/hype-tax`)

Decomposes monthly supplement / longevity budgets into evidence-backed spend vs. unpublished-denominator exposure (**Monthly Hype Tax**), explicitly tracks unindexed compounds (`unindexed_items`) without silent omission, and generates RFC 3986 `#stack=` client-side URLs:

```ts
import { computeStackHypeTax } from "@pubbias/math/hype-tax";

const stackAudit = computeStackHypeTax(
  [
    {
      slug: "urolithin-a",
      name_en: "Urolithin A",
      monthly_usd: 115,
      survival_score: 48.2,
      ghost_participant_share_pct: 31.4,
      ghost_participants_count: 210,
    },
    {
      slug: "creatine",
      name_en: "Creatine Monohydrate",
      monthly_usd: 18,
      survival_score: 81.5,
      ghost_participant_share_pct: 9.8,
      ghost_participants_count: 95,
    },
    {
      slug: "unindexed-herb",
      monthly_usd: 45,
      survival_score: null, // explicitly surfaced in unindexed_items, never silently dropped
    },
  ],
  { rho_sel: 0.70, source_tag: "jsr" }
);

console.log(stackAudit.monthly_hype_tax_usd); // Monthly Hype Tax in USD
console.log(stackAudit.unindexed_items);      // ["unindexed-herb"]
console.log(stackAudit.sandbox_url);          // https://pubbias.com/?src=jsr#stack=urolithin-a:115,creatine:18
```

---

## Subpath Exports & Canonical Resources

| Subpath | Module Scope | Canonical Protocol Reference |
| :--- | :--- | :--- |
| `@pubbias/math` | Complete unified kernel (all exports & TypeScript types) | [**`pubbias.com`**](https://pubbias.com) |
| `@pubbias/math/dehype` | 401-point truncated-selection Bayesian quadrature & 4-pillar Survival Score | [**`pubbias.com/methodology`**](https://pubbias.com/methodology) |
| `@pubbias/math/kaplan-meier` | Empirical post-completion lag curve `w(Δt)` & `<24m` / `24–36m` / `>36m` tiers | [**`pubbias.com/trial/NCT04664361`**](https://pubbias.com/trial/NCT04664361) |
| `@pubbias/math/hype-tax` | Monthly Hype Tax decomposition, `ρ_sel` projection & `#stack=` URL builder | [**`pubbias.com/#stack=...`**](https://pubbias.com/#stack=urolithin-a:115,nmn:68,resveratrol:45,creatine:18) |

### Related Official PubBias Ecosystem Packages (100% Free & Keyless)

- **Keyless Streamable HTTP MCP Server (`<120 tokens`)**: `POST https://pubbias.com/mcp` ([Discovery Manifest](https://pubbias.com/.well-known/mcp.json) · [OpenAPI 3.1](https://pubbias.com/openapi.json) · [`/llms-full.txt`](https://pubbias.com/llms-full.txt))
- **Zero-Dependency Python SDK & CLI (PyPI)**: [`https://pypi.org/project/pubbias/`](https://pypi.org/project/pubbias/) (`pip install pubbias` / `uvx pubbias`)
- **8-Host Open-Source Agent Starter Kit (MIT)**: [`https://github.com/pubbias/pubbias-agent-starter`](https://github.com/pubbias/pubbias-agent-starter)

---

## Epistemic Scope & Non-Medical Independence Notice

`@pubbias/math` is an **open bibliometric and statutory clinical trial registry statistical library**. `d_hat` (`STRUCTURAL_SELECTION_ATTENUATION_PROXY`) models structural publication-selection thresholds calibrated from trial sample sizes and disclosure tiers—not clinical meta-analytic treatment efficacy. PubBias provides **zero medical advice**, **zero dosage recommendations**, and **zero commercial supplement affiliate links** ([Privacy & Independence Policy](https://pubbias.com/privacy)).

## License

MIT © [PubBias (`pubbias.com`)](https://pubbias.com)
