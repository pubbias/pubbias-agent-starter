# Python, TypeScript & R SDK Workflows

All official PubBias client packages are **MIT-licensed**, **zero-dependency**, and require **zero API keys**.

---

## 1. Python SDK & CLI ([`pypi.org/project/pubbias`](https://pypi.org/project/pubbias/) · `v1.2.0`)

Published via GitHub Actions OIDC Trusted Publisher with PEP 740 Sigstore provenance attestations (`dependencies = []`, Python `3.9+` stdlib only).

### Installation & Terminal CLI

```bash
pip install pubbias

# 1. Audit an intervention or commercial brand synonym ("Mitopure" -> "urolithin-a")
pubbias intervention Mitopure

# 2. Audit an 8-digit NIH ClinicalTrials.gov study
pubbias nct NCT04664361

# 3. Screen systematic-review candidate DOIs/PMIDs through the 5-Tier Primary Result Gate
pubbias doi 10.1007/s11357-022-00705-1 10.1017/s0007114526107302 10.3390/ijms25105503

# 4. Compute Monthly Hype Tax & generate a local #stack= sandbox link
pubbias stack urolithin-a:115,nmn:68,creatine:18
```

### Python Programmatic API

```python
from pubbias import (
    audit_intervention,
    audit_nct,
    bayesian_shrinkage,
    build_stack_sandbox_url,
    verify_doi_batch,
)

# Query live statutory NIH denominator & Bayesian survival score
dossier = audit_intervention("nmn", rho_sel=0.70)
print(dossier["statutory_registry_facts"])
print(dossier["verify_url"])  # https://pubbias.com/intervention/nmn?src=mcp

# Batch-screen bibliography DOIs before meta-analysis pooling
report = verify_doi_batch([
    "10.1007/s11357-022-00705-1",     # INCLUDE_PRIMARY_RCT
    "10.1017/s0007114526107302",      # EXCLUDE_PROTOCOL_MIRAGE
    "10.3390/ijms25105503",           # EXCLUDE_REVIEW_OR_EDITORIAL
    "10.1016/j.crtox.2024.100171",    # EXCLUDE_PRECLINICAL_ANIMAL
])
for row in report["results"]:
    print(row["identifier"], row["screening_action"], row["gate_summary"])

# Run offline explicit-denominator Bayesian shrinkage on custom trial cohorts
custom = bayesian_shrinkage(
    pub_trials=[{"n": 48, "d_hat": 0.54}, {"n": 66, "d_hat": 0.49}],
    silent_trials=[{"n": 131, "lag_months": 49.5}, {"n": 90, "lag_months": 31.0}],
    rho_sel=0.70,
)
print(custom["pubbias_survival_score"], custom["hype_inflation_pct"])
```

---

## 2. TypeScript / JavaScript Math Kernel ([`jsr.io/@pubbias/math`](https://jsr.io/@pubbias/math) · `100%` JSR Score)

`@pubbias/math` exposes the exact `401`-point Bayesian quadrature, Kaplan-Meier lag weight $w(\Delta t)$, and `#stack=` Monthly Hype Tax arithmetic used on **[pubbias.com/methodology](https://pubbias.com/methodology)** across **Browsers, Deno, Node.js, Cloudflare Workers, and Bun**:

```bash
deno add jsr:@pubbias/math
# or in Node.js / Bun / pnpm:
npx jsr add @pubbias/math
```

```ts
import {
  classifyMaturityTier,
  computeDehypeMetrics,
  computeStackHypeTax,
  maturityWeight,
  trialSmdSe,
} from "@pubbias/math";

const lagMonths = 49.48;
const w = maturityWeight(lagMonths);
const tier = classifyMaturityTier(lagMonths); // "CONFIRMED_GHOST"

const metrics = computeDehypeMetrics({
  pub_trials: [{ n: 66, d_hat: 0.52, sigma: trialSmdSe(66) }],
  silent_trials: [{ nct_id: "NCT04664361", n: 131, sigma: trialSmdSe(131), w }],
  disclosed_participants: 66,
  silent_weighted_participants: 131 * w,
  independent_disclosed_trials: 1,
  total_disclosed_trials: 1,
  prospective_share: 0.85,
  hard_endpoint_share: 0.50,
  redline_penalty: 5.0,
});

const stack = computeStackHypeTax([
  { slug: "urolithin-a", monthly_usd: 115, survival_score: metrics.pubbias_survival_score },
  { slug: "creatine", monthly_usd: 18, survival_score: 81.5 },
]);
console.log(metrics.pubbias_survival_score, stack.monthly_hype_tax_usd, stack.sandbox_url);
```

---

## 3. R Biostatistical & `metafor` Systematic Review Workflow

Biostatisticians and Cochrane / PRISMA evidence synthesis researchers using R (`metafor` / `meta`) can query PubBias's keyless REST endpoints directly with `jsonlite` or `httr2` to audit unpublished NIH denominators before fitting random-effects models:

```r
library(jsonlite)

# 1. Fetch 36-intervention unpublished denominator benchmark table
manifest <- fromJSON("https://pubbias.com/api/manifest")
leaderboard <- manifest$leaderboard[, c(
  "slug", "name_en", "pubbias_survival_score", "evidence_grade",
  "auditable_trials", "disclosed_trials", "ghost_participant_share_pct"
)]
head(leaderboard, 10)

# 2. Screen a candidate PubMed DOI/PMID through the 5-Tier Primary Result Gate
 screen_doi <- function(identifier) {
  q <- URLencode(identifier, reserved = TRUE)
  url <- paste0("https://pubbias.com/api/publications?q=", q)
  fromJSON(url)
}

verdict <- screen_doi("10.1007/s11357-022-00705-1")
print(verdict$publication$linked_trials)

# 3. Inspect overdue unreported ("ghosts") NIH trials for a target molecule
nmn_ghosts <- fromJSON(
  "https://pubbias.com/api/interventions/nmn/trials?status=ghosts&limit=50"
)
print(nmn_ghosts$trials[, c("nct_id", "enrollment", "effective_lag_months", "publication_outcome")])
```
